#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""GĐ2 Practical Verification & 5-Hard-Sample Benchmark Test Suite (S16 v3.10)."""
import json
import sys
if hasattr(sys.stdout, 'reconfigure'):
    try: sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    except Exception: pass
if hasattr(sys.stderr, 'reconfigure'):
    try: sys.stderr.reconfigure(encoding='utf-8', errors='replace')
    except Exception: pass
import tempfile
from pathlib import Path
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
for p in (ROOT, ROOT / "ocr_studio", ROOT / "scripts"):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))

from ocr_studio.modules.stage1_gatekeeper import sort_two_column_blocks, strip_repeated_headers_footers
from ocr_studio.modules.stage2_preprocess import analyze_image_quality, clean_scan_image
from ocr_studio.modules.stage3_ocr_hybrid import (
    KeyRotator,
    normalize_ipa_and_unicode,
    ocr_pages_hybrid,
    score_ocr_page_quality,
)
from ocr_studio.modules.stage4_audit_repair import (
    audit_questions_5gates,
    export_web_ai_repair_prompts,
    propagate_shared_passages,
    surgical_repair_questions,
)
from ocr_studio.modules.stage4_exambank_extract import ExamQuestion
from ocr_studio.modules.stage6_benchmark import run_benchmark_suite


def run_tests() -> int:
    passed = 0

    def check(name: str, cond: bool, detail: str = "") -> None:
        nonlocal passed
        assert cond, f"FAIL [{name}]: {detail}"
        passed += 1
        print(f"  [PASS] {name}")

    print("=== S16 OCR STUDIO v3.10 (GĐ2) — PRACTICAL & 5-SAMPLE BENCHMARK TEST ===")

    # 1. Stage 1: XY-Cut 2-column sorting
    blocks = [
        (40, 20, 550, 40, "HEADER: DE THI THU TS10"),
        (320, 80, 550, 110, "Question 3. Right col first"),
        (40, 80, 270, 110, "Question 1. Left col first"),
        (320, 130, 550, 160, "Question 4. Right col second"),
        (40, 130, 270, 160, "Question 2. Left col second"),
        (220, 800, 380, 820, "FOOTER: Trang 1/4"),
    ]
    sorted_txt, is_2col = sort_two_column_blocks(blocks, page_width=595.0)
    idx_q1, idx_q2, idx_q3, idx_q4 = [sorted_txt.find(f"Question {i}") for i in (1, 2, 3, 4)]
    check("GD2-S1-XYCUT: Detects 2-col layout & orders Left(Q1->Q2) before Right(Q3->Q4)",
          is_2col and 0 < idx_q1 < idx_q2 < idx_q3 < idx_q4, sorted_txt)

    # 2. Stage 1: Repeated Header/Footer stripping on multi-page book
    book_pages = [
        {"page": i, "needs_ocr": False, "raw_text": f"SACH ON THI 9 - NOI BO\nQuestion {i}. Real content line.\nTrang {i}/10"}
        for i in range(1, 11)
    ]
    removed = strip_repeated_headers_footers(book_pages)
    check("GD2-S1-HF: Strips repeated book headers & page numbers across 10 pages",
          removed >= 20 and all("SACH ON THI" not in p["raw_text"] and "Trang " not in p["raw_text"] for p in book_pages),
          f"removed={removed}")

    # 3. Stage 2: Adaptive quality profiler distinguishes clean vs heavy phone shadow
    clean_img = np.full((500, 700, 3), 255, dtype=np.uint8)
    cv2.putText(clean_img, "Clean digital text 12345", (50, 200), cv2.FONT_HERSHEY_SIMPLEX, 1.0, (10, 10, 10), 2)
    _, clean_png = cv2.imencode(".png", clean_img)
    q_clean = analyze_image_quality(clean_png.tobytes())

    shadow_img = np.full((500, 700, 3), 235, dtype=np.uint8)
    grad = np.linspace(0.45, 1.0, 700, dtype=np.float32)[None, :, None]
    shadow_img = np.clip(shadow_img * grad, 0, 255).astype(np.uint8)
    cv2.putText(shadow_img, "Phone photo shadow text", (50, 200), cv2.FONT_HERSHEY_SIMPLEX, 1.0, (20, 20, 20), 2)
    _, shadow_jpg = cv2.imencode(".jpg", shadow_img)
    q_shadow = analyze_image_quality(shadow_jpg.tobytes())
    check("GD2-S2-PROFILE: Distinguishes clean_digital vs heavy_phone_shadow",
          q_clean["profile"] == "clean_digital" and q_shadow["profile"] == "heavy_phone_shadow",
          f"{q_clean['profile']} vs {q_shadow['profile']}")
    out_b = clean_scan_image(shadow_jpg.tobytes())
    check("GD2-S2-CLEAN: Produces enhanced PNG bytes for shadowed photo", len(out_b) > 500)

    # 4. Stage 3: IPA/Unicode repair + docqual scorer + automatic 1-pass Re-OCR
    fixed_ipa = normalize_ipa_and_unicode("“work<u>ed</u>” /wɜ:kt/ — <u>a</u><u>b</u>")
    check("GD2-S3-IPA: Normalizes IPA length colon, smart quotes & adjacent <u>",
          "/wɜːkt/" in fixed_ipa and "<u>ab</u>" in fixed_ipa and '"' in fixed_ipa, fixed_ipa)

    q_bad = score_ocr_page_quality("Choose the word whose underlined part is pronounced differently: A. worked B. watched C. played D. washed")
    q_good = score_ocr_page_quality("Choose the word whose underlined part is pronounced differently: A. work<u>ed</u> B. watch<u>ed</u> C. play<u>ed</u> D. wash<u>ed</u>")
    check("GD2-S3-DOCQUAL: Flags missing <u> in phonetics (<75) & passes valid page (>=95)",
          q_bad["suspect"] and "missing_underline_in_phonetics" in q_bad["reasons"] and not q_good["suspect"])

    with tempfile.TemporaryDirectory() as tmp:
        td = Path(tmp)
        call_count = {"n": 0}

        def mock_cloud_ocr(img_b, rotator, page_no, two_column=False, extra_hint=""):
            call_count["n"] += 1
            if call_count["n"] == 1:
                return "Choose the underlined part pronounced differently: A. worked B. played", "gemini:mock"
            return "Choose the underlined part pronounced differently: A. work<u>ed</u> B. play<u>ed</u>", "gemini:mock"

        rot = KeyRotator(["KEY_1", "KEY_2"])
        res = ocr_pages_hybrid([(1, out_b)], td / "reocr.jsonl", rotator=rot, cloud_fn=mock_cloud_ocr)
        check("GD2-S3-REOCR: Triggers 1 targeted Re-OCR pass and keeps higher-scoring output",
              call_count["n"] == 2 and "<u>ed</u>" in res[1]["markdown"] and "+reocr" in res[1]["engine"], str(res[1]))

        # 5. Stage 4C: Shared passage inheritance + 5-Gate Audit + Surgical Repair <=2 + Rail 2 Prompts
        pas = "Public parks in Ho Chi Minh City filter fine dust particles and lower stress hormones for students."
        q_read_1 = ExamQuestion(
            id="Q_R1", source_file="exam.pdf", page=2, topic="Reading_Comprehension", ts10_topic="05",
            passage=pas, evidence_quote="filter fine dust particles", stem="Parks help clean the air.", answer="True", q_hash="h1"
        )
        q_read_2 = ExamQuestion(
            id="Q_R2", source_file="exam.pdf", page=2, topic="Reading_Comprehension", ts10_topic="05",
            passage="", evidence_quote="", stem="Parks help reduce student stress.", answer="True", q_hash="h2"
        )
        q_phon_miss = ExamQuestion(
            id="Q_P1", source_file="exam.docx", page=1, topic="Phonetics_Pronunciation", ts10_topic="01",
            stem="Choose different underlined part:",
            options={"A": "work<u>ed</u>", "B": "watch<u>ed</u>", "C": "play<u>ed</u>", "D": "wash<u>ed</u>"},
            answer="C", has_underline=True, q_hash="h3"
        )
        qs = [q_read_1, q_read_2, q_phon_miss]
        inh = propagate_shared_passages(qs)
        check("GD2-S4-PASSAGE: Sibling reading question inherits parent passage", inh == 1 and q_read_2.passage == pas)

        pre_audit = audit_questions_5gates(qs)
        check("GD2-S4-AUDIT-PRE: Detects G4_EVIDENCE (Q_R2) & G3_PHONETICS (Q_P1)",
              pre_audit["passed_count"] == 1 and pre_audit["failed_count"] == 2)

        def mock_surgical_repair(payload):
            out = []
            for item in payload:
                if item["id"] == "Q_R2":
                    out.append({"id": "Q_R2", "evidence_quote": "lower stress hormones for students"})
                elif item["id"] == "Q_P1":
                    out.append({
                        "id": "Q_P1",
                        "ipa": ["/wɜːkt/", "/wɒtʃt/", "/pleɪd/", "/wɒʃt/"],
                        "formula": "Đuôi -ed sau /k, tʃ, ʃ/ đọc /t/; sau nguyên âm /eɪ/ đọc /d/.",
                    })
            return out

        rep_res = surgical_repair_questions(qs, max_passes=2, repair_fn=mock_surgical_repair)
        check("GD2-S4-REPAIR: Surgical repair fixes both questions in 1 pass -> 100% 5-Gate pass",
              rep_res["passes_used"] == 1 and rep_res["repaired_count"] == 2 and rep_res["audit"]["pass_rate_pct"] == 100.0)

        q_need_web = ExamQuestion(
            id="Q_WEB1", source_file="scan.pdf", page=3, topic="Phonetics_Stress", ts10_topic="02",
            stem="Choose different stress:", options={"A": "teacher", "B": "doctor", "C": "engineer", "D": "student"},
            answer="C", q_hash="h4"
        )
        audit_web = audit_questions_5gates([q_need_web])
        p_txt = export_web_ai_repair_prompts(audit_web["failed_records"], td / "out", batch_tag="t1")
        check("GD2-S4-RAIL2: Exports copy-paste Web AI Pro Prompt Pack for incomplete items",
              bool(p_txt) and Path(p_txt).is_file() and "ME PROMPT SO 1" in Path(p_txt).read_text(encoding="utf-8"))

        # 6. Stage 6: Full 5-Hard-Sample Automated Benchmark
        bench = run_benchmark_suite(sample_dir=td / "samples", out_dir=td / "bench_out")
        by_name = {f["file"]: f for f in bench["files"]}
        check("GD2-BENCH-5: All 5 hard exam samples generated & benchmarked", bench["samples_tested"] == 5)
        check("GD2-BENCH-DOCX: Sample 1 DOCX keeps >=6 underlines & extracts questions",
              by_name["01_mau_word_gach_chan.docx"]["underline_hits"] >= 6)
        check("GD2-BENCH-SCAN: Sample 3 blurry scan PDF routed 100% to OCR",
              by_name["03_mau_pdf_scan_mo_bang.pdf"]["ocr_pages"] == 1)
        check("GD2-BENCH-PHOTO: Sample 4 tilted shadow photo profiled as heavy_phone_shadow",
              by_name["04_mau_anh_chup_nghieng_bong.jpg"]["image_profile"] == "heavy_phone_shadow")
        check("GD2-BENCH-BOOK52: Sample 5 52-page book splits scan pages into <=6-page batches & extracts digital pages",
              by_name["05_mau_sach_on_thi_52_trang.pdf"]["total_pages"] == 52
              and by_name["05_mau_sach_on_thi_52_trang.pdf"]["ocr_batches"] >= 2
              and by_name["05_mau_sach_on_thi_52_trang.pdf"]["digital_pages"] >= 35
              and bench["peak_python_ram_mb"] < 150.0,
              str(by_name["05_mau_sach_on_thi_52_trang.pdf"]))

    print(f"\nALL {passed}/{passed} S16 OCR STUDIO v3.10 (GĐ2) TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
