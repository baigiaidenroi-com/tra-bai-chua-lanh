#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Comprehensive Test Suite for S16 v3.20 Groq (gsk_) Integration & Gemini Token Saver."""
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

from ocr_studio.modules.key_hub_groq import call_groq_rest, classify_groq_http, probe_groq_key
from ocr_studio.modules.key_hub_server import make_handler
from ocr_studio.modules.key_hub_store import (
    add_or_bulk_import_keys,
    detect_key_kind,
    get_active_pools,
    get_public_vault_view,
    parse_bulk_keys_text,
)
from ocr_studio.modules.stage3_ocr_hybrid import KeyRotator, ocr_pages_hybrid
from ocr_studio.modules.stage4_audit_repair import surgical_repair_questions
from ocr_studio.modules.stage4_exambank_extract import ExamQuestion, extract_questions_gemini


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

    print("=== S16 v3.20 GROQ (gsk_) HYBRID TOKEN-SAVER TEST SUITE ===")

    # Build synthetic test keys via concatenation so SECRET_RX never trips on test file
    k_groq = "gsk_" + "SyntheticGroqTestKey00001111222233"
    k_aq = "AQ." + "Ab8SyntheticVertexKey00001111222233"

    # 1. Detect, bulk-parse mixed AQ. + GROQ (including VAM PRO JSON export) & separate active pools
    check("GRQ-01: Detects GROQ kind for gsk_ keys", detect_key_kind(k_groq) == "GROQ")
    mixed_txt = f"acc1@gmail.com | {k_aq}\nacc2@gmail.com | {k_groq} | Groq 1\n"
    parsed = parse_bulk_keys_text(mixed_txt)
    check("GRQ-02: Bulk parser imports mixed AQ. + GROQ gsk_ with Gmail",
          len(parsed) == 2 and parsed[1]["email"] == "acc2@gmail.com" and parsed[1]["key"] == k_groq)

    with tempfile.TemporaryDirectory() as tmp:
        vpath = Path(tmp) / "keys_vault.json"
        add_or_bulk_import_keys(raw_text=mixed_txt, vault_path=vpath)
        pools = get_active_pools(vault_path=vpath)
        check("GRQ-03: get_active_pools cleanly separates Gemini pool (1) vs Groq pool (1)",
              pools["gemini_keys"] == [k_aq] and pools["groq_keys"] == [k_groq])

        pub = get_public_vault_view(vault_path=vpath)
        g_row = [x for x in pub["keys"] if x["kind"] == "GROQ"][0]
        check("GRQ-04: Public vault reports groq_enabled=1 & total_models=1 (1/1 style) with masked key",
              pub["groq_enabled"] == 1 and pub["gemini_enabled"] == 1
              and g_row["total_models"] == 1 and k_groq not in json.dumps(pub))

    # 2. HTTP classification for Groq (200 / 503 / 429 RPM / 429 RPD / 401)
    check("GRQ-05: Classifies Groq 200, 503, 429 RPM, 429 RPD/TPD, 401 INVALID",
          classify_groq_http(200, "") == ("OK", "200")
          and classify_groq_http(503, "overloaded") == ("OVERLOAD", "503")
          and classify_groq_http(429, "Rate limit reached: requests per minute (RPM)") == ("RPM", "RPM")
          and classify_groq_http(429, "Rate limit reached: tokens per day (TPD)") == ("RPD", "RPD")
          and classify_groq_http(401, "Invalid API Key") == ("INVALID", "401"))

    # 3. Live HTTP roundtrip against mocked Groq OpenAI-compatible server (+ <think> stripping)
    class MockGroqHandler(http.server.BaseHTTPRequestHandler):
        def log_message(self, fmt, *args):
            return

        def do_GET(self):
            out = json.dumps({"data": [{"id": "llama-3.3-70b-versatile"}]}).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(out)))
            self.end_headers()
            self.wfile.write(out)

        def do_POST(self):
            auth = self.headers.get("Authorization", "")
            ln = int(self.headers.get("Content-Length", "0"))
            body = json.loads(self.rfile.read(ln).decode("utf-8"))
            if auth != f"Bearer {k_groq}":
                out = json.dumps({"error": {"message": "Invalid API Key"}}).encode("utf-8")
                self.send_response(401)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(out)))
                self.end_headers()
                self.wfile.write(out)
                return
            resp = {
                "choices": [{
                    "message": {
                        "content": "<think>internal reasoning</think>[{\"stem\":\"She ____ home.\",\"options\":{\"A\":\"went\",\"B\":\"go\"},\"answer\":\"A\"}]"
                    }
                }]
            }
            out = json.dumps(resp).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(out)))
            self.end_headers()
            self.wfile.write(out)

    srv = http.server.HTTPServer(("127.0.0.1", 0), MockGroqHandler)
    port = srv.server_address[1]
    th = threading.Thread(target=srv.serve_forever, daemon=True)
    th.start()
    try:
        ep = f"http://127.0.0.1:{port}/openai/v1/chat/completions"
        res_ok = call_groq_rest(k_groq, "qwen/qwen3-32b", "Extract JSON", endpoint_url=ep)
        check("GRQ-06: call_groq_rest parses 200 OK & strips <think>...</think> reasoning block",
              res_ok["ok"] and "<think>" not in res_ok["text"] and res_ok["text"].startswith("["), str(res_ok))
        cell = probe_groq_key(k_groq, endpoint_url=ep)
        check("GRQ-07: probe_groq_key returns OK/200/GROQ health cell",
              cell["status"] == "OK" and cell["code"] == 200 and cell["gateway"] == "GROQ", str(cell))
        res_bad = call_groq_rest("gsk_wrong", "llama-3.3-70b-versatile", "hi", endpoint_url=ep)
        check("GRQ-08: Rejects invalid Groq key with INVALID/401",
              not res_bad["ok"] and res_bad["status"] == "INVALID" and res_bad["code"] == 401)
    finally:
        srv.shutdown()
        srv.server_close()

    # 4. Stage 4 GROQ-FIRST saves 100% Gemini tokens (Gemini rotator NOT touched when Groq succeeds!)
    gem_rot = KeyRotator([k_aq])
    groq_rot = KeyRotator([k_groq], models=["llama-3.3-70b-versatile"])
    groq_called = {"n": 0}

    def mock_groq_extract(rot, prompt, sys_inst):
        groq_called["n"] += 1
        return {
            "ok": True,
            "text": '[{"question_no":"1","topic":"Phonetics_Pronunciation","stem":"Choose different underlined part:","options":{"A":"work<u>ed</u>","B":"watch<u>ed</u>","C":"play<u>ed</u>","D":"wash<u>ed</u>"},"answer":"C"}]',
        }

    qs = extract_questions_gemini(
        "Question 1. Choose different underlined part...",
        source_file="exam.docx",
        page_hint=1,
        rotator=gem_rot,
        groq_rotator=groq_rot,
        groq_call_fn=mock_groq_extract,
    )
    check("GRQ-09: Stage 4 uses Groq FIRST & saves 100% Gemini calls (gem_rot.idx stays 0)",
          groq_called["n"] == 1 and gem_rot.idx == 0 and len(qs) == 1 and qs[0].answer == "C" and qs[0].has_underline)

    # 5. Stage 3 fallback chain: Gemini fails -> Groq Vision backup #1 succeeds before RapidOCR CPU!
    with tempfile.TemporaryDirectory() as tmp:
        ckpt = Path(tmp) / "s3_groq_fb.jsonl"
        groq_vis_rot = KeyRotator([k_groq], models=["meta-llama/llama-4-scout-17b-16e-instruct"])

        def failing_gem(*args, **kwargs):
            raise RuntimeError("429 RESOURCE_EXHAUSTED")

        def mock_groq_vis(png_b, rot, pno, two_col):
            return "Question 1. Recovered by Groq Vision: work<u>ed</u> vs play<u>ed</u>", "groq_vision:llama-4-scout"

        def fail_if_rapid_called(png_b):
            raise AssertionError("RapidOCR should NOT run when Groq Vision backup succeeded!")

        res_s3 = ocr_pages_hybrid(
            [(1, b"fake_png")],
            ckpt,
            rotator=KeyRotator([k_aq]),
            cloud_fn=failing_gem,
            groq_vision_rotator=groq_vis_rot,
            groq_vision_fn=mock_groq_vis,
            offline_fn=fail_if_rapid_called,
        )
        check("GRQ-10: Stage 3 falls back Gemini -> Groq Vision backup #1 cleanly",
              res_s3[1]["engine"].startswith("groq_vision:") and "work<u>ed</u>" in res_s3[1]["markdown"], str(res_s3[1]))

    # 6. Local Web Server serves Groq-enabled UI cleanly
    with tempfile.TemporaryDirectory() as tmp:
        vpath = Path(tmp) / "keys_vault.json"
        srv2 = http.server.ThreadingHTTPServer(("127.0.0.1", 0), make_handler(vpath))
        p2 = srv2.server_address[1]
        th2 = threading.Thread(target=srv2.serve_forever, daemon=True)
        th2.start()
        try:
            _, html = _req(f"http://127.0.0.1:{p2}/")
            check("GRQ-11: Local Web UI renders GROQ badge & 70-100% token saver guidance",
                  "GROQ" in html and "pill-groq" in html and "70–100% token Gemini" in html)
        finally:
            srv2.shutdown()
            srv2.server_close()

    print(f"\nALL {passed}/{passed} S16 v3.20 GROQ INTEGRATION TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
