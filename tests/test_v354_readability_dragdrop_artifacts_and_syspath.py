#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.54: sys.path CLI Fix, PARTIAL!=100%, 125% Readability CSS, Full-Box Drag-Drop, Tick All/None, Progress Bar & Drive Artifacts."""
import os
import subprocess
import sys
import tempfile
from pathlib import Path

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

    print("=== S16 v3.54 SYSPATH FIX, 125% READABILITY, DRAG-DROP, PROGRESS BAR & DRIVE ARTIFACTS SUITE ===")

    clean_env = {k: v for k, v in os.environ.items() if k.upper() != "PYTHONPATH"}
    clean_env["PYTHONUTF8"] = "1"
    for script_rel in (
        "ocr_studio/modules/drive_folder_intake.py",
        "ocr_studio/modules/web_exam_crawler.py",
        "ocr_studio/modules/google_radar_engine.py",
        "ocr_studio/modules/stage7_s16_sync.py",
    ):
        r = subprocess.run([sys.executable, str(ROOT / script_rel), "--help"], cwd=str(ROOT), env=clean_env, capture_output=True, text=True, encoding="utf-8", errors="replace")
        check(f"V354-01 ({Path(script_rel).name}): Direct CLI runs with ZERO PYTHONPATH -> ZERO ModuleNotFoundError!", r.returncode == 0, f"rc={r.returncode}, err={r.stderr[-200:]}")

    from ocr_studio.modules import studio_extra_api as api
    p1 = api.parse_progress_from_line("[Tệp 2/8 | 25%] (PDF_ANY) book.pdf", {"pct": 0, "step": ""})
    p2 = api.parse_progress_from_line("  [TẢI GỐC OK 35/70] De_35.pdf", p1)
    p3 = api.parse_progress_from_line("=== HOÀN TẤT 100% CÀO WEB ===", p2)
    check("V354-02: Live Progress Bar parser tracks 25% -> 50% -> 100% accurately", p1["pct"] == 25 and p2["pct"] == 50 and p3["pct"] == 100, f"p1={p1}, p2={p2}, p3={p3}")

    with tempfile.TemporaryDirectory() as tmp:
        orig_in = api.INPUT_DIR
        try:
            api.INPUT_DIR = Path(tmp)
            saved = api.save_dropped_input_file("De_Thi_Thu_TPHCM_2027.pdf", b"%PDF-1.4 sample data content")
            bad_ext_blocked = False
            try: api.save_dropped_input_file("virus.exe", b"MZ-fake-binary")
            except ValueError: bad_ext_blocked = True
            check("V354-03: Drag-Drop uploader saves .pdf cleanly & blocks .exe", saved.is_file() and saved.name == "De_Thi_Thu_TPHCM_2027.pdf" and bad_ext_blocked is True)
        finally:
            api.INPUT_DIR = orig_in

    st_js = (ROOT / "frontend/js_admin_ts10_studio.js").read_text(encoding="utf-8")
    ing_js = (ROOT / "frontend/js_admin_ts10_ingest.js").read_text(encoding="utf-8")
    sb_html = (ROOT / "sandbox.html").read_text(encoding="utf-8")
    check("V354-04: Tab 7.4 removes 'Mở Input' btn, wires Full-Box Drag-Drop, Tick All/None, Progress Bar %, Download Log & 4-Step Workflow",
          "Mở Input" not in st_js and "MỞ INPUT" not in st_js
          and "bindFullBoxDragDropOnce_" in st_js and "pcStWebSelAll" in sb_html and "pcStWebSelNone" in sb_html
          and "s16PcProgBar" in st_js and "/api/logs/download" in st_js
          and "BƯỚC 1" in st_js and "BƯỚC 2" in st_js and "BƯỚC 3" in ing_js and "BƯỚC 4" in ing_js
          and "s16-step-card" in sb_html and "font-size: 16.5px;" in sb_html)

    check("V354-05: Ingest view fixes bogus 'LỆCH KHO 1420 vs 1420' & guarantees PARTIAL never displays 100%",
          "var inSync = sync && driveTot === localTot && localTot > 0;" in ing_js
          and "function normJobPct_(" in ing_js and "return Math.min(99, p);" in ing_js)

    print(f"\nALL {passed}/{passed} S16 v3.54 SYSPATH, 125% READABILITY, DRAG-DROP & DRIVE ARTIFACTS TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
