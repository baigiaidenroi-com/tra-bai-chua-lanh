#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.55: Complete 4-Card Pastel Studio UI & 100% Feature Parity (Drive, Web, Radar, OCR, Checkpoint)."""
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

    print("=== S16 v3.55 COMPLETE 4-CARD STUDIO & FULL FEATURE PARITY SUITE ===")

    sb = (ROOT / "sandbox.html").read_text(encoding="utf-8")
    check("V355-01: All 4 Big Pastel Source Cards (1A Drop, 1B Drive, 1C Web, 1D Radar) rendered in sandbox.html",
          "s16-src-grid" in sb and "1A. Kéo Thả File Máy Tính" in sb and "1B. Folder Google Drive" in sb
          and "1C. Cào Web Đề Tự Động" in sb and "1D. Google Radar (10 Trang)" in sb)

    check("V355-02: 100% Cào Web & Google Radar controls present (Preset, Filter, Tick All/None, Force, 5-Tier, Reaudit, Reset, Copy TIER 1, F12 0đ)",
          all(tok in sb for tok in ("pcStWebPreset", "pcStWebFilter", "pcStWebSelAll", "pcStWebSelNone", "pcStWebForce", "pcStRadarTierSel", "pcStRadarReaudit", "pcStRadarResetCp", "pcStCopyTier1", "pcStCopyGoogleF12")))

    check("V355-03: 100% OCR & Checkpoint utility controls present in Step 2 (Soi CP, Xả Outbox, Xóa CP, Nạp JSON, Benchmark, Mở Output, Full Log)",
          all(tok in sb for tok in ("pcStInspectCp", "pcStSyncCpOnly", "pcStClearCp", "pcStIngestJson", "pcStOpenOutput", "pcStLatestLog", "/api/logs/download")))

    from ocr_studio.modules import google_radar_engine as gr
    from ocr_studio.modules import studio_extra_api as api
    with tempfile.TemporaryDirectory() as tmp:
        dbp = Path(tmp) / "r.db"
        gr.init_radar_db(dbp)
        with gr._conn(dbp) as con:
            con.execute("INSERT INTO radar_queries VALUES ('q1', 5, 10, '2027-01-01')")
        cleared = gr.reset_radar_queries(dbp)
        check("V355-04: reset_radar_queries clears saved query checkpoints cleanly", cleared == 1, str(cleared))

    ok_f12, data_f12, code_f12 = api.handle_extra_get("/api/drive/f12_script", {})
    check("V355-05: /api/drive/f12_script serves both Drive View-Only & Google 0đ F12 scripts",
          ok_f12 is True and code_f12 == 200 and "blob:" in data_f12.get("drive_js", "") and "copy(txt)" in data_f12.get("google_js", ""))

    print(f"\nALL {passed}/{passed} S16 v3.55 COMPLETE 4-CARD STUDIO PARITY TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
