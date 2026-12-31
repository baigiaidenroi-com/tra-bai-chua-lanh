#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Entry point for S16 Hybrid 5-Stage OCR -> ExamBank Studio (v3.32)."""
from __future__ import annotations
import argparse
import datetime
import hashlib
import json
import re
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

from config import (
    BENCHMARK_SAMPLES_DIR, CHECKPOINT_DIR, EXTRACT_CHUNK_CHARS, EXTRACT_OVERLAP_LINES,
    GEMINI_MODELS, INPUT_DIR, MAX_PAGES_PER_BATCH, MAX_SURGICAL_REPAIR_PASSES,
    MIN_TEXT_CHARS_PER_PAGE, OUTPUT_DIR, PAGES_PER_BATCH, PDF_RENDER_DPI,
    QUALITY_REOCR_THRESHOLD, SUPPORTED_DOC_EXTS, SURGICAL_MICRO_BATCH_SIZE,
    TS10_INBOX_DIR, ensure_keys_file, load_all_key_pools,
)
from modules.stage1_gatekeeper import triage_input_file
from modules.stage2_preprocess import analyze_image_quality, clean_scan_image, plan_pdf_batches, render_pdf_batch
from modules.stage3_ocr_hybrid import KeyRotator, ocr_pages_hybrid
from modules.stage4_audit_repair import audit_questions_5gates, export_web_ai_repair_prompts, propagate_shared_passages, surgical_repair_questions
from modules.stage4_exambank_extract import (
    ExamQuestion, apply_trailing_answer_key, build_topic_report, chunk_markdown_with_overlap,
    deduplicate_questions, export_ts10_bridge, extract_questions_gemini, extract_questions_offline_regex,
)
from modules.stage5_export_docx import export_exambank_to_docx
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
    print(f"[S16 OCR STUDIO v3.32] Gemini: {len(pools['gemini_keys'])} | Groq: {len(pools['groq_keys'])} | RapidOCR Offline: {rapid_lbl} | Tệp trong {input_dir.name}/: {len(files)}")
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
        print(
            f"  - {info['file_type'].upper():5s} | {fp.name}: {len(pages)} trang "
            f"({scan_cnt} cần OCR / {len(pages) - scan_cnt} text gốc | <u>={u_cnt}{extra})"
        )
    return files


def _process_single_file(
    fp: Path,
    rotator: KeyRotator,
    offline_only: bool = False,
    no_extract_ai: bool = False,
    batch_size: int = PAGES_PER_BATCH,
    groq_text_rotator: KeyRotator | None = None,
    groq_vision_rotator: KeyRotator | None = None,
) -> tuple[str, list[ExamQuestion], dict]:
    info = triage_input_file(fp, min_chars=MIN_TEXT_CHARS_PER_PAGE)
    pages = info["pages"]
    ftype = info["file_type"]
    stem = _safe_stem(fp)
    ocr_ckpt = CHECKPOINT_DIR / f"{stem}.ocr.jsonl"
    md_parts: list[tuple[int, str]] = []
    stats = {"pages_total": len(pages), "pages_done": 0, "batches_total": 0, "batches_done": 0}

    if ftype == "docx":
        raw_md = pages[0]["raw_text"]
        md_parts.append((1, raw_md))
        stats["pages_done"] = 1
        print(f"  [Tầng 1 DOCX] {fp.name}: {len(raw_md)} ký tự | giữ {pages[0]['underline_hits']} thẻ <u>")
    elif ftype == "image":
        raw_b = fp.read_bytes()
        q_info = analyze_image_quality(raw_b)
        cleaned = clean_scan_image(raw_b)
        stats["batches_total"] = 1
        res = ocr_pages_hybrid(
            [(1, cleaned)], ocr_ckpt, rotator=rotator, offline_only=offline_only,
            reocr_threshold=QUALITY_REOCR_THRESHOLD, groq_vision_rotator=groq_vision_rotator,
        )
        rec = res.get(1, {})
        md_parts.append((1, rec.get("markdown", "")))
        stats["batches_done"] = 1
        stats["pages_done"] = 1
        print(f"  [Tầng 2-3 IMG] {fp.name}: profile={q_info['profile']} | engine={rec.get('engine', '?')} | docqual={rec.get('quality_score', 0)}")
    elif ftype == "pdf":
        digital_map = {p["page"]: p["raw_text"] for p in pages if not p["needs_ocr"]}
        two_col_set = {p["page"] for p in pages if p.get("two_column")}
        batches = plan_pdf_batches(pages, batch_size=batch_size, max_batch_size=MAX_PAGES_PER_BATCH)
        stats["batches_total"] = len(batches)
        ocr_map: dict[int, dict] = {}
        print(
            f"  [Tầng 1-3 PDF] {fp.name}: {len(pages)} trang | {len(digital_map)} text sạch "
            f"(2-cột={len(two_col_set)}) | {len(batches)} mẻ OCR ({batch_size}-{MAX_PAGES_PER_BATCH} trang/mẻ)"
        )
        for b_idx, batch_pages in enumerate(batches, 1):
            print(f"    -> Mẻ {b_idx}/{len(batches)}: trang {batch_pages[0]}..{batch_pages[-1]} (checkpoint JSONL)")
            rendered = render_pdf_batch(fp, batch_pages, dpi=PDF_RENDER_DPI, enhance=True)
            ocr_map = ocr_pages_hybrid(
                rendered, ocr_ckpt, rotator=rotator, offline_only=offline_only,
                two_col_pages=two_col_set, reocr_threshold=QUALITY_REOCR_THRESHOLD, groq_vision_rotator=groq_vision_rotator,
            )
            stats["batches_done"] += 1
        for p in pages:
            pno = int(p["page"])
            txt = digital_map.get(pno) if pno in digital_map else ocr_map.get(pno, {}).get("markdown", "")
            md_parts.append((pno, txt or ""))
        stats["pages_done"] = len(pages)

    full_md = "\n\n".join(f"<!-- PAGE {pno} -->\n{txt}" for pno, txt in md_parts if txt.strip())
    md_out = OUTPUT_DIR / "markdown" / f"{stem}.md"
    md_out.parent.mkdir(parents=True, exist_ok=True)
    md_out.write_text(full_md, encoding="utf-8")

    md_sha = hashlib.sha256(full_md.encode("utf-8")).hexdigest()[:16]
    ext_ckpt = CHECKPOINT_DIR / f"{stem}.extract.jsonl"
    done_chunks: dict[int, list[dict]] = {}
    if ext_ckpt.exists():
        for ln in ext_ckpt.read_text(encoding="utf-8", errors="replace").splitlines():
            if ln.strip():
                try:
                    rec = json.loads(ln)
                    if rec.get("md_sha") == md_sha:
                        done_chunks[int(rec["chunk"])] = rec.get("questions", [])
                except Exception:
                    pass

    chunks = chunk_markdown_with_overlap(full_md, max_chars=EXTRACT_CHUNK_CHARS, overlap_lines=EXTRACT_OVERLAP_LINES)
    file_qs: list[ExamQuestion] = []
    last_page = 1
    for c_idx, ch_txt in enumerate(chunks, 1):
        p_hint = _chunk_page_hint(ch_txt, last_page)
        last_page = p_hint
        if c_idx in done_chunks:
            for qd in done_chunks[c_idx]:
                try:
                    file_qs.append(ExamQuestion(**qd))
                except Exception:
                    pass
            continue
        has_ai = rotator.has_live_keys() or (groq_text_rotator is not None and groq_text_rotator.has_live_keys())
        if offline_only or no_extract_ai or not has_ai:
            qs = extract_questions_offline_regex(ch_txt, source_file=fp.name, page_hint=p_hint)
        else:
            qs = extract_questions_gemini(ch_txt, source_file=fp.name, page_hint=p_hint, rotator=rotator, groq_rotator=groq_text_rotator)
        file_qs.extend(qs)
        ext_ckpt.parent.mkdir(parents=True, exist_ok=True)
        with ext_ckpt.open("a", encoding="utf-8") as f:
            f.write(json.dumps({"md_sha": md_sha, "chunk": c_idx, "questions": [q.model_dump() for q in qs]}, ensure_ascii=False) + "\n")
    apply_trailing_answer_key(full_md, file_qs)
    return full_md, file_qs, stats


def run_full_pipeline(
    input_dir: Path = INPUT_DIR,
    offline_only: bool = False,
    no_extract_ai: bool = False,
    export_docx: bool = True,
    sync_ts10: bool = True,
    sync_gas: bool = False,
    use_live_gas: bool = False,
    batch_size: int = PAGES_PER_BATCH,
) -> dict:
    ensure_keys_file()
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    CHECKPOINT_DIR.mkdir(parents=True, exist_ok=True)
    files = _list_input_files(input_dir)
    if not files:
        print(f"[THÔNG BÁO] Chưa có tệp đề nào trong {input_dir}. Hãy thả .docx/.pdf/.jpg vào rồi chạy lại.")
        return {"files": 0, "unique_questions": 0}

    pools = {"gemini_keys": [], "gemini_models": GEMINI_MODELS, "groq_keys": [], "groq_text_models": [], "groq_vision_models": []} if offline_only else load_all_key_pools()
    rotator = KeyRotator(keys=pools["gemini_keys"], models=pools["gemini_models"])
    groq_txt_rot = KeyRotator(keys=pools["groq_keys"], models=pools["groq_text_models"])
    groq_vis_rot = KeyRotator(keys=pools["groq_keys"], models=pools["groq_vision_models"])
    g_cnt, q_cnt = len(pools["gemini_keys"]), len(pools["groq_keys"])
    mode_lbl = "OFFLINE CPU (RapidOCR ONNX)" if (offline_only or (g_cnt == 0 and q_cnt == 0)) else f"HYBRID (Gemini {g_cnt} + Groq {q_cnt} + RapidOCR)"
    print(f"=== S16 OCR -> NGÂN HÀNG ĐỀ (v3.32) | Chế độ: {mode_lbl} ===")

    all_qs: list[ExamQuestion] = []
    failed_files: list[dict] = []
    tot_pages = tot_pages_done = tot_batches = tot_batches_done = 0
    for fp in files:
        try:
            _, f_qs, f_st = _process_single_file(
                fp, rotator=rotator, offline_only=offline_only, no_extract_ai=no_extract_ai, batch_size=batch_size, groq_text_rotator=groq_txt_rot, groq_vision_rotator=groq_vis_rot
            )
            all_qs.extend(f_qs)
            tot_pages += f_st["pages_total"]
            tot_pages_done += f_st["pages_done"]
            tot_batches += f_st["batches_total"]
            tot_batches_done += f_st["batches_done"]
        except Exception as exc:
            failed_files.append({"file": fp.name, "error": str(exc)[:180]})
            print(f"  [LỖI TỆP - BỎ QUA AN TOÀN] {fp.name}: {str(exc)[:140]}")

    inherited_pas = propagate_shared_passages(all_qs)
    unique_qs, dups = deduplicate_questions(all_qs)

    repair_res = surgical_repair_questions(
        unique_qs,
        rotator=None if (offline_only or no_extract_ai) else rotator, groq_rotator=None if (offline_only or no_extract_ai) else groq_txt_rot,
        max_passes=MAX_SURGICAL_REPAIR_PASSES,
        batch_size=SURGICAL_MICRO_BATCH_SIZE,
    )
    audit = repair_res["audit"]
    tag = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    prompt_pack_path = export_web_ai_repair_prompts(audit["failed_records"], OUTPUT_DIR, batch_tag=tag)

    report = build_topic_report(unique_qs, duplicates_removed=dups)
    report["failed_files"] = failed_files
    report["pages_total"] = tot_pages
    report["batches_total"] = tot_batches
    report["passages_inherited"] = inherited_pas
    report["surgical_repair_passes"] = repair_res["passes_used"]
    report["surgical_repaired_count"] = repair_res["repaired_count"]
    report["audit_5gates"] = {
        "passed": audit["passed_count"],
        "failed": audit["failed_count"],
        "pass_rate_pct": audit["pass_rate_pct"],
        "gate_fail_counts": audit["gate_fail_counts"],
    }

    master_path = OUTPUT_DIR / "exam_bank_master.json"
    report_path = OUTPUT_DIR / "exam_bank_report.json"
    master_payload = {
        "version": "S16_OCR_EXAMBANK_v3.32",
        "generated_at": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "mode": mode_lbl,
        "report": report,
        "questions": [q.model_dump() for q in unique_qs],
    }
    master_path.write_text(json.dumps(master_payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    docx_path = ""
    if export_docx and unique_qs:
        out_docx = OUTPUT_DIR / "de_on_thi_tiet_kiem_muc.docx"
        export_exambank_to_docx(unique_qs, out_docx)
        docx_path = str(out_docx)

    ts10_info = {}
    if sync_ts10 and unique_qs:
        ts10_info = export_ts10_bridge(unique_qs, TS10_INBOX_DIR, OUTPUT_DIR, batch_tag=tag)

    src_label = ", ".join(fp.name for fp in files[:3]) + (f" (+{len(files)-3})" if len(files) > 3 else "")
    job_mf = build_zero_dom_job_manifest(
        job_id=f"OCR_{tag}",
        source_name=src_label,
        mode=mode_lbl,
        status=("ERROR" if len(failed_files) == len(files) else ("PARTIAL" if failed_files else "DONE")),
        phase=4,
        step="Hoàn tất OCR + Kiểm toán 5 Cổng + Cầu nối TS10",
        pct=100,
        batches_done=max(tot_batches_done, 1 if files else 0),
        batches_total=max(tot_batches, 1 if files else 0),
        pages_done=tot_pages_done,
        pages_total=tot_pages,
        eta_sec=0,
        files_count=len(files),
        unique_questions=report["total_unique"],
        underline_count=report["with_underline"],
        ts10_ready=int(ts10_info.get("ready_count", 0)),
        ts10_review=int(ts10_info.get("review_count", 0)),
        audit_5gates=report.get("audit_5gates"),
    )
    job_path = save_local_job_manifest(job_mf)
    gas_sync_res = sync_all_to_s16_drive(job_manifest=job_mf, use_live=use_live_gas) if sync_gas else None

    print(
        f"\n=== HOÀN TẤT S16 OCR STUDIO v3.32 ===\n"
        f"  Tệp / Trang / Mẻ: {len(files)} tệp · {tot_pages_done}/{tot_pages} trang · {tot_batches_done}/{tot_batches} mẻ OCR\n"
        f"  Câu hỏi sạch    : {report['total_unique']} (lọc trùng {dups}, có <u>: {report['with_underline']}, kế thừa passage: {inherited_pas})\n"
        f"  Kiểm toán 5C    : Đạt {audit['passed_count']}/{audit['total']} ({audit['pass_rate_pct']}%) | Vá phẫu thuật: {repair_res['repaired_count']} câu\n"
        f"  Master JSON     : {master_path}\n"
        f"  Xuất DOCX       : {docx_path or '(bỏ qua)'}\n"
        f"  Đường Ray 2     : {prompt_pack_path or '(0 câu cần vá thêm)'}\n"
        f"  Cầu nối TS10    : {ts10_info.get('ready_count', 0)} câu sẵn sàng nạp App | {ts10_info.get('review_count', 0)} câu cần bổ sung"
    )
    if gas_sync_res:
        print(f"  Đồng bộ Drive   : {gas_sync_res.get('status')} ({gas_sync_res.get('message') or 'Đã đẩy Job & Manifest lên S16_INGEST_JOBS/'})")
    return {"files": len(files), "report": report, "docx": docx_path, "ts10": ts10_info, "prompt_pack": prompt_pack_path, "job_manifest": str(job_path), "gas_sync": gas_sync_res}


def interactive_menu() -> int:
    ensure_keys_file()
    print("============================================================")
    print("  S16 HYBRID 5-STAGE OCR STUDIO (v3.32 - HARDENED RELEASE)")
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
    if choice == "1":
        run_full_pipeline(offline_only=False)
    elif choice == "2":
        run_full_pipeline(offline_only=True)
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
    ap = argparse.ArgumentParser(description="S16 Hybrid 5-Stage OCR -> ExamBank Studio (v3.32)")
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
    ap.add_argument("--input", type=str, default="", help="Thư mục chứa đề thi đầu vào")
    ap.add_argument("--batch-size", type=int, default=PAGES_PER_BATCH, help="Số trang/mẻ PDF (5-6)")
    return ap.parse_args()


if __name__ == "__main__":
    args = parse_args()
    in_dir = Path(args.input) if args.input else INPUT_DIR
    if args.sync_only:
        res = sync_all_to_s16_drive(use_live=args.live)
        print(json.dumps(res, ensure_ascii=False, indent=2))
        sys.exit(0)
    if args.web:
        from modules.key_hub_server import serve_key_hub
        serve_key_hub(); sys.exit(0)
    if args.menu:
        sys.exit(interactive_menu())
    if args.benchmark:
        rep = run_benchmark_suite(BENCHMARK_SAMPLES_DIR, OUTPUT_DIR)
        print(json.dumps(rep, ensure_ascii=False, indent=2))
        sys.exit(0)
    if args.inspect_only:
        inspect_workspace(in_dir)
        sys.exit(0)
    run_full_pipeline(
        input_dir=in_dir,
        offline_only=args.offline,
        no_extract_ai=args.no_extract_ai,
        export_docx=not args.no_docx,
        sync_ts10=not args.no_ts10,
        sync_gas=args.sync_gas,
        use_live_gas=args.live,
        batch_size=max(1, min(MAX_PAGES_PER_BATCH, args.batch_size)),
    )
    sys.exit(0)
