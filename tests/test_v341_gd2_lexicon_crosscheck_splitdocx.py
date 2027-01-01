#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.41 (GĐ 2): Stress/Phonetics Lexicon, 2nd-Pass Examiner Cross-Check, Split DOCX & Live ETA."""
import sys
import tempfile
from pathlib import Path
import docx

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

    print("=== S16 v3.41 (GĐ 2) LEXICON, EXAMINER CROSS-CHECK, SPLIT DOCX & ETA SUITE ===")

    from ocr_studio.modules.stage4_academic_crosscheck import crosscheck_hard_questions, post_process_exam_bank
    from ocr_studio.modules.stage4_exambank_extract import ExamQuestion
    from ocr_studio.modules.stage4_phonetics_lexicon import verify_stress_and_phonetics_lexicon
    from ocr_studio.modules.stage5_export_docx import export_split_docx_bundles

    # 1. Exact An Giang Q4 Stress Trap: hurricane (1) vs disaster (2), tornado (2), volcano (2) -> AI hallucinated D, Lexicon fixes to A!
    q_ag4 = ExamQuestion(
        id="AG_Q4", source_file="ag.docx", question_no="4", topic="Phonetics_Stress", ts10_topic="02",
        stem="Choose the word with different primary stress:",
        options={"A": "hurricane", "B": "disaster", "C": "tornado", "D": "volcano"},
        ipa=["a", "b", "c", "d"], answer="D",
    )
    # 2. Exact Ha Noi Q7 & Q8 Stress Traps: character(1)/suddenly(1)/engineer(3)/regular(1) -> C; biology(2)/community(2)/emotional(2)/recognition(3) -> D!
    q_hn7 = ExamQuestion(
        id="HN_Q7", source_file="hn.jpg", question_no="7", topic="Phonetics_Stress", ts10_topic="02",
        stem="Choose different primary stress:",
        options={"A": "character", "B": "suddenly", "C": "engineer", "D": "regular"},
        answer="A",
    )
    q_hn8 = ExamQuestion(
        id="HN_Q8", source_file="hn.jpg", question_no="8", topic="Phonetics_Stress", ts10_topic="02",
        stem="Choose different primary stress:",
        options={"A": "biology", "B": "community", "C": "emotional", "D": "recognition"},
        answer="B",
    )
    # 3. Exact Ha Noi Q9 Silent-H Trap & An Giang Q2 /ɪ/ vs /aɪ/ Trap & CH trap!
    q_hn9 = ExamQuestion(
        id="HN_Q9", source_file="hn.jpg", question_no="9", topic="Phonetics_Pronunciation", ts10_topic="01",
        stem="Choose different underlined sound:",
        options={"A": "<u>h</u>onesty", "B": "<u>h</u>onour", "C": "<u>h</u>olography", "D": "ex<u>h</u>austed"},
        answer="A",
    )
    q_ag2 = ExamQuestion(
        id="AG_Q2", source_file="ag.docx", question_no="2", topic="Phonetics_Pronunciation", ts10_topic="01",
        stem="Choose different underlined sound:",
        options={"A": "tr<u>i</u>p", "B": "r<u>i</u>ver", "C": "l<u>i</u>fe", "D": "c<u>i</u>ty"},
        answer="A",
    )
    q_ch = ExamQuestion(
        id="TS_CH", source_file="bt.docx", question_no="1", topic="Phonetics_Pronunciation", ts10_topic="01",
        stem="Choose different underlined sound:",
        options={"A": "<u>ch</u>emistry", "B": "s<u>ch</u>ool", "C": "<u>ch</u>ildren", "D": "stoma<u>ch</u>"},
        answer="A",
    )
    res_lex = verify_stress_and_phonetics_lexicon([q_ag4, q_hn7, q_hn8, q_hn9, q_ag2, q_ch])
    check("V341-01: Stress Lexicon fixes An Giang Q4 (hurricane=A) & Ha Noi Q7 (engineer=C), Q8 (recognition=D) with real IPA",
          res_lex["stress_fixed"] == 3 and q_ag4.answer == "A" and q_hn7.answer == "C" and q_hn8.answer == "D"
          and q_ag4.ipa[0] == "/ˈhʌrɪkeɪn/", f"lex={res_lex}, ag4={q_ag4.answer}/{q_ag4.ipa}")

    check("V341-02: Underlined Sound Verifier fixes Silent-H (holography=C), Vowel-i (life=C) & CH (children=C)",
          res_lex["vowel_fixed"] == 3 and q_hn9.answer == "C" and q_ag2.answer == "C" and q_ch.answer == "C",
          f"hn9={q_hn9.answer}, ag2={q_ag2.answer}, ch={q_ch.answer}")

    # 4. 2nd-Pass Examiner Cross-Check fixes exact An Giang Q26 (`my son ... give them a hand` -> D. them -> him!) & skips already verified IDs!
    q_ag26 = ExamQuestion(
        id="AG_Q26", source_file="ag.docx", question_no="26", topic="Error_Identification", ts10_topic="03",
        stem="<u>Whenever</u> my son has some troubles <u>solving</u> the problems, I am willing <u>to give</u> <u>them</u> a hand.",
        options={"A": "Whenever", "B": "solving", "C": "to give", "D": "them"},
        answer="B", explanation="Wrong pass-1 guess",
        source_citation="Sở GD&ĐT An Giang (2022–2023 · Mã 001 · Câu 26)",
    )
    q_read_guard = ExamQuestion(
        id="RD_Q1", source_file="ag.docx", question_no="21", topic="Reading_Comprehension", ts10_topic="05",
        passage="Schools bought TV sets but rarely used them properly in classrooms.",
        evidence_quote="rarely used them properly in classrooms.",
        stem="The text is about ____.", options={"A": "TV at schools", "B": "Books"}, answer="A",
    )

    seen_ids = []
    def mock_examiner(payload):
        seen_ids.extend(x["id"] for x in payload)
        return [
            {"id": "AG_Q26", "answer": "D", "explanation": "'my son' là danh từ số ít nên đại từ phải là 'him', không dùng 'them'."},
            # Try to inject non-verbatim quote on RD_Q1 -> safe guard MUST ignore bad quote!
            {"id": "RD_Q1", "answer": "A", "evidence_quote": "HALLUCINATED QUOTE NOT IN PASSAGE"},
        ]

    cc = crosscheck_hard_questions([q_ag4, q_ag26, q_read_guard], verified_ids=res_lex["verified_ids"], call_fn=mock_examiner)
    check("V341-03: 2nd-Pass Examiner Cross-Check skips verified AG_Q4, fixes AG_Q26 (B -> D 'them -> him') & rejects non-verbatim quote",
          "AG_Q4" not in seen_ids and "AG_Q26" in seen_ids and cc["fixed"] >= 1
          and q_ag26.answer == "D" and "him" in q_ag26.explanation
          and q_read_guard.evidence_quote == "rarely used them properly in classrooms.",
          f"cc={cc}, seen={seen_ids}, q26={q_ag26.answer}")

    # 5. Unified post_process_exam_bank runs offline cleanly (no AI crash) and fixes deterministic items
    q_ed_bad = ExamQuestion(source_file="ag.docx", question_no="1", topic="Phonetics_Pronunciation", ts10_topic="01", stem="Choose:",
                            options={"A": "dress<u>ed</u>", "B": "hik<u>ed</u>", "C": "advanc<u>ed</u>", "D": "rest<u>ed</u>"}, answer="A")
    q_st_bad = ExamQuestion(source_file="ag.docx", question_no="4", topic="Phonetics_Stress", ts10_topic="02", stem="Choose:",
                            options={"A": "hurricane", "B": "disaster", "C": "tornado", "D": "volcano"}, answer="D")
    pp = post_process_exam_bank([q_ed_bad, q_st_bad], run_crosscheck=False)
    check("V341-04: Unified post_process_exam_bank fixes both -ed (D) & Stress Lexicon (A) cleanly in 1 pass",
          pp["ed_s_fixed"] == 1 and pp["lexicon_stress_fixed"] == 1 and q_ed_bad.answer == "D" and q_st_bad.answer == "A", str(pp))

    # 6. Smart Split DOCX Exporter creates both theo_chuyen_de/ and theo_nguon_de/ cleanly with Windows-safe filenames!
    with tempfile.TemporaryDirectory() as tmp:
        out_dir = Path(tmp)
        q_ag4.source_citation = "Sở GD&ĐT An Giang (2022–2023 · Mã 001 · Câu 4)"
        q_hn7.source_citation = "Sở GD&ĐT Hà Nội (2026–2027 · Mã 017 · Câu 7)"
        q_ch.source_citation = ""
        sp = export_split_docx_bundles([q_ag4, q_hn7, q_ag26, q_ch], out_dir)
        t_dir, s_dir = Path(sp["topic_dir"]), Path(sp["source_dir"])
        check("V341-05: Split DOCX creates theo_chuyen_de/ (3 topics) & theo_nguon_de/ (An Giang, Ha Noi, bt) with valid .docx",
              sp["by_topic_count"] == 3 and sp["by_source_count"] == 3
              and (t_dir / "02_Trong_Am.docx").is_file()
              and any("An_Giang" in f for f in sp["source_files"])
              and any("Ha_Noi" in f for f in sp["source_files"])
              and len(docx.Document(str(t_dir / "02_Trong_Am.docx")).paragraphs) >= 3,
              str(sp))

    print(f"\nALL {passed}/{passed} S16 v3.41 (GĐ 2) LEXICON, CROSS-CHECK & SPLIT DOCX TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
