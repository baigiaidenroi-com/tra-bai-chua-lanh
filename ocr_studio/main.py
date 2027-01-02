#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Entry point for S16 Hybrid 5-Stage OCR -> ExamBank Studio (v3.65)."""
from __future__ import annotations
import argparse
import datetime
import hashlib
import json
import re
import sys
import time
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

from config import (
    ADAPTIVE_DPI_CLEAR, ADAPTIVE_DPI_PHONETIC, BENCHMARK_SAMPLES_DIR, CHECKPOINT_DIR, CHUNKING_SIGNATURE,
    EXTRACT_CHUNK_CHARS, EXTRACT_OVERLAP_LINES, GEMINI_MODELS, INPUT_DIR, MAX_PAGES_PER_BATCH,
    MAX_SURGICAL_REPAIR_PASSES, MIN_TEXT_CHARS_PER_PAGE, OUTPUT_DIR, PAGES_PER_BATCH, PARALLEL_API_WORKERS,
    PDF_RENDER_DPI, QUALITY_REOCR_THRESHOLD, SUPPORTED_DOC_EXTS, SURGICAL_MICRO_BATCH_SIZE,
    TS10_INBOX_DIR, ensure_keys_file, load_all_key_pools,
)
from modules.stage1_gatekeeper import triage_input_file
from modules.stage1_smart_intake import discover_and_classify_inputs, load_direct_json_questions
from modules.checkpoint_verifier import compute_extract_md_sha, print_checkpoint_status_report, is_valid_extract_chunk_record, is_valid_ocr_page_record, load_raw_extract_chunks, migrate_legacy_checkpoints, save_verified_file_certificate, verify_file_checkpoint_full
from modules.drive_cp_sync import DriveCpSyncManager, mark_local_dirty_unsynced
from modules.flight_logger import OcrFlightLogger
from modules.graceful_stop import GracefulStopController
from modules.stage4_academic_crosscheck import post_process_exam_bank
from modules.stage4_parallel_engine import check_page_coverage, extract_sections_parallel, link_full_book_answer_keys
from modules.stage4_quality_guard import chunk_markdown_by_questions, clean_exam_markdown_for_extract
from modules.stage4_source_citation import analyze_markdown_sections, format_official_citation, link_batch_citations_and_apply, split_markdown_by_exam_sections
from modules.stage2_preprocess import analyze_image_quality, clean_scan_image, plan_pdf_batches, render_pdf_batch
from modules.key_hub_store import flush_vault_usage
from modules.stage3_ocr_hybrid import KeyRotator, TIER_C_RAPIDOCR_CPU, classify_ocr_tier, ocr_pages_hybrid
from modules.stage4_audit_repair import audit_questions_5gates, export_web_ai_repair_prompts, surgical_repair_questions
from modules.stage4_exambank_extract import (
    ExamQuestion, apply_trailing_answer_key, build_topic_report, chunk_markdown_with_overlap,
    _build_question, export_ts10_bridge, extract_questions_gemini, extract_questions_offline_regex,
)
from modules.stage5_export_docx import export_exambank_to_docx, export_split_docx_bundles
from modules.stage6_benchmark import run_benchmark_suite
from modules.stage7_s16_sync import build_zero_dom_job_manifest, save_local_job_manifest, sync_all_to_s16_drive

if hasattr(sys.stdout, "reconfigure"):
    try: sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception: pass

PAGE_MARKER_RX = re.compile(r"<!--\s*PAGE\s+(\d+)\s*-->")

def _safe_stem(path: Path) -> str:
    base = "".join(ch if ch.isalnum() or ch in ("-", "_") else "_" for ch in path.stem)[:48]
    ext = path.suffix.lower().lstrip(".") or "doc"
    tag = hashlib.sha1(path.name.encode("utf-8", errors="ignore")).hexdigest()[:6]
    return f"{base}_{ext}_{tag}"

def _list_input_files(input_dir: Path) -> list[Path]:
    input_dir.mkdir(parents=True, exist_ok=True)
    return sorted(
        p for p in input_dir.iterdir()
        if p.is_file() and not p.name.startswith("_") and p.suffix.lower() in SUPPORTED_DOC_EXTS
    )

def _chunk_page_hint(chunk_text: str, fallback: int) -> int:
    m = PAGE_MARKER_RX.search(chunk_text or "")
    return int(m.group(1)) if m else fallback

def inspect_workspace(input_dir: Path = INPUT_DIR) -> list[Path]:
    ensure_keys_file(); OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    pools = load_all_key_pools(); files = _list_input_files(input_dir)
    import importlib.util as _iu
    rapid_lbl = "Sẵn sàng (rapidocr_onnxruntime)" if _iu.find_spec("rapidocr_onnxruntime") else ("Sẵn sàng (rapidocr v2/v3)" if _iu.find_spec("rapidocr") else "Chưa có")
    print(f"[S16 OCR STUDIO v3.65] Gemini: {len(pools['gemini_keys'])} | Groq: {len(pools['groq_keys'])} | RapidOCR Offline: {rapid_lbl} | Tệp trong {input_dir.name}/: {len(files)}")
    for fp in files:
        info = triage_input_file(fp, min_chars=MIN_TEXT_CHARS_PER_PAGE)
        pages = info["pages"]
        scan_cnt = sum(1 for p in pages if p["needs_ocr"])
        u_cnt = sum(int(p.get("underline_hits", 0)) for p in pages)
        col_cnt = sum(1 for p in pages if p.get("two_column"))
        extra = f" | 2-cột={col_cnt}" if col_cnt else ""
        if info["file_type"] == "image":
            q = analyze_image_quality(fp.read_bytes())
            extra = f" | profile={q['profile']} skew={q['skew_deg']}°"
        print(f"  - {info['file_type'].upper():5s} | {fp.name}: {len(pages)} trang ({scan_cnt} cần OCR / {len(pages) - scan_cnt} text gốc | <u>={u_cnt}{extra})")
    return files

def _process_single_file(
    fp: Path, rotator: KeyRotator, offline_only: bool = False, no_extract_ai: bool = False,
    batch_size: int = PAGES_PER_BATCH, groq_text_rotator: KeyRotator | None = None,
    groq_vision_rotator: KeyRotator | None = None, route: str = "", force_rebuild: bool = False,
    stop_ctrl=None, cp_sync=None,
) -> tuple[str, list[ExamQuestion], dict]:
    stem = _safe_stem(fp)
    if cp_sync is not None and not force_rebuild:
        from modules.checkpoint_verifier import compute_file_fingerprint as _cfp
        _fsha0, _ = _cfp(fp); cp_sync.register_file(stem, fp.name, _fsha0)
        pr_m = cp_sync.pull_file_before_verify(stem, _fsha0)
        if pr_m.get("pulled", 0) > 0: print(f"  [DRIVE CP MERGE] Tải {pr_m['pulled']} lát từ Drive (+{pr_m.get('merged_ocr',0)} trang OCR, +{pr_m.get('merged_ext',0)} mẻ T4)", flush=True)
    cp_chk = verify_file_checkpoint_full(fp, stem, CHECKPOINT_DIR, force_rebuild=force_rebuild)
    file_sha, file_size = cp_chk["file_sha256"], cp_chk["file_size"]
    has_live_vis = (not offline_only) and (rotator.has_live_keys() or (groq_vision_rotator is not None and groq_vision_rotator.has_live_keys()))
    cp_icon = {"FULL_VERIFIED": "✅", "PARTIAL_DEGRADED": "🟡", "PARTIAL_RESUME": "🔄", "FRESH_RUN": "🆕"}.get(cp_chk["status"], "ℹ️")
    print(f"  [CP DOUBLE-CHECK] {cp_icon} {cp_chk['status']} — {cp_chk['reason']}", flush=True)
    if cp_chk["status"] == "FULL_VERIFIED" or (cp_chk["status"] == "PARTIAL_DEGRADED" and not has_live_vis):
        st_v = dict(cp_chk["stats"]); st_v["cp_status"] = cp_chk["status"]; st_v["degraded_ocr_pages"] = len(cp_chk.get("degraded_ocr_pages") or [])
        return cp_chk["full_md"], cp_chk["questions"], st_v
    want_upgrade_tier = (cp_chk["status"] == "PARTIAL_DEGRADED" and has_live_vis)

    if route == "JSON_DIRECT" or fp.suffix.lower() == ".json":
        d_qs = load_direct_json_questions(fp, _build_question)
        print(f"  [Tầng 1 JSON] {fp.name}: nạp trực tiếp {len(d_qs)} câu (0 token AI)", flush=True)
        st_j = {"pages_total": 1, "pages_done": 1, "batches_total": 0, "batches_done": 0, "cp_status": cp_chk["status"]}
        save_verified_file_certificate(CHECKPOINT_DIR, stem, "JSON_DIRECT", file_sha, file_size, "", d_qs, st_j, [], 0, 0)
        return "", d_qs, st_j
    if route == "TEXT_MARKDOWN" or fp.suffix.lower() in (".txt", ".md"):
        raw_t = fp.read_text(encoding="utf-8-sig", errors="replace")
        pages, ftype = [{"page": 1, "needs_ocr": False, "raw_text": raw_t, "underline_hits": raw_t.count("<u>")}], "text"
    else:
        info = triage_input_file(fp, min_chars=MIN_TEXT_CHARS_PER_PAGE)
        pages, ftype = info["pages"], info["file_type"]
    ocr_ckpt = CHECKPOINT_DIR / f"{stem}.ocr.jsonl"
    md_parts, ocr_pages_needed, degraded_pages = [], [], []
    failed_ocr_pages = failed_batches = 0
    stats = {"pages_total": len(pages), "pages_done": 0, "batches_total": 0, "batches_done": 0, "cp_status": cp_chk["status"]}

    if ftype in ("docx", "text"):
        raw_md = pages[0]["raw_text"]; md_parts.append((1, raw_md)); stats["pages_done"] = 1
        print(f"  [Tầng 1 DOCX] {fp.name}: {len(raw_md)} ký tự | giữ {pages[0]['underline_hits']} thẻ <u>", flush=True)
    elif ftype == "image":
        raw_b = fp.read_bytes(); q_info = analyze_image_quality(raw_b)
        cleaned = clean_scan_image(raw_b, keep_color=not offline_only)
        stats["batches_total"] = 1; ocr_pages_needed = [1]
        res = ocr_pages_hybrid([(1, cleaned)], ocr_ckpt, rotator=rotator, offline_only=offline_only, reocr_threshold=QUALITY_REOCR_THRESHOLD, groq_vision_rotator=groq_vision_rotator, file_sha256=file_sha, max_workers=1, upgrade_degraded=want_upgrade_tier, stop_ctrl=stop_ctrl)
        rec = res.get(1, {}); md_parts.append((1, rec.get("markdown", "")))
        if not is_valid_ocr_page_record(rec): failed_ocr_pages += 1
        elif classify_ocr_tier(rec.get("engine", "")) == TIER_C_RAPIDOCR_CPU and rec.get("engine") != "rapidocr:blank_page": degraded_pages.append(1)
        stats["batches_done"] = 1; stats["pages_done"] = 1
        print(f"  [Tầng 2-3 IMG] {fp.name}: profile={q_info['profile']} | engine={rec.get('engine', '?')} | tier={rec.get('ocr_tier','?')} | docqual={rec.get('quality_score', 0)}", flush=True)
    elif ftype == "pdf":
        digital_map = {p["page"]: p["raw_text"] for p in pages if not p["needs_ocr"]}
        two_col_set = {p["page"] for p in pages if p.get("two_column")}
        hi_dpi_set = {int(p["page"]) for p in pages if "phonetic_underline_vision" in (p.get("reasons") or []) or "broken_font" in (p.get("reasons") or [])}
        ocr_pages_needed = [int(p["page"]) for p in pages if p["needs_ocr"]]
        batches = plan_pdf_batches(pages, batch_size=batch_size, max_batch_size=MAX_PAGES_PER_BATCH)
        stats["batches_total"] = len(batches); ocr_map: dict[int, dict] = {}
        print(f"  [Tầng 1-3 PDF] {fp.name}: {len(pages)} trang | {len(digital_map)} text sạch (2-cột={len(two_col_set)}) | {len(batches)} mẻ OCR (Adaptive 200/300 DPI · Song song ×{PARALLEL_API_WORKERS})", flush=True)
        for b_idx, batch_pages in enumerate(batches, 1):
            if stop_ctrl is not None and stop_ctrl.is_stopping(): break
            if stop_ctrl is not None: stop_ctrl.update_position(stage="OCR_VISION", page=batch_pages[0], chunk=b_idx)
            print(f"    -> Mẻ {b_idx}/{len(batches)}: trang {batch_pages[0]}..{batch_pages[-1]} (checkpoint JSONL)", flush=True)
            try:
                rendered = render_pdf_batch(fp, batch_pages, dpi=ADAPTIVE_DPI_CLEAR, enhance=True, keep_color=not offline_only, high_dpi_pages=hi_dpi_set, high_dpi=ADAPTIVE_DPI_PHONETIC)
                ocr_map.update(ocr_pages_hybrid(rendered, ocr_ckpt, rotator=rotator, offline_only=offline_only, two_col_pages=two_col_set, reocr_threshold=QUALITY_REOCR_THRESHOLD, groq_vision_rotator=groq_vision_rotator, file_sha256=file_sha, max_workers=PARALLEL_API_WORKERS, upgrade_degraded=want_upgrade_tier, stop_ctrl=stop_ctrl, on_page_done=(lambda pno: (stop_ctrl.update_position(stage="OCR_VISION", page=pno) if stop_ctrl else None, cp_sync.notify_ocr_progress(stem, 1) if cp_sync else None))))
                stats["batches_done"] += 1
            except Exception as b_exc:
                failed_batches += 1
                print(f"    [CẢNH BÁO MẺ {b_idx}] Bỏ qua mẻ lỗi để giữ nguyên trang text sạch: {str(b_exc)[:120]}", flush=True)
        for pno_n in ocr_pages_needed:
            rec_n = ocr_map.get(pno_n)
            if not is_valid_ocr_page_record(rec_n): failed_ocr_pages += 1
            elif classify_ocr_tier(rec_n.get("engine", "")) == TIER_C_RAPIDOCR_CPU and rec_n.get("engine") != "rapidocr:blank_page": degraded_pages.append(pno_n)
        for p in sorted(pages, key=lambda x: int(x["page"])):
            pno = int(p["page"])
            txt = digital_map.get(pno) if pno in digital_map else ocr_map.get(pno, {}).get("markdown", "")
            md_parts.append((pno, txt or ""))
        stats["pages_done"] = len(pages)

    if stop_ctrl is not None and stop_ctrl.is_stopping():
        stats["cp_stopped_early"] = True; return "", [], stats
    full_md = "\n\n".join(f"<!-- PAGE {pno} -->\n{txt}" for pno, txt in md_parts if txt.strip())
    md_out = OUTPUT_DIR / "markdown" / f"{stem}.md"; md_out.parent.mkdir(parents=True, exist_ok=True); md_out.write_text(full_md, encoding="utf-8")

    clean_md = clean_exam_markdown_for_extract(full_md)
    md_sha = compute_extract_md_sha(clean_md, file_sha, salt=f"V340_QGUARD::{CHUNKING_SIGNATURE}")
    ext_ckpt = CHECKPOINT_DIR / f"{stem}.extract.jsonl"
    raw_chunks, _ = load_raw_extract_chunks(ext_ckpt, md_sha)

    exam_secs = split_markdown_by_exam_sections(clean_md) or [{"meta": None, "start_page": 1, "markdown": clean_md}]
    sec_chunk_pairs = [(s, chunk_markdown_by_questions(s["markdown"], max_questions=12, max_chars=3600) or chunk_markdown_with_overlap(s["markdown"], max_chars=3600, overlap_lines=8)) for s in exam_secs]
    file_qs, resumed_chunks, tot_chunks = extract_sections_parallel(
        fp, sec_chunk_pairs, raw_chunks, md_sha, ext_ckpt,
        rotator=rotator, groq_rotator=groq_text_rotator, offline_only=offline_only,
        no_extract_ai=no_extract_ai, max_workers=PARALLEL_API_WORKERS, chunk_page_hint_fn=_chunk_page_hint,
        stop_ctrl=stop_ctrl, on_chunk_done=(lambda cid, pg: (stop_ctrl.update_position(stage="EXTRACT_T4", page=pg, chunk=cid) if stop_ctrl else None, cp_sync.notify_extract_progress(stem, 1) if cp_sync else None)),
    )
    linked_ans = link_full_book_answer_keys(full_md, file_qs)
    if linked_ans: print(f"  [Answer-Key Linker] Đã ghép thêm {linked_ans} đáp án từ bảng ĐÁP ÁN cuối bài/sách.", flush=True)
    if resumed_chunks: print(f"  [CP RESUME] Đã nạp lại {resumed_chunks}/{tot_chunks} mẻ Tầng 4 đạt chuẩn (0 tốn API).", flush=True)
    cov = check_page_coverage(stats["pages_total"], file_qs, full_md)
    if not cov["coverage_ok"]: print(f"  [PAGE COVERAGE WARN] {fp.name}: {cov['warning']}", flush=True)
    if stop_ctrl is not None and stop_ctrl.is_stopping():
        stats["cp_stopped_early"] = True; return full_md, file_qs, stats
    cert_saved = save_verified_file_certificate(CHECKPOINT_DIR, stem, route or ftype.upper(), file_sha, file_size, full_md, file_qs, stats, ocr_pages_needed, failed_ocr_pages, failed_batches, degraded_ocr_pages=degraded_pages, page_coverage=cov)
    stats.update({"cp_verified_saved": cert_saved, "failed_ocr_pages": failed_ocr_pages, "degraded_ocr_pages": len(degraded_pages), "page_coverage": cov})
    if not cert_saved: print(f"  [CP CHƯA CHỐT FULL] Còn {failed_ocr_pages} trang OCR lỗi / {failed_batches} mẻ lỗi -> giữ nguyên các trang sạch để lượt sau tự RESUME!", flush=True)
    return full_md, file_qs, stats

def run_full_pipeline(input_dir: Path = INPUT_DIR, offline_only: bool = False, no_extract_ai: bool = False, export_docx: bool = True, sync_ts10: bool = True, sync_gas: bool = False, use_live_gas: bool = False, batch_size: int = PAGES_PER_BATCH, auto_open_log_folder: bool = False, force_rebuild: bool = False, only_files: list[str] | None = None) -> dict:
    ensure_keys_file(); OUTPUT_DIR.mkdir(parents=True, exist_ok=True); CHECKPOINT_DIR.mkdir(parents=True, exist_ok=True)
    migrated_cp = migrate_legacy_checkpoints(OUTPUT_DIR / 'checkpoints', CHECKPOINT_DIR)
    if migrated_cp: print(f'[CP VAULT] Đã cứu {migrated_cp} tệp checkpoint cũ sang ocr_studio/checkpoints_vault/!', flush=True)
    cp_sync = DriveCpSyncManager(CHECKPOINT_DIR, enabled=bool(sync_gas and not offline_only), use_live=use_live_gas)
    stop_ctrl = GracefulStopController(CHECKPOINT_DIR, enable_console_q=bool(auto_open_log_folder))
    flog = OcrFlightLogger(auto_open_folder=auto_open_log_folder, on_abrupt_close=lambda rsn: mark_local_dirty_unsynced(CHECKPOINT_DIR, rsn))
    flog.install_runtime_hooks(); stop_ctrl.start()
    if cp_sync.enabled:
        pre_fl = cp_sync.sync_now(deadline_sec=10.0)
        if pre_fl.get("pushed", 0) > 0: print(f"[DRIVE CP OUTBOX] Đã xả bù {pre_fl['pushed']} lát tồn đọng lên Google Drive!", flush=True)
    import tempfile
    tmp_zip_obj = tempfile.TemporaryDirectory(prefix="s16_intake_")
    intake = discover_and_classify_inputs(input_dir, temp_root=Path(tmp_zip_obj.name))
    intake_items, skipped_files = intake["items"], intake["skipped"]
    if only_files:
        want_set = {str(x).replace("\\", "/").strip() for x in only_files if str(x).strip()}
        in_res = input_dir.resolve()
        intake_items = [it for it in intake_items if (it["path"].name in want_set or (str(it["path"].resolve()).startswith(str(in_res)) and it["path"].resolve().relative_to(in_res).as_posix() in want_set))]
        print(f"[CHỌN LỌC FILE] Chỉ chạy OCR đúng {len(intake_items)} tệp thầy đã tick chọn!", flush=True)
    files = [x["path"] for x in intake_items]
    if not intake_items:
        tmp_zip_obj.cleanup(); stop_ctrl.stop_watchers(); flog.uninstall_runtime_hooks()
        print(f"[THÔNG BÁO] Chưa có tệp đề nào trong {input_dir}. Hãy thả đề vào rồi chạy lại.")
        if auto_open_log_folder: flog.open_log_folder_once()
        return {"files": 0, "unique_questions": 0, "skipped_files": skipped_files}

    pools = {"gemini_keys": [], "gemini_models": GEMINI_MODELS, "groq_keys": [], "groq_text_models": [], "groq_vision_models": []} if offline_only else load_all_key_pools()
    rotator = KeyRotator(keys=pools["gemini_keys"], models=pools["gemini_models"])
    groq_txt_rot = KeyRotator(keys=pools["groq_keys"], models=pools["groq_text_models"])
    g_vis_models = list(pools["groq_vision_models"])
    if (not offline_only) and pools["groq_keys"]:
        try:
            from modules.key_hub_groq import discover_groq_vision_models
            live_gv = discover_groq_vision_models(pools["groq_keys"][0], timeout_sec=8.0)
            if live_gv: g_vis_models = live_gv
        except Exception: pass
    groq_vis_rot = KeyRotator(keys=pools["groq_keys"], models=g_vis_models)
    g_cnt, q_cnt = len(pools["gemini_keys"]), len(pools["groq_keys"])
    mode_lbl = "OFFLINE CPU (RapidOCR ONNX)" if (offline_only or (g_cnt == 0 and q_cnt == 0)) else f"HYBRID (Gemini {g_cnt} + Groq {q_cnt} + RapidOCR)"
    print(f"=== S16 OCR -> NGÂN HÀNG ĐỀ (v3.65) | Chế độ: {mode_lbl} ===\n💡 PHANH MỀM AN TOÀN: Nhấn phím [Q] (hoặc Ctrl+C 1 lần / nút 🛑 Web UI) để dừng êm + lưu Local & đẩy Drive!", flush=True)

    all_qs, file_records, failed_files, cp_audit = [], [], [], []
    tot_pages = tot_pages_done = tot_batches = tot_batches_done = 0
    try:
        tot_files, t_run0 = max(1, len(intake_items)), time.perf_counter()
        for f_idx, it_in in enumerate(intake_items, 1):
            if stop_ctrl.is_stopping(): break
            fp, rt_in = it_in["path"], it_in["route"]
            stop_ctrl.update_position(file_name=fp.name, file_idx=f_idx, files_total=tot_files, stage="FILE_START", page=0, chunk=0)
            eta_f = int(((time.perf_counter() - t_run0) / max(1, f_idx - 1)) * (tot_files - f_idx + 1)) if f_idx > 1 else 0
            eta_lbl = f" · ETA ~{eta_f}s" if f_idx > 1 else ""
            print(f"\n[Tệp {f_idx}/{tot_files} | {int((f_idx - 1) * 100 / tot_files)}%{eta_lbl}] ({rt_in}) {fp.name}", flush=True)
            try:
                f_md, f_qs, f_st = _process_single_file(fp, rotator=rotator, offline_only=offline_only, no_extract_ai=no_extract_ai, batch_size=batch_size, groq_text_rotator=groq_txt_rot, groq_vision_rotator=groq_vis_rot, route=rt_in, force_rebuild=force_rebuild, stop_ctrl=stop_ctrl, cp_sync=cp_sync)
                if not stop_ctrl.is_stopping(): cp_sync.sync_now(deadline_sec=10.0, stems=[_safe_stem(fp)])
                cp_audit.append({'file': fp.name, 'status': f_st.get('cp_status', '?'), 'verified_saved': bool(f_st.get('cp_verified_saved', f_st.get('cp_status') == 'FULL_VERIFIED')), 'failed_ocr_pages': int(f_st.get('failed_ocr_pages', 0)), 'degraded_ocr_pages': int(f_st.get('degraded_ocr_pages', 0)), 'page_coverage': f_st.get('page_coverage') or {}})
                file_records.append({"file": fp.name, "sections": analyze_markdown_sections(f_md), "questions": f_qs})
                all_qs.extend(f_qs)
                tot_pages += f_st["pages_total"]; tot_pages_done += f_st["pages_done"]
                tot_batches += f_st["batches_total"]; tot_batches_done += f_st["batches_done"]
            except Exception as exc:
                emsg = flog.record_exception("PROCESS_FILE", fp.name, exc)
                failed_files.append({"file": fp.name, "error": emsg[:200]})
                print(f"  [LỖI TỆP - BỎ QUA AN TOÀN] {fp.name}: {emsg[:140]}", flush=True)
    finally:
        tmp_zip_obj.cleanup(); stop_ctrl.stop_watchers()
        try: flush_vault_usage()
        except Exception: pass
    if stop_ctrl.is_stopping():
        sync_res = cp_sync.sync_now(deadline_sec=15.0)
        pos_line = stop_ctrl.format_position_line()
        print(f"\n✅ [DỪNG AN TOÀN HOÀN TẤT — {stop_ctrl.reason}]\n  📍 Vị trí dừng: {pos_line}\n  ☁️ Drive Checkpoint Vault: pushed={sync_res.get('pushed',0)} | outbox_con={sync_res.get('remaining',0)} ({sync_res.get('status')})\n  🔄 Mở lại mục [1] bất cứ lúc nào để RESUME chính xác 100%!", flush=True)
        flog.finalize_report({"status": f"GRACEFUL_STOP:{stop_ctrl.reason}", "position": pos_line, "drive_cp_sync": sync_res, "total_unique": len(all_qs), "failed_files": failed_files})
        flog.uninstall_runtime_hooks()
        if auto_open_log_folder: flog.open_log_folder_once()
        return {"status": "graceful_stop", "reason": stop_ctrl.reason, "position": stop_ctrl.snapshot_position(), "drive_cp_sync": sync_res, "files": len(files)}
    cite_stats = link_batch_citations_and_apply(file_records)

    print('[Hậu kỳ 1/5] Đang khử trùng & chuẩn hóa từ điển phát âm/trọng âm...', flush=True)
    pp = post_process_exam_bank(all_qs, rotator=None if (offline_only or no_extract_ai) else rotator, groq_rotator=None if (offline_only or no_extract_ai) else groq_txt_rot, run_crosscheck=not (offline_only or no_extract_ai))
    unique_qs, dups, inherited_pas, polished_cnt, ed_fixed = pp["unique_qs"], pp["dups"], pp["inherited_pas"], pp["polished_cnt"], pp["ed_s_fixed"]

    print('[Hậu kỳ 2/5] Đang kiểm toán 5 Cổng & vá phẫu thuật câu thiếu...', flush=True)
    repair_res = surgical_repair_questions(unique_qs, rotator=None if (offline_only or no_extract_ai) else rotator, groq_rotator=None if (offline_only or no_extract_ai) else groq_txt_rot, max_passes=MAX_SURGICAL_REPAIR_PASSES, batch_size=SURGICAL_MICRO_BATCH_SIZE)
    audit = repair_res["audit"]
    tag = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    prompt_pack_path = export_web_ai_repair_prompts(audit["failed_records"], OUTPUT_DIR, batch_tag=tag)

    report = build_topic_report(unique_qs, duplicates_removed=dups)
    report["failed_files"] = failed_files; report["skipped_files"] = skipped_files; report["intake_counts"] = intake["counts"]; report["citation_stats"] = cite_stats; report["checkpoint_audit"] = cp_audit
    report.update({"pages_total": tot_pages, "batches_total": tot_batches, "passages_inherited": inherited_pas, "surgical_repair_passes": repair_res["passes_used"], "surgical_repaired_count": repair_res["repaired_count"]})
    report["audit_5gates"] = {"passed": audit["passed_count"], "failed": audit["failed_count"], "pass_rate_pct": audit["pass_rate_pct"], "gate_fail_counts": audit["gate_fail_counts"]}

    master_path = OUTPUT_DIR / "exam_bank_master.json"
    report_path = OUTPUT_DIR / "exam_bank_report.json"
    err_diag_path = flog.finalize_report(report)
    report.update({"phonetics_auto_verified": ed_fixed, "lexicon_stress_fixed": pp["lexicon_stress_fixed"], "lexicon_vowel_fixed": pp["lexicon_vowel_fixed"], "crosscheck_stats": pp["crosscheck"], "stems_polished": polished_cnt, "flight_log_file": str(flog.live_path), "error_diag_file": err_diag_path})
    master_payload = {"version": "S16_OCR_EXAMBANK_v3.65", "generated_at": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"), "mode": mode_lbl, "report": report, "questions": [q.model_dump() for q in unique_qs]}
    master_path.write_text(json.dumps(master_payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    docx_path, split_docx_info = "", {}
    print('[Hậu kỳ 3/5] Đang xuất file Word tổng + tách chuyên đề & nguồn đề...', flush=True)
    if export_docx and unique_qs:
        out_docx = OUTPUT_DIR / "de_on_thi_tiet_kiem_muc.docx"
        export_exambank_to_docx(unique_qs, out_docx); docx_path = str(out_docx)
        split_docx_info = export_split_docx_bundles(unique_qs, OUTPUT_DIR)
        report["split_docx"] = split_docx_info; report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    ts10_info = {}
    if sync_ts10 and unique_qs:
        ts10_info = export_ts10_bridge(unique_qs, TS10_INBOX_DIR, OUTPUT_DIR, batch_tag=tag)

    src_label = ", ".join(fp.name for fp in files[:3]) + (f" (+{len(files)-3})" if len(files) > 3 else "")
    _j_st = "ERROR" if (files and len(failed_files) == len(files)) else ("PARTIAL" if failed_files else "DONE")
    _j_pct = 100 if _j_st == "DONE" else (0 if _j_st == "ERROR" else min(99, max(1, round((len(files) - len(failed_files)) * 100 / max(1, len(files))))))
    job_mf = build_zero_dom_job_manifest(
        job_id=f"OCR_{tag}", source_name=src_label, mode=mode_lbl, status=_j_st,
        phase=4, step=("Hoàn tất 100% OCR + Word + Drive" if _j_st == "DONE" else f"Hoàn tất một phần ({len(files)-len(failed_files)}/{len(files)} tệp)"), pct=_j_pct, eta_sec=0,
        batches_done=max(tot_batches_done, 1 if files else 0), batches_total=max(tot_batches, 1 if files else 0), pages_done=tot_pages_done, pages_total=tot_pages,
        files_count=len(files), unique_questions=report["total_unique"], underline_count=report["with_underline"],
        ts10_ready=int(ts10_info.get("ready_count", 0)), ts10_review=int(ts10_info.get("review_count", 0)), audit_5gates=report.get("audit_5gates"),
        citation_stats=cite_stats, quality_stats={"ed_s_fixed": ed_fixed, "lexicon_stress_fixed": pp["lexicon_stress_fixed"], "lexicon_vowel_fixed": pp["lexicon_vowel_fixed"], "crosscheck_fixed": (pp["crosscheck"] or {}).get("fixed", 0)},
        split_docx=split_docx_info, failed_count=len(failed_files), error_summary="; ".join(f"{x['file']}: {x['error'][:60]}" for x in failed_files[:3]),
    )
    job_path = save_local_job_manifest(job_mf)
    if sync_gas: print('[Hậu kỳ 5/5] Đang tải file hoàn thiện (.docx/.md) & Manifest lên Google Drive...', flush=True)
    gas_sync_res = sync_all_to_s16_drive(job_manifest=job_mf, use_live=use_live_gas) if sync_gas else None

    print(f"\n=== HOÀN TẤT S16 OCR STUDIO v3.65 ===\n  Tệp/Trang/Mẻ: {len(files)} tệp · {tot_pages_done}/{tot_pages} tr · {tot_batches_done}/{tot_batches} mẻ | Câu sạch: {report['total_unique']} (5C: {audit['pass_rate_pct']}%)\n  Word: {docx_path or '-'} | TS10 sẵn sàng: {ts10_info.get('ready_count', 0)} | Vault CP: {CHECKPOINT_DIR}", flush=True)
    if gas_sync_res:
        print(f"  Đồng bộ Drive   : {gas_sync_res.get('status')} ({gas_sync_res.get('message') or 'Đã đẩy Job & Manifest lên S16_INGEST_JOBS/'})")
    flog.uninstall_runtime_hooks()
    if auto_open_log_folder: flog.open_log_folder_once()
    return {"files": len(files), "report": report, "docx": docx_path, "ts10": ts10_info, "prompt_pack": prompt_pack_path, "job_manifest": str(job_path), "gas_sync": gas_sync_res}

def interactive_menu() -> int:
    ensure_keys_file()
    print("============================================================")
    print("  S16 HYBRID 5-STAGE OCR STUDIO (v3.65 - HARDENED RELEASE)")
    print("============================================================")
    print("  [1] Chạy toàn trình Hybrid (Gemini xoay Key + docqual Re-OCR + Vá <=2 lượt)")
    print("  [2] Chạy 100% Offline CPU (RapidOCR ONNX, 0 GPU, tự xuất Prompt Đường Ray 2)")
    print("  [3] Chỉ soi đầu vào benchmark_input/ (Tầng 1 Gatekeeper + 2-cột + Ảnh)")
    print("  [4] Xuất lại file .docx tiết kiệm mực từ output/exam_bank_master.json")
    print("  [5] Chạy Benchmark tự động 5 mẫu đề khó nhất (Word, 2-cột, Scan bảng, Ảnh nghiêng, Sách 52tr)")
    print("  [6] Xuất gói Prompt Đường Ray 2 từ output/exam_bank_master.json để dán AI Web Pro")
    print("  [7] Đồng bộ trạng thái Xưởng OCR & Manifest TS10 lên Google Drive / Web Admin")
    print("  [0] Thoát")
    choice = input("\nChọn chức năng (mặc định 1): ").strip() or "1"
    if choice == "1": run_full_pipeline(offline_only=False, auto_open_log_folder=True)
    elif choice == "2": run_full_pipeline(offline_only=True, auto_open_log_folder=True)
    elif choice == "3":
        inspect_workspace()
    elif choice == "4":
        mp = OUTPUT_DIR / "exam_bank_master.json"
        if not mp.exists():
            print("[LỖI] Chưa có output/exam_bank_master.json.")
            return 1
        qs = [ExamQuestion(**x) for x in json.loads(mp.read_text(encoding="utf-8")).get("questions", [])]
        out_docx = export_exambank_to_docx(qs, OUTPUT_DIR / "de_on_thi_tiet_kiem_muc.docx")
        print(f"[OK] Đã xuất lại {len(qs)} câu ra: {out_docx}")
    elif choice == "5":
        rep = run_benchmark_suite(BENCHMARK_SAMPLES_DIR, OUTPUT_DIR)
        print(f"[BENCHMARK OK] {rep['samples_tested']} mẫu đề | {rep['total_elapsed_ms']} ms | RAM đỉnh Python: {rep['peak_python_ram_mb']} MB")
        print(f"  Báo cáo chi tiết: {OUTPUT_DIR / 'benchmark_report.json'}")
    elif choice == "6":
        mp = OUTPUT_DIR / "exam_bank_master.json"
        if not mp.exists():
            print("[LỖI] Chưa có output/exam_bank_master.json.")
            return 1
        qs = [ExamQuestion(**x) for x in json.loads(mp.read_text(encoding="utf-8")).get("questions", [])]
        audit = audit_questions_5gates(qs)
        p_out = export_web_ai_repair_prompts(audit["failed_records"], OUTPUT_DIR, batch_tag="manual")
        print(f"[OK] Đường Ray 2: {p_out or '0 câu lỗi, không cần tạo Prompt bổ sung!'}")
    elif choice == "7":
        res = sync_all_to_s16_drive()
        print(f"[DRIVE SYNC] {res.get('status')}: {res.get('message') or 'Đã đồng bộ Job & Manifest lên S16_INGEST_JOBS/'}")
    return 0

def parse_args() -> argparse.Namespace:
    ap = argparse.ArgumentParser(description="S16 Hybrid 5-Stage OCR -> ExamBank Studio (v3.65)")
    ap.add_argument("--web", action="store_true", help="Mở Web Quản Lý AI Key Hub Pro (Gmail + AQ./AIza + Soi LIVE)")
    ap.add_argument("--menu", action="store_true", help="Mở menu tương tác")
    ap.add_argument("--inspect-only", action="store_true", help="Chỉ soi đầu vào bằng Tầng 1 Gatekeeper")
    ap.add_argument("--benchmark", action="store_true", help="Chạy bộ kiểm thử thực chiến 5 mẫu đề khó nhất")
    ap.add_argument("--offline", action="store_true", help="Ép chạy 100%% Offline CPU (RapidOCR ONNX)")
    ap.add_argument("--no-extract-ai", action="store_true", help="Chỉ dùng bộ tách Regex nội bộ ở Tầng 4")
    ap.add_argument("--no-docx", action="store_true", help="Không xuất file .docx")
    ap.add_argument("--no-ts10", action="store_true", help="Không xuất tệp cầu nối sang RAW_OCR_TS10")
    ap.add_argument("--sync-gas", action="store_true", help="Đẩy báo cáo mẻ OCR & Manifest TS10 lên Google Drive / Web Admin")
    ap.add_argument("--sync-only", action="store_true", help="Chỉ đồng bộ latest_ingest_job.json & MANIFEST_TS10.json lên GAS Drive")
    ap.add_argument("--live", action="store_true", help="Dùng live_api_url thay vì sandbox_api_url khi đồng bộ GAS")
    ap.add_argument("--open-log-folder", action="store_true", help="Tự bật thư mục _LOGS_HE_THONG sau khi chạy hoặc khi tắt ngang")
    ap.add_argument("--force-rebuild", action="store_true", help="Bỏ qua Checkpoint để chạy lại 100%% từ đầu")
    ap.add_argument("--inspect-checkpoints", action="store_true", help="Chỉ soi trạng thái Checkpoint từng tệp (không chạy OCR)")
    ap.add_argument("--sync-cp-only", action="store_true", help="Đồng bộ 2 chiều kho Checkpoint Local <-> Google Drive Vault")
    ap.add_argument("--input", type=str, default="", help="Thư mục chứa đề thi đầu vào")
    ap.add_argument("--only-files-json", type=str, default="", help="JSON mảng tên/đường dẫn tệp cần chạy chọn lọc")
    ap.add_argument("--batch-size", type=int, default=PAGES_PER_BATCH, help="Số trang/mẻ PDF (5-6)")
    return ap.parse_args()

if __name__ == "__main__":
    args = parse_args()
    in_dir = Path(args.input) if args.input else INPUT_DIR
    if args.sync_only: print(json.dumps(sync_all_to_s16_drive(use_live=args.live), ensure_ascii=False, indent=2)); sys.exit(0)
    if args.web: from modules.key_hub_server import serve_key_hub; serve_key_hub(); sys.exit(0)
    if args.menu: sys.exit(interactive_menu())
    if args.benchmark: print(json.dumps(run_benchmark_suite(BENCHMARK_SAMPLES_DIR, OUTPUT_DIR), ensure_ascii=False, indent=2)); sys.exit(0)
    if args.sync_cp_only: print(json.dumps(DriveCpSyncManager(CHECKPOINT_DIR, enabled=True, use_live=args.live).sync_now(deadline_sec=25.0), ensure_ascii=False, indent=2)); sys.exit(0)
    if args.inspect_checkpoints: migrate_legacy_checkpoints(OUTPUT_DIR / "checkpoints", CHECKPOINT_DIR); print_checkpoint_status_report(in_dir, CHECKPOINT_DIR, _safe_stem, discover_and_classify_inputs); sys.exit(0)
    if args.inspect_only: inspect_workspace(in_dir); sys.exit(0)
    run_full_pipeline(input_dir=in_dir, offline_only=args.offline, no_extract_ai=args.no_extract_ai, export_docx=not args.no_docx, sync_ts10=not args.no_ts10, sync_gas=args.sync_gas, use_live_gas=args.live, batch_size=max(1, min(MAX_PAGES_PER_BATCH, args.batch_size)), auto_open_log_folder=bool(args.open_log_folder), force_rebuild=bool(args.force_rebuild), only_files=(json.loads(args.only_files_json) if args.only_files_json else None))
    sys.exit(0)
