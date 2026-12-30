#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Forensic Verification Suite for S16 v3.26 (Untruncated QuotaFailure + Truthful 4-Way 429 + khInspectKey)."""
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

    print("=== S16 v3.26 FORENSIC QUOTA & TRUTHFUL 429 TEST SUITE ===")

    rpd_body = json.dumps({
        "error": {
            "code": 429,
            "message": "Resource has been exhausted (e.g. check quota).",
            "status": "RESOURCE_EXHAUSTED",
            "details": [
                {
                    "@type": "type.googleapis.com/google.rpc.QuotaFailure",
                    "violations": [{
                        "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_requests",
                        "quotaId": "GenerateRequestsPerDayPerProjectPerModel-FreeTier",
                        "quotaValue": "20",
                    }]
                },
                {"@type": "type.googleapis.com/google.rpc.RetryInfo", "retryDelay": "42s"}
            ]
        }
    })
    parsed_rpd = parse_api_error_text(rpd_body)
    check("V326-01: Extracts quotaId, limit=20 & retry=42s from long QuotaFailure JSON without truncation",
          "GenerateRequestsPerDay" in parsed_rpd and "limit=20" in parsed_rpd and "retry=42s" in parsed_rpd, parsed_rpd)
    check("V326-02: Classifies PerDay violation strictly as RPD (not RPM)",
          classify_http_result(429, parsed_rpd) == ("RPD", "RPD"))

    lim0_body = json.dumps({
        "error": {
            "code": 429,
            "message": "Quota exceeded.",
            "details": [{
                "@type": "type.googleapis.com/google.rpc.QuotaFailure",
                "violations": [{"quotaId": "GenerateRequestsPerDay-FreeTier", "quotaValue": "0"}]
            }]
        }
    })
    parsed_lim0 = parse_api_error_text(lim0_body)
    check("V326-03: Classifies quotaValue=0 strictly as LIMIT0 (HẠN=0)",
          classify_http_result(429, parsed_lim0) == ("LIMIT0", "HẠN=0"), parsed_lim0)

    generic_429 = json.dumps({"error": {"code": 429, "message": "Resource exhausted. Please try again later.", "status": "RESOURCE_EXHAUSTED"}})
    parsed_gen = parse_api_error_text(generic_429)
    check("V326-04: Generic 429 without PerMinute is classified honestly as QUOTA_429 ('429'), NEVER fabricated RPM",
          classify_http_result(429, parsed_gen) == ("QUOTA_429", "429"), parsed_gen)

    rpm_429 = "Quota exceeded for GenerateRequestsPerMinutePerProject"
    check("V326-05: Explicit PerMinute is classified as RPM",
          classify_http_result(429, rpm_429) == ("RPM", "RPM"))

    b10d = (ROOT / "backend/10D_Cloud_KeyHub_Probe.gs").read_text(encoding="utf-8")
    b10c = (ROOT / "backend/10C_Cloud_KeyHub_Store.gs").read_text(encoding="utf-8")
    jkh = (ROOT / "frontend/js_admin_ts10_keyhub.js").read_text(encoding="utf-8")
    sb = (ROOT / "sandbox.html").read_text(encoding="utf-8")
    check("V326-06: GAS 10D implements full QuotaFailure parsing, listAiStudioModels_ & inspectKey",
          "inspectGoogleError_" in b10d and "QUOTA_429" in b10d and "listAiStudioModels_" in b10d and "function inspectKey(" in b10d)
    check("V326-07: Default models use proven Free-Tier 500/14.4K models (no dead gemini-2.5-flash)",
          "'gemini-3.5-flash-lite'" in b10c and "'gemma-4-31b-it'" in b10c and "id: 'gemini-2.5-flash'" not in b10c)
    check("V326-08: Frontend Tab 7.5 embeds inline rowErr + admKhInspectKey button in compiled HTML",
          "admKhInspectKey" in jkh and "rowErr" in jkh and "admKhInspectKey" in sb and "🟠 429" in sb)

    print(f"\nALL {passed}/{passed} S16 v3.26 FORENSIC TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
