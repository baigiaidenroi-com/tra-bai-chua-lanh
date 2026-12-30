#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Verification Suite for S16 v3.28: Full 10 Models (Hydrogen/3.8/3.6/26B/Helium), Dedup, Auto-Sync & Picker."""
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

    print("=== S16 v3.28 FULL 10-MODEL SYNC (HYDROGEN/3.8/3.6/26B/HELIUM) & PICKER TEST ===")

    b10c = (ROOT / "backend/10C_Cloud_KeyHub_Store.gs").read_text(encoding="utf-8")
    b10d = (ROOT / "backend/10D_Cloud_KeyHub_Probe.gs").read_text(encoding="utf-8")
    b10 = (ROOT / "backend/10_TS10_Exam_Engine.gs").read_text(encoding="utf-8")
    b00c = (ROOT / "backend/00C_Audit_Gateway.gs").read_text(encoding="utf-8")
    jg = (ROOT / "frontend/js_admin_ts10_keyhub_guide.js").read_text(encoding="utf-8")
    jkh = (ROOT / "frontend/js_admin_ts10_keyhub.js").read_text(encoding="utf-8")
    sb = (ROOT / "sandbox.html").read_text(encoding="utf-8")

    check("V328-01: 10D widens GEMINI_KEEP_RX, deduplicates by modelFamilyKey_ & raises cap to 10 (Hydrogen ranked #3)",
          "var GEMINI_KEEP_RX = /^(?:gemini-|gemma-4)/i;" in b10d
          and "function modelFamilyKey_(" in b10d
          and "deduped.slice(0, 10)" in b10d
          and "if (s.indexOf('hydrogen') >= 0) return 14;" in b10d)
    check("V328-02: 10C exposes models_synced, all_discovered_models & toggleModelColumn (khToggleModel)",
          "models_synced: !!v.modelsSynced" in b10c
          and "all_discovered_models:" in b10c
          and "function toggleModelColumn(" in b10c
          and "khToggleModel" in b10 and "khToggleModel" in b00c)
    check("V328-03: Frontend auto-syncs once on open & embeds 1-click Model Picker bar in compiled HTML",
          "_autoSyncedOnce" in jkh and "renderKhModelPickerHtml_" in jg
          and "admKhToggleModel" in jg and "admKhToggleModel" in jkh
          and "renderKhModelPickerHtml_" in sb and "admKhToggleModel" in sb)

    print(f"\nALL {passed}/{passed} S16 v3.28 ALL-MODELS & PICKER TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
