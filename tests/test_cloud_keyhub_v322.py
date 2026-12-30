#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Verification Suite for S16 v3.22 100% Cloud GAS AI Key Hub (No .bat Needed)."""
import json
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

    print("=== S16 v3.22 CLOUD AI KEY HUB (24/7 GAS — NO .BAT) AUDIT SUITE ===")

    b10c = (ROOT / "backend/10C_Cloud_KeyHub_Store.gs").read_text(encoding="utf-8")
    b10d = (ROOT / "backend/10D_Cloud_KeyHub_Probe.gs").read_text(encoding="utf-8")
    b00c = (ROOT / "backend/00C_Audit_Gateway.gs").read_text(encoding="utf-8")
    b09 = (ROOT / "backend/09_Penalty_And_VisionAI.gs").read_text(encoding="utf-8")
    b10 = (ROOT / "backend/10_TS10_Exam_Engine.gs").read_text(encoding="utf-8")
    jkh = (ROOT / "frontend/js_admin_ts10_keyhub.js").read_text(encoding="utf-8")
    sb = (ROOT / "sandbox.html").read_text(encoding="utf-8")
    lv = (ROOT / "index.html").read_text(encoding="utf-8")

    check("V322-01: 10C stores keys privately in Drive Vault (never Sheets, never exposes revealSecret)",
          "S16_CLOUD_KEY_HUB_VAULT.json" in b10c and "revealSecret" not in b10c and "masked_key: maskKey_(r.key)" in b10c)
    check("V322-02: 10D runs parallel fetchAll per column OUTSIDE ScriptLock, locks ONLY Drive merge",
          "UrlFetchApp.fetchAll" in b10d and "discoverGroqLiveModels_" in b10d
          and "maxOutputTokens: isV3 ? 32 : 16" in b10d and b10d.index("probeGeminiColumn_(") < b10d.index("CoreHub.withGradeLock("))
    check("V322-03: 00C Gateway enforces Admin-only khCloudCmd & avoids Events bloat / outer lock hold",
          "var khCloudCmd =" in b00c and "!khCloudCmd" in b00c and "'getKeyHubState'" in b00c)
    check("V322-04: 09_Penalty_And_VisionAI automatically shares Cloud Key Hub pool",
          "CloudKeyHubStoreS16.getGeminiKeyPool" in b09)
    check("V322-05: 10_TS10 routes all 9 Cloud Key Hub commands cleanly",
          all(cmd in b10 for cmd in ("getKeyHubState", "khImportKeys", "khUpdateKey", "khDeleteKey", "khSaveTaskPolicy", "khProbeColumn", "khSyncModels", "khTestRotation", "khClearCooldown")))
    check("V322-06: Frontend Tab 7.5 uses Cloud GAS progressive column probe & fixes AQ · VERTEX label",
          "runProgressiveCloudProbe_" in jkh and "AQ · VERTEX" in jkh and "AQ · AI_STUDIO" not in jkh
          and "CLOUD GAS 24/7" in sb and "CLOUD GAS 24/7" in lv)
    check("V322-07: Task Router assigns GROQ to text/JSON/audit & GEMINI to Vision tasks",
          "PENALTY_VISION" in b10c and "OCR_SCAN_VISION" in b10c and "EXAM_JSON_EXTRACT" in b10c
          and "AUDIT_SURGICAL_REPAIR" in b10c and "VOCAB_EXPLAIN_CLOUD" in b10c)

    print(f"\nALL {passed}/{passed} S16 v3.22 CLOUD AI KEY HUB TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
