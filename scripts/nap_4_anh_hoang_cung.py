#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""1-Click Import 4 AI Palace Backgrounds (PNG/JPG) -> optimized WebP (1024x576) in assets/bg_wb_*.webp."""
import sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC_DIR = ROOT / "_00_ANH_HOANG_CUNG"
ASSETS = ROOT / "assets"
TARGETS = ["bg_wb_sanctuary.webp", "bg_wb_market.webp", "bg_wb_balo.webp", "bg_wb_boss.webp"]

def main() -> int:
    SRC_DIR.mkdir(exist_ok=True)
    imgs = sorted([p for p in SRC_DIR.iterdir() if p.is_file() and p.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"}])
    if len(imgs) < 4:
        print(f"Hãy thả 4 ảnh Đêm Hoàng Cung (1.Thánh Điện, 2.Chợ Đen, 3.Kho Báu, 4.Boss) vào thư mục: {SRC_DIR}")
        return 1
    ASSETS.mkdir(exist_ok=True)
    for src, dst_name in zip(imgs[:4], TARGETS):
        im = Image.open(src).convert("RGB").resize((1024, 576), Image.Resampling.LANCZOS)
        out_p = ASSETS / dst_name
        im.save(out_p, format="WEBP", quality=82, method=6)
        print(f"[OK] {src.name} -> assets/{dst_name} ({out_p.stat().st_size/1024:.1f} KB)")
    return 0

if __name__ == "__main__":
    sys.exit(main())
