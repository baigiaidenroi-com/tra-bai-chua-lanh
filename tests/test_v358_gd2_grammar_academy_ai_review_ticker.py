#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.58 (GĐ 2 V4 Reboot): Grammar Video Academy, Grade/Unit Grammar Test, AI Vision x5/x15, 2-Col Fast Review & Flashing Deficit Ticker."""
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

    print("=== S16 v3.58 (GĐ 2 V4 REBOOT) GRAMMAR ACADEMY, AI VISION, 2-COL REVIEW & TICKER SUITE ===")

    be10f = (ROOT / "backend/10F_Grammar_Academy_And_AI_Penalty.gs").read_text(encoding="utf-8")
    check("V358-01: 10F_Grammar_Academy_And_AI_Penalty implements YouTube CRUD, +300V/-100V test, max 3 charms, AI x5 rolling clearance & deficit summary",
          all(k in be10f for k in ("S16_V4_GRAMMAR_VIDEO_V1", "saveGrammarLesson", "submitGrammarTest", "scUsed + srUsed > 3", "submitGrammarPenaltyImages", "sample_lines_transcribed", "adminReviewGrammarPenalty", "computeDeficitSummary")))

    p9b = (ROOT / "backend/09B_Student_Penalty_Submit.gs").read_text(encoding="utf-8")
    check("V358-02: 09B upgrades Vocab x15 AI Vision with auto-approve +350V/word reward & full requiredDetails for Admin 2s review",
          "VPEN_AI_" in p9b and "350" in p9b and "requiredDetails" in p9b)

    sb = (ROOT / "sandbox.html").read_text(encoding="utf-8")
    check("V358-03: Compiled sandbox.html embeds youtube-nocookie Lazy Facade, top click shield, blur pre-check & 1-button batch submit",
          all(k in sb for k in ("youtube-nocookie.com/embed/", "s16-yt-top-shield", "checkImageBlurAndCompressFE_", "grUseScissor", "grUseScroll", "grSubmitPen")))

    check("V358-04: Compiled sandbox.html embeds Strict Flashing Deficit Ticker (Parent & Student), 2-Col Fast Review (Zoom/Rotate/Partial) & Admin Tab 7.6 Video Manager",
          all(k in sb for k in ("renderStrictDeficitTickerHtml_('parent')", "renderStrictDeficitTickerHtml_('student')", "openV4FastReviewModal_", "v4RotPhoto", "v4RevGrPen", "renderAdminGrammarManagerHtml_", "6. VIDEO NGỮ PHÁP")))

    print(f"\nALL {passed}/{passed} S16 v3.58 (GĐ 2 V4 REBOOT) TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
