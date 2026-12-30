#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Verification Suite for S16 v3.27 Non-Tech Vietnamese AI Key Hub UX & Free-Tier Model Filter."""
import re
import sys
if hasattr(sys.stdout, 'reconfigure'):
    try: sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    except Exception: pass
if hasattr(sys.stderr, 'reconfigure'):
    try: sys.stderr.reconfigure(encoding='utf-8', errors='replace')
    except Exception: pass
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def run_tests() -> int:
    passed = 0

    def check(name: str, cond: bool, detail: str = "") -> None:
        nonlocal passed
        assert cond, f"FAIL [{name}]: {detail}"
        passed += 1
        print(f"  [PASS] {name}")

    print("=== S16 v3.27 NON-TECH VIETNAMESE KEY HUB UX & FREE-TIER FILTER TEST ===")

    jg = (ROOT / "frontend/js_admin_ts10_keyhub_guide.js").read_text(encoding="utf-8")
    jkh = (ROOT / "frontend/js_admin_ts10_keyhub.js").read_text(encoding="utf-8")
    sb = (ROOT / "sandbox.html").read_text(encoding="utf-8")
    ku = (ROOT / "ocr_studio/modules/key_hub_ui.py").read_text(encoding="utf-8")
    b10d = (ROOT / "backend/10D_Cloud_KeyHub_Probe.gs").read_text(encoding="utf-8")

    check("V327-01: Plain-Vietnamese status badges exist in guide module & compiled sandbox.html",
          all(lbl in jg and lbl in sb for lbl in ("🟢 Sẵn sàng", "🟡 Nghỉ 1 phút", "🔴 Hết ngày", "⛔ HẠN=0", "🟠 429 Tạm chặn", "🟠 Server bận", "⚪ Ko có model", "❌ Key hỏng")))
    check("V327-02: Health Verdict Card & collapsible Non-Tech RPM/RPD/TPM Guide wired via admKhToggleGuide",
          "renderKhHealthVerdictHtml_" in jkh and "renderKhNonTechGuideHtml_" in jkh
          and "admKhToggleGuide" in jg and "admKhToggleGuide" in jkh and "15h00 chiều" in jg)
    check("V327-03: Local PC Key Hub UI mirrors plain-Vietnamese badges",
          "🟢 Sẵn sàng" in ku and "🟡 Nghỉ 1 phút" in ku and "🔴 Hết ngày" in ku and "⚪ Ko có model" in ku)
    check("V327-04: Backend 10D syncModels filters out paid-only 0/0 models (neon, carbon, omni, -pro, gemini-2.0)",
          "neon|carbon|omni|-pro" in b10d and "gemini-2\\.0" in b10d)

    print(f"\nALL {passed}/{passed} S16 v3.27 NON-TECH KEY HUB TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
