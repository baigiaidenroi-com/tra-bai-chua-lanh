#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Stage 7 (GĐ3): Pure-Stdlib Closed-Loop Zero-DOM-Text Sync -> GAS Drive & Web Admin (v3.57)."""
from __future__ import annotations
import argparse
import base64
import datetime
import json
import sys
import urllib.error
import urllib.request
import uuid
from pathlib import Path
from typing import Any

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

for _sp in (str(Path(__file__).resolve().parents[1]), str(Path(__file__).resolve().parents[2])):
    if _sp not in sys.path:
        sys.path.insert(0, _sp)

BASE_DIR = Path(__file__).resolve().parents[1]
S16_ROOT = BASE_DIR.parent
OUTPUT_DIR = BASE_DIR / "output"
LATEST_JOB_FILE = OUTPUT_DIR / "latest_ingest_job.json"
MANIFEST_TS10_PATH = S16_ROOT / "data" / "ts10" / "MANIFEST_TS10.json"
BUILD_CONFIG_PATH = S16_ROOT / "build-config.json"


def _make_request_id(prefix: str = "RQ_OCR") -> str:
    """Generate S16 Audit-Protocol-2 compliant requestId matching ^[A-Za-z0-9_.:-]{8,160}$."""
    return f"{prefix}_{datetime.datetime.now().strftime('%Y%m%d%H%M%S')}_{uuid.uuid4().hex[:10]}"


def build_zero_dom_job_manifest(
    job_id: str,
    source_name: str,
    mode: str,
    status: str = "DONE",
    phase: int = 4,
    step: str = "Hoàn tất cầu nối TS10 & Word",
    pct: int = 100,
    batches_done: int = 0,
    batches_total: int = 0,
    pages_done: int = 0,
    pages_total: int = 0,
    eta_sec: int = 0,
    files_count: int = 0,
    unique_questions: int = 0,
    underline_count: int = 0,
    ts10_ready: int = 0,
    ts10_review: int = 0,
    audit_5gates: dict[str, Any] | None = None,
    citation_stats: dict[str, Any] | None = None,
    quality_stats: dict[str, Any] | None = None,
    split_docx: dict[str, Any] | None = None,
    failed_count: int = 0,
    error_summary: str = "",
) -> dict[str, Any]:
    """Build lightweight Zero-DOM-Text job manifest (strictly telemetry, ZERO raw OCR text)."""
    aud = audit_5gates or {}
    cst = citation_stats or {}
    qst = quality_stats or {}
    spx = split_docx or {}
    return {
        "jobId": str(job_id)[:64],
        "sourceName": str(source_name)[:120],
        "mode": str(mode)[:64],
        "status": str(status).upper(),
        "phase": max(1, min(4, int(phase))),
        "step": str(step)[:100],
        "pct": max(0, min(100, int(pct))),
        "batchesDone": max(0, int(batches_done)),
        "batchesTotal": max(0, int(batches_total)),
        "pagesDone": max(0, int(pages_done)),
        "pagesTotal": max(0, int(pages_total)),
        "etaSec": max(0, int(eta_sec)),
        "filesCount": max(0, int(files_count)),
        "uniqueQuestions": max(0, int(unique_questions)),
        "underlineCount": max(0, int(underline_count)),
        "ts10Ready": max(0, int(ts10_ready)),
        "ts10Review": max(0, int(ts10_review)),
        "audit5Gates": {
            "passed": int(aud.get("passed", 0)),
            "failed": int(aud.get("failed", 0)),
            "passRatePct": int(round(float(aud.get("pass_rate_pct", aud.get("passRatePct", 0))))),
        },
        "citationStats": {
            "officialCited": max(0, int(cst.get("official_cited", cst.get("officialCited", 0)))),
            "unofficialBlank": max(0, int(cst.get("unofficial_blank", cst.get("unofficialBlank", 0)))),
            "listeningFlagged": max(0, int(cst.get("listening_flagged", cst.get("listeningFlagged", 0)))),
            "occludedFlagged": max(0, int(cst.get("occluded_flagged", cst.get("occludedFlagged", 0)))),
        },
        "qualityStats": {
            "edFixed": max(0, int(qst.get("ed_s_fixed", qst.get("edFixed", 0)))),
            "stressFixed": max(0, int(qst.get("lexicon_stress_fixed", qst.get("stressFixed", 0)))),
            "vowelFixed": max(0, int(qst.get("lexicon_vowel_fixed", qst.get("vowelFixed", 0)))),
            "crosscheckFixed": max(0, int(qst.get("crosscheck_fixed", qst.get("crosscheckFixed", 0)))),
        },
        "splitDocx": {
            "byTopic": max(0, int(spx.get("by_topic_count", spx.get("byTopic", 0)))),
            "bySource": max(0, int(spx.get("by_source_count", spx.get("bySource", 0)))),
        },
        "failedCount": max(0, int(failed_count)),
        "errorSummary": str(error_summary or "")[:360],
        "updatedAtLocal": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
    }


def save_local_job_manifest(manifest: dict[str, Any], out_path: Path = LATEST_JOB_FILE) -> Path:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return out_path


def resolve_gas_api_url(use_live: bool = False, override_url: str = "", config_path: Path = BUILD_CONFIG_PATH) -> str:
    if override_url and override_url.strip().startswith("http"):
        return override_url.strip()
    if not config_path.is_file():
        return ""
    try:
        cfg = json.loads(config_path.read_text(encoding="utf-8-sig"))
        key = "live_api_url" if use_live else "sandbox_api_url"
        return str(cfg.get(key) or "").strip()
    except Exception:
        return ""


def _post_json(url: str, payload: dict[str, Any], timeout_sec: int = 25) -> dict[str, Any]:
    data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        headers={"Content-Type": "text/plain;charset=utf-8", "Accept": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
        raw = resp.read().decode("utf-8", errors="replace").strip()
        if not raw:
            return {}
        try:
            return json.loads(raw)
        except json.JSONDecodeError as exc:
            snippet = raw[:120].replace("\n", " ")
            raise RuntimeError(f"GAS trả về dữ liệu không phải JSON (kiểm tra quyền Web App /exec): {snippet}") from exc


def acquire_admin_token(api_url: str, grade: str = "SANDBOX", password: str = "", timeout_sec: int = 20) -> str:
    """Acquire S16 Audit-Protocol-2 adminToken via POST verifyAdminLogin (T11 passwordless compatible)."""
    res = _post_json(
        api_url,
        {
            "mode": "verifyAdminLogin",
            "grade": grade,
            "studentId": "T11",
            "password": password,
            "requestId": _make_request_id("RQ_ADM"),
            "auditProtocol": 2,
        },
        timeout_sec=timeout_sec,
    )
    if res.get("status") == "ok" and (res.get("adminToken") or res.get("token")):
        return str(res.get("adminToken") or res.get("token"))
    raise RuntimeError(f"Không lấy được adminToken GAS: {res.get('message') or res}")


def push_job_to_gas(
    job_manifest: dict[str, Any],
    api_url: str,
    grade: str = "SANDBOX",
    admin_token: str = "",
    timeout_sec: int = 25,
) -> dict[str, Any]:
    token = admin_token or acquire_admin_token(api_url, grade=grade, timeout_sec=timeout_sec)
    return _post_json(
        api_url,
        {
            "mode": "ts10Action",
            "cmd": "pushIngestJob",
            "grade": grade,
            "studentId": "T11",
            "adminToken": token,
            "requestId": _make_request_id("RQ_JOB"),
            "auditProtocol": 2,
            "jobId": job_manifest.get("jobId", ""),
            "job": job_manifest,
        },
        timeout_sec=timeout_sec,
    )


def push_ts10_manifest_to_gas(
    api_url: str,
    manifest_path: Path = MANIFEST_TS10_PATH,
    grade: str = "SANDBOX",
    admin_token: str = "",
    source: str = "LOCAL_OCR_STUDIO_v3.57",
    timeout_sec: int = 25,
) -> dict[str, Any]:
    if not manifest_path.is_file():
        return {"status": "error", "message": f"Không tìm thấy {manifest_path}"}
    mf = json.loads(manifest_path.read_text(encoding="utf-8"))
    token = admin_token or acquire_admin_token(api_url, grade=grade, timeout_sec=timeout_sec)
    return _post_json(
        api_url,
        {
            "mode": "ts10Action",
            "cmd": "syncTs10Manifest",
            "grade": grade,
            "studentId": "T11",
            "adminToken": token,
            "requestId": _make_request_id("RQ_MNF"),
            "auditProtocol": 2,
            "source": source,
            "manifest": mf,
        },
        timeout_sec=timeout_sec,
    )




def upload_perfect_artifacts_to_drive(
    job_id: str, api_url: str, grade: str = "SANDBOX", admin_token: str = "",
    output_dir: Path = OUTPUT_DIR, max_files: int = 24, max_raw_bytes: int = 950_000,
) -> dict[str, Any]:
    """Auto-upload finished perfect .docx (master + per-source + per-topic) & clean .md files to Drive S16_INGEST_JOBS/<jobId>/HOAN_THIEN/."""
    cands: list[tuple[str, Path]] = []
    master_dx = output_dir / "de_on_thi_tiet_kiem_muc.docx"
    if master_dx.is_file(): cands.append(("WORD_TONG", master_dx))
    for sub, kind in (("theo_nguon_de", "WORD_NGUON"), ("theo_chuyen_de", "WORD_CD"), ("markdown", "OCR_MD")):
        d = output_dir / sub
        if d.is_dir():
            for fp in sorted(d.iterdir()):
                if fp.is_file() and fp.suffix.lower() in (".docx", ".md", ".pdf"):
                    cands.append((kind, fp))
    uploaded, skipped, dir_url = [], [], ""
    token = admin_token or acquire_admin_token(api_url, grade=grade, timeout_sec=18)
    for kind, fp in cands[:max_files]:
        try:
            raw = fp.read_bytes()
            if len(raw) < 100 or len(raw) > max_raw_bytes: skipped.append(fp.name); continue
            r = _post_json(api_url, {"mode": "ts10Action", "cmd": "pushOcrArtifact", "grade": grade, "studentId": "T11", "adminToken": token, "requestId": _make_request_id("RQ_ART"), "auditProtocol": 2, "jobId": job_id, "fileName": fp.name, "kind": kind, "contentB64": base64.b64encode(raw).decode("ascii")}, timeout_sec=28)
            if isinstance(r, dict) and r.get("status") == "ok":
                dir_url = r.get("artifactsDriveUrl") or dir_url
                uploaded.append({"name": fp.name, "kind": kind, "url": r.get("fileUrl", ""), "sizeKb": r.get("sizeKb", 0)})
            else: skipped.append(fp.name)
        except Exception: skipped.append(fp.name)
    return {"uploaded": len(uploaded), "skipped": len(skipped), "artifactsDriveUrl": dir_url, "files": uploaded}


def sync_all_to_s16_drive(
    job_manifest: dict[str, Any] | None = None,
    use_live: bool = False,
    override_url: str = "",
    manifest_path: Path = MANIFEST_TS10_PATH,
    job_file: Path = LATEST_JOB_FILE,
) -> dict[str, Any]:
    """One-call closed-loop sync: pushes latest OCR job + MANIFEST_TS10.json to GAS Drive."""
    grade = "9" if use_live else "SANDBOX"
    api_url = resolve_gas_api_url(use_live=use_live, override_url=override_url)
    if not api_url:
        return {"status": "skipped", "message": "Chưa cấu hình URL GAS trong build-config.json."}

    if job_manifest is None and job_file.is_file():
        try:
            job_manifest = json.loads(job_file.read_text(encoding="utf-8"))
        except Exception:
            job_manifest = None

    out: dict[str, Any] = {"status": "ok", "grade": grade, "api_url": api_url, "job_sync": None, "manifest_sync": None}
    try:
        token = acquire_admin_token(api_url, grade=grade)
        errs: list[str] = []
        if job_manifest:
            jr = push_job_to_gas(job_manifest, api_url, grade=grade, admin_token=token)
            out["job_sync"] = jr
            if jr.get("status") != "ok":
                errs.append(f"pushIngestJob: {jr.get('message') or jr}")
        if manifest_path.is_file():
            mr = push_ts10_manifest_to_gas(
                api_url, manifest_path=manifest_path, grade=grade, admin_token=token
            )
            out["manifest_sync"] = mr
            if mr.get("status") != "ok":
                errs.append(f"syncTs10Manifest: {mr.get('message') or mr}")
        if job_manifest and job_manifest.get("jobId"):
            ar = upload_perfect_artifacts_to_drive(str(job_manifest["jobId"]), api_url, grade=grade, admin_token=token, output_dir=OUTPUT_DIR)
            out["artifacts_sync"] = ar
            if ar.get("artifactsDriveUrl"):
                print(f"[DRIVE HOÀN THIỆN] Đã tải {ar.get('uploaded', 0)} file hoàn thiện (.docx/.md) lên Drive: {ar['artifactsDriveUrl']}", flush=True)
        if errs:
            out["status"] = "error"
            out["message"] = " | ".join(errs)
    except Exception as exc:
        out["status"] = "offline_or_error"
        out["message"] = str(exc)
    return out


def _cli() -> int:
    ap = argparse.ArgumentParser(description="S16 Pure-Stdlib Drive & Manifest Sync CLI (v3.57)")
    ap.add_argument("--sync-only", action="store_true", help="Đồng bộ latest_ingest_job.json & MANIFEST_TS10.json lên GAS Drive")
    ap.add_argument("--live", action="store_true", help="Dùng live_api_url thay vì sandbox_api_url")
    ap.add_argument("--url", type=str, default="", help="Ghi đè URL GAS /exec")
    args = ap.parse_args()
    res = sync_all_to_s16_drive(use_live=args.live, override_url=args.url)
    print(json.dumps(res, ensure_ascii=False, indent=2))
    return 0 if res.get("status") in ("ok", "skipped") else 1


if __name__ == "__main__":
    sys.exit(_cli())
