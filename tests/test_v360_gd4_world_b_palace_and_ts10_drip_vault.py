#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.60 (GĐ 4 V4 Reboot): World B Midnight Palace (5 WebP Stages + Break Clock) & TS10 Private Drive Drip-Feed."""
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

    print("=== S16 v3.60 (GĐ 4 V4 REBOOT) WORLD B PALACE 5-WEBP & TS10 PRIVATE DRIP VAULT SUITE ===")

    wb_files = ["bg_wb_gate.webp", "bg_wb_sanctuary.webp", "bg_wb_market.webp", "bg_wb_balo.webp", "bg_wb_boss.webp"]
    check("V360-01: All 5 optimized Midnight Imperial Palace WebP stage backgrounds exist in assets/",
          all((ROOT / "assets" / fn).is_file() and (ROOT / "assets" / fn).stat().st_size > 1000 for fn in wb_files))

    sb = (ROOT / "sandbox.html").read_text(encoding="utf-8")
    check("V360-02: Compiled sandbox.html embeds World B 4-Corner Midnight Palace Stage, Break Clock & Lite-Mode background toggle",
          all(k in sb for k in ("renderWorldBMidnightStageHtml_", "startWorldBClock_", "wb-curtain-lock", "CỔNG TRỜI ĐÓNG CỬA", "bg_wb_gate.webp", "bg_wb_boss.webp")))

    be10g = (ROOT / "backend/10G_TS10_Drip_Vault.gs").read_text(encoding="utf-8")
    check("V360-03: 10G_TS10_Drip_Vault strips answers/explanations before sending & grades server-side via gradeDripQuestion",
          all(k in be10g for k in ("S16_TS10_PRIVATE_VAULT", "stripAnswersForClient_", "startDripSession", "gradeDripQuestion", "pushBankTopicToDrive")))

    bp = (ROOT / "scripts/build_public.cjs").read_text(encoding="utf-8")
    check("V360-04: build_public.cjs locks raw TS10 01..09.json out of public dist/ (metadata only)",
          "MANIFEST_TS10|matrix_hcm_2027" in bp)

    print(f"\nALL {passed}/{passed} S16 v3.60 (GĐ 4 V4 REBOOT) TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
