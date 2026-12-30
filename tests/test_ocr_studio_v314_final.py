#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Deep-Dive Round-3 Edge-Case Verification Suite (S16 v3.14 — 9 Edge Fixes)."""
import http.server
import json
import sys
if hasattr(sys.stdout, 'reconfigure'):
    try: sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    except Exception: pass
if hasattr(sys.stderr, 'reconfigure'):
    try: sys.stderr.reconfigure(encoding='utf-8', errors='replace')
    except Exception: pass
import tempfile
import threading
import zipfile
from pathlib import Path
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
for p in (ROOT, ROOT / "ocr_studio", ROOT / "scripts"):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))

from ocr_studio.modules.stage1_gatekeeper import extract_docx_with_underline
from ocr_studio.modules.stage2_preprocess import analyze_image_quality, clean_scan_image
from ocr_studio.modules.stage4_exambank_extract import ExamQuestion, extract_questions_offline_regex
from ocr_studio.modules.stage4_ts10_bridge import to_ts10_item
from ocr_studio.modules.stage7_s16_sync import build_zero_dom_job_manifest, sync_all_to_s16_drive


def run_tests() -> int:
    passed = 0

    def check(name: str, cond: bool, detail: str = "") -> None:
        nonlocal passed
        assert cond, f"FAIL [{name}]: {detail}"
        passed += 1
        print(f"  [PASS] {name}")

    print("=== S16 v3.14 DEEP-DIVE ROUND-3 EDGE-CASE SUITE ===")

    # 1. All ocr_studio Python modules have `from __future__ import annotations`
    missing_fut = [
        p.relative_to(ROOT).as_posix()
        for p in sorted((ROOT / "ocr_studio").rglob("*.py"))
        if p.name != "__init__.py" and "from __future__ import annotations" not in p.read_text(encoding="utf-8")
    ]
    check("R3-PY39: 100% ocr_studio Python modules include `from __future__ import annotations`",
          len(missing_fut) == 0, str(missing_fut))

    # 2. RGBA transparent PNG (black RGB + alpha=0 background, dark text alpha=255) composites onto WHITE
    rgba = np.zeros((320, 640, 4), dtype=np.uint8)  # fully transparent black (0,0,0,0)
    cv2.putText(rgba, "NO PARKING SIGN", (60, 170), cv2.FONT_HERSHEY_SIMPLEX, 1.4, (20, 20, 20, 255), 3)
    ok, png_b = cv2.imencode(".png", rgba)
    assert ok
    q_rgba = analyze_image_quality(png_b.tobytes())
    clean_b = clean_scan_image(png_b.tobytes())
    dec = cv2.imdecode(np.frombuffer(clean_b, np.uint8), cv2.IMREAD_GRAYSCALE)
    check("R3-RGBA: Transparent PNG background composites to white (>=240), never pitch black",
          q_rgba["bg_median"] >= 240.0 and dec is not None and float(np.median(dec)) >= 230.0,
          f"bg_median={q_rgba['bg_median']}, out_median={float(np.median(dec)) if dec is not None else -1}")

    # 3. DOCX Track Changes <w:del> & AlternateContent <mc:Fallback> duplicate textbox skipped cleanly
    fake_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" '
        'xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006">'
        '<w:body>'
        '<w:p>'
        '<w:r><w:t>Question 1. Choose </w:t></w:r>'
        '<w:del><w:r><w:t>DELETED_OLD_WORD</w:t></w:r></w:del>'
        '<w:r><w:t>work</w:t></w:r>'
        '<w:r><w:rPr><w:u w:val="single"/></w:rPr><w:t>ed</w:t></w:r>'
        '<mc:AlternateContent>'
        '<mc:Choice><w:txbxContent><w:p><w:r><w:t>BOX_NOTE_ONCE</w:t></w:r></w:p></w:txbxContent></mc:Choice>'
        '<mc:Fallback><w:txbxContent><w:p><w:r><w:t>BOX_NOTE_ONCE</w:t></w:r></w:p></w:txbxContent></mc:Fallback>'
        '</mc:AlternateContent>'
        '</w:p>'
        '</w:body></w:document>'
    )
    with tempfile.TemporaryDirectory() as tmp:
        dx = Path(tmp) / "track_changes_textbox.docx"
        with zipfile.ZipFile(dx, "w") as zf:
            zf.writestr("word/document.xml", fake_xml.encode("utf-8"))
        out_txt = extract_docx_with_underline(dx)
        check("R3-DOCX-TRACK: Drops <w:del>, preserves work<u>ed</u>, extracts AlternateContent textbox ONCE",
              "DELETED_OLD_WORD" not in out_txt and "work<u>ed</u>" in out_txt and out_txt.count("BOX_NOTE_ONCE") == 1,
              out_txt)

    # 4. Bold Markdown options **A.** / **B.** / **C.** / **D.** parsed cleanly
    bold_opts_md = (
        "**Question 1.** Choose the correct answer:\n"
        "**A.** work<u>ed</u>   **B.** watch<u>ed</u>   **C.** play<u>ed</u>   **D.** wash<u>ed</u>\n"
        "Answer: C"
    )
    b_qs = extract_questions_offline_regex(bold_opts_md, source_file="ocr_bold_opts.md")
    check("R3-BOLD-OPTS: Parses bold **A.** .. **D.** option labels cleanly",
          len(b_qs) == 1 and len(b_qs[0].options) == 4 and "play<u>ed</u>" in b_qs[0].options.get("C", ""),
          str(b_qs))

    # 5. Prompt containing "U.S.A." still appends A. B. C. D. options in Topic 01 bridge
    q_usa = ExamQuestion(
        id="TS01_USA", source_file="x.docx", topic="Phonetics_Pronunciation", ts10_topic="01", difficulty=1,
        stem="In the U.S.A., choose the word with different underlined sound:",
        options={"A": "work<u>ed</u>", "B": "watch<u>ed</u>", "C": "play<u>ed</u>", "D": "wash<u>ed</u>"},
        ipa=["/wɜːkt/", "/wɒtʃt/", "/pleɪd/", "/wɒʃt/"],
        answer="C", formula="Quy tắc đuôi -ed.", has_underline=True,
    )
    t_item, t_miss = to_ts10_item(q_usa)
    check("R3-USA-PROMPT: Appends A..D to Topic 01 prompt even when stem contains 'U.S.A.'",
          len(t_miss) == 0 and "A. work<u>ed</u>" in t_item["prompt"] and t_item["options"][0] == "worked",
          t_item["prompt"])

    # 6. stage7_s16_sync returns clear Vietnamese diagnostic when GAS returns HTML page instead of JSON
    class HtmlErrorHandler(http.server.BaseHTTPRequestHandler):
        def log_message(self, fmt, *args):
            return

        def do_POST(self):
            body = b"<!DOCTYPE html><html><body>Google Sign In Required</body></html>"
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

    srv = http.server.HTTPServer(("127.0.0.1", 0), HtmlErrorHandler)
    port = srv.server_address[1]
    th = threading.Thread(target=srv.serve_forever, daemon=True)
    th.start()
    try:
        jm = build_zero_dom_job_manifest(job_id="HTML_ERR", source_name="x.pdf", mode="HYBRID")
        res = sync_all_to_s16_drive(job_manifest=jm, override_url=f"http://127.0.0.1:{port}/exec")
        check("R3-GAS-HTML: Returns clear non-JSON Vietnamese diagnostic when GAS returns HTML",
              res["status"] == "offline_or_error" and "không phải JSON" in res.get("message", ""), str(res))
    finally:
        srv.shutdown()
        srv.server_close()

    # 7. Backend cmd||action parity & Frontend grade-aware cache check
    b10 = (ROOT / "backend/10_TS10_Exam_Engine.gs").read_text(encoding="utf-8")
    jing = (ROOT / "frontend/js_admin_ts10_ingest.js").read_text(encoding="utf-8")
    check("R3-BE-FE-PARITY: 10_TS10 uses cmd||action & js_admin_ts10_ingest invalidates cache on grade change",
          "params.cmd || params.action" in b10 and "AdmTs10IngestState.loadedGrade === curG" in jing)

    print(f"\nALL {passed}/{passed} S16 v3.14 DEEP-DIVE ROUND-3 TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
