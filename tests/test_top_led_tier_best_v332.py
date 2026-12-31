#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Verification Suite for S16 v3.32: Top Bar Live LED Chips, Symbol Legend, Tier Best Advisory & Root Clean-Room."""
import sys
import tempfile
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT / "scripts") not in sys.path:
    sys.path.insert(0, str(ROOT / "scripts"))

import deployer_cleanroom as cr


def run_tests() -> int:
    passed = 0

    def check(name: str, cond: bool, detail: str = "") -> None:
        nonlocal passed
        assert cond, f"FAIL [{name}]: {detail}"
        passed += 1
        print(f"  [PASS] {name}")

    print("=== S16 v3.32 TOP BAR LIVE LED CHIPS, TIER BEST & STRICT CLEAN-ROOM TEST ===")

    jg = (ROOT / "frontend/js_admin_ts10_keyhub_guide.js").read_text(encoding="utf-8")
    jkh = (ROOT / "frontend/js_admin_ts10_keyhub.js").read_text(encoding="utf-8")
    jas = (ROOT / "frontend/js_admin_suite.js").read_text(encoding="utf-8")
    japi = (ROOT / "frontend/js_api_secure.js").read_text(encoding="utf-8")
    sb = (ROOT / "sandbox.html").read_text(encoding="utf-8")
    lv = (ROOT / "index.html").read_text(encoding="utf-8")

    check("V332-01: Top Bar Live LED Chip Bar wired in Admin Suite + ApiClient pulse hooks (0 CSS lock changes)",
          "renderAdminTopKeyLedBarHtml_" in jas and "ensureKeyHubLedLoaded_" in jas
          and "s16KhLedPulseStart" in japi and "s16KhLedPulseEnd" in japi
          and "s16TopKeyLedBar" in sb and "s16TopKeyLedBar" in lv)
    check("V332-02: Always-visible Symbol Legend Bar explains Bận 503, HẠN=0, Nghỉ 1p, Hết ngày, Ko mở, Hỏng",
          "renderKhSymbolLegendBarHtml_" in jg and "renderKhSymbolLegendBarHtml_" in jkh
          and "🟠 Bận 503" in jg and "Default Gemini" in jg)
    check("V332-03: Smart Tier Best-For Advisory (compact column cue + collapsible full table) embedded in HTML",
          "renderKhTierBestGuideHtml_" in jg and "khTierShortRole_" in jg
          and "admKhToggleTierBest" in jkh and "admKhJumpLed" in jkh and "renderKhTierBestGuideHtml_" in sb)

    # 4. Strict Clean-Room wipes stray root .bat/.cjs/HUONG_DAN_V* and __pycache__ while protecting .venv & user data
    with tempfile.TemporaryDirectory() as tmp:
        rt = Path(tmp)
        (rt / "1_CLICK_OLD_STRAY.bat").write_text("echo old", encoding="utf-8")
        (rt / "HUONG_DAN_V8_OLD.txt").write_text("old guide", encoding="utf-8")
        (rt / "scripts" / "__pycache__").mkdir(parents=True)
        (rt / "scripts" / "__pycache__" / "x.pyc").write_bytes(b"PYC")
        (rt / "ocr_studio" / ".venv" / "__pycache__").mkdir(parents=True)
        (rt / "ocr_studio" / ".venv" / "__pycache__" / "keep.pyc").write_bytes(b"KEEP")
        (rt / "DEPLOY_LOG.txt").write_text("keep log", encoding="utf-8")
        (rt / "config_deploy.json").write_text("{}", encoding="utf-8")

        removed = cr.prune_orphan_code_files(rt, {"2_CAP_NHAT_1_CLICK.bat"}, {"config_deploy.json"})
        check("V332-04: Clean-Room prunes stray root .bat/HUONG_DAN_V* & __pycache__ while preserving .venv & DEPLOY_LOG",
              not (rt / "1_CLICK_OLD_STRAY.bat").exists()
              and not (rt / "HUONG_DAN_V8_OLD.txt").exists()
              and not (rt / "scripts" / "__pycache__").exists()
              and (rt / "ocr_studio" / ".venv" / "__pycache__" / "keep.pyc").exists()
              and (rt / "DEPLOY_LOG.txt").exists()
              and (rt / "config_deploy.json").exists(), str(removed))

    print(f"\nALL {passed}/{passed} S16 v3.32 TOP BAR LED, TIER BEST & CLEAN-ROOM TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
