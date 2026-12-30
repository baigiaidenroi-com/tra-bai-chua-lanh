#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Deep-Dive Round-4 Real-World Crash Prevention Suite (S16 v3.15 — 7 Critical Fixes)."""
import io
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
import docx
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
for p in (ROOT, ROOT / "ocr_studio", ROOT / "scripts"):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))

from ocr_studio.main import run_full_pipeline
from ocr_studio.modules.stage2_preprocess import analyze_image_quality, clean_scan_image
from ocr_studio.modules.stage3_ocr_hybrid import _extract_gemini_text
from ocr_studio.modules.stage4_exambank_extract import ExamQuestion, extract_questions_offline_regex
from ocr_studio.modules.stage5_export_docx import export_exambank_to_docx


def run_tests() -> int:
    passed = 0

    def check(name: str, cond: bool, detail: str = "") -> None:
        nonlocal passed
        assert cond, f"FAIL [{name}]: {detail}"
        passed += 1
        print(f"  [PASS] {name}")

    print("=== S16 v3.15 DEEP-DIVE ROUND-4 CRASH-PREVENTION SUITE ===")

    # 1. XML control characters (\x0c form feed, \x00 null, \x0b vtab) NEVER crash python-docx export!
    with tempfile.TemporaryDirectory() as tmp:
        out_dx = Path(tmp) / "xml_safe.docx"
        q_ctrl = ExamQuestion(
            source_file="pdf_ctrl.pdf",
            stem="Question with\x0cform feed and\x00null byte: work<u>ed</u>",
            options={"A": "opt\x0bA", "B": "optB"},
            answer="A",
            explanation="Giải thích\x0cngọn rõ",
            has_underline=True,
        )
        export_exambank_to_docx([q_ctrl], out_dx, title="ĐỀ THI\x0cS16")
        d = docx.Document(str(out_dx))
        txt_out = "\n".join(p.text for p in d.paragraphs)
        check("R4-XML-SAFE: Exports .docx cleanly despite \\x0c/\\x00/\\x0b control bytes",
              out_dx.is_file() and "worked" in txt_out and "\x0c" not in txt_out)

    # 2. 16-bit scanner PNG (uint16) processes cleanly without OpenCV CV_8U Canny crash!
    img16 = np.full((240, 400), 58000, dtype=np.uint16)
    img16[100:130, 80:320] = 4000
    ok, b16 = cv2.imencode(".png", img16)
    assert ok
    q16 = analyze_image_quality(b16.tobytes())
    out16 = clean_scan_image(b16.tobytes())
    dec16 = cv2.imdecode(np.frombuffer(out16, np.uint8), cv2.IMREAD_GRAYSCALE)
    check("R4-16BIT-PNG: 16-bit scanner PNG converts safely to CV_8U with zero OpenCV crash",
          dec16 is not None and dec16.dtype == np.uint8 and q16["width"] == 400, str(q16))

    # 3. Mobile camera portrait JPEG with EXIF Orientation=6 auto-transposes upright (600x300 -> H=600, W=300)!
    im_rot = Image.new("RGB", (600, 300), (242, 242, 242))
    exif = im_rot.getexif()
    exif[274] = 6  # Rotate 90 CW -> portrait height=600, width=300
    buf = io.BytesIO()
    im_rot.save(buf, format="JPEG", exif=exif)
    out_exif = clean_scan_image(buf.getvalue(), trim_margins=False)
    dec_exif = cv2.imdecode(np.frombuffer(out_exif, np.uint8), cv2.IMREAD_GRAYSCALE)
    check("R4-EXIF-ROTATE: EXIF Orientation=6 phone photo auto-rotates upright (H=600, W=300)",
          dec_exif is not None and dec_exif.shape[0] == 600 and dec_exif.shape[1] == 300,
          f"shape={dec_exif.shape if dec_exif is not None else None}")

    # 4. Trailing Vietnamese Answer Key ("ĐÁP ÁN: 1.C  2.B  3.A") backfills answers accurately!
    vn_exam = (
        "Question 1. Choose different underlined sound: A. work<u>ed</u>  B. watch<u>ed</u>  C. play<u>ed</u>  D. wash<u>ed</u>\n"
        "Question 2. She ____ to Hanoi yesterday. A. go  B. went  C. gone  D. going\n"
        "Question 3. My school is ____ the park. A. near  B. between  C. among  D. across\n\n"
        "ĐÁP ÁN:\n"
        "1. C   2-B   Câu 3: A\n"
    )
    qs_vn = extract_questions_offline_regex(vn_exam, source_file="de_vn.docx")
    ans_map = {q.question_no: q.answer for q in qs_vn}
    check("R4-TRAIL-KEY: Backfills answers from trailing ĐÁP ÁN section without creating phantom questions",
          len(qs_vn) == 3 and ans_map == {"1": "C", "2": "B", "3": "A"}, str(ans_map))

    # 5. Safe _extract_gemini_text handles .text raising ValueError & falls back to candidate parts!
    class FakePart:
        def __init__(self, text):
            self.text = text

    class FakeContent:
        def __init__(self, parts):
            self.parts = parts

    class FakeCand:
        def __init__(self, parts):
            self.content = FakeContent(parts)

    class BlockedResp:
        @property
        def text(self):
            raise ValueError("Quick accessor blocked by safety filter")

        candidates = [FakeCand([FakePart("Recovered part 1"), FakePart("Recovered part 2")])]

    rec_txt = _extract_gemini_text(BlockedResp())
    check("R4-SAFE-GEMINI: Recovers text from candidate parts when resp.text raises ValueError",
          "Recovered part 1" in rec_txt and "Recovered part 2" in rec_txt, rec_txt)

    # 6. Per-file error isolation: 1 corrupted .docx does NOT abort the valid .docx in the same batch!
    with tempfile.TemporaryDirectory() as tmp:
        td = Path(tmp)
        (td / "01_corrupt.docx").write_bytes(b"NOT_A_VALID_ZIP_DOCX")
        good_dx = td / "02_valid.docx"
        d = docx.Document()
        d.add_paragraph("Question 1. She ____ English very well. A. speaks  B. speak  C. speaking  D. spoke")
        d.add_paragraph("Answer: A")
        d.save(str(good_dx))

        res = run_full_pipeline(input_dir=td, offline_only=True, export_docx=False, sync_ts10=False, sync_gas=False)
        rep = res.get("report") or {}
        check("R4-ISOLATION: Corrupt file skipped safely into failed_files while valid file succeeds",
              len(rep.get("failed_files") or []) == 1
              and rep["failed_files"][0]["file"] == "01_corrupt.docx"
              and rep.get("total_unique", 0) == 1,
              str(rep))

    print(f"\nALL {passed}/{passed} S16 v3.15 DEEP-DIVE ROUND-4 TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
