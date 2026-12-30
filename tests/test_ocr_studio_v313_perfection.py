#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Deep-Dive Round-2 Perfection Regression Suite (S16 v3.13 — 9 Hidden Defects Fixed)."""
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
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
for p in (ROOT, ROOT / "ocr_studio", ROOT / "scripts"):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))

from ocr_studio.modules.stage3_ocr_hybrid import KeyRotator
from ocr_studio.modules.stage4_exambank_extract import (
    deduplicate_questions,
    extract_questions_offline_regex,
    question_fingerprint,
)
from ocr_studio.modules.stage7_s16_sync import build_zero_dom_job_manifest, sync_all_to_s16_drive
import ts10_ocr_pipeline as ts10_pipe


def run_tests() -> int:
    passed = 0

    def check(name: str, cond: bool, detail: str = "") -> None:
        nonlocal passed
        assert cond, f"FAIL [{name}]: {detail}"
        passed += 1
        print(f"  [PASS] {name}")

    print("=== S16 v3.13 DEEP-DIVE ROUND-2 PERFECTION TEST SUITE ===")

    # 1. KeyRotator 18-key pool rotation reaches key #16+ when keys #1..#15 hit 429
    keys_18 = [f"KEY_{i:02d}" for i in range(1, 19)]
    rot = KeyRotator(keys_18, models=["gemini-2.5-flash", "gemini-2.0-flash"])
    check("R2-POOL-1: try_budget spans full 18-key pool (>=36, not truncated at 6)", rot.try_budget() >= 36)
    seen_keys = []
    for _ in range(16):
        k, m, w = rot.acquire()
        seen_keys.append(k)
        rot.mark_rate_limited(k, m, cooldown_sec=60.0)
    k17, m17, w17 = rot.acquire()
    check("R2-POOL-2: Rotator reaches key #17 cleanly with 0 wait after first 16 hit 429",
          k17 == "KEY_17" and m17 == "gemini-2.5-flash" and w17 == 0.0 and len(set(seen_keys)) == 16,
          f"k17={k17}, m17={m17}, w17={w17}")

    # 2. Markdown bold & heading questions extracted cleanly + fingerprint dedupes bold vs plain while keeping <u>
    md_bold = (
        "**Question 1.** Choose the word whose underlined part is pronounced differently:\n"
        "A. work<u>ed</u>   B. watch<u>ed</u>   C. play<u>ed</u>   D. wash<u>ed</u>\n"
        "Answer: C\n\n"
        "### **2.** She ____ to Da Lat last summer.\n"
        "A. go   B. went   C. gone   D. going\n"
        "Answer: B\n"
    )
    qs = extract_questions_offline_regex(md_bold, source_file="ocr_bold.md")
    check("R2-MD-BOLD: Extracts both **Question 1.** and ### **2.** from Vision OCR Markdown",
          len(qs) == 2 and qs[0].answer == "C" and qs[1].answer == "B" and qs[0].has_underline, str(qs))

    fp_bold = question_fingerprint("**Choose** work<u>ed</u>", {"A": "play<u>ed</u>"})
    fp_plain = question_fingerprint("Choose work<u>ed</u>", {"A": "play<u>ed</u>"})
    fp_diff_u = question_fingerprint("Choose <u>w</u>orked", {"A": "play<u>ed</u>"})
    check("R2-FP-BOLD: Strips ** in fingerprint while keeping distinct <u> positions separate",
          fp_bold == fp_plain and fp_bold != fp_diff_u)

    # 3. UTF-8 BOM JSON file reads cleanly in ts10_ocr_pipeline
    with tempfile.TemporaryDirectory() as tmp:
        bom_file = Path(tmp) / "notepad_bom.json"
        payload = json.dumps({"items": [{"topic": "03", "level": 1, "prompt": "She ____ home now.", "options": ["is", "are"], "answer": "A"}]})
        bom_file.write_bytes(b"\xef\xbb\xbf" + payload.encode("utf-8"))
        items = ts10_pipe.parse_txt_or_md_items(bom_file.read_text(encoding="utf-8-sig"))
        check("R2-UTF8-BOM: Parses Windows Notepad UTF-8 BOM JSON cleanly",
              len(items) == 1 and len(ts10_pipe.validate_item(items[0], 1)) == 0)

    # 4. stage7_s16_sync surfaces HTTP-200 GAS status=error (never silently reports "ok"!)
    class ErrorGasHandler(http.server.BaseHTTPRequestHandler):
        def log_message(self, fmt, *args):
            return

        def do_POST(self):
            ln = int(self.headers.get("Content-Length", "0"))
            body = json.loads(self.rfile.read(ln).decode("utf-8"))
            if body.get("mode") == "verifyAdminLogin":
                resp = {"status": "ok", "adminToken": "TOK_ERR_TEST"}
            else:
                resp = {"status": "error", "message": "Simulated GAS Drive quota exceeded"}
            out = json.dumps(resp).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(out)))
            self.end_headers()
            self.wfile.write(out)

    srv = http.server.HTTPServer(("127.0.0.1", 0), ErrorGasHandler)
    port = srv.server_address[1]
    th = threading.Thread(target=srv.serve_forever, daemon=True)
    th.start()
    try:
        jm = build_zero_dom_job_manifest(job_id="ERR_JOB_1", source_name="x.pdf", mode="HYBRID")
        res = sync_all_to_s16_drive(
            job_manifest=jm,
            override_url=f"http://127.0.0.1:{port}/exec",
            manifest_path=ROOT / "data/ts10/MANIFEST_TS10.json",
        )
        check("R2-SYNC-ERR: Surfaces HTTP-200 GAS status=error instead of silent ok",
              res["status"] == "error" and "quota exceeded" in res.get("message", ""), str(res))
    finally:
        srv.shutdown()
        srv.server_close()

    # 5. Gateway fail-closed boundary + deployer_pack / auto_deployer bloat exclusions + benchmark clean names
    b00c = (ROOT / "backend/00C_Audit_Gateway.gs").read_text(encoding="utf-8")
    dp = (ROOT / "scripts/deployer_pack.py").read_text(encoding="utf-8")
    ad = (ROOT / "scripts/auto_deployer.py").read_text(encoding="utf-8")
    s6 = (ROOT / "ocr_studio/modules/stage6_benchmark.py").read_text(encoding="utf-8")
    ir = (ROOT / "tests/integration_runtime.cjs").read_text(encoding="utf-8")

    check("R2-GATEWAY: ts10AdminCmd enforces admin at Gateway boundary (line 55 & checkCurrent)",
          "var ts10AdminCmd =" in b00c and "adminModes.indexOf(mode) >= 0 || ts10AdminCmd" in b00c)
    check("R2-PACK-CLEAN: deployer_pack & auto_deployer skip ocr_studio/output & benchmark_samples_auto",
          "ocr_studio/output/" in dp and "ocr_studio/benchmark_input/" in dp and '".docx"' in dp
          and "ocr_studio/output/" in ad and "benchmark_samples_auto" in ad)
    check("R2-BENCH-NAME: Stage 6 uses clean version-agnostic benchmark_report.json & OCR_STUDIO_VERSION",
          "benchmark_report.json" in s6 and "OCR_STUDIO_VERSION" in s6)
    check("R2-NODE-TEST: integration_runtime.cjs includes live Drive mock test for 10B_OCR_Ingest_Sync",
          "OcrIngest: student blocked" in ir and "pushIngestJob" in ir and "syncTs10Manifest" in ir)

    print(f"\nALL {passed}/{passed} S16 v3.13 DEEP-DIVE ROUND-2 TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
