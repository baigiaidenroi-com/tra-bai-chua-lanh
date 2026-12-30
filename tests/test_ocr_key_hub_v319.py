#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Comprehensive Test Suite for S16 AI Key Hub Pro (AQ. Vertex + AIza + Gmail + Local Web UI)."""
import http.server
import json
import sys
if hasattr(sys.stdout, 'reconfigure'):
    try: sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    except Exception: pass
if hasattr(sys.stderr, 'reconfigure'):
    try: sys.stderr.reconfigure(encoding='utf-8', errors='replace')
    except Exception: pass
import tempfile
import threading
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
for p in (ROOT, ROOT / "ocr_studio", ROOT / "scripts"):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))

from ocr_studio.modules.key_hub_probe import classify_http_result, gateways_for_key
from ocr_studio.modules.key_hub_server import make_handler
from ocr_studio.modules.key_hub_store import (
    add_or_bulk_import_keys,
    detect_key_kind,
    get_public_vault_view,
    mask_key,
    parse_bulk_keys_text,
)


def _req(url: str, method: str = "GET", payload: dict | None = None):
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    r = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"}, method=method)
    with urllib.request.urlopen(r, timeout=10) as resp:
        return resp.getcode(), resp.read().decode("utf-8")


def run_tests() -> int:
    passed = 0

    def check(name: str, cond: bool, detail: str = "") -> None:
        nonlocal passed
        assert cond, f"FAIL [{name}]: {detail}"
        passed += 1
        print(f"  [PASS] {name}")

    print("=== S16 v3.19 AI KEY HUB PRO (AQ. & AIza + GMAIL + WEB UI) TEST SUITE ===")

    # 1. Key detection & Multi-gateway priority (AQ. -> VERTEX_V1 first, AIza -> AI_STUDIO first)
    k_aq = "AQ." + "Ab8FakeVertexExpressKey00001234567890"
    k_aiza = "AIza" + "SyFakeStudioKey000000000000000012345"
    check("KH-01: Detects AQ_VERTEX vs AIZA_STUDIO & masks safely",
          detect_key_kind(k_aq) == "AQ_VERTEX"
          and detect_key_kind(k_aiza) == "AIZA_STUDIO"
          and mask_key(k_aq).startswith("AQ.Ab8...") and mask_key(k_aq).endswith("7890"))
    check("KH-02: AQ. routes VERTEX_V1 -> VERTEX_V1B1 -> AI_STUDIO; AIza routes AI_STUDIO -> VERTEX_V1",
          gateways_for_key(k_aq) == ["VERTEX_V1", "VERTEX_V1B1", "AI_STUDIO"]
          and gateways_for_key(k_aiza) == ["AI_STUDIO", "VERTEX_V1"])

    # 2. HTTP classification: 200 / 503 / 429 RPM / 429 RPD / 403 / 404
    check("KH-03: Distinguishes 200, 503 OVERLOAD, 429 RPM, 429 RPD, 403 INVALID, 404 NOT_FOUND",
          classify_http_result(200, "") == ("OK", "200")
          and classify_http_result(503, "Service unavailable") == ("OVERLOAD", "503")
          and classify_http_result(429, "Quota exceeded for GenerateRequestsPerMinute") == ("RPM", "RPM")
          and classify_http_result(429, "Quota exceeded for GenerateRequestsPerDayPerProject") == ("RPD", "RPD")
          and classify_http_result(403, "Permission denied")[0] == "INVALID"
          and classify_http_result(404, "Model not found") == ("NOT_FOUND", "404"))

    # 3. Bulk import parser: `gmail | AQ.` + `gmail, AIza` + VAM PRO JSON export
    bulk_txt = f"teacher1@gmail.com | {k_aq} | Nhóm 1\nteacher2@gmail.com, {k_aiza}\n"
    parsed = parse_bulk_keys_text(bulk_txt)
    check("KH-04: Bulk parser extracts Gmail + AQ. + AIza + notes cleanly",
          len(parsed) == 2 and parsed[0]["email"] == "teacher1@gmail.com" and parsed[0]["note"] == "Nhóm 1"
          and parsed[1]["email"] == "teacher2@gmail.com")

    vam_json = json.dumps([{"gmail": "vam01@gmail.com", "apiKey": k_aq, "note": "VAM"}])
    parsed_vam = parse_bulk_keys_text(vam_json)
    check("KH-05: Imports JSON directly from VAM PRO format",
          len(parsed_vam) == 1 and parsed_vam[0]["email"] == "vam01@gmail.com" and parsed_vam[0]["key"] == k_aq)

    # 4. Local Web Server HTTP API roundtrip + zero raw-key leak in /api/state
    with tempfile.TemporaryDirectory() as tmp:
        vpath = Path(tmp) / "keys_vault.json"
        srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), make_handler(vpath))
        port = srv.server_address[1]
        th = threading.Thread(target=srv.serve_forever, daemon=True)
        th.start()
        try:
            base = f"http://127.0.0.1:{port}"
            code_h, html = _req(base + "/")
            check("KH-06: Serves Vietnamese AI Key Hub Pro HTML UI on localhost",
                  code_h == 200 and "S16 AI KEY HUB PRO" in html and "Ma Trận LIVE" in html)

            c1, b1 = _req(base + "/api/keys/import", "POST", {"raw_text": bulk_txt})
            r1 = json.loads(b1)
            check("KH-07: POST /api/keys/import persists AQ. & AIza keys with Gmail",
                  c1 == 200 and r1["added"] == 2 and r1["total"] == 2)

            c2, b2 = _req(base + "/api/state")
            st = json.loads(b2)
            check("KH-08: GET /api/state returns Gmail & masked keys with ZERO raw key leak",
                  c2 == 200 and st["vault"]["total_keys"] == 2
                  and k_aq not in b2 and k_aiza not in b2
                  and st["vault"]["keys"][0]["email"] == "teacher1@gmail.com")

            kid = st["vault"]["keys"][0]["id"]
            c3, _ = _req(base + "/api/keys/update", "POST", {"id": kid, "email": "updated@gmail.com", "enabled": False})
            _, b4 = _req(base + "/api/state")
            st2 = json.loads(b4)
            check("KH-09: POST /api/keys/update edits Gmail & disables key cleanly",
                  c3 == 200 and st2["vault"]["enabled_keys"] == 1 and st2["vault"]["keys"][0]["email"] == "updated@gmail.com")

            c4, _ = _req(base + "/api/keys/delete", "POST", {"id": kid})
            _, b5 = _req(base + "/api/state")
            check("KH-10: POST /api/keys/delete removes key cleanly",
                  c4 == 200 and json.loads(b5)["vault"]["total_keys"] == 1)
        finally:
            srv.shutdown()
            srv.server_close()

    # 5. Security hygiene: keys_vault.json NOT in DEPLOY_FILES.json and protected in .gitignore & auto_deployer
    df = json.loads((ROOT / "DEPLOY_FILES.json").read_text(encoding="utf-8"))
    check("KH-11: keys_vault.json excluded from DEPLOY_FILES.json & new key_hub modules registered",
          "ocr_studio/keys_vault.json" not in df
          and "ocr_studio/modules/key_hub_store.py" in df
          and "ocr_studio/modules/key_hub_probe.py" in df
          and "ocr_studio/modules/key_hub_server.py" in df
          and "ocr_studio/modules/key_hub_ui.py" in df)

    print(f"\nALL {passed}/{passed} S16 v3.19 AI KEY HUB PRO TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
