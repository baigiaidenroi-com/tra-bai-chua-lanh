#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.22: AQ. AI_STUDIO-First Fix + Cloud GAS AI Key Hub (0 .bat needed)."""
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
for p in (ROOT, ROOT / "ocr_studio", ROOT / "scripts"):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))

import ocr_studio.modules.key_hub_probe as khp


def run_tests() -> int:
    passed = 0

    def check(name: str, cond: bool, detail: str = "") -> None:
        nonlocal passed
        assert cond, f"FAIL [{name}]: {detail}"
        passed += 1
        print(f"  [PASS] {name}")

    print("=== S16 v3.22 CLOUD AI KEY HUB (NO .BAT) & AQ. 401 FIX TEST SUITE ===")

    k_aq = "AQ." + "Ab8FakeAiStudioIssuedKey00001111222"

    # 1. AQ. key MUST try AI_STUDIO first (never drop AI_STUDIO during is_probe=True!)
    gws = khp.gateways_for_key(k_aq)
    check("V322-01: gateways_for_key(AQ.) prioritizes AI_STUDIO before VERTEX_V1 & VERTEX_V1B1",
          gws == ["AI_STUDIO", "VERTEX_V1", "VERTEX_V1B1"], str(gws))

    # 2. Simulate AQ. key where VERTEX_V1 returns 401 & AI_STUDIO returns 200 (exact real-world case!)
    orig_invoke = khp._invoke_single_gateway
    called_gws = []

    def mock_invoke(gw, model, api_key, payload, timeout_sec=45.0):
        called_gws.append(gw)
        if gw == "AI_STUDIO":
            return 200, json.dumps({"candidates": [{"content": {"parts": [{"text": "OK"}]}}]})
        return 401, json.dumps({"error": {"message": "Request had invalid authentication credentials"}})

    try:
        khp._invoke_single_gateway = mock_invoke
        res = khp.probe_single_cell(k_aq, "gemini-3.1-flash-lite-preview")
        check("V322-02: AQ. probe succeeds immediately on AI_STUDIO (200 OK, 0 wasted 401 calls to VERTEX)",
              res["status"] == "OK" and res["code"] == 200 and res["gateway"] == "AI_STUDIO" and called_gws == ["AI_STUDIO"],
              f"res={res}, called={called_gws}")

        # Also test when preferred_gateway='VERTEX_V1' returns 401 -> still falls back to AI_STUDIO and succeeds!
        called_gws.clear()
        res2 = khp.probe_single_cell(k_aq, "gemini-3.1-flash-lite-preview", preferred_gateway="VERTEX_V1")
        check("V322-03: AQ. probe with VERTEX_V1 hint failing 401 falls back to AI_STUDIO -> 200 OK",
              res2["status"] == "OK" and res2["gateway"] == "AI_STUDIO" and called_gws == ["VERTEX_V1", "AI_STUDIO"],
              f"res={res2}, called={called_gws}")
    finally:
        khp._invoke_single_gateway = orig_invoke

    # 3. Backend Cloud Key Hub contract (10C + 10 + 00C + 09)
    b10c = (ROOT / "backend/10C_AI_Key_Hub_Cloud.gs").read_text(encoding="utf-8")
    b10 = (ROOT / "backend/10_TS10_Exam_Engine.gs").read_text(encoding="utf-8")
    b00c = (ROOT / "backend/00C_Audit_Gateway.gs").read_text(encoding="utf-8")
    b09 = (ROOT / "backend/09_Penalty_And_VisionAI.gs").read_text(encoding="utf-8")

    check("V322-04: 10C_AI_Key_Hub_Cloud stores vault in private Drive, uses fetchAll wave probing, never exposes raw keys",
          "S16_AI_KEY_VAULT_PRIVATE.json" in b10c and "UrlFetchApp.fetchAll" in b10c
          and "discoverGatewaysAndModels_" in b10c and "maskKey_(r.key)" in b10c
          and "S16Security.isAdmin" in b10c)
    check("V322-05: 00C_Audit_Gateway enforces Admin on all kh* cmds & routes read/probe cmds without S16Operations lock",
          "khGetState|khImport|khUpdate|khDelete|khSyncModels|khProbeLive|khTestRotation|khClearCooldown" in b00c
          and "'khProbeLive'" in b00c and "'khGetState'" in b00c)
    check("V322-06: 09_Penalty_And_VisionAI connects getPool_ to S16KeyHubCloud & routes AQ. AI_STUDIO first",
          "S16KeyHubCloud.getLiveGeminiKeys" in b09
          and "var gateways = isAq ? ['AI_STUDIO', 'VERTEX_V1', 'VERTEX_V1B1']" in b09)

    # 4. Compiled Web Admin HTML runs Cloud-first (no .bat required!) and shows Smart Routing Plan
    sb = (ROOT / "sandbox.html").read_text(encoding="utf-8")
    lv = (ROOT / "index.html").read_text(encoding="utf-8")
    check("V322-07: Compiled HTML embeds Cloud-first Admin Tab 7.5 Key Hub + Routing Matrix",
          "KHÔNG CẦN .BAT" in sb and "renderAdmKhRoutingPlanHtml_" in sb
          and "khProbeLive" in sb and "khImport" in lv)

    print(f"\nALL {passed}/{passed} S16 v3.22 CLOUD KEY HUB TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
