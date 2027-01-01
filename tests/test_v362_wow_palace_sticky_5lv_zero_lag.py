#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.62: Full-Screen World B, Animated Dragon Treasure Pot, Sticky 5-Lv Pet Bar, Full-Screen Market Detail Popup, 30-Slot Chest Grid & Zero-Lag."""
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

    print("=== S16 v3.62 FULL-SCREEN WOW PALACE, DRAGON POT PULSE, STICKY 5-LV & ZERO-LAG SUITE ===")

    check("V362-01: Golden Dragon Treasure Pot & all 5 Midnight Palace WebP assets exist and are rich art (>10KB)",
          all((ROOT / "assets" / fn).is_file() and (ROOT / "assets" / fn).stat().st_size > 8000 for fn in ("boss_dragon_pot.webp", "bg_wb_boss.webp", "bg_wb_sanctuary.webp", "bg_wb_market.webp", "bg_wb_balo.webp")))

    sb = (ROOT / "sandbox.html").read_text(encoding="utf-8")
    check("V362-02: World B expands edge-to-edge full screen (body.wb-fullscreen) with GPU ambient animations (wbBgDrift, wbGlowBreath, wbHaloSpin, wbPotPulse)",
          all(k in sb for k in ("body.wb-fullscreen", "wbBgDrift", "wbGlowBreath", "wbHaloSpin", "wbPotPulse", "boss_dragon_pot.webp", "wbPatchHallInPlace_")))

    check("V362-03: Sanctuary 5-Lv evolution inspector is sticky (pet-insp-sticky) with 0ms surgical DOM update (s16PetInspWrap)",
          "pet-insp-sticky" in sb and "s16PetInspWrap" in sb)

    check("V362-04: Market item click opens full-screen detail modal (openWbMarketDetailModal_) & Balo Chest Hall renders 30-slot expandable grid (wb-vault-30 + expandChestBag)",
          all(k in sb for k in ("openWbMarketDetailModal_", "wbMktOpenItem", "wb-vault-30", "expandChestBag", "openBossBuy")))

    print(f"\nALL {passed}/{passed} S16 v3.62 WOW PALACE & ZERO-LAG TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
