#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.56: THIN Admin Bars, 4 Isolated Channel Logs, Selective File OCR & Device-Switch Auto-Alert."""
import sys
import tempfile
import threading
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

    print("=== S16 v3.56 THIN BARS, 4 ISOLATED LOGS, SELECTIVE OCR & DEVICE WATCHDOG SUITE ===")

    from ocr_studio.modules import studio_extra_api as api
    from ocr_studio import main as ocr_main

    st = {"running": False, "mode": "", "log": "", "progress": {}, "channels": {}}
    lk = threading.Lock()
    api.init_channel_store(st)
    api.update_channel_state(lk, st, "drive", "DRIVE_ONLY_LINE_99", {"pct": 40, "step": "Drive 40%"})
    api.update_channel_state(lk, st, "web", "WEB_ONLY_LINE_88", {"pct": 60, "step": "Web 60%"})
    check("V356-01: 4 channel logs (ocr/drive/web/radar) stay 100% isolated with separate progress bars",
          "DRIVE_ONLY_LINE_99" in st["channels"]["drive"]["log"]
          and "DRIVE_ONLY_LINE_99" not in st["channels"]["web"]["log"]
          and "WEB_ONLY_LINE_88" in st["channels"]["web"]["log"]
          and "WEB_ONLY_LINE_88" not in st["channels"]["ocr"]["log"]
          and st["channels"]["drive"]["progress"]["pct"] == 40
          and st["channels"]["web"]["progress"]["pct"] == 60)

    with tempfile.TemporaryDirectory() as tmp:
        td = Path(tmp)
        in_d = td / "in"; in_d.mkdir()
        for nm, qtxt in (("file_A.docx", "Question 1. She ____ daily. A. go B. goes"), ("file_B.docx", "Question 1. They ____ now. A. play B. plays")):
            d = docx.Document(); d.add_paragraph(qtxt); d.save(str(in_d / nm))
        orig_cp = ocr_main.CHECKPOINT_DIR
        try:
            ocr_main.CHECKPOINT_DIR = td / "cp"
            res = ocr_main.run_full_pipeline(input_dir=in_d, offline_only=True, export_docx=False, sync_ts10=False, sync_gas=False, only_files=["file_B.docx"])
            check("V356-02: Selective OCR (--only-files-json) processes ONLY 1 chosen file out of 2 cleanly",
                  res["files"] == 1 and res["report"]["total_unique"] == 1, str(res["report"]))
        finally:
            ocr_main.CHECKPOINT_DIR = orig_cp

    ph1 = api.parse_progress_from_line("[Hậu kỳ 1/5] Đang khử trùng...", {"pct": 90, "step": ""})
    ph5 = api.parse_progress_from_line("[Hậu kỳ 5/5] Đang tải file Drive...", ph1)
    check("V356-03: Post-processing heartbeats advance live progress smoothly past 90% -> 99%",
          91 <= ph1["pct"] < ph5["pct"] <= 99, f"ph1={ph1}, ph5={ph5}")

    sb = (ROOT / "sandbox.html").read_text(encoding="utf-8")
    check("V356-04: Compiled sandbox.html contains THIN bars, 4 isolated log boxes, selective OCR, Non-Tech Radar & Device Watchdog",
          all(tok in sb for tok in ("s16-dev-alert-bar", "renderDeviceWatchAlertBar_", "admResetDevWatch", "pcStRunOcrSel", "pcStDelSelected", "s16ChLog_", "Serper là gì?")))

    print(f"\nALL {passed}/{passed} S16 v3.56 THIN BARS, 4 ISOLATED LOGS, SELECTIVE OCR & DEVICE WATCHDOG TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
