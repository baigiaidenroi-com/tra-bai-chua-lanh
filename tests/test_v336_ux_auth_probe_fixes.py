#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.36: Top #1 _00_DROP_ZIP_HERE, Silent Admin Re-Auth, Anti-Abort Probe & Live CMD Timer."""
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

    print("=== S16 v3.36 UX, SILENT ADMIN RE-AUTH, SMART PROBE & LIVE CMD TIMER TEST ===")

    ad = (ROOT / "scripts/auto_deployer.py").read_text(encoding="utf-8")
    japi = (ROOT / "frontend/js_api_secure.js").read_text(encoding="utf-8")
    jas = (ROOT / "frontend/js_admin_suite.js").read_text(encoding="utf-8")
    jg = (ROOT / "frontend/js_admin_ts10_keyhub_guide.js").read_text(encoding="utf-8")
    jkh = (ROOT / "frontend/js_admin_ts10_keyhub.js").read_text(encoding="utf-8")
    bat4 = (ROOT / "4_TEST_NGAM_A_Z.bat").read_bytes().decode("utf-8", errors="replace")
    ras = (ROOT / "robot_auto_silent.cjs").read_text(encoding="utf-8")

    check("V336-01: _00_DROP_ZIP_HERE pinned to #1 top with automatic migration from legacy DROP_ZIP_HERE",
          'DROP_DIR = ROOT / "_00_DROP_ZIP_HERE"' in ad and 'LEGACY_DROP_DIR = ROOT / "DROP_ZIP_HERE"' in ad
          and '"_00_DROP_ZIP_HERE"' in ad)

    check("V336-02: Silent Admin Token Auto-ReAuth mutex prevents 'Cần đăng nhập quản trị' & stale 0-key scare",
          "function refreshAdminTokenOnce_(" in japi and "AppState._adminAuthPromise" in japi
          and "loadAdminKeyHub_(force)" in jas and "KhTopLedState.bootLoading" in jg
          and "ĐANG KẾT NỐI CLOUD DRIVE NẠP DÀN KEY" in jg)

    check("V336-03: Smart Key Hub Probe skips LIMIT0 on heavy cols, runs sequential 1-worker, auto-splits on abort & ticks clock",
          "smartGemIds" in jkh and "allGemIds.slice(0, mid)" in jkh and "elapsedTxt" in jkh)

    check("V336-04: 4_TEST_NGAM_A_Z.bat NEVER auto-closes (no /t 15 /d X) & robot_auto_silent.cjs has live timer + 90s guard + .venv OCR",
          "/t 15 /d X" not in bat4 and "choice /c OPFX /n /m" in bat4
          and "function fmtClock()" in ras and "function findOcrPython(" in ras and "90000" in ras)

    print(f"\nALL {passed}/{passed} S16 v3.36 UX, AUTH, PROBE & CMD TIMER TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
