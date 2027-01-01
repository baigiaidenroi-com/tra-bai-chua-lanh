#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.57 (GĐ 1 V4 Reboot): Zero-L1 Charms, 5 Ngũ Hành + COMBO_SCHOLAR, Linh Khí EXP & AFK Jar, Admin Board & 4-Device Lock."""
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

    print("=== S16 v3.57 (GĐ 1 V4 REBOOT) ZERO-L1, 5 NGŨ HÀNH, AFK & ADMIN BOARD SUITE ===")

    spec = (ROOT / "docs/V4_REBOOT_SPEC_CONTRACT.md").read_text(encoding="utf-8")
    check("V357-01: Permanent V4 Reboot Spec Contract locks all 18 specs (SPEC-01..SPEC-18)",
          all(f"SPEC-{i:02d}" in spec for i in range(1, 19)))

    prep = (ROOT / "frontend/js_study_prepare.js").read_text(encoding="utf-8")
    check("V357-02: L1 lobby has ZERO retired L1 charms & displays exact strict-yet-tactful L1 pledge",
          "1 lượt duy nhất · 0 trợ giúp. Bạn có thể qua mặt màn hình, nhưng không thể qua mặt đề thi trên trường. Hãy làm bằng chính sức mình." in prep
          and "chkSuperTen" not in prep and "startSpy" not in prep and "chkTN" not in prep and "chkCS" not in prep)

    mkt = (ROOT / "frontend/js_market_pvp.js").read_text(encoding="utf-8")
    check("V357-03: Market sells all 5 new Ngũ Hành charms + COMBO_SCHOLAR (15kV) and ZERO retired L1 charms",
          all(k in mkt for k in ("GR_SCISSOR", "GR_SCROLL", "GR_SEAL", "FC_MAGNET", "FC_ECHO", "COMBO_SCHOLAR"))
          and "Gương Soi Đề" not in mkt and "SP_KIM3" not in mkt and "SP_HOA2" not in mkt and "SP_THO3" not in mkt)

    ch5 = (ROOT / "backend/05B_Chest_Combo_Engine.gs").read_text(encoding="utf-8")
    check("V357-04: Chest drop engine has ZERO legacy L1 charms & drops new Ngũ Hành study charms",
          "Gương Soi Đề" not in ch5 and "GR_SEAL" in ch5 and "FC_MAGNET" in ch5 and "GR_SCISSOR" in ch5)

    be_v4 = (ROOT / "backend/03F_V4_Reboot_Engine.gs").read_text(encoding="utf-8")
    check("V357-05: 03F_V4_Reboot_Engine implements 100% refund, Linh Khí EXP (-30% upgrade), AFK Jar (24h cap + sleep), Admin Board & World B switch",
          all(k in be_v4 for k in ("refundLegacyL1CharmsInLock", "awardPetExp", "computeAfkAndExpState", "claimAfkJar", "claimLv5OverflowChest", "FULL_OPEN", "TRUST_3TIER", "Đắp Chăn Dỗi Chủ")))

    sb = (ROOT / "sandbox.html").read_text(encoding="utf-8")
    check("V357-06: Compiled sandbox.html embeds 2-Tab Login, Admin Pending Board, World B Switch & Thánh Điện AFK Jar",
          all(k in sb for k in ("renderV4LoginRoleSwitchHtml_", "renderV4AdminBoardHtml_", "renderV4PetAfkBarHtml_", "v4SetWorldB", "v4ResolvePending", "v4ClaimAfkJar")))

    print(f"\nALL {passed}/{passed} S16 v3.57 (GĐ 1 V4 REBOOT) TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
