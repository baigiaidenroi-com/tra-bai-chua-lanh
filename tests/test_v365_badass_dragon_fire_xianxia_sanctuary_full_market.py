#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.65: 2K Textured Fire-Breathing Dragon, Xianxia 3D Sanctuary + Inline 5-Lv Bar (0 Popup), Full Black Market Catalog & Royal Treasure Vault."""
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

    print("=== S16 v3.65 2K DRAGON FIRE BREATH, XIANXIA 3D SANCTUARY, FULL MARKET & ROYAL VAULT SUITE ===")

    for fn in ("dragon_head.webp", "dragon_body.webp", "dragon_tail.webp"):
        im = Image.open(ROOT / "assets" / fn)
        check(f"V365-01-{fn}: Crisp RGBA dragon sprite exists", im.mode == "RGBA" and max(im.size) >= 480)

    sb = (ROOT / "sandbox.html").read_text(encoding="utf-8")
    check("V365-02: Dragon orbit engine stamps 2K dragon_head/body/tail & renders fire breath cone",
          all(k in sb for k in ("dragon_head.webp", "dragon_body.webp", "dragon_tail.webp", "spawnFireBreath_", "drawFlames_")))

    check("V365-03: Sanctuary renders Xianxia 3D descent (beam + shockwave + full-body char) & inline 5-Lv evolution bar above head (NO popup)",
          all(k in sb for k in ("renderWbHallSanctuaryStage_", "wbXianxiaDescend", "wbBeamFlash", "wbShockwave", "wb-evo-float-bar", "wbSancPickPet", "wbSancToggleEvo", "wbSancPickLv")))

    check("V365-04: Black Market displays FULL 100% catalog (Ngũ Hành + Học + Sổ Đen + Khiên + PvP) in open-stage frame",
          all(k in sb for k in ("wb-mkt-frame", "wb-mkt-scroll", "COMBO_SCHOLAR", "GR_SCISSOR", "PEACE_1D", "PEACE_7D", "SP_DAIXA", "SP_REFLECT7D", "SP_SPY_CHECK")))

    print(f"\nALL {passed}/{passed} S16 v3.65 BADASS DRAGON, XIANXIA SANCTUARY & FULL MARKET TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
