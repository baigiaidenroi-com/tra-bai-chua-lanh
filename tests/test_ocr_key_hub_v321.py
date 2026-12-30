#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.21: Groq Live /models Discovery, Gemini 3 Thinking Probe & Admin Tab 7.5 Key Hub."""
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

from ocr_studio.modules.key_hub_groq import discover_groq_models, probe_groq_key
from ocr_studio.modules.key_hub_probe import _extract_rest_text
from ocr_studio.modules.key_hub_server import make_handler
from ocr_studio.modules.key_hub_store import load_vault, save_vault


def run_tests() -> int:
    passed = 0

    def check(name: str, cond: bool, detail: str = "") -> None:
        nonlocal passed
        assert cond, f"FAIL [{name}]: {detail}"
        passed += 1
        print(f"  [PASS] {name}")

    print("=== S16 v3.21 GROQ 404 FIX, GEMINI 3 THINKING PROBE & ADMIN TAB 7.5 TEST ===")

    # 1. Gemini 3 Thinking HTTP 200 with thought-only part is treated as ALIVE during probe (no fake EMPTY!)
    thought_only_resp = {
        "candidates": [{
            "content": {"parts": [{"text": "Let me think...", "thought": True}]}
        }]
    }
    check("V321-01: Gemini 3 thought-only 200 returns non-empty during probe (no fake EMPTY) & skips thought in OCR",
          bool(_extract_rest_text(thought_only_resp, allow_thought_fallback=True))
          and _extract_rest_text(thought_only_resp, allow_thought_fallback=False) == "")

    mixed_resp = {
        "candidates": [{
            "content": {"parts": [{"text": "thinking...", "thought": True}, {"text": "Answer: C"}]}
        }]
    }
    check("V321-02: Extracts only visible text when both thought and answer parts exist",
          _extract_rest_text(mixed_resp, allow_thought_fallback=False) == "Answer: C")

    # 2. Groq dynamic /models discovery -> auto-picks live model even if old model ID is retired (ZERO fake 404!)
    k_g = "gsk_" + "LiveDiscoverTestKey000011112222333"

    class MockGroqDiscovery(http.server.BaseHTTPRequestHandler):
        def log_message(self, fmt, *args):
            return

        def do_GET(self):
            if self.path.endswith("/models"):
                out = json.dumps({
                    "data": [
                        {"id": "whisper-large-v3"},
                        {"id": "llama-4-new-2026-fast"},
                    ]
                }).encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(out)))
                self.end_headers()
                self.wfile.write(out)

        def do_POST(self):
            ln = int(self.headers.get("Content-Length", "0"))
            body = json.loads(self.rfile.read(ln).decode("utf-8"))
            if body.get("model") == "llama-4-new-2026-fast":
                out = json.dumps({"choices": [{"message": {"content": "OK"}}]}).encode("utf-8")
                self.send_response(200)
            else:
                out = json.dumps({"error": {"message": "Model decommissioned"}}).encode("utf-8")
                self.send_response(404)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(out)))
            self.end_headers()
            self.wfile.write(out)

    srv = http.server.HTTPServer(("127.0.0.1", 0), MockGroqDiscovery)
    port = srv.server_address[1]
    th = threading.Thread(target=srv.serve_forever, daemon=True)
    th.start()
    try:
        base = f"http://127.0.0.1:{port}"
        disc = discover_groq_models(k_g, models_url=base + "/models")
        check("V321-03: discover_groq_models filters out whisper & finds live 2026 chat model",
              disc["ok"] and disc["models"] == ["llama-4-new-2026-fast"], str(disc))
        cell = probe_groq_key(k_g, endpoint_url=base + "/chat", models_url=base + "/models")
        check("V321-04: probe_groq_key succeeds with 200 OK using auto-discovered live model (0 fake 404)",
              cell["status"] == "OK" and cell["code"] == 200 and cell["model"] == "llama-4-new-2026-fast", str(cell))
    finally:
        srv.shutdown()
        srv.server_close()

    # 3. Auto-upgrade retired 2025 models in existing keys_vault.json
    with tempfile.TemporaryDirectory() as tmp:
        vp = Path(tmp) / "keys_vault.json"
        save_vault({"schema": "S16_KEY_HUB_V1", "models": [{"id": "gemini-2.0-flash", "label": "2.0", "tier": "A"}, {"id": "gemma-3-27b-it", "label": "g3", "tier": "B"}], "keys": []}, vp)
        upgraded = load_vault(vp)
        m_ids = [m["id"] for m in upgraded["models"]]
        check("V321-05: Auto-upgrades retired gemini-2.0-flash & gemma-3-27b-it to 3.5-Lite & gemma-4-31b-it",
              "gemini-3.5-flash-lite" in m_ids and "gemma-4-31b-it" in m_ids and "gemini-2.0-flash" not in m_ids, str(m_ids))

    # 4. Local Key Hub server sends CORS + Private-Network headers for Vercel Admin Dashboard
    with tempfile.TemporaryDirectory() as tmp:
        vp = Path(tmp) / "keys_vault.json"
        srv2 = http.server.ThreadingHTTPServer(("127.0.0.1", 0), make_handler(vp))
        p2 = srv2.server_address[1]
        th2 = threading.Thread(target=srv2.serve_forever, daemon=True)
        th2.start()
        try:
            req_opt = urllib.request.Request(f"http://127.0.0.1:{p2}/api/state", method="OPTIONS")
            with urllib.request.urlopen(req_opt, timeout=5) as resp:
                check("V321-06: OPTIONS preflight returns 204 + CORS + Access-Control-Allow-Private-Network",
                      resp.getcode() == 204
                      and resp.headers.get("Access-Control-Allow-Origin") == "*"
                      and resp.headers.get("Access-Control-Allow-Private-Network") == "true")
        finally:
            srv2.shutdown()
            srv2.server_close()

    # 5. Compiled HTML & vercel.json include Admin Tab 7.5 Key Hub + localhost CSP
    vj = (ROOT / "vercel.json").read_text(encoding="utf-8")
    sb = (ROOT / "sandbox.html").read_text(encoding="utf-8")
    lv = (ROOT / "index.html").read_text(encoding="utf-8")
    check("V321-07: vercel.json CSP allows 127.0.0.1:8765 & compiled HTML embeds Admin Tab 7.5 Key Hub",
          "http://127.0.0.1:8765" in vj and "renderAdmTs10KeyHubHtml_" in sb and "renderAdmTs10KeyHubHtml_" in lv
          and "admKhProbe" in sb and "syncKeyHubSummary" in sb)

    print(f"\nALL {passed}/{passed} S16 v3.21 TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
