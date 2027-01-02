#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""1-Click Import HiDPI Palace Backgrounds (PC 16:9 + Mobile 9:16) & RGBA Dragon/Pot into assets/*.webp."""
import sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC_DIR = ROOT / "_00_ANH_HOANG_CUNG"
ASSETS = ROOT / "assets"
MAP_10 = [
    ("tbb_pot_hero.webp", (780, 780), True),
    ("tbb_dragon_fly.webp", (860, 860), True),
    ("bg_wb_sanctuary.webp", (1600, 900), False),
    ("bg_wb_market.webp", (1600, 900), False),
    ("bg_wb_balo.webp", (1600, 900), False),
    ("bg_wb_boss.webp", (1600, 900), False),
    ("bg_wb_sanctuary_mob.webp", (900, 1600), False),
    ("bg_wb_market_mob.webp", (900, 1600), False),
    ("bg_wb_balo_mob.webp", (900, 1600), False),
    ("bg_wb_boss_mob.webp", (900, 1600), False),
]

def main() -> int:
    SRC_DIR.mkdir(exist_ok=True)
    imgs = sorted([p for p in SRC_DIR.iterdir() if p.is_file() and p.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"}])
    if len(imgs) < 4:
        print(f"Hãy thả 4 ảnh PC hoặc đủ 10 ảnh (1..10) vào thư mục: {SRC_DIR}")
        return 1
    ASSETS.mkdir(exist_ok=True)
    pairs = zip(imgs[:10], MAP_10) if len(imgs) >= 10 else zip(imgs[:4], MAP_10[2:6])
    for src, (dst_name, (tw, th), is_rgba) in pairs:
        im = Image.open(src).convert("RGBA" if is_rgba else "RGB")
        if is_rgba:
            im.thumbnail((tw, th), Image.Resampling.LANCZOS)
        else:
            im = im.resize((tw, th), Image.Resampling.LANCZOS)
        out_p = ASSETS / dst_name
        im.save(out_p, format="WEBP", quality=84, method=6)
        print(f"[OK] {src.name} -> assets/{dst_name} ({out_p.stat().st_size/1024:.1f} KB)")
    return 0

if __name__ == "__main__":
    sys.exit(main())
