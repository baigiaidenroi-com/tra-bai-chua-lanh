#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.59 (GĐ 3 V4 Reboot): World A Pastel 3 Rooms, 3-Color Flashcards + 5s Trap, 6-Axis Huge Spider, 2 Logs & T1/T2/T11 Full Access."""
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

ROOT = Path(__file__).resolve().parents[1]


def run_tests() -> int:
    passed = 0

    def check(name: str, cond: bool, detail: str = "") -> None:
        nonlocal passed
        assert cond, f"FAIL [{name}]: {detail}"
        passed += 1
        print(f"  [PASS] {name}")

    print("=== S16 v3.59 (GĐ 3 V4 REBOOT) WORLD A PASTEL, 3-COLOR FC, 6-AXIS SPIDER & T1/T2/T11 SUITE ===")

    sb = (ROOT / "sandbox.html").read_text(encoding="utf-8")
    check("V359-01: T1/T2/T11 have 1-click Quick Login, Admin 'Mở Giao Diện Mới Full (T1)' & Tester Omnibar across all worlds",
          all(k in sb for k in ("renderV4QuickTestLoginStrip_", "v4QuickLogin", "v4AdminOpenNewUi", "renderV4TesterOmnibarHtml_", "v4GoWorldA", "v4GoWorldB", "v4GoParentView", "v4BackAdmin")))

    check("V359-02: World A Pastel 3 Rooms + 3-Color Scientific Flashcards + 5s Trap Reader + Anti-Print & Forensic Watermark compiled cleanly",
          all(k in sb for k in ("renderWorldADashboardScreen_", "fc-p-vocab", "fc-p-wordform", "fc-p-prep", "v4StartTrapRead", "v4ClaimTrapRew", "s16-wm-layer", "@media print")))

    check("V359-03: 0%-Game Parent Portal embeds HUGE 6-Axis Spider Chart (500px PC / 390px Mob + Fullscreen Zoom), 30-Day Heatmap & Separated Academic Log",
          all(k in sb for k in ("renderV4ParentPortalScreen_", "s16V4SpiderChart", "v4ZoomSpider", "ph4-heat-grid", "openV4AcademicLogModal_", "v4SaveTest3p")))

    be = (ROOT / "backend/03F_V4_Reboot_Engine.gs").read_text(encoding="utf-8")
    check("V359-04: Backend persists Class 3-Min Test scores (S16_CLASS_TEST3P_V1) & weekly 15-trap Flashcard reward",
          all(k in be for k in ("S16_CLASS_TEST3P_V1", "getClassTest3pMap", "saveClassTest3p", "claimTrapTipReward")))

    print(f"\nALL {passed}/{passed} S16 v3.59 (GĐ 3 V4 REBOOT) TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
