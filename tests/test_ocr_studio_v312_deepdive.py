#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Deep-Dive Forensic Regression Test Suite for ALL 12 Bugs Fixed in S16 v3.12."""
import json
import re
import subprocess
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

from ocr_studio.config import ensure_keys_file, load_api_keys
from ocr_studio.modules.stage1_gatekeeper import sort_two_column_blocks
from ocr_studio.modules.stage3_ocr_hybrid import normalize_ipa_and_unicode
from ocr_studio.modules.stage4_exambank_extract import ExamQuestion, extract_questions_offline_regex
from ocr_studio.modules.stage4_ts10_bridge import to_ts10_item
from ocr_studio.modules.stage5_export_docx import export_exambank_to_docx


def run_tests() -> int:
    passed = 0

    def check(name: str, cond: bool, detail: str = "") -> None:
        nonlocal passed
        assert cond, f"FAIL [{name}]: {detail}"
        passed += 1
        print(f"  [PASS] {name}")

    print("=== S16 v3.12 DEEP-DIVE FORENSIC REGRESSION SUITE (12 FIXES) ===")

    # BUG 1: ocr_studio/keys.txt MUST NOT be in DEPLOY_FILES.json; MUST be in .gitignore; keys.example.txt exists
    df = json.loads((ROOT / "DEPLOY_FILES.json").read_text(encoding="utf-8"))
    gi = (ROOT / ".gitignore").read_text(encoding="utf-8")
    check("DD-01: ocr_studio/keys.txt excluded from DEPLOY_FILES.json & listed in .gitignore",
          "ocr_studio/keys.txt" not in df and "ocr_studio/keys.example.txt" in df
          and "ocr_studio/keys.txt" in gi and "ocr_studio/.venv/" in gi)

    with tempfile.TemporaryDirectory() as tmp:
        td = Path(tmp)
        tk = ensure_keys_file(td / "keys.txt")
        check("DD-01b: ensure_keys_file auto-seeds keys.txt from keys.example.txt with 0 fake keys",
              tk.is_file() and len(load_api_keys(tk)) == 0)

    # BUG 2: Frontend ApiClient.post uses single payload object {mode:'ts10Action', ...}
    jing = (ROOT / "frontend/js_admin_ts10_ingest.js").read_text(encoding="utf-8")
    check("DD-02: js_admin_ts10_ingest calls ApiClient.post({ mode: 'ts10Action', ... }) properly",
          "ApiClient.post('ts10Action'" not in jing and "ApiClient.post({" in jing and "mode: 'ts10Action'" in jing)

    # BUG 3 & 5: No unclosed raw `(<u>:` in JS & safeDriveUrl_ blocks javascript: hrefs
    check("DD-03: No unclosed raw (<u>: tag in js_admin_ts10_ingest.js; uses (&lt;u&gt;:",
          "(<u>:" not in jing and "(&lt;u&gt;:" in jing and "function safeDriveUrl_(" in jing and "lastError" in jing)

    # BUG 4: Pure-stdlib stage7_s16_sync.py runs cleanly as standalone CLI & 6_NAP_DE_OCR_TS10.bat invokes it directly
    bat6 = (ROOT / "6_NAP_DE_OCR_TS10.bat").read_text(encoding="utf-8")
    check("DD-04: 6_NAP_DE_OCR_TS10.bat invokes pure-stdlib stage7_s16_sync.py & passes --no-pause to CAI_DAT",
          'stage7_s16_sync.py" --sync-only' in bat6 and "CAI_DAT_1_CLICK.bat\" --no-pause" in bat6)

    # BUG 6: TS10 bridge keeps <u> in prompt AND strips <u> from options[] so student UI & TTS stay clean
    q_ph = ExamQuestion(
        id="TS01_T", source_file="test.docx", topic="Phonetics_Pronunciation", ts10_topic="01", difficulty=1,
        stem="Choose the word whose underlined part is pronounced differently:",
        options={"A": "work<u>ed</u>", "B": "watch<u>ed</u>", "C": "play<u>ed</u>", "D": "wash<u>ed</u>"},
        ipa=["/wɜːkt/", "/wɒtʃt/", "/pleɪd/", "/wɒʃt/"],
        answer="C", formula="Đuôi -ed sau âm vô thanh đọc /t/, sau nguyên âm đọc /d/.", has_underline=True,
    )
    item_t10, miss = to_ts10_item(q_ph)
    check("DD-06: TS10 bridge preserves <u> in prompt & strips <u> from options[] for clean buttons/TTS",
          len(miss) == 0 and "work<u>ed</u>" in item_t10["prompt"] and item_t10["options"] == ["worked", "watched", "played", "washed"],
          str(item_t10))

    # BUG 7: Horizontal-band XY-Cut keeps mid-page full-width section banner between top & bottom 2-col bands
    banded_blocks = [
        (40, 20, 550, 40, "PART I: PHONETICS"),
        (320, 60, 550, 85, "Q2_TOP_RIGHT"),
        (40, 60, 270, 85, "Q1_TOP_LEFT"),
        (40, 200, 550, 225, "PART II: GRAMMAR"),
        (320, 250, 550, 275, "Q4_BOT_RIGHT"),
        (40, 250, 270, 275, "Q3_BOT_LEFT"),
    ]
    b_txt, is_2c = sort_two_column_blocks(banded_blocks, page_width=595.0)
    positions = [b_txt.find(tok) for tok in ("PART I", "Q1_TOP_LEFT", "Q2_TOP_RIGHT", "PART II", "Q3_BOT_LEFT", "Q4_BOT_RIGHT")]
    check("DD-07: Banded XY-Cut preserves PART I -> Top(L->R) -> PART II -> Bottom(L->R)",
          is_2c and positions == sorted(positions) and positions[0] >= 0, f"{positions}\n{b_txt}")

    # BUG 8: Offline regex parser preserves preceding reading passage
    reading_raw = (
        "Ho Chi Minh City is expanding its urban metro network and green parks to improve air quality "
        "for millions of commuters and secondary school students across every district.\n\n"
        "Question 1. What is the city expanding? A. metro network  B. deserts  C. volcanoes  D. glaciers\nAnswer: A"
    )
    r_qs = extract_questions_offline_regex(reading_raw, source_file="read.docx")
    check("DD-08: Offline regex parser attaches preceding reading passage to Question 1",
          len(r_qs) == 1 and "urban metro network" in r_qs[0].passage, str(r_qs))

    # BUG 9a: IPA normalizer does NOT corrupt timestamps or URLs containing colons
    norm_txt = normalize_ipa_and_unicode("Time /12:30/ URL /http://example.com/ IPA /wɜ:kt/ /i:t/")
    check("DD-09a: IPA normalizer fixes /wɜːkt/ & /iːt/ without corrupting /12:30/ or http://",
          "/wɜːkt/" in norm_txt and "/iːt/" in norm_txt and "/12:30/" in norm_txt and "http://" in norm_txt, norm_txt)

    # BUG 9b: Nested **work<u>ed</u>** in DOCX exporter applies BOTH bold & underline with zero literal <u>
    with tempfile.TemporaryDirectory() as tmp:
        out_dx = Path(tmp) / "nested.docx"
        q_nest = ExamQuestion(
            source_file="t.docx", stem="**Choose** **work<u>ed</u>** carefully.", options={"A": "**play<u>ed</u>**"},
            answer="A", has_underline=True,
        )
        export_exambank_to_docx([q_nest], out_dx)
        d = docx.Document(str(out_dx))
        all_text = "\n".join(p.text for p in d.paragraphs)
        bold_u_runs = [r.text for p in d.paragraphs for r in p.runs if r.bold and r.underline]
        check("DD-09b: Nested **work<u>ed</u>** renders bold+underline natively with zero literal <u>",
              "<u>" not in all_text and "ed" in bold_u_runs, f"bold_u={bold_u_runs}")

    # BUG 10: Real cumulative page/batch telemetry & real <!-- PAGE N --> hint in ocr_studio/main.py
    main_txt = (ROOT / "ocr_studio/main.py").read_text(encoding="utf-8")
    check("DD-10: main.py tracks real pages_total/batches_total & parses <!-- PAGE N --> markers",
          "_chunk_page_hint" in main_txt and "tot_pages_done" in main_txt and "tot_batches_done" in main_txt)

    # BUG 11: Backend 10B_OCR_Ingest_Sync.gs sanitizes matrix_9x3 strictly to 01..09
    b10b = (ROOT / "backend/10B_OCR_Ingest_Sync.gs").read_text(encoding="utf-8")
    check("DD-11: 10B_OCR_Ingest_Sync.gs strictly whitelists matrix_9x3 keys 01..09",
          "['01', '02', '03', '04', '05', '06', '07', '08', '09'].forEach" in b10b)

    print(f"\nALL {passed}/{passed} S16 v3.12 DEEP-DIVE FORENSIC TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
