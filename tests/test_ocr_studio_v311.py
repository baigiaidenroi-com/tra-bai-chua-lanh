#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""GĐ3 Closed-Loop Drive Sync, Mock GAS Gateway (with 302 redirect & requestId) Test Suite."""
import http.server
import json
import re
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

from ocr_studio.modules.stage7_s16_sync import (
    build_zero_dom_job_manifest,
    resolve_gas_api_url,
    save_local_job_manifest,
    sync_all_to_s16_drive,
)

REQ_ID_RX = re.compile(r"^[A-Za-z0-9_.:-]{8,160}$")


def run_tests() -> int:
    passed = 0

    def check(name: str, cond: bool, detail: str = "") -> None:
        nonlocal passed
        assert cond, f"FAIL [{name}]: {detail}"
        passed += 1
        print(f"  [PASS] {name}")

    print("=== S16 OCR STUDIO v3.11+ (GĐ3) — CLOSED-LOOP DRIVE & WEB ADMIN TEST ===")

    jm = build_zero_dom_job_manifest(
        job_id="OCR_20261230_1430",
        source_name="de_ts10_2027.pdf",
        mode="HYBRID (Gemini 18 keys + RapidOCR)",
        status="DONE",
        phase=4,
        step="Hoàn tất Kiểm toán 5 Cổng & Cầu nối TS10",
        pct=100,
        batches_done=3,
        batches_total=3,
        pages_done=15,
        pages_total=15,
        eta_sec=0,
        files_count=1,
        unique_questions=40,
        underline_count=8,
        ts10_ready=36,
        ts10_review=4,
        audit_5gates={"passed": 36, "failed": 4, "pass_rate_pct": 90.0},
    )
    check("GD3-ZDT-1: Job manifest is compact Zero-DOM-Text (no raw markdown/questions blob)",
          jm["jobId"] == "OCR_20261230_1430" and jm["pct"] == 100 and jm["audit5Gates"]["passRatePct"] == 90
          and "markdown" not in jm and "questions" not in jm and len(json.dumps(jm)) < 900)

    sb_url = resolve_gas_api_url(use_live=False)
    lv_url = resolve_gas_api_url(use_live=True)
    check("GD3-CFG-URL: Resolves both sandbox_api_url & live_api_url from build-config.json",
          sb_url.startswith("https://script.google.com/macros/s/") and lv_url.startswith("https://script.google.com/macros/s/"))

    received: list[dict] = []
    echo_store: dict[str, bytes] = {}

    class MockGasHandler(http.server.BaseHTTPRequestHandler):
        def log_message(self, fmt, *args):
            return

        def do_GET(self):
            payload = echo_store.get(self.path, b'{"status":"error"}')
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)

        def do_POST(self):
            length = int(self.headers.get("Content-Length", "0"))
            body = json.loads(self.rfile.read(length).decode("utf-8"))
            received.append(body)
            mode = body.get("mode")
            cmd = body.get("cmd")
            req_id = str(body.get("requestId") or "")
            assert REQ_ID_RX.match(req_id), f"Invalid/missing requestId: {req_id}"
            assert body.get("studentId") == "T11", f"Missing T11 studentId: {body.get('studentId')}"

            if mode == "verifyAdminLogin":
                resp = {"status": "ok", "adminToken": "MOCK_ADM_TOKEN_T11"}
            elif mode == "ts10Action" and cmd == "pushIngestJob":
                assert body.get("adminToken") == "MOCK_ADM_TOKEN_T11"
                assert body.get("auditProtocol") == 2
                resp = {
                    "status": "ok",
                    "jobId": body.get("jobId"),
                    "driveUrl": "https://drive.google.com/drive/folders/MOCK_JOB_DIR",
                    "totalJobs": 1,
                }
            elif mode == "ts10Action" and cmd == "syncTs10Manifest":
                assert body.get("adminToken") == "MOCK_ADM_TOKEN_T11"
                assert int((body.get("manifest") or {}).get("total_questions", 0)) >= 27
                resp = {"status": "ok", "rootDriveUrl": "https://drive.google.com/drive/folders/MOCK_ROOT"}
            else:
                resp = {"status": "error", "message": "Unexpected mode"}

            # Simulate real Google Apps Script /exec HTTP 302 redirect -> GET /echo/<n>
            echo_path = f"/echo/{len(received)}"
            echo_store[echo_path] = json.dumps(resp).encode("utf-8")
            self.send_response(302)
            self.send_header("Location", echo_path)
            self.end_headers()

    server = http.server.HTTPServer(("127.0.0.1", 0), MockGasHandler)
    port = server.server_address[1]
    t = threading.Thread(target=server.serve_forever, daemon=True)
    t.start()
    try:
        with tempfile.TemporaryDirectory() as tmp:
            jf = save_local_job_manifest(jm, Path(tmp) / "latest_ingest_job.json")
            check("GD3-LOCAL-SAVE: Persists latest_ingest_job.json locally", jf.is_file())
            sync_res = sync_all_to_s16_drive(
                override_url=f"http://127.0.0.1:{port}/exec",
                manifest_path=ROOT / "data" / "ts10" / "MANIFEST_TS10.json",
                job_file=jf,
            )
            check("GD3-HTTP-302-SYNC: Completes Audit-Protocol-2 login + requestId + 302 redirect + Drive sync",
                  sync_res["status"] == "ok"
                  and sync_res["job_sync"]["status"] == "ok"
                  and sync_res["manifest_sync"]["status"] == "ok"
                  and len(received) == 3,
                  str(sync_res))
    finally:
        server.shutdown()
        server.server_close()

    off_res = sync_all_to_s16_drive(job_manifest=jm, override_url="http://127.0.0.1:9/unreachable")
    check("GD3-OFFLINE-SAFE: Handles unreachable GAS endpoint cleanly without raising",
          off_res["status"] == "offline_or_error" and bool(off_res.get("message")))

    b10b = (ROOT / "backend/10B_OCR_Ingest_Sync.gs").read_text(encoding="utf-8")
    b10 = (ROOT / "backend/10_TS10_Exam_Engine.gs").read_text(encoding="utf-8")
    b00c = (ROOT / "backend/00C_Audit_Gateway.gs").read_text(encoding="utf-8")
    check("GD3-BE-CONTRACT: 10B uses S16_INGEST_JOBS + Mutex + Admin auth & Gateway allows getIngestStatus",
          "S16_INGEST_JOBS" in b10b and "S16Security.isAdmin" in b10b and "withGradeLock" in b10b
          and "OcrIngestS16.saveJobSnapshot" in b10 and "'getIngestStatus'" in b00c)

    sb_html = (ROOT / "sandbox.html").read_text(encoding="utf-8")
    lv_html = (ROOT / "index.html").read_text(encoding="utf-8")
    check("GD3-FE-COMPILED: Compiled sandbox.html & index.html include Tab 7.4 Zero-DOM-Text UI",
          "renderAdmTs10IngestHtml_" in sb_html and "renderAdmTs10StepperHtml_" in sb_html
          and "admTs10SyncManifest" in sb_html and "admTs10SyncManifest" in lv_html
          and "safeDriveUrl_" in sb_html and "(&lt;u&gt;:" in sb_html)

    print(f"\nALL {passed}/{passed} S16 OCR STUDIO (GĐ3) TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
