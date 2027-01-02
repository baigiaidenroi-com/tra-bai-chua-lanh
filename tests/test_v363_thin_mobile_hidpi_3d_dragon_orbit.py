#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.63: Thin 3-Tier Buttons, Mobile-First Layout, 10 HiDPI 2K Dual-Aspect Assets & True 3D Orbiting Golden Dragon around Treasure Pot."""
import re
import sys
from pathlib import Path
from PIL import Image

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

    print("=== S16 v3.63 THIN UI, MOBILE-FIRST, 2K DUAL-ASPECT & 3D ORBITING DRAGON SUITE ===")

    # 1. Verify all 10 HiDPI 2K assets exist with real sharp resolution & RGBA transparency for Pot/Dragon
    pc_bgs = ["bg_wb_sanctuary.webp", "bg_wb_market.webp", "bg_wb_balo.webp", "bg_wb_boss.webp"]
    mob_bgs = ["bg_wb_sanctuary_mob.webp", "bg_wb_market_mob.webp", "bg_wb_balo_mob.webp", "bg_wb_boss_mob.webp"]
    check("V363-01: All 4 PC 16:9 HiDPI backgrounds (>=1400px wide) exist in assets/",
          all((ROOT / "assets" / fn).is_file() and Image.open(ROOT / "assets" / fn).size[0] >= 1400 for fn in pc_bgs))

    check("V363-02: All 4 Mobile 9:16 HiDPI backgrounds (>=1400px tall) exist in assets/",
          all((ROOT / "assets" / fn).is_file() and Image.open(ROOT / "assets" / fn).size[1] >= 1400 for fn in mob_bgs))

    pot_im = Image.open(ROOT / "assets/tbb_pot_hero.webp")
    drg_im = Image.open(ROOT / "assets/tbb_dragon_fly.webp")
    check("V363-03: Treasure Pot & Golden Dragon are crisp RGBA transparent sprites (>=700px)",
          pot_im.mode == "RGBA" and pot_im.size[0] >= 700 and drg_im.mode == "RGBA" and drg_im.size[1] >= 700)

    sb = (ROOT / "sandbox.html").read_text(encoding="utf-8")
    check("V363-04: Compiled sandbox.html embeds Thin UI tokens, horizontal scroll bars, mobile Grammar chips & Parent log cards",
          all(k in sb for k in ("v4-btn-cta", "v4-btn-thin", "v4-btn-ico", "v4-hscroll", "s16-gr-list", "ph4-log-mob", "wb-balo-mob-switch", "wbBaloTab")))

    check("V363-05: Compiled sandbox.html embeds True 3D Orbiting Golden Dragon (dragonOrbit3D + tbb_pot_hero + tbb_dragon_fly) & Dual-Aspect Mobile media queries with ZERO '0% Game' text",
          all(k in sb for k in ("dragonOrbit3D", "wbDragonSway", "tbb_pot_hero.webp", "tbb_dragon_fly.webp", "bg_wb_sanctuary_mob.webp", "bg_wb_boss_mob.webp")) and re.search(r"0%\s*game", sb, re.I) is None)

    print(f"\nALL {passed}/{passed} S16 v3.63 THIN UI, 2K DUAL-ASPECT & 3D DRAGON ORBIT TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
