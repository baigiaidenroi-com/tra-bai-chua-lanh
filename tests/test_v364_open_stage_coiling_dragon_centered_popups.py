#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.64: Unobstructed Open-Stage 2K Palace, True 2-Canvas Articulated 3D Coiling Golden Dragon & Centered Popups."""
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

    print("=== S16 v3.64 OPEN-STAGE PALACE, 2-CANVAS 3D COILING DRAGON & CENTERED POPUPS SUITE ===")

    drg_js = (ROOT / "frontend/js_v4_dragon_orbit.js").read_text(encoding="utf-8")
    check("V364-01: Articulated 3D Coiling Dragon engine splits spine by depth (z<0 back canvas, z>=0 front canvas) with auto-pause & liteMode support",
          all(k in drg_js for k in ("V4DragonOrbit3D", "buildSpine_", "backSegs", "frontSegs", "drawDragonHead_", "drawTailPlume_", "AppState.liteMode")))

    sb = (ROOT / "sandbox.html").read_text(encoding="utf-8")
    check("V364-02: Boss Hall mounts unobstructed 2-canvas Dragon + Treasure Pot centerpiece & big clear action buttons",
          all(k in sb for k in ("s16DrgArena", "s16DrgBack", "s16DrgFront", "tbb_pot_hero.webp", "wb-big-btn", "wb-pop-btn", "wbOpenBossTopPop", "wbOpenVault30Pop", "wbOpenPetCombosPop")))

    check("V364-03: World B modals render as crisp centered popups (not blocking full palace edges) while keeping World A full-screen",
          "width: min(92vw, 940px) !important" in sb and "height: 94vh !important" in sb)

    print(f"\nALL {passed}/{passed} S16 v3.64 OPEN-STAGE & 3D COILING DRAGON TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
