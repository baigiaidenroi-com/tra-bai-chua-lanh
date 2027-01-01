#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Deep-Dive Round-5 Comprehensive Audit Regression Suite (S16 v3.52)."""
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
import docx

ROOT = Path(__file__).resolve().parents[1]
for p in (ROOT, ROOT / "ocr_studio", ROOT / "scripts"):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))

from ocr_studio.main import _safe_stem
from ocr_studio.modules.stage4_audit_repair import audit_questions_5gates
from ocr_studio.modules.stage4_exambank_extract import (
    ExamQuestion,
    extract_questions_offline_regex,
    infer_topic_heuristic,
)
from ocr_studio.modules.stage4_ts10_bridge import to_ts10_item
from ocr_studio.modules.stage5_export_docx import export_exambank_to_docx
import ts10_ocr_pipeline as ts10_pipe


def run_tests() -> int:
    passed = 0

    def check(name: str, cond: bool, detail: str = "") -> None:
        nonlocal passed
        assert cond, f"FAIL [{name}]: {detail}"
        passed += 1
        print(f"  [PASS] {name}")

    print("=== S16 v3.52 DEEP-DIVE ROUND-5 AUDIT REGRESSION SUITE ===")

    # 1. Lowercase a./b./c./d., parenthesized (A)..(D), Question 1 -, and "grade A." inside stem!
    q_lc = extract_questions_offline_regex("Question 2. Choose:\na. go   b. went   c. gone   d. going\nAnswer: B", "t.docx")
    check("R5-OPT-LOWER: Parses lowercase a./b./c./d. options",
          len(q_lc) == 1 and q_lc[0].options == {"A": "go", "B": "went", "C": "gone", "D": "going"}, str(q_lc))

    q_par = extract_questions_offline_regex("Question 3. Choose:\n(A) cat   (B) dog   (C) bird   (D) fish\nAnswer: C", "t.docx")
    check("R5-OPT-PAREN: Parses parenthesized (A)..(D) options",
          len(q_par) == 1 and q_par[0].options == {"A": "cat", "B": "dog", "C": "bird", "D": "fish"}, str(q_par))

    q_ga = extract_questions_offline_regex(
        "Question 4. She got grade A. Which word differs?\nA. work<u>ed</u>   B. watch<u>ed</u>   C. play<u>ed</u>   D. wash<u>ed</u>\nAnswer: C",
        "t.docx",
    )
    check("R5-OPT-GRADE-A: Does not truncate stem on 'grade A.' before real options",
          len(q_ga) == 1 and "grade A. Which word differs?" in q_ga[0].stem and len(q_ga[0].options) == 4, str(q_ga))

    q_dash = extract_questions_offline_regex("Question 1 - She ____ happy.\nA. look   B. looks   C. looking   D. looked\nAnswer: B", "t.docx")
    check("R5-Q-DASH: Parses 'Question 1 -' dash separator",
          len(q_dash) == 1 and q_dash[0].answer == "B" and len(q_dash[0].options) == 4, str(q_dash))

    # 2. infer_topic_heuristic no longer misclassifies Reading/WordForm/Rewrite with <u>
    pas = "Parks in Ho Chi Minh City are vital. Many students visit them after school so they can relax."
    check("R5-HEUR-READING: Reading pronoun '<u>they</u> refers to' -> Reading_Comprehension",
          infer_topic_heuristic("The word <u>they</u> in line 3 refers to ____.", {"A": "students", "B": "teachers", "C": "parks", "D": "trees"}, pas) == "Reading_Comprehension")
    check("R5-HEUR-WF: Word form with <u> -> Word_Formation",
          infer_topic_heuristic("Give the correct form of the word <u>pollute</u>:", {}, "") == "Word_Formation")
    check("R5-HEUR-RW: Sentence transformation with <u> -> Sentence_Transformation",
          infer_topic_heuristic("Rewrite the sentence keeping <u>the same meaning</u>:", {}, "") == "Sentence_Transformation")

    # 3. MCQ answer normalization ('C.', 'c)', 'C. played', ' C ') -> 'C' in bridge & 5-Gate audit
    for raw_ans in ("C.", "c)", "C. played", " C "):
        q_ans = ExamQuestion(
            id="TS01_ANS", source_file="x.docx", topic="Phonetics_Pronunciation", ts10_topic="01", difficulty=1,
            stem="Choose different underlined part:",
            options={"A": "work<u>ed</u>", "B": "watch<u>ed</u>", "C": "play<u>ed</u>", "D": "wash<u>ed</u>"},
            ipa=["/wɜːkt/", "/wɒtʃt/", "/pleɪd/", "/wɒʃt/"], answer=raw_ans, formula="Quy tắc -ed", has_underline=True,
        )
        it, miss = to_ts10_item(q_ans)
        aud = audit_questions_5gates([q_ans])
        perrs = ts10_pipe.validate_item(it, 1)
        check(f"R5-ANS-NORM({raw_ans!r}): Normalizes cleanly to 'C' across bridge/5-Gate/ts10_pipe",
              it["answer"] == "C" and not miss and aud["passed_count"] == 1 and not perrs,
              f"it={it['answer']}, miss={miss}, aud={aud['failed_records']}, perrs={perrs}")

    # 4. _safe_stem collision protection (same base name different ext or Unicode accents)
    s_docx = _safe_stem(Path("de_thi_hk2.docx"))
    s_pdf = _safe_stem(Path("de_thi_hk2.pdf"))
    s_vn1 = _safe_stem(Path("đề 1.pdf"))
    s_vn2 = _safe_stem(Path("de 1.pdf"))
    check("R5-STEM-UNIQ: Collision-proof _safe_stem separates .docx/.pdf and accented names",
          len({s_docx, s_pdf, s_vn1, s_vn2}) == 4, f"{s_docx}, {s_pdf}, {s_vn1}, {s_vn2}")

    # 5. Native underline inside Answer Key table cell (stage5_export_docx.py)
    with tempfile.TemporaryDirectory() as tmp:
        out_dx = Path(tmp) / "ak_underline.docx"
        q_ak = ExamQuestion(
            source_file="t.docx", stem="Choose:", options={"A": "work<u>ed</u>"},
            answer="A", explanation="work<u>ed</u> ends in /k/ => /t/.", has_underline=True,
        )
        export_exambank_to_docx([q_ak], out_dx)
        d = docx.Document(str(out_dx))
        tbl_u = [r.text for row in d.tables[0].rows for cell in row.cells for p in cell.paragraphs for r in p.runs if r.underline]
        tbl_txt = " ".join(cell.text for row in d.tables[0].rows for cell in row.cells)
        check("R5-DOCX-AK-U: Renders <u> natively inside Answer Key table with zero literal tags",
              "ed" in tbl_u and "<u>" not in tbl_txt, f"u={tbl_u}, txt={tbl_txt}")

    # 6. Admin TS10 UI fixes + CAI_DAT python -m pip + HANDOVER sync check
    jts = (ROOT / "frontend/js_admin_ts10.js").read_text(encoding="utf-8")
    check("R5-ADM-TS10: No stale 06/06/2027; uses dynamic examDateIso, normalized quote & revokeObjectURL",
          "06/06/2027" not in jts and "rd.examDateIso || '2027-06-01'" in jts and "URL.revokeObjectURL(dlUrl)" in jts and "replace(/\\s+/g, ' ')" in jts)

    cai = (ROOT / "ocr_studio/CAI_DAT_1_CLICK.bat").read_text(encoding="utf-8")
    check("R5-BAT-PIP: Uses `python.exe -m pip install -r requirements.txt`",
          '".venv\\Scripts\\python.exe" -m pip install -r requirements.txt' in cai)

    ho = (ROOT / "docs/HANDOVER.md").read_text(encoding="utf-8")
    check("R5-HANDOVER: docs/HANDOVER.md telemetry synced to v3.52", "v3.52" in ho and "BLD-20270101-S16-v3.52" in ho)

    print(f"\nALL {passed}/{passed} S16 v3.52 DEEP-DIVE ROUND-5 AUDIT TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
