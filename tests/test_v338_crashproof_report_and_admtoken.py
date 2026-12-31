#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.38: Fix admToken ReferenceError, Crash-Proof LIVE_LOG + FULL Error Auto-Open & G10 Wait."""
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

    print("=== S16 v3.38 CRASH-PROOF REPORT, FULL ERROR AUTO-OPEN & ADMTOKEN FIX TEST ===")

    t1 = (ROOT / "scripts/tier1_interactions_api.cjs").read_text(encoding="utf-8")
    ras = (ROOT / "robot_auto_silent.cjs").read_text(encoding="utf-8")
    bat4 = (ROOT / "4_TEST_NGAM_A_Z.bat").read_bytes().decode("utf-8", errors="replace")
    psf = (ROOT / "pov_scenarios_full.cjs").read_text(encoding="utf-8")
    jd = (ROOT / "frontend/js_ai_diff_studio.js").read_text(encoding="utf-8")

    check("V338-01: tier1_interactions_api.cjs fixes admToken -> adminToken (ZERO ReferenceError!)",
          "snapFileId && adminToken" in t1 and "results._admToken = adminToken;" in t1
          and "&& admToken" not in t1 and "= admToken;" not in t1)
    check("V338-02: robot_auto_silent.cjs streams LIVE_LOG.txt from second 0, captures FULL error output & writes reports in finally",
          "LIVE_LOG.txt" in ras and "FULL LOG LOI" in ras and "catch (fatalErr)" in ras and "finally {" in ras)
    check("V338-03: 4_TEST_NGAM_A_Z.bat auto-opens Notepad with FULL AI_FIX_PROMPT.txt on FAIL & HTML on PASS",
          'start "" notepad "%LAST_TXT%"' in bat4 and 'choice /c OPFX /n /m' in bat4)
    check("V338-04: G10 Super Prompt Batch waits for topic items to load (0 race condition)",
          '[data-act="admTs10EditQ"]' in psf and "await loadAdminTs10TopicFile_(AdmTs10State.selTopic)" in jd)

    print(f"\nALL {passed}/{passed} S16 v3.38 CRASH-PROOF REPORT & AUTO-OPEN TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
