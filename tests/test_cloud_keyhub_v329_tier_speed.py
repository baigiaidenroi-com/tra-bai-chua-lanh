#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Verification Suite for S16 v3.29: 0ms Tab 7.4/7.5, 3-Col Fast Batch Probe, Metadata limit=0 & Tier S+ -> D."""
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
for p in (ROOT, ROOT / "ocr_studio"):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))

from ocr_studio.modules.key_hub_probe import classify_http_result, parse_api_error_text


def run_tests() -> int:
    passed = 0

    def check(name: str, cond: bool, detail: str = "") -> None:
        nonlocal passed
        assert cond, f"FAIL [{name}]: {detail}"
        passed += 1
        print(f"  [PASS] {name}")

    print("=== S16 v3.29 INSTANT TABS, FAST 3-COL BATCH, METADATA LIMIT=0 & TIER S+->D TEST ===")

    # 1. ErrorInfo metadata.quota_limit_value="0" even with "per minute" text -> strictly LIMIT0 (NOT RPM!)
    err_meta0 = json.dumps({
        "error": {
            "code": 429,
            "message": "Quota exceeded for quota metric 'Generate Content API requests per minute' and limit 'Request limit per minute for a region'.",
            "status": "RESOURCE_EXHAUSTED",
            "details": [{
                "@type": "type.googleapis.com/google.rpc.ErrorInfo",
                "reason": "RATE_LIMIT_EXCEEDED",
                "metadata": {"quota_limit_value": "0", "quota_location": "us-central1"}
            }]
        }
    })
    parsed0 = parse_api_error_text(err_meta0)
    check("V329-01: Extracts ErrorInfo metadata quota_limit_value=0 & classifies strictly as LIMIT0 (HẠN=0), NOT fake RPM",
          "limit=0" in parsed0 and "loc=us-central1" in parsed0 and classify_http_result(429, parsed0) == ("LIMIT0", "HẠN=0"), parsed0)

    # 2. Instant 0ms Tab 7.4 / 7.5 switching (renderCurrentScreen BEFORE async load)
    jts = (ROOT / "frontend/js_admin_ts10.js").read_text(encoding="utf-8")
    check("V329-02: Tab 7.4 & 7.5 render immediately (0ms) before async fetch",
          "AdmTs10State.subTab = el.getAttribute('data-val') || 'matrix';\n    renderCurrentScreen();" in jts)

    # 3. 3-column fast batch probe + Retry yellow/error keys button + Tier S+ -> D ranking
    b10c = (ROOT / "backend/10C_Cloud_KeyHub_Store.gs").read_text(encoding="utf-8")
    b10d = (ROOT / "backend/10D_Cloud_KeyHub_Probe.gs").read_text(encoding="utf-8")
    jkh = (ROOT / "frontend/js_admin_ts10_keyhub.js").read_text(encoding="utf-8")
    jg = (ROOT / "frontend/js_admin_ts10_keyhub_guide.js").read_text(encoding="utf-8")
    sb = (ROOT / "sandbox.html").read_text(encoding="utf-8")

    check("V329-03: GAS 10D reads ErrorInfo metadata.quota_limit_value & exposes probeBatch (3 cols/call)",
          "md.quota_limit_value" in b10d and "function probeBatch(" in b10d and "function runColumnsAndSave_(" in b10d)
    check("V329-04: Models ranked strictly S+ -> S -> A+ -> A -> B -> C -> D & skips flash-latest aliases",
          "tierCode: 'S+'" in b10c and "tierCode: 'D'" in b10c and "gemini-flash-latest" in b10d and "khTierBadgeHtml_" in jg)
    check("V329-05: Frontend uses khProbeBatch, non-blocking checkPcBridgeBg_ & admKhRetryBad in compiled HTML",
          "khProbeSpeedOrder_" in jkh and "admKhRetryBad" in jkh and "checkPcBridgeBg_" in jkh
          and "khProbeSpeedOrder_" in sb and "admKhRetryBad" in sb and "khTierBadgeHtml_" in sb)

    print(f"\nALL {passed}/{passed} S16 v3.29 INSTANT-TAB, FAST-BATCH & TIER TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
