#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Stage 7B (v3.50): Drive Checkpoint Vault — Delta Gzip Append-Only Sync, Offline Outbox & 2-Way Union Merge."""
from __future__ import annotations
from pathlib import Path
from typing import Any
import base64
import datetime
import gzip
import hashlib
import json
import re
import threading
import time

try:
    from config import CHUNKING_SIGNATURE
    from modules.checkpoint_verifier import atomic_write_json, atomic_write_text
    from modules.key_lease_rotator import classify_ocr_tier, tier_rank
    from modules.stage7_s16_sync import _make_request_id, _post_json, acquire_admin_token, resolve_gas_api_url
except ImportError:
    from ocr_studio.config import CHUNKING_SIGNATURE
    from ocr_studio.modules.checkpoint_verifier import atomic_write_json, atomic_write_text
    from ocr_studio.modules.key_lease_rotator import classify_ocr_tier, tier_rank
    from ocr_studio.modules.stage7_s16_sync import _make_request_id, _post_json, acquire_admin_token, resolve_gas_api_url

MAX_DELTA_GZ_BYTES = 165_000  # ~220KB Base64, safely under GAS 1.5MB string limit
OUTBOX_DIR_NAME = "_sync_outbox"
STATE_FILE_NAME = "_sync_state.json"


def make_drive_file_key(stem: str, file_sha256: str) -> str:
    clean = re.sub(r"[^A-Za-z0-9_.-]+", "_", str(stem or "doc")).strip("_")[:48] or "doc"
    return f"{clean}_{str(file_sha256 or '00000000')[:12]}"


def _load_sync_state(ckpt_dir: Path) -> dict[str, Any]:
    p = ckpt_dir / STATE_FILE_NAME
    if p.is_file():
        try:
            obj = json.loads(p.read_text(encoding="utf-8"))
            if isinstance(obj, dict):
                return obj
        except Exception:
            pass
    return {"schema": "S16_DRIVE_CP_STATE_V1", "files": {}, "dirty_unsynced": False}


def _save_sync_state(ckpt_dir: Path, state: dict[str, Any]) -> None:
    state["updated_at"] = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    atomic_write_json(ckpt_dir / STATE_FILE_NAME, state)


def mark_local_dirty_unsynced(ckpt_dir: Path, reason: str = "RED_X_CLOSE") -> None:
    """Sub-200ms disk-only marker for abrupt Red-X close (NEVER attempts network upload inside 5s OS kill window!)."""
    try:
        st = _load_sync_state(ckpt_dir)
        st["dirty_unsynced"] = True
        st["last_dirty_reason"] = reason
        _save_sync_state(ckpt_dir, st)
    except Exception:
        pass


def _split_lines_into_gzip_slices(lines: list[str], max_gz_bytes: int = MAX_DELTA_GZ_BYTES) -> list[tuple[bytes, int]]:
    """Pack JSONL lines into one or more gzip payloads each strictly <= max_gz_bytes."""
    if not lines: return []
    raw_all = ("\n".join(lines) + "\n").encode("utf-8")
    gz_all = gzip.compress(raw_all, compresslevel=6)
    if len(gz_all) <= max_gz_bytes or len(lines) == 1:
        return [(gz_all, len(lines))]
    # Binary-split oversized batch cleanly
    mid = len(lines) // 2
    return _split_lines_into_gzip_slices(lines[:mid], max_gz_bytes) + _split_lines_into_gzip_slices(lines[mid:], max_gz_bytes)


def enqueue_deltas_for_file(
    ckpt_dir: Path,
    stem: str,
    file_name: str,
    file_sha256: str,
    chunking_sig: str = CHUNKING_SIGNATURE,
) -> int:
    """Package ONLY newly appended valid JSONL lines (.ocr.jsonl & .extract.jsonl) into gzipped Append-Only outbox slices."""
    file_key = make_drive_file_key(stem, file_sha256)
    outbox_dir = ckpt_dir / OUTBOX_DIR_NAME
    outbox_dir.mkdir(parents=True, exist_ok=True)
    state = _load_sync_state(ckpt_dir)
    f_st = state.setdefault("files", {}).setdefault(file_key, {"ocr_lines": 0, "ext_lines": 0, "seq": 0, "pulled": []})
    enqueued = 0

    for kind, fname, key_cnt in (("ocr", f"{stem}.ocr.jsonl", "ocr_lines"), ("ext", f"{stem}.extract.jsonl", "ext_lines")):
        src = ckpt_dir / fname
        if not src.is_file(): continue
        all_lines = [ln.strip() for ln in src.read_text(encoding="utf-8", errors="replace").splitlines() if ln.strip()]
        prev_cnt = int(f_st.get(key_cnt, 0))
        if prev_cnt > len(all_lines): prev_cnt = 0
        new_raw = all_lines[prev_cnt:]
        # Validate JSON lines so we never upload a torn EOF line
        valid_new = []
        for ln in new_raw:
            try:
                if isinstance(json.loads(ln), dict):
                    valid_new.append(ln)
            except Exception:
                continue
        if not valid_new: continue
        slices = _split_lines_into_gzip_slices(valid_new)
        for gz_bytes, ln_cnt in slices:
            f_st["seq"] = int(f_st.get("seq", 0)) + 1
            sha_hex = hashlib.sha256(gz_bytes).hexdigest()
            delta_name = f"delta_{kind}_{f_st['seq']:04d}_{sha_hex[:8]}.jsonl.gz.b64"
            item = {
                "fileKey": file_key,
                "stem": stem,
                "fileName": file_name[:120],
                "fileSha256": file_sha256,
                "kind": kind,
                "deltaName": delta_name,
                "gzipB64": base64.b64encode(gz_bytes).decode("ascii"),
                "sha256": sha_hex,
                "lineCount": ln_cnt,
                "chunkingSig": chunking_sig,
                "createdAt": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            }
            atomic_write_json(outbox_dir / f"{file_key}__{delta_name}.json", item)
            enqueued += 1
        f_st[key_cnt] = prev_cnt + len(new_raw)

    if enqueued:
        state["dirty_unsynced"] = True
        _save_sync_state(ckpt_dir, state)
    return enqueued


def flush_outbox_to_drive(
    ckpt_dir: Path,
    api_url: str = "",
    grade: str = "SANDBOX",
    admin_token: str = "",
    deadline_sec: float = 15.0,
    post_fn=None,
) -> dict[str, Any]:
    """Drain checkpoints_vault/_sync_outbox/ to GAS Drive Vault within a hard wall-clock deadline (never hangs on offline!)."""
    outbox_dir = ckpt_dir / OUTBOX_DIR_NAME
    if not outbox_dir.is_dir(): return {"status": "empty", "pushed": 0, "remaining": 0}
    queued = sorted(outbox_dir.glob("*.json"))
    if not queued:
        st = _load_sync_state(ckpt_dir)
        if st.get("dirty_unsynced"):
            st["dirty_unsynced"] = False
            _save_sync_state(ckpt_dir, st)
        return {"status": "empty", "pushed": 0, "remaining": 0}

    url = api_url or resolve_gas_api_url(use_live=(grade != "SANDBOX"))
    if not url: return {"status": "skipped_no_url", "pushed": 0, "remaining": len(queued)}

    t0 = time.perf_counter()
    poster = post_fn or _post_json
    pushed = 0
    errors: list[str] = []
    try:
        tok = admin_token or acquire_admin_token(url, grade=grade, timeout_sec=min(10, int(max(4, deadline_sec / 2))))
    except Exception as exc:
        return {"status": "offline_kept_in_outbox", "pushed": 0, "remaining": len(queued), "error": str(exc)[:140]}

    for qf in queued:
        rem_sec = deadline_sec - (time.perf_counter() - t0)
        if rem_sec <= 1.2:
            errors.append("deadline_reached")
            break
        try:
            item = json.loads(qf.read_text(encoding="utf-8"))
            body_p = {"mode": "ts10Action", "cmd": "pushCpDelta", "grade": grade, "studentId": "T11", "adminToken": tok, "requestId": _make_request_id("RQ_CP"), "auditProtocol": 2, "fileKey": item["fileKey"], "deltaName": item["deltaName"], "gzipB64": item["gzipB64"], "sha256": item["sha256"], "meta": {"fileName": item.get("fileName", ""), "fileSha256": item.get("fileSha256", ""), "kind": item.get("kind", "ocr"), "lineCount": int(item.get("lineCount", 0)), "chunkingSig": item.get("chunkingSig", CHUNKING_SIGNATURE)}}
            res = poster(url, body_p, timeout_sec=max(4, min(14, int(rem_sec))))
            if isinstance(res, dict) and res.get("status") == "ok":
                qf.unlink(missing_ok=True)
                pushed += 1
            else:
                errors.append(str((res or {}).get("message") or res)[:100])
                break
        except Exception as exc:
            errors.append(str(exc)[:120])
            break

    rem_cnt = len(list(outbox_dir.glob("*.json")))
    st = _load_sync_state(ckpt_dir)
    st["dirty_unsynced"] = rem_cnt > 0
    _save_sync_state(ckpt_dir, st)
    return {"status": "ok" if rem_cnt == 0 else "partial_outbox", "pushed": pushed, "remaining": rem_cnt, "errors": errors}


def merge_ocr_jsonl_union(local_path: Path, incoming_records: list[dict[str, Any]]) -> tuple[int, int]:
    """Non-destructive Union Merge by (file_sha256, page) strictly preferring TIER_A > TIER_B > TIER_C > TIER_ERR."""
    merged: dict[tuple[str, int], dict[str, Any]] = {}

    def _offer(rec: dict[str, Any]) -> bool:
        if not isinstance(rec, dict) or "page" not in rec: return False
        try: pno = int(rec["page"])
        except Exception: return False
        sha = str(rec.get("file_sha256") or "")
        eng = str(rec.get("engine") or "")
        tier = str(rec.get("ocr_tier") or classify_ocr_tier(eng))
        rec = dict(rec)
        rec["ocr_tier"] = tier
        key = (sha, pno)
        cur = merged.get(key)
        if cur is None:
            merged[key] = rec
            return True
        new_score = (tier_rank(tier), int(rec.get("quality_score", 0)), len(str(rec.get("markdown", ""))))
        old_score = (tier_rank(cur.get("ocr_tier") or cur.get("engine", "")), int(cur.get("quality_score", 0)), len(str(cur.get("markdown", ""))))
        if new_score > old_score:
            merged[key] = rec
            return True
        return False

    if local_path.is_file():
        for ln in local_path.read_text(encoding="utf-8", errors="replace").splitlines():
            s = ln.strip()
            if not s: continue
            try: _offer(json.loads(s))
            except Exception: continue

    improved = 0
    for rec in incoming_records:
        if _offer(rec):
            improved += 1

    if improved > 0:
        ordered = [merged[k] for k in sorted(merged.keys(), key=lambda t: (t[0], t[1]))]
        atomic_write_text(local_path, "\n".join(json.dumps(r, ensure_ascii=False) for r in ordered) + "\n")
    return len(merged), improved


def merge_extract_jsonl_union(local_path: Path, incoming_records: list[dict[str, Any]]) -> tuple[int, int]:
    """Non-destructive Union Merge for .extract.jsonl by (md_sha, chunk), keeping richer valid question list."""
    merged: dict[tuple[str, int], dict[str, Any]] = {}

    def _offer(rec: dict[str, Any]) -> bool:
        if not isinstance(rec, dict) or "chunk" not in rec or not rec.get("md_sha"): return False
        try: cid = int(rec["chunk"])
        except Exception: return False
        qs = rec.get("questions") if isinstance(rec.get("questions"), list) else []
        key = (str(rec["md_sha"]), cid)
        cur = merged.get(key)
        if cur is None or len(qs) > len(cur.get("questions") or []):
            merged[key] = rec
            return True
        return False

    if local_path.is_file():
        for ln in local_path.read_text(encoding="utf-8", errors="replace").splitlines():
            s = ln.strip()
            if not s: continue
            try: _offer(json.loads(s))
            except Exception: continue

    improved = 0
    for rec in incoming_records:
        if _offer(rec):
            improved += 1

    if improved > 0:
        ordered = [merged[k] for k in sorted(merged.keys(), key=lambda t: (t[0], t[1]))]
        atomic_write_text(local_path, "\n".join(json.dumps(r, ensure_ascii=False) for r in ordered) + "\n")
    return len(merged), improved


def pull_and_merge_from_drive(
    ckpt_dir: Path,
    stem: str,
    file_sha256: str,
    api_url: str = "",
    grade: str = "SANDBOX",
    admin_token: str = "",
    post_fn=None,
) -> dict[str, Any]:
    """Pull missing Drive Checkpoint Vault delta slices, verify SHA-256, decompress & Union-Merge into Local vault."""
    url = api_url or resolve_gas_api_url(use_live=(grade != "SANDBOX"))
    if not url:
        return {"status": "skipped_no_url", "pulled": 0, "merged_ocr": 0, "merged_ext": 0}
    file_key = make_drive_file_key(stem, file_sha256)
    poster = post_fn or _post_json
    try:
        tok = admin_token or acquire_admin_token(url, grade=grade, timeout_sec=10)
        mf_res = poster(
            url,
            {"mode": "ts10Action", "cmd": "getCpManifest", "_request": "GET", "grade": grade, "studentId": "T11", "adminToken": tok, "fileKey": file_key},
            timeout_sec=12,
        )
    except Exception as exc:
        return {"status": "offline", "pulled": 0, "merged_ocr": 0, "merged_ext": 0, "error": str(exc)[:120]}

    if not isinstance(mf_res, dict) or mf_res.get("status") != "ok":
        return {"status": "empty", "pulled": 0, "merged_ocr": 0, "merged_ext": 0}
    deltas = (mf_res.get("manifest") or {}).get("deltas") or []
    if not deltas:
        return {"status": "up_to_date", "pulled": 0, "merged_ocr": 0, "merged_ext": 0}

    state = _load_sync_state(ckpt_dir)
    f_st = state.setdefault("files", {}).setdefault(file_key, {"ocr_lines": 0, "ext_lines": 0, "seq": 0, "pulled": []})
    already = set(f_st.get("pulled") or [])
    ocr_inc, ext_inc = [], []
    pulled_cnt = 0

    for d_meta in deltas:
        dname = str(d_meta.get("deltaName") or "")
        if not dname or dname in already: continue
        try:
            pr = poster(
                url,
                {"mode": "ts10Action", "cmd": "pullCpDelta", "_request": "GET", "grade": grade, "studentId": "T11", "adminToken": tok, "fileKey": file_key, "deltaName": dname},
                timeout_sec=14,
            )
            if not isinstance(pr, dict) or pr.get("status") != "ok" or not pr.get("gzipB64"):
                continue
            gz_bytes = base64.b64decode(pr["gzipB64"])
            exp_sha = str(d_meta.get("sha256") or pr.get("sha256") or "")
            if exp_sha and hashlib.sha256(gz_bytes).hexdigest() != exp_sha:
                continue
            txt = gzip.decompress(gz_bytes).decode("utf-8", errors="replace")
            recs = []
            for ln in txt.splitlines():
                s = ln.strip()
                if not s: continue
                try:
                    obj = json.loads(s)
                    if isinstance(obj, dict): recs.append(obj)
                except Exception:
                    continue
            if d_meta.get("kind") == "ext" or "_ext_" in dname:
                ext_inc.extend(recs)
            else:
                ocr_inc.extend(recs)
            already.add(dname)
            pulled_cnt += 1
        except Exception:
            continue

    m_ocr = merge_ocr_jsonl_union(ckpt_dir / f"{stem}.ocr.jsonl", ocr_inc)[1] if ocr_inc else 0
    m_ext = merge_extract_jsonl_union(ckpt_dir / f"{stem}.extract.jsonl", ext_inc)[1] if ext_inc else 0
    if pulled_cnt:
        f_st["pulled"] = sorted(already)
        _save_sync_state(ckpt_dir, state)
    return {"status": "ok", "pulled": pulled_cnt, "merged_ocr": m_ocr, "merged_ext": m_ext}


class DriveCpSyncManager:
    """Periodic rhythm + graceful-stop delta sync manager for ocr_studio/main.py."""

    def __init__(self, ckpt_dir: Path, enabled: bool = True, use_live: bool = False):
        self.ckpt_dir = ckpt_dir
        self.enabled = bool(enabled)
        self.grade = "9" if use_live else "SANDBOX"
        self.api_url = resolve_gas_api_url(use_live=use_live) if enabled else ""
        self._lock = threading.RLock()
        self._last_flush_ts = time.monotonic()
        self._ocr_since_sync = 0
        self._ext_since_sync = 0
        self._tracked_files: dict[str, tuple[str, str]] = {}  # stem -> (file_name, file_sha256)

    def register_file(self, stem: str, file_name: str, file_sha256: str) -> None:
        with self._lock:
            self._tracked_files[stem] = (file_name, file_sha256)

    def pull_file_before_verify(self, stem: str, file_sha256: str) -> dict[str, Any]:
        if not self.enabled or not self.api_url: return {"status": "disabled", "pulled": 0}
        return pull_and_merge_from_drive(self.ckpt_dir, stem, file_sha256, api_url=self.api_url, grade=self.grade)

    def notify_ocr_progress(self, stem: str, count: int = 1) -> None:
        with self._lock:
            self._ocr_since_sync += count
            due = self._ocr_since_sync >= 25 or (time.monotonic() - self._last_flush_ts >= 180.0)
        if due:
            self.sync_now(deadline_sec=12.0, stems=[stem])

    def notify_extract_progress(self, stem: str, count: int = 1) -> None:
        with self._lock:
            self._ext_since_sync += count
            due = self._ext_since_sync >= 30 or (time.monotonic() - self._last_flush_ts >= 180.0)
        if due:
            self.sync_now(deadline_sec=12.0, stems=[stem])

    def sync_now(self, deadline_sec: float = 15.0, stems: list[str] | None = None) -> dict[str, Any]:
        with self._lock:
            targets = [(st, *self._tracked_files[st]) for st in (stems or list(self._tracked_files.keys())) if st in self._tracked_files]
            enq = 0
            for st_name, fn, fsha in targets:
                enq += enqueue_deltas_for_file(self.ckpt_dir, st_name, fn, fsha)
            self._ocr_since_sync = 0
            self._ext_since_sync = 0
            self._last_flush_ts = time.monotonic()
        if not self.enabled or not self.api_url:
            return {"status": "local_only", "enqueued": enq, "pushed": 0, "remaining": enq}
        fl = flush_outbox_to_drive(self.ckpt_dir, api_url=self.api_url, grade=self.grade, deadline_sec=deadline_sec)
        fl["enqueued"] = enq
        return fl
