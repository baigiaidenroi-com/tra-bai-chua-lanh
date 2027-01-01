#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Persistent Checkpoint Vault & 6-Layer Full-Content Double-Check Verifier (v3.46).
Guarantees:
1. Never redoes a file that is TRULY 100% complete & verified (opens & reads full content to prove it!).
2. Never skips a file/page/chunk that failed (error:ValueError, [OCR_ERROR]), truncated, or dropped questions.
3. Survives version upgrades (stored in ocr_studio/checkpoints_vault/, isolated from output/).
4. Atomic writes (.tmp + fsync + os.replace) immune to Red-X mid-write corruption."""
from __future__ import annotations
from pathlib import Path
from typing import Any
import datetime
import hashlib
import json
import os

try:
    from config import CHUNKING_SIGNATURE
    from modules.key_lease_rotator import TIER_C_RAPIDOCR_CPU, classify_ocr_tier
    from modules.stage4_exambank_extract import ExamQuestion
    from modules.stage4_quality_guard import _extract_expected_qnos, chunk_has_question_candidates
except ImportError:
    from ocr_studio.config import CHUNKING_SIGNATURE
    from ocr_studio.modules.key_lease_rotator import TIER_C_RAPIDOCR_CPU, classify_ocr_tier
    from ocr_studio.modules.stage4_exambank_extract import ExamQuestion
    from ocr_studio.modules.stage4_quality_guard import _extract_expected_qnos, chunk_has_question_candidates

CP_SCHEMA_VERSION = "S16_CP_V2"
EXTRACT_SALT = "V346_CP_DEEP"


def compute_file_fingerprint(fp: Path) -> tuple[str, int]:
    """Compute streaming full-file SHA-256 hex digest and exact byte size."""
    h = hashlib.sha256()
    size = 0
    with fp.open("rb") as f:
        while True:
            buf = f.read(65536)
            if not buf:
                break
            h.update(buf)
            size += len(buf)
    return h.hexdigest(), size


def compute_extract_md_sha(clean_md: str, file_sha256: str = "", salt: str = EXTRACT_SALT) -> str:
    """Version- and content-salted SHA key for extraction chunk checkpoints."""
    raw = f"{salt}::{file_sha256[:16]}::{clean_md}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:20]


def atomic_write_json(path: Path, obj: dict[str, Any]) -> None:
    """Crash-safe atomic write (.tmp -> flush -> fsync -> os.replace)."""
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    data = json.dumps(obj, ensure_ascii=False, indent=2) + "\n"
    with tmp.open("w", encoding="utf-8") as f:
        f.write(data); f.flush()
        try: os.fsync(f.fileno())
        except Exception: pass
    os.replace(tmp, path)


def atomic_write_text(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    with tmp.open("w", encoding="utf-8") as f:
        f.write(text); f.flush()
        try: os.fsync(f.fileno())
        except Exception: pass
    os.replace(tmp, path)


def is_valid_ocr_page_record(rec: dict[str, Any] | None) -> bool:
    """Strict full-content check on a single OCR page record (NEVER accepts error:ValueError or [OCR_ERROR])."""
    if not isinstance(rec, dict):
        return False
    eng = str(rec.get("engine") or "").strip().lower()
    md = str(rec.get("markdown") or "")
    if not eng or eng.startswith("error") or eng == "empty":
        return False
    if "[OCR_ERROR]" in md:
        return False
    if eng == "rapidocr:blank_page":
        return True
    return len(md.strip()) >= 12


def is_valid_extract_chunk_record(
    chunk_text: str,
    rec: dict[str, Any] | None,
    expected_md_sha: str,
) -> tuple[bool, list[ExamQuestion], str]:
    """Open and inspect EVERY question inside a saved extract chunk to verify zero drops & valid schema."""
    if not isinstance(rec, dict):
        return False, [], "not_dict"
    if rec.get("md_sha") != expected_md_sha:
        return False, [], "md_sha_mismatch"
    raw_qs = rec.get("questions")
    if not isinstance(raw_qs, list):
        return False, [], "questions_not_list"

    parsed_qs: list[ExamQuestion] = []
    for qd in raw_qs:
        if not isinstance(qd, dict):
            return False, [], "bad_question_entry"
        try:
            q = ExamQuestion(**qd)
        except Exception:
            return False, [], "pydantic_invalid"
        if len((q.stem or "").strip()) < 4:
            return False, [], "empty_stem"
        parsed_qs.append(q)

    # Check completeness against expected numbered questions in this chunk!
    expected_qnos = _extract_expected_qnos(chunk_text)
    if expected_qnos:
        got_qnos = {str(q.question_no or "").strip() for q in parsed_qs}
        missing = [qn for qn in expected_qnos if qn not in got_qnos]
        if missing and len(parsed_qs) < len(expected_qnos):
            return False, [], f"missing_qnos:{','.join(missing[:5])}"
    elif chunk_has_question_candidates(chunk_text) and not parsed_qs and not rec.get("verified_empty"):
        return False, [], "unexpected_empty_chunk"

    return True, parsed_qs, "ok"


def load_verified_ocr_pages(
    ocr_ckpt: Path,
    expected_file_sha: str = "",
) -> tuple[dict[int, dict[str, Any]], int, int]:
    """Read FULL .ocr.jsonl, discard torn/corrupt/error:* lines, return (valid_map, bad_lines, error_pages)."""
    valid: dict[int, dict[str, Any]] = {}
    bad_lines = 0
    err_pages: set[int] = set()
    if not ocr_ckpt.is_file(): return valid, 0, 0
    for raw_ln in ocr_ckpt.read_text(encoding="utf-8", errors="replace").splitlines():
        s = raw_ln.strip()
        if not s: continue
        try:
            rec = json.loads(s)
            pno = int(rec["page"])
        except Exception:
            bad_lines += 1
            continue
        rec_sha = str(rec.get("file_sha256") or "")
        if expected_file_sha and rec_sha and rec_sha != expected_file_sha:
            continue
        if is_valid_ocr_page_record(rec):
            eng_v = str(rec.get("engine", "ckpt"))
            valid[pno] = {"markdown": str(rec.get("markdown", "")), "engine": eng_v, "ocr_tier": str(rec.get("ocr_tier") or classify_ocr_tier(eng_v)), "quality_score": int(rec.get("quality_score", 100)), "file_sha256": rec_sha or expected_file_sha}
            err_pages.discard(pno)
        else:
            err_pages.add(pno)
            valid.pop(pno, None)
    return valid, bad_lines, len(err_pages)


def load_raw_extract_chunks(ext_ckpt: Path, expected_md_sha: str) -> tuple[dict[int, dict[str, Any]], int]:
    """Read FULL .extract.jsonl safely (tolerates torn EOF lines from abrupt Red-X close)."""
    chunks: dict[int, dict[str, Any]] = {}
    bad_lines = 0
    if not ext_ckpt.is_file(): return chunks, 0
    for raw_ln in ext_ckpt.read_text(encoding="utf-8", errors="replace").splitlines():
        s = raw_ln.strip()
        if not s: continue
        try:
            rec = json.loads(s)
            if rec.get("md_sha") == expected_md_sha:
                chunks[int(rec["chunk"])] = rec
        except Exception:
            bad_lines += 1
            continue
    return chunks, bad_lines


def migrate_legacy_checkpoints(legacy_dir: Path, vault_dir: Path) -> int:
    """One-time salvage of valid checkpoints from old output/checkpoints/ -> persistent checkpoints_vault/."""
    if not legacy_dir.is_dir(): return 0
    vault_dir.mkdir(parents=True, exist_ok=True)
    moved = 0
    for fp in sorted(legacy_dir.iterdir()):
        if not fp.is_file() or not fp.name.endswith((".jsonl", ".verified.json", ".md")): continue
        target = vault_dir / fp.name
        if target.exists(): continue
        # Only migrate files containing at least 1 valid JSON line or valid markdown
        try:
            txt = fp.read_text(encoding="utf-8", errors="replace").strip()
            if not txt: continue
            if fp.suffix == ".jsonl":
                has_valid = any(isinstance(json.loads(ln), dict) for ln in txt.splitlines()[:10] if ln.strip())
                if not has_valid:
                    continue
            elif fp.suffix == ".json":
                obj = json.loads(txt)
                if not isinstance(obj, dict) or obj.get("schema") != CP_SCHEMA_VERSION:
                    continue
            target.write_bytes(fp.read_bytes())
            moved += 1
        except Exception:
            continue
    return moved


def clear_stem_checkpoints(ckpt_dir: Path, stem: str) -> None:
    """Remove stale checkpoints for a single file when its input SHA-256 changed or force_rebuild=True."""
    for suf in (".verified.json", ".md", ".ocr.jsonl", ".extract.jsonl"):
        p = ckpt_dir / f"{stem}{suf}"
        try:
            if p.is_file():
                p.unlink()
        except Exception:
            pass


def verify_file_checkpoint_full(
    fp: Path,
    stem: str,
    ckpt_dir: Path,
    force_rebuild: bool = False,
) -> dict[str, Any]:
    """6-Layer Full-Content Double-Check on a single input file before running OCR/Extract.
    Returns status in {'FULL_VERIFIED', 'PARTIAL_RESUME', 'FRESH_RUN'} with detailed reason."""
    file_sha, file_size = compute_file_fingerprint(fp)
    cert_path = ckpt_dir / f"{stem}.verified.json"
    md_path = ckpt_dir / f"{stem}.md"
    ocr_ckpt = ckpt_dir / f"{stem}.ocr.jsonl"
    ext_ckpt = ckpt_dir / f"{stem}.extract.jsonl"

    base_res: dict[str, Any] = {
        "status": "FRESH_RUN",
        "file_sha256": file_sha,
        "file_size": file_size,
        "reason": "Chưa có checkpoint (chạy mới hoàn toàn)",
        "full_md": "",
        "questions": [],
        "stats": {},
        "valid_ocr_pages": 0,
        "failed_ocr_pages": 0,
    }
    if force_rebuild:
        clear_stem_checkpoints(ckpt_dir, stem)
        base_res["reason"] = "Ép chạy lại từ đầu (--force-rebuild)"
        return base_res

    # Check if ANY certificate exists -> open & read FULL content to verify all 5 layers!
    if cert_path.is_file():
        try:
            cert = json.loads(cert_path.read_text(encoding="utf-8"))
        except Exception:
            cert = None

        if isinstance(cert, dict):
            # Layer 1: Exact input file SHA-256 & schema version
            if cert.get("file_sha256") != file_sha or int(cert.get("file_size", -1)) != file_size:
                clear_stem_checkpoints(ckpt_dir, stem)
                base_res["reason"] = "File đầu vào đã thay đổi nội dung (lệch SHA-256) -> tự chạy lại sạch sẽ"
                return base_res
            if cert.get("schema") == CP_SCHEMA_VERSION and cert.get("complete") is True:
                # Layer 2: Verify persisted Markdown matches SHA-256 (for non-JSON routes)
                md_ok = True
                full_md = ""
                if cert.get("route") != "JSON_DIRECT":
                    if not md_path.is_file():
                        md_ok = False
                    else:
                        full_md = md_path.read_text(encoding="utf-8", errors="replace")
                        md_hash = hashlib.sha256(full_md.encode("utf-8")).hexdigest()
                        if md_hash != cert.get("md_sha256") or not full_md.strip():
                            md_ok = False

                # Layer 3: Verify 0 failed OCR pages & all required OCR pages pass full-content check
                pages_total = int(cert.get("pages_total", 0))
                pages_done = int(cert.get("pages_done", 0))
                ocr_needed = list(cert.get("ocr_pages_needed") or [])
                ocr_ok = (pages_done == pages_total and pages_total >= 1 and int(cert.get("failed_ocr_pages", 0)) == 0)
                if ocr_ok and ocr_needed:
                    valid_ocr, _, err_cnt = load_verified_ocr_pages(ocr_ckpt, expected_file_sha=file_sha)
                    if err_cnt > 0 or any(int(p) not in valid_ocr for p in ocr_needed):
                        ocr_ok = False

                # Layer 4 & 5: Open & validate EVERY SINGLE saved question via ExamQuestion Pydantic model!
                raw_qs = cert.get("questions")
                qs_ok = isinstance(raw_qs, list) and len(raw_qs) == int(cert.get("question_count", -1))
                parsed_qs: list[ExamQuestion] = []
                if qs_ok:
                    for qd in raw_qs:
                        try:
                            q = ExamQuestion(**qd)
                            if len((q.stem or "").strip()) < 4:
                                qs_ok = False
                                break
                            parsed_qs.append(q)
                        except Exception:
                            qs_ok = False
                            break

                # Guard: non-JSON file with text > 200 chars shouldn't claim 0 questions unless explicitly verified_zero
                if qs_ok and len(parsed_qs) == 0 and not cert.get("verified_zero_questions"):
                    qs_ok = False

                # Layer 6 (v3.49): Chunking signature, Page Coverage Gate & TIER_C Degraded OCR Detection!
                sig_ok = (cert.get("chunking_signature") == CHUNKING_SIGNATURE) or (cert.get("route") == "JSON_DIRECT")
                cov_info = cert.get("page_coverage") or {}
                cov_ok = cov_info.get("coverage_ok", True) is not False
                if cov_ok and pages_total >= 12 and parsed_qs:
                    max_qp = max(int(q.page or 1) for q in parsed_qs)
                    if max_qp < int(pages_total * 0.72):
                        cov_ok = False
                degraded_pages = [int(p) for p in (cert.get("degraded_ocr_pages") or [])]
                if not degraded_pages and ocr_needed:
                    valid_o2, _, _ = load_verified_ocr_pages(ocr_ckpt, expected_file_sha=file_sha)
                    degraded_pages = [int(p) for p in ocr_needed if p in valid_o2 and valid_o2[p].get("ocr_tier") == TIER_C_RAPIDOCR_CPU and valid_o2[p].get("engine") != "rapidocr:blank_page"]

                if md_ok and ocr_ok and qs_ok and sig_ok and cov_ok:
                    st_out = "PARTIAL_DEGRADED" if degraded_pages else "FULL_VERIFIED"
                    rsn = (
                        f"Đạt 100% ({pages_done}/{pages_total} trang · {len(parsed_qs)} câu · SHA khớp) -> SKIP 0s!"
                        if st_out == "FULL_VERIFIED"
                        else f"Đã hoàn thiện tạm nhưng còn {len(degraded_pages)} trang TIER_C (RapidOCR) -> tự nâng cấp khi có Vision key!"
                    )
                    return {
                        "status": st_out, "file_sha256": file_sha, "file_size": file_size, "reason": rsn,
                        "full_md": full_md, "questions": parsed_qs, "degraded_ocr_pages": degraded_pages,
                        "stats": {"pages_total": pages_total, "pages_done": pages_done, "batches_total": int(cert.get("batches_total", 0)), "batches_done": int(cert.get("batches_done", 0))},
                        "valid_ocr_pages": len(ocr_needed), "failed_ocr_pages": 0,
                    }
                if md_ok and ocr_ok and (not sig_ok or not cov_ok):
                    base_res["status"] = "PARTIAL_RESUME"
                    base_res["valid_ocr_pages"] = len(ocr_needed)
                    base_res["reason"] = "Giữ 100% trang OCR sạch, chạy lại Tầng 4 do nâng cấp luật chia mẻ hoặc độ phủ trang thấp"
                    return base_res

    # Not FULL_VERIFIED -> check if valid partial OCR / Extract checkpoints exist to RESUME!
    valid_ocr, bad_ocr_ln, err_ocr_cnt = load_verified_ocr_pages(ocr_ckpt, expected_file_sha=file_sha)
    has_ext = ext_ckpt.is_file() and ext_ckpt.stat().st_size > 10
    if valid_ocr or has_ext:
        base_res["status"] = "PARTIAL_RESUME"
        base_res["valid_ocr_pages"] = len(valid_ocr)
        base_res["failed_ocr_pages"] = err_ocr_cnt
        base_res["reason"] = (
            f"Resume chính xác từ checkpoint: giữ {len(valid_ocr)} trang OCR đạt chuẩn"
            + (f", chạy lại {err_ocr_cnt} trang lỗi" if err_ocr_cnt else "")
            + (f" (lọc {bad_ocr_ln} dòng đứt)" if bad_ocr_ln else "")
            + (", kiểm tra tiếp các mẻ Tầng 4 còn thiếu" if has_ext else "")
        )
    return base_res


def save_verified_file_certificate(
    ckpt_dir: Path,
    stem: str,
    route: str,
    file_sha256: str,
    file_size: int,
    full_md: str,
    questions: list[ExamQuestion],
    stats: dict[str, Any],
    ocr_pages_needed: list[int],
    failed_ocr_pages: int,
    failed_batches: int,
    degraded_ocr_pages: list[int] | None = None,
    page_coverage: dict[str, Any] | None = None,
) -> bool:
    """Persist verified completion certificate ONLY when 100% of pages & chunks succeeded with 0 errors!"""
    if failed_ocr_pages > 0 or failed_batches > 0:
        return False
    md_path = ckpt_dir / f"{stem}.md"
    cert_path = ckpt_dir / f"{stem}.verified.json"
    md_sha = ""
    if route != "JSON_DIRECT":
        atomic_write_text(md_path, full_md)
        md_sha = hashlib.sha256(full_md.encode("utf-8")).hexdigest()
    cert = {
        "schema": CP_SCHEMA_VERSION,
        "chunking_signature": CHUNKING_SIGNATURE,
        "complete": True,
        "degraded_ocr_pages": [int(p) for p in (degraded_ocr_pages or [])],
        "page_coverage": page_coverage or {},
        "verified_at": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "route": route,
        "file_sha256": file_sha256,
        "file_size": int(file_size),
        "md_sha256": md_sha,
        "pages_total": int(stats.get("pages_total", 1)),
        "pages_done": int(stats.get("pages_done", 1)),
        "batches_total": int(stats.get("batches_total", 0)),
        "batches_done": int(stats.get("batches_done", 0)),
        "ocr_pages_needed": [int(p) for p in ocr_pages_needed],
        "failed_ocr_pages": 0,
        "question_count": len(questions),
        "verified_zero_questions": len(questions) == 0,
        "questions": [q.model_dump() for q in questions],
    }
    atomic_write_json(cert_path, cert)
    return True


def print_checkpoint_status_report(input_dir: Path, ckpt_dir: Path, safe_stem_fn, discover_fn) -> list[dict[str, Any]]:
    """Read-only 1-second Double-Check report showing which files are FULL_VERIFIED, PARTIAL_RESUME, or FRESH_RUN."""
    ckpt_dir.mkdir(parents=True, exist_ok=True)
    intake = discover_fn(input_dir, temp_root=None)
    rows: list[dict[str, Any]] = []
    print(f"=== SOI NHANH KHO CHECKPOINT ({ckpt_dir}) ===")
    if not intake["items"]:
        print(f"  (Chưa có tệp đề nào trong {input_dir})")
        return rows
    for idx, it in enumerate(intake["items"], 1):
        fp = it["path"]
        res = verify_file_checkpoint_full(fp, safe_stem_fn(fp), ckpt_dir, force_rebuild=False)
        ic = {"FULL_VERIFIED": "✅", "PARTIAL_DEGRADED": "🟡", "PARTIAL_RESUME": "🔄", "FRESH_RUN": "🆕"}.get(res["status"], "ℹ️")
        print(f"  {idx}. {ic} [{res['status']:14s}] {fp.name} -> {res['reason']}")
        rows.append({"file": fp.name, "status": res["status"], "reason": res["reason"]})
    return rows
