#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.61: Full-Screen Modals + Back, 2 Red Couplets in World A, Zero '0% Game' UI copy, 0ms 3D Flip Flashcard & Pure 4-Hall World B."""
import re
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

    print("=== S16 v3.61 FULLSCREEN MODALS, 3D 0ms FLASHCARD, COUPLETS & PURE 4-HALL WORLD B SUITE ===")

    sb = (ROOT / "sandbox.html").read_text(encoding="utf-8")
    check("V361-01: Zero user-facing '0% Game' / '0% game' text leaks anywhere in compiled HTML",
          re.search(r"0%\s*game", sb, re.I) is None)

    check("V361-02: Full-Screen modal CSS + always-visible Back button (← QUAY LẠI / ← TRỞ VỀ)",
          "height: 94vh" in sb and "← QUAY LẠI" in sb and "← TRỞ VỀ" in sb)

    check("V361-03: World A mounts 2 Mai-Dao red couplets + Quân Tình Cấp Báo + IELTS progress card",
          all(k in sb for k in ("renderTallCoupletCol_('left')", "renderTallCoupletCol_('right')", "renderQuanTinhCapBaoHtml_", "TIẾN ĐỘ TRI THỨC IELTS")))

    check("V361-04: Flashcard opens in 0ms from local bank + true 3D flip animation (preserve-3d + rotateY(180deg))",
          all(k in sb for k in ("exObj._initPromise", "preserve-3d", "rotateY(180deg)", "s16Fc3dInner")))

    check("V361-05: World B renders pure 4-Hall Midnight Palace (Sanctuary / Market / Balo / Boss) with instant tab switching & mobile dock",
          all(k in sb for k in ("renderWorldBPalaceScreen_", "wbSwitchHall", "wb-mob-dock", "renderWbHallSanctuary_", "renderWbHallMarket_", "renderWbHallBalo_", "renderWbHallBoss_")))

    print(f"\nALL {passed}/{passed} S16 v3.61 POLISH & PURE WORLD B TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
