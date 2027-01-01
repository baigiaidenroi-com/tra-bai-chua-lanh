#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Stage 6: 5 Hardest Exam Benchmark Generator & Hardware-Safe Quality Profiler (v3.50)."""
from __future__ import annotations
from pathlib import Path
from typing import Any
import io
import json
import time
import tracemalloc
import cv2
import docx
import numpy as np

try:
    from config import BENCHMARK_SAMPLES_DIR, OCR_STUDIO_VERSION, OUTPUT_DIR
    from modules.stage1_gatekeeper import triage_input_file
    from modules.stage2_preprocess import analyze_image_quality, clean_scan_image, plan_pdf_batches
    from modules.stage4_audit_repair import audit_questions_5gates, propagate_shared_passages
    from modules.stage4_exambank_extract import deduplicate_questions, extract_questions_offline_regex
    from modules.stage5_export_docx import export_exambank_to_docx
except ImportError:
    from ocr_studio.config import BENCHMARK_SAMPLES_DIR, OCR_STUDIO_VERSION, OUTPUT_DIR
    from ocr_studio.modules.stage1_gatekeeper import triage_input_file
    from ocr_studio.modules.stage2_preprocess import analyze_image_quality, clean_scan_image, plan_pdf_batches
    from ocr_studio.modules.stage4_audit_repair import audit_questions_5gates, propagate_shared_passages
    from ocr_studio.modules.stage4_exambank_extract import deduplicate_questions, extract_questions_offline_regex
    from ocr_studio.modules.stage5_export_docx import export_exambank_to_docx


def _make_sample1_docx(path: Path) -> None:
    d = docx.Document()
    d.add_paragraph("UNIT 1: PHONETICS & ERROR IDENTIFICATION BENCHMARK")
    d.add_paragraph("Question 1. Choose the word whose underlined part is pronounced differently:")
    p = d.add_paragraph()
    for lbl, pre, u_txt in [("A. ", "work", "ed"), ("   B. ", "watch", "ed"), ("   C. ", "play", "ed"), ("   D. ", "wash", "ed")]:
        p.add_run(lbl + pre)
        ru = p.add_run(u_txt)
        ru.underline = True
    d.add_paragraph("Answer: C")

    p_err = d.add_paragraph("Question 2. Find the underlined mistake: She ")
    r1 = p_err.add_run("go")
    r1.underline = True
    p_err.add_run(" to the library ")
    r2 = p_err.add_run("every")
    r2.underline = True
    p_err.add_run(" Sunday morning.")
    d.add_paragraph("A. go   B. to   C. every   D. morning")
    d.add_paragraph("Answer: A")

    tbl = d.add_table(rows=2, cols=2)
    tbl.cell(0, 0).text = "Question 3. My brother ____ English for five years."
    tbl.cell(0, 1).text = "A. learns   B. learned   C. has learned   D. is learning"
    tbl.cell(1, 0).text = "Answer: C"
    tbl.cell(1, 1).text = "Topic: Grammar_Tenses_Structures"
    d.save(str(path))


def _make_skewed_shadow_photo(path: Path) -> bytes:
    canvas = np.full((640, 960, 3), 238, dtype=np.uint8)
    grad = np.linspace(0.50, 1.0, 960, dtype=np.float32)[None, :, None]
    canvas = np.clip(canvas * grad, 0, 255).astype(np.uint8)
    lines = [
        "PHONE PHOTO EXAM SAMPLE - GRADE 9",
        "Question 1. If it rains tomorrow, we ____ stay at home.",
        "A. will    B. would    C. stayed    D. staying",
        "Question 2. She asked me where I ____ from.",
        "A. come    B. came     C. coming    D. comes",
    ]
    for i, ln in enumerate(lines):
        cv2.putText(canvas, ln, (55, 110 + i * 75), cv2.FONT_HERSHEY_SIMPLEX, 0.78, (22, 22, 22), 2)
    mat = cv2.getRotationMatrix2D((480, 320), 5.0, 1.0)
    tilted = cv2.warpAffine(canvas, mat, (960, 640), borderValue=(35, 35, 35))
    ok, enc = cv2.imencode(".jpg", tilted, [cv2.IMWRITE_JPEG_QUALITY, 82])
    assert ok
    raw = enc.tobytes()
    path.write_bytes(raw)
    return raw


def _make_blurry_table_png_bytes() -> bytes:
    img = np.full((700, 900, 3), 215, dtype=np.uint8)
    cv2.rectangle(img, (40, 60), (860, 360), (60, 60, 60), 2)
    cv2.line(img, (40, 140), (860, 140), (60, 60, 60), 2)
    cv2.line(img, (450, 60), (450, 360), (60, 60, 60), 2)
    cv2.putText(img, "WORD FORMATION TABLE", (60, 110), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (35, 35, 35), 2)
    cv2.putText(img, "Base Word | Noun / Adj", (470, 110), cv2.FONT_HERSHEY_SIMPLEX, 0.75, (35, 35, 35), 2)
    cv2.putText(img, "1. pollute -> pollution", (60, 210), cv2.FONT_HERSHEY_SIMPLEX, 0.75, (35, 35, 35), 2)
    cv2.putText(img, "2. protect -> protection", (470, 210), cv2.FONT_HERSHEY_SIMPLEX, 0.75, (35, 35, 35), 2)
    blur = cv2.GaussianBlur(img, (3, 3), 0.9)
    ok, enc = cv2.imencode(".png", blur)
    assert ok
    return enc.tobytes()


def _create_pdfs_with_fitz(sample2: Path, sample3: Path, sample5: Path, table_png: bytes) -> None:
    try:
        import pymupdf as fitz
    except ImportError:
        import fitz

    d2 = fitz.open()
    for pno in range(1, 5):
        page = d2.new_page(width=595, height=842)
        page.insert_text((45, 35), "BAIGIAIDENROI.COM - DE ON THI TS10 TP.HCM 2027", fontsize=9)
        page.insert_text((45, 95), f"Question {pno*2-1}. Left col question on page {pno}.", fontsize=11)
        page.insert_text((45, 120), "A. option1  B. option2  C. option3  D. option4  Answer: A", fontsize=10)
        page.insert_text((320, 95), f"Question {pno*2}. Right col question on page {pno}.", fontsize=11)
        page.insert_text((320, 120), "A. first  B. second  C. third  D. fourth  Answer: B", fontsize=10)
        page.insert_text((260, 815), f"Trang {pno}/4", fontsize=9)
    d2.save(str(sample2))
    d2.close()

    d3 = fitz.open()
    p3 = d3.new_page(width=595, height=842)
    p3.insert_image(fitz.Rect(30, 60, 565, 500), stream=table_png)
    d3.save(str(sample3))
    d3.close()

    d5 = fitz.open()
    for pno in range(1, 53):
        page = d5.new_page(width=595, height=842)
        if pno % 4 == 0:
            page.insert_image(fitz.Rect(30, 60, 565, 500), stream=table_png)
        else:
            page.insert_text((45, 35), "SACH ON THI TIENG ANH 9 - LUU HANH NOI BO", fontsize=9)
            if pno in (1, 10, 19, 28, 37, 46):
                unit_no = (pno - 1) // 9 + 1
                page.insert_text((45, 75), f"UNIT {unit_no}: GRAMMAR & VOCABULARY REVIEW", fontsize=12)
            page.insert_text((45, 115), f"Question {pno}. The city plans to build a new metro line in {2025 + (pno % 4)}.", fontsize=11)
            page.insert_text((45, 140), "A. modern  B. traditional  C. ancient  D. wooden  Answer: A", fontsize=10)
            page.insert_text((255, 815), f"Page {pno}/52", fontsize=9)
    d5.save(str(sample5))
    d5.close()


def _create_pdfs_with_reportlab(sample2: Path, sample3: Path, sample5: Path, table_png: bytes) -> None:
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.utils import ImageReader
    from reportlab.pdfgen import canvas

    c2 = canvas.Canvas(str(sample2), pagesize=A4)
    for pno in range(1, 5):
        c2.setFont("Helvetica", 9)
        c2.drawString(45, 805, "BAIGIAIDENROI.COM - DE ON THI TS10 TP.HCM 2027")
        c2.setFont("Helvetica", 11)
        c2.drawString(45, 735, f"Question {pno*2-1}. Left column question on page {pno}.")
        c2.drawString(45, 712, "A. option1  B. option2  C. option3  D. option4  Answer: A")
        c2.drawString(320, 735, f"Question {pno*2}. Right column question on page {pno}.")
        c2.drawString(320, 712, "A. first  B. second  C. third  D. fourth  Answer: B")
        c2.setFont("Helvetica", 9)
        c2.drawString(260, 28, f"Trang {pno}/4")
        c2.showPage()
    c2.save()

    c3 = canvas.Canvas(str(sample3), pagesize=A4)
    c3.drawImage(ImageReader(io.BytesIO(table_png)), 30, 320, width=530, height=410)
    c3.showPage()
    c3.save()

    c5 = canvas.Canvas(str(sample5), pagesize=A4)
    for pno in range(1, 53):
        if pno % 4 == 0:
            c5.drawImage(ImageReader(io.BytesIO(table_png)), 30, 320, width=530, height=410)
        else:
            c5.setFont("Helvetica", 9)
            c5.drawString(45, 805, "SACH ON THI TIENG ANH 9 - LUU HANH NOI BO")
            c5.setFont("Helvetica", 11)
            if pno in (1, 10, 19, 28, 37, 46):
                unit_no = (pno - 1) // 9 + 1
                c5.drawString(45, 765, f"UNIT {unit_no}: GRAMMAR & VOCABULARY REVIEW")
            c5.drawString(45, 730, f"Question {pno}. The city plans to build a new metro line in {2025 + (pno % 4)}.")
            c5.drawString(45, 708, "A. modern  B. traditional  C. ancient  D. wooden  Answer: A")
            c5.setFont("Helvetica", 9)
            c5.drawString(260, 28, f"Page {pno}/52")
        c5.showPage()
    c5.save()


def generate_5_hard_benchmark_samples(target_dir: Path = BENCHMARK_SAMPLES_DIR) -> list[Path]:
    """Generate 5 realistic hard exam test files covering all S16 OCR edge cases."""
    target_dir.mkdir(parents=True, exist_ok=True)
    s1 = target_dir / "01_mau_word_gach_chan.docx"
    s2 = target_dir / "02_mau_pdf_2_cot.pdf"
    s3 = target_dir / "03_mau_pdf_scan_mo_bang.pdf"
    s4 = target_dir / "04_mau_anh_chup_nghieng_bong.jpg"
    s5 = target_dir / "05_mau_sach_on_thi_52_trang.pdf"

    _make_sample1_docx(s1)
    _make_skewed_shadow_photo(s4)
    table_png = _make_blurry_table_png_bytes()
    try:
        _create_pdfs_with_fitz(s2, s3, s5, table_png)
    except ImportError:
        _create_pdfs_with_reportlab(s2, s3, s5, table_png)
    return [s1, s2, s3, s4, s5]


def run_benchmark_suite(sample_dir: Path = BENCHMARK_SAMPLES_DIR, out_dir: Path = OUTPUT_DIR) -> dict[str, Any]:
    """Run automated 5-sample Stage 1-5 hardware & accuracy benchmark and save report."""
    tracemalloc.start()
    t0 = time.perf_counter()
    samples = generate_5_hard_benchmark_samples(sample_dir)

    file_metrics: list[dict[str, Any]] = []
    all_qs = []
    for fp in samples:
        ft0 = time.perf_counter()
        info = triage_input_file(fp)
        pages = info["pages"]
        scan_pages = [p for p in pages if p["needs_ocr"]]
        digital_pages = [p for p in pages if not p["needs_ocr"]]
        batches = plan_pdf_batches(pages, batch_size=5, max_batch_size=6) if info["file_type"] == "pdf" else []

        img_profile = ""
        if info["file_type"] == "image":
            raw_b = fp.read_bytes()
            q_info = analyze_image_quality(raw_b)
            img_profile = q_info["profile"]
            clean_scan_image(raw_b)

        qs_found = []
        for p in digital_pages:
            qs_found.extend(extract_questions_offline_regex(p["raw_text"], source_file=fp.name, page_hint=p["page"]))
        all_qs.extend(qs_found)

        file_metrics.append({
            "file": fp.name,
            "type": info["file_type"],
            "total_pages": len(pages),
            "digital_pages": len(digital_pages),
            "ocr_pages": len(scan_pages),
            "ocr_batches": len(batches),
            "underline_hits": sum(int(p.get("underline_hits", 0)) for p in pages),
            "image_profile": img_profile,
            "questions_extracted_offline": len(qs_found),
            "elapsed_ms": round((time.perf_counter() - ft0) * 1000.0, 1),
        })

    propagate_shared_passages(all_qs)
    unique_qs, dups = deduplicate_questions(all_qs)
    audit = audit_questions_5gates(unique_qs)
    out_dir.mkdir(parents=True, exist_ok=True)
    docx_out = export_exambank_to_docx(unique_qs, out_dir / "benchmark_preview.docx")

    _, peak_bytes = tracemalloc.get_traced_memory()
    tracemalloc.stop()

    report = {
        "version": f"S16_OCR_BENCHMARK_{OCR_STUDIO_VERSION}",
        "total_elapsed_ms": round((time.perf_counter() - t0) * 1000.0, 1),
        "peak_python_ram_mb": round(peak_bytes / (1024 * 1024), 2),
        "samples_tested": len(samples),
        "unique_questions_offline": len(unique_qs),
        "duplicates_removed": dups,
        "audit_5gates_pass_rate_pct": audit["pass_rate_pct"],
        "audit_gate_fails": audit["gate_fail_counts"],
        "preview_docx": str(docx_out),
        "files": file_metrics,
    }
    rep_json = out_dir / "benchmark_report.json"
    rep_json.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return report
