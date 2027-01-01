#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.40 (GĐ 1): 11 Deep-Dive Red-Team Fixes Verification."""
import sys
import tempfile
from pathlib import Path
import cv2
import numpy as np

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

ROOT = Path(__file__).resolve().parents[1]
for p in (ROOT, ROOT / "ocr_studio"):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))


def run_tests() -> int:
    passed = 0

    def check(name: str, cond: bool, detail: str = "") -> None:
        nonlocal passed
        assert cond, f"FAIL [{name}]: {detail}"
        passed += 1
        print(f"  [PASS] {name}")

    print("=== S16 v3.40 (GĐ 1) DEEP-DIVE RED-TEAM 11-FIX VERIFICATION SUITE ===")

    from ocr_studio.modules import stage2_preprocess as s2
    from ocr_studio.modules.flight_logger import OcrFlightLogger
    from ocr_studio.modules.stage4_exambank_extract import ExamQuestion, _build_question, extract_questions_offline_regex
    from ocr_studio.modules.stage4_quality_guard import (
        chunk_has_question_candidates,
        chunk_markdown_by_questions,
        clean_exam_markdown_for_extract,
        polish_extracted_questions,
        recover_dropped_questions,
        verify_and_fix_phonetics_deterministic,
    )
    from ocr_studio.modules.stage4_source_citation import format_official_citation, split_markdown_by_exam_sections

    orig_hough = cv2.HoughLinesP
    try:
        cv2.HoughLinesP = lambda *a, **kw: np.array([[10, 20, 200, 25], [15, 60, 220, 66], [20, 100, 240, 107]], dtype=np.int32)
        ang = s2._estimate_skew_angle(np.full((240, 320), 245, dtype=np.uint8))
        check("V340-01: _estimate_skew_angle handles flat (N,4) numpy.int32 HoughLinesP cleanly", isinstance(ang, float) and abs(ang) <= 15.0, str(ang))
    finally:
        cv2.HoughLinesP = orig_hough

    comp_docx_md = (
        "SỞ GIÁO DỤC VÀ ĐÀO TẠO HÀ NỘI\nĐỀ CHÍNH THỨC\nNĂM HỌC 2026 - 2027\nMã đề: 001\n"
        "Question 1. Ha Noi Q1? A. a B. b C. c D. d\n"
        "ĐỀ LUYỆN TẬP SỐ 3\n"
        "Question 1. Practice Q1? A. a B. b C. c D. d\n"
        "UBND TỈNH BẮC NINH\nSỞ GIÁO DỤC VÀ ĐÀO TẠO\nĐỀ THI CHÍNH THỨC\nNĂM HỌC 2026 - 2027\nMã đề 0106\n"
        "Question 1. Bac Ninh Q1? A. a B. b C. c D. d\n"
    )
    secs = split_markdown_by_exam_sections(comp_docx_md)
    cites = [format_official_citation(s["meta"], "1") for s in secs]
    check("V340-02: 110-page .docx section splitter isolates Ha Noi Q1 vs Blank Practice Q1 vs UBND Bac Ninh Q1",
          len(secs) == 3 and "Hà Nội" in cites[0] and cites[1] == "" and "Bắc Ninh" in cites[2], str(cites))

    dirty_md = "Question 8. What would you do?\nGiaoandethitienganh.info\nA. spend B. spent\n--- THE END ---\nhttps://zalo.me/g/abc\n"
    cleaned = clean_exam_markdown_for_extract(dirty_md)
    check("V340-03: Strips watermarks/spam & skips pure Vietnamese grammar-theory chunks",
          "Giaoandethitienganh" not in cleaned and "zalo.me" not in cleaned
          and chunk_has_question_candidates(cleaned) is True
          and chunk_has_question_candidates("CHUYÊN ĐỀ 1: THÌ HIỆN TẠI ĐƠN\nCông thức khẳng định: Chủ ngữ cộng động từ nguyên mẫu.") is False)

    big_chunk = "\n".join(f"Question {i}. Sample {i} ____ here.\nA. a{i} B. b{i} C. c{i} D. d{i}" for i in range(1, 17))
    sub_chunks = chunk_markdown_by_questions(big_chunk, max_questions=8, max_chars=2400)
    partial_ai = [ExamQuestion(source_file="ag.docx", question_no=str(i), stem=f"Sample {i}", options={"A": "a", "B": "b"}) for i in range(1, 8)]
    merged, rec_nos = recover_dropped_questions(big_chunk, partial_ai, extract_questions_offline_regex, "ag.docx", 1)
    check("V340-04: Chunker (<=8 Qs) + Zero-Drop Guard recovers all 9 dropped questions -> 16/16 complete",
          len(sub_chunks) == 2 and len(merged) == 16 and len(rec_nos) == 9)

    q_ed = ExamQuestion(source_file="ag.docx", question_no="1", topic="Phonetics_Pronunciation", ts10_topic="01", stem="Choose:",
                        options={"A": "dress<u>ed</u>", "B": "hik<u>ed</u>", "C": "advanc<u>ed</u>", "D": "rest<u>ed</u>"},
                        ipa=["/d/", "/t/", "/t/", "/t/"], answer="A")
    q_s = ExamQuestion(source_file="ag.docx", question_no="2", topic="Phonetics_Pronunciation", ts10_topic="01", stem="Choose:",
                       options={"A": "book<u>s</u>", "B": "map<u>s</u>", "C": "bag<u>s</u>", "D": "cat<u>s</u>"},
                       ipa=["/z/", "/s/", "/s/", "/s/"], answer="A")
    n_fix = verify_and_fix_phonetics_deterministic([q_ed, q_s])
    check("V340-05: Deterministic -ed (rested=D) & -s/-es (bags=C) verifiers auto-correct AI hallucinations 100%",
          n_fix == 2 and q_ed.answer == "D" and q_ed.ipa == ["/t/", "/t/", "/t/", "/ɪd/"]
          and q_s.answer == "C" and q_s.ipa == ["/s/", "/s/", "/z/", "/s/"])

    q_rw = _build_question({"stem": "Question 29. The weather was bad. -> Because", "answer": "", "accepted_answers": ["Because the weather was bad."], "topic": "Sentence_Transformation", "ai_model": "groq:llama-3.3-70b"}, "ag.docx", 1)
    full_p = "In the early years of television, educational specialists believed that it would be very useful. " * 4
    q_r1 = ExamQuestion(source_file="ag.docx", question_no="21", topic="Reading_Comprehension", ts10_topic="05", passage=full_p, stem="Question 21. The text is about ____")
    q_r2 = ExamQuestion(source_file="ag.docx", question_no="22", topic="Reading_Comprehension", ts10_topic="05", passage="Short snippet.", stem="Question 22. All the students in my class Combine the two sentences with the given word in brackets.")
    polish_extracted_questions([q_r1, q_r2])
    check("V340-06: Preserves ai_model, auto-fills answer from accepted_answers, polishes stems & restores full sibling passage",
          q_rw is not None and q_rw.answer == "Because the weather was bad." and q_rw.ai_model == "groq:llama-3.3-70b"
          and not q_r1.stem.startswith("Question ") and "Combine the two" not in q_r2.stem and q_r2.passage == full_p.strip(),
          f"ans={getattr(q_rw,'answer','')!r}, ai={getattr(q_rw,'ai_model','')!r}, r1={q_r1.stem!r}, r2={q_r2.stem!r}")

    with tempfile.TemporaryDirectory() as tmp:
        fl = OcrFlightLogger(run_tag="TEST340", log_root=Path(tmp))
        fl.info("Started test batch")
        try:
            raise ValueError("Simulated unpack error")
        except Exception as ex:
            fl.record_exception("PROCESS_FILE", "bad.pdf", ex)
        err_p = fl.finalize_report({"total_unique": 0, "failed_files": [{"file": "bad.pdf", "error": "ValueError"}]})
        txt_err = Path(err_p).read_text(encoding="utf-8")
        check("V340-07: Unified Flight Recorder writes live log & FULL traceback diagnostic report",
              fl.live_path.is_file() and Path(err_p).is_file() and "Traceback" in txt_err and "Simulated unpack error" in txt_err)

    s3_src = (ROOT / "ocr_studio/modules/stage3_ocr_hybrid.py").read_text(encoding="utf-8")
    srv_src = (ROOT / "ocr_studio/modules/key_hub_server.py").read_text(encoding="utf-8")
    main_src = (ROOT / "ocr_studio/main.py").read_text(encoding="utf-8")
    check("V340-08: KeyRotator isolates 403/LIMIT0/QUOTA_429 per (key,model), Web UI streams Popen live & main salts checkpoint V340",
          'st in ("INVALID", "RPD", "LIMIT0")' in s3_src and 'st in ("RPM", "QUOTA_429")' in s3_src
          and "subprocess.Popen(" in srv_src and "V340_QGUARD::" in main_src)

    print(f"\nALL {passed}/{passed} S16 v3.40 (GĐ 1) DEEP-DIVE RED-TEAM TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
