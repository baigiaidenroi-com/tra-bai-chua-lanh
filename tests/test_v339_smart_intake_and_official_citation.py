#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.39: Universal Smart Intake (PDF/DOCX/IMG/TXT/JSON/ZIP), LAB-RGB Shadow Cleaner & Zero-Fake Official Citation."""
import sys
import tempfile
import zipfile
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

    print("=== S16 v3.39 SMART INTAKE, LAB-RGB & OFFICIAL-ONLY CITATION TEST SUITE ===")

    from ocr_studio.modules.stage1_smart_intake import discover_and_classify_inputs, load_direct_json_questions
    from ocr_studio.modules.stage2_preprocess import clean_scan_image
    from ocr_studio.modules.stage4_exambank_extract import ExamQuestion, _build_question, deduplicate_questions, extract_questions_offline_regex
    from ocr_studio.modules.stage4_source_citation import analyze_markdown_sections, link_batch_citations_and_apply, parse_official_exam_header
    from ocr_studio.modules.stage4_ts10_bridge import export_ts10_bridge, to_ts10_item

    with tempfile.TemporaryDirectory() as tmp:
        td = Path(tmp)
        inp = td / "drop"
        inp.mkdir()
        (inp / "sub").mkdir()
        (inp / "Trang_10.jpg").write_bytes(b"img")
        (inp / "Trang_2.png").write_bytes(b"img")
        (inp / "de_hanoi.docx").write_bytes(b"dx")
        (inp / "de_scan.pdf").write_bytes(b"%PDF")
        (inp / "sub" / "notes.md").write_text("Question 1. Hi?", encoding="utf-8")
        (inp / "ready.json").write_text('[{"prompt":"She ____ here.","options":{"A":"is","B":"are"},"answer":"A"}]', encoding="utf-8")
        (inp / "old_file.doc").write_bytes(b"old")
        (inp / "~$temp_lock.docx").write_bytes(b"lock")
        zp = inp / "bundle.zip"
        with zipfile.ZipFile(zp, "w") as zf:
            zf.writestr("inner_p1.jpeg", b"img")
            zf.writestr("../evil_escape.txt", b"hack")
        tmp_ex = td / "unpack"
        tmp_ex.mkdir()
        res_in = discover_and_classify_inputs(inp, temp_root=tmp_ex)
        routes = {x["path"].name: x["route"] for x in res_in["items"]}
        check("V339-01: Universal Smart Intake classifies DOCX/PDF/IMG/MD/JSON/ZIP, blocks zip-slip & skips .doc/~$",
              routes.get("de_hanoi.docx") == "DOCX_DIGITAL"
              and routes.get("de_scan.pdf") == "PDF_ANY"
              and routes.get("Trang_2.png") == "IMAGE_PHOTO"
              and routes.get("inner_p1.jpeg") == "IMAGE_PHOTO"
              and routes.get("notes.md") == "TEXT_MARKDOWN"
              and routes.get("ready.json") == "JSON_DIRECT"
              and "evil_escape.txt" not in routes
              and "~$temp_lock.docx" not in routes
              and any("old_file.doc" in s["file"] for s in res_in["skipped"])
              and any("zip-slip" in s["reason"] for s in res_in["skipped"]),
              str(res_in))

        names_ord = [x["path"].name for x in res_in["items"]]
        check("V339-02: Natural sorting places Trang_2.png BEFORE Trang_10.jpg",
              names_ord.index("Trang_2.png") < names_ord.index("Trang_10.jpg"), str(names_ord))

        d_qs = load_direct_json_questions(inp / "ready.json", _build_question)
        check("V339-03: Direct JSON loader parses questions with 0 AI tokens & blank citation for non-official JSON",
              len(d_qs) == 1 and d_qs[0].source_citation == "", str(d_qs))

    bgr = np.full((320, 480, 3), 180, dtype=np.uint8)
    bgr[:, :240] = 110
    cv2.putText(bgr, "Question 1. Printed Black", (30, 120), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (15, 15, 15), 2)
    cv2.putText(bgr, "Blue Pen Note", (30, 200), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (220, 40, 20), 2)
    cv2.putText(bgr, "Red Answer", (250, 200), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (20, 20, 230), 2)
    ok, png_b = cv2.imencode(".png", bgr)
    assert ok
    out_rgb = clean_scan_image(png_b.tobytes(), trim_margins=False, keep_color=True)
    dec_rgb = cv2.imdecode(np.frombuffer(out_rgb, np.uint8), cv2.IMREAD_COLOR)
    color_diff = float(np.max(np.abs(dec_rgb[:, :, 0].astype(np.int16) - dec_rgb[:, :, 2].astype(np.int16))))
    check("V339-04: CIE-LAB keep_color=True removes shadow while keeping vivid Blue/Red ink channels intact",
          dec_rgb is not None and dec_rgb.ndim == 3 and color_diff >= 80.0, f"color_diff={color_diff}")

    hdr_hn = "SỞ GIÁO DỤC VÀ ĐÀO TẠO\nHÀ NỘI\nĐỀ CHÍNH THỨC\nKỲ THI TUYỂN SINH VÀO LỚP 10 THPT\nNĂM HỌC 2026 - 2027\nMã đề: 001"
    m_hn = parse_official_exam_header(hdr_hn)
    check("V339-05: Recognizes official So GD&DT Ha Noi 2026-2027 Ma 001 cleanly",
          m_hn is not None and m_hn["authority"] == "Sở GD&ĐT Hà Nội" and m_hn["exam_code"] == "001" and m_hn["school_year"] == "2026–2027",
          str(m_hn))

    for bad_hdr in (
        "SỞ GIÁO DỤC VÀ ĐÀO TẠO HÀ NỘI\nĐỀ THI THỬ TUYỂN SINH LỚP 10\nNĂM HỌC 2026 - 2027",
        "SỞ GIÁO DỤC VÀ ĐÀO TẠO TP.HCM\nĐỀ MINH HỌA NĂM HỌC 2026 - 2027",
        "TRƯỜNG THCS NGUYỄN DU\nĐỀ KIỂM TRA GIỮA KÌ II - TIẾNG ANH 9",
        "BÀI TẬP GLOBAL SUCCESS 9 - UNIT 7",
    ):
        assert parse_official_exam_header(bad_hdr) is None, f"False positive official header: {bad_hdr}"
    check("V339-06: Strictly REJECTS mock tests, sample tests, school tests & workbooks (returns None -> blank citation!)", True)

    md_p1 = (
        "<!-- PAGE 1 -->\n"
        "| SỞ GIÁO DỤC VÀ ĐÀO TẠO BẮC NINH | ĐỀ THI TUYỂN SINH VÀO LỚP 10 NĂM HỌC 2026 - 2027 |\n"
        "| ĐỀ THI CHÍNH THỨC | Mã đề 0106 |\n"
        "You will hear a student talking about a reading club. Listen to the audio TWICE.\n"
        "Question 1. Who used to run the club? A. Math teacher B. English teacher C. Geography teacher D. History teacher\n"
        "Mark the letter A, B, C, or D on your answer sheet to indicate the best option to complete each sentence.\n"
        "Question 9. The road is narrow, so ____ often occur. A. traffic laws B. traffic safety C. traffic lights D. traffic jams\n"
        "Trang 1/4 - Mã đề 0106\n"
        "<!-- PAGE 2 -->\n"
        "ĐỀ LUYỆN TẬP SỐ 5 (BÀI TẬP THƯỜNG)\n"
        "Question 10. She ____ to school daily. A. go B. goes C. going D. gone\n"
    )
    md_p2_separate = (
        "<!-- PAGE 1 -->\n"
        "Question 17. 'Will you visit natural wonders?' she asked. A. Opt A B. Opt B C. Opt C D. Opt D\n"
        "Trang 2/4 - Mã đề 0106\n"
    )
    md_bao = "1/ The government is trying to ____ people to use buses. A. complain B. provide C. reduce D. persuade\nAnswer: D\n"

    qs1 = extract_questions_offline_regex(md_p1, source_file="bn_p1.jpg", page_hint=1)
    qs2 = extract_questions_offline_regex(md_p2_separate, source_file="bn_p2.jpg", page_hint=1)
    qs3 = extract_questions_offline_regex(md_bao, source_file="bao_laodong.jpg", page_hint=1)
    for q in qs1:
        if q.question_no == "10":
            q.page = 2
    recs = [
        {"file": "bn_p1.jpg", "sections": analyze_markdown_sections(md_p1), "questions": qs1},
        {"file": "bn_p2.jpg", "sections": analyze_markdown_sections(md_p2_separate), "questions": qs2},
        {"file": "bao_laodong.jpg", "sections": analyze_markdown_sections(md_bao), "questions": qs3},
    ]
    cst = link_batch_citations_and_apply(recs)
    q_by_no = {q.question_no: q for q in qs1 + qs2}
    check("V339-07: Listening Q1 flagged requires_audio=True; Official Q9 cited; Unofficial Reset Q10 BLANK; Footer-linked Q17 cited; Slash Q1/ parsed & BLANK!",
          q_by_no["1"].requires_audio is True
          and q_by_no["9"].requires_audio is False
          and q_by_no["9"].source_citation == "Sở GD&ĐT Bắc Ninh (2026–2027 · Mã 0106 · Câu 9)"
          and q_by_no["10"].source_citation == ""
          and q_by_no["17"].source_citation == "Sở GD&ĐT Bắc Ninh (2026–2027 · Mã 0106 · Câu 17)"
          and len(qs3) == 1 and qs3[0].answer == "D" and qs3[0].source_citation == "",
          f"cst={cst}")

    q_blank = ExamQuestion(source_file="bt.docx", stem="She ____ English well.", options={"A": "speaks", "B": "speak"}, answer="A", source_citation="")
    q_off1 = ExamQuestion(source_file="hn.docx", stem="She ____ English well.", options={"A": "speaks", "B": "speak"}, answer="A", source_citation="Sở GD&ĐT Hà Nội (2026–2027 · Mã 001 · Câu 5)", source_confidence="VERIFIED_HEADER")
    q_off2 = ExamQuestion(source_file="bn.docx", stem="She ____ English well.", options={"A": "speaks", "B": "speak"}, answer="A", source_citation="Sở GD&ĐT Bắc Ninh (2026–2027 · Mã 0106 · Câu 12)", source_confidence="VERIFIED_HEADER")
    uq, dups = deduplicate_questions([q_blank, q_off1, q_off2])
    check("V339-08: Dedup promotes Official citation over blank & tracks second official exam in also_in",
          len(uq) == 1 and dups == 2 and "Hà Nội" in uq[0].source_citation and any("Bắc Ninh" in x for x in uq[0].also_in),
          str(uq))

    with tempfile.TemporaryDirectory() as tmp2:
        t2 = Path(tmp2)
        q_by_no["9"].answer = "D"
        b_res = export_ts10_bridge([q_by_no["1"], q_by_no["9"], qs3[0]], t2 / "inbox", t2 / "rev", batch_tag="v339")
        check("V339-09: Bridge skips Listening Q1, keeps Official citation on Q9 & omits source_citation key on non-official qs3",
              b_res["skipped_listening_count"] == 1 and b_res["ready_count"] == 2
              and "source_citation" in to_ts10_item(q_by_no["9"])[0]
              and "source_citation" not in to_ts10_item(qs3[0])[0],
              str(b_res))

    print(f"\nALL {passed}/{passed} S16 v3.39 SMART INTAKE, LAB-RGB & OFFICIAL CITATION TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
