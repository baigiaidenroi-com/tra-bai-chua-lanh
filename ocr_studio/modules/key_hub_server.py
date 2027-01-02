#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Localhost Web Server (127.0.0.1) for S16 AI Key Hub Pro & 1-Click OCR Console."""
from __future__ import annotations
import argparse
import http.server
import importlib.util
import json
import os
import subprocess
import sys
import threading
import urllib.parse
import webbrowser
from pathlib import Path
from typing import Any

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

BASE_DIR = Path(__file__).resolve().parents[1]
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

from config import INPUT_DIR, OUTPUT_DIR, S16_ROOT, SUPPORTED_DOC_EXTS
from modules.key_hub_probe import clear_all_cooldowns, discover_models_live, probe_matrix_live, test_rotation_live
from modules.key_hub_store import (
    VAULT_FILE,
    add_or_bulk_import_keys,
    delete_key_entry,
    get_public_vault_view,
    load_vault,
    update_key_entry,
)
from modules.key_hub_ui import KEY_HUB_HTML
from modules.studio_extra_api import append_session_log, build_studio_env, get_session_log_path, handle_extra_get, handle_extra_post, init_channel_store, list_input_files_detail, parse_progress_from_line, save_dropped_input_file

_OCR_LOCK = threading.Lock()
_OCR_STATE: dict[str, Any] = {"running": False, "mode": "", "active_channel": "", "log": "", "progress": {"pct": 0, "step": "Sẵn sàng", "done": 0, "total": 0}, "channels": {}}


def _rapidocr_status_label() -> str:
    if importlib.util.find_spec("rapidocr_onnxruntime"):
        return "Sẵn sàng (rapidocr_onnxruntime)"
    if importlib.util.find_spec("rapidocr"):
        return "Sẵn sàng (rapidocr v2/v3)"
    return "Chưa cài (dùng nhánh chính Gemini AQ./AIza)"


def _count_input_files() -> int:
    INPUT_DIR.mkdir(parents=True, exist_ok=True)
    return sum(
        1 for p in INPUT_DIR.rglob("*")
        if p.is_file() and not p.name.startswith(("~", ".", "_")) and p.suffix.lower() in SUPPORTED_DOC_EXTS
    )


def _run_drive_auto_bg(drive_url: str, auto_ocr: bool = True, max_files: int = 200, max_pages: int = 80) -> None:
    try: from modules.studio_extra_api import _spawn_cmd_chain_bg
    except ImportError: from ocr_studio.modules.studio_extra_api import _spawn_cmd_chain_bg
    py_exe = sys.executable
    cmds = [[py_exe, str(BASE_DIR / "modules" / "drive_folder_intake.py"), "--url", drive_url, "--max-files", str(max_files), "--max-pages", str(max_pages)]]
    if auto_ocr:
        cmds += [[py_exe, str(BASE_DIR / "main.py"), "--sync-gas", "--open-log-folder"], [py_exe, str(S16_ROOT / "scripts" / "ts10_ocr_pipeline.py")], [py_exe, str(S16_ROOT / "scripts" / "build_s16_html.py")]]
    _spawn_cmd_chain_bg(cmds, "THU FOLDER GOOGLE DRIVE" + (" + OCR 5×" if auto_ocr else ""), "drive_auto", _OCR_LOCK, _OCR_STATE, channel="drive")


def _run_ocr_bg(mode: str, selected_files: list[str] | None = None) -> None:
    try: from modules.studio_extra_api import _spawn_cmd_chain_bg
    except ImportError: from ocr_studio.modules.studio_extra_api import _spawn_cmd_chain_bg
    py_exe = sys.executable
    sel_args = ["--only-files-json", json.dumps(selected_files, ensure_ascii=False)] if selected_files else []
    if mode == "hybrid":
        cmds = [[py_exe, str(BASE_DIR / "main.py"), "--sync-gas", "--open-log-folder"] + sel_args, [py_exe, str(S16_ROOT / "scripts" / "ts10_ocr_pipeline.py")], [py_exe, str(S16_ROOT / "scripts" / "build_s16_html.py")]]
    elif mode == "offline":
        cmds = [[py_exe, str(BASE_DIR / "main.py"), "--offline", "--open-log-folder"] + sel_args, [py_exe, str(S16_ROOT / "scripts" / "ts10_ocr_pipeline.py")], [py_exe, str(S16_ROOT / "scripts" / "build_s16_html.py")]]
    elif mode == "benchmark":
        cmds = [[py_exe, str(BASE_DIR / "main.py"), "--benchmark"]]
    else:
        cmds = [[py_exe, str(BASE_DIR / "modules" / "stage7_s16_sync.py"), "--sync-only"]]
    lbl = f"OCR {mode.upper()}" + (f" ({len(selected_files)} file chọn)" if selected_files else " (tất cả)")
    _spawn_cmd_chain_bg(cmds, lbl, mode, _OCR_LOCK, _OCR_STATE, channel="ocr")


def make_handler(vault_path: Path = VAULT_FILE):
    class KeyHubHandler(http.server.BaseHTTPRequestHandler):
        def log_message(self, fmt: str, *args: Any) -> None:
            return

        def _send_cors_headers(self) -> None:
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type, Accept")
            self.send_header("Access-Control-Allow-Private-Network", "true")

        def do_OPTIONS(self) -> None:
            self.send_response(204)
            self._send_cors_headers()
            self.send_header("Content-Length", "0")
            self.end_headers()

        def _send_json(self, obj: dict[str, Any], code: int = 200) -> None:
            raw = json.dumps(obj, ensure_ascii=False).encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self._send_cors_headers()
            self.send_header("Content-Length", str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)

        def _send_html(self, html: str) -> None:
            raw = html.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)

        def _read_json(self) -> dict[str, Any]:
            ln = int(self.headers.get("Content-Length", "0") or "0")
            if ln <= 0:
                return {}
            try:
                return json.loads(self.rfile.read(ln).decode("utf-8", errors="replace"))
            except Exception:
                return {}

        def do_GET(self) -> None:
            sp_g = urllib.parse.urlsplit(self.path)
            path, qd = sp_g.path, urllib.parse.parse_qs(sp_g.query)
            if path in ("/", "/index.html"):
                self._send_html(KEY_HUB_HTML)
                return
            if path == "/api/state":
                with _OCR_LOCK:
                    init_channel_store(_OCR_STATE)
                    ocr_snap = {
                        "active_channel": _OCR_STATE.get("active_channel", ""),
                        "channels": {k: {"log": v["log"], "progress": dict(v["progress"])} for k, v in (_OCR_STATE.get("channels") or {}).items()},
                        "running": _OCR_STATE["running"],
                        "mode": _OCR_STATE["mode"],
                        "log": _OCR_STATE["log"],
                        "input_count": _count_input_files(),
                        "input_files": list_input_files_detail(60),
                        "progress": dict(_OCR_STATE.get("progress") or {"pct": 0, "step": "Sẵn sàng"}),
                        "rapidocr_status": _rapidocr_status_label(),
                    }
                self._send_json({"status": "ok", "app": "S16_STUDIO", "version": "v3.64", "vault": get_public_vault_view(vault_path), "ocr": ocr_snap})
                return
            if path == "/api/logs/download":
                ch_q = (qd.get("channel") or ["all"])[0]
                lp = get_session_log_path(ch_q)
                parts_l = [lp.read_text(encoding="utf-8", errors="replace")] if lp.is_file() else []
                try:
                    try: from modules.flight_logger import read_latest_flight_log
                    except ImportError: from ocr_studio.modules.flight_logger import read_latest_flight_log
                    fl = read_latest_flight_log()
                    if fl.get("text"): parts_l.append("\n=== LATEST OCR FLIGHT LOG ===\n" + str(fl["text"]))
                except Exception: pass
                raw_log = ("\n".join(parts_l) or "Chưa có nhật ký hoạt động.\n").encode("utf-8")
                self.send_response(200); self.send_header("Content-Type", "text/plain; charset=utf-8")
                self.send_header("Content-Disposition", f'attachment; filename="{lp.name}.txt"')
                self.send_header("Access-Control-Allow-Origin", "*"); self.send_header("Access-Control-Allow-Private-Network", "true")
                self.send_header("Content-Length", str(len(raw_log))); self.end_headers(); self.wfile.write(raw_log); return
            if path == "/api/logs/latest":
                try:
                    from modules.flight_logger import read_latest_flight_log
                except ImportError:
                    from ocr_studio.modules.flight_logger import read_latest_flight_log
                self._send_json({"status": "ok", **read_latest_flight_log()})
                return
            if path == "/api/keys/export":
                v = load_vault(vault_path)
                raw = json.dumps({"schema": "S16_KEY_HUB_BACKUP_V1", "keys": v.get("keys", [])}, ensure_ascii=False, indent=2).encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Disposition", 'attachment; filename="s16_keys_backup.json"')
                self.send_header("Content-Length", str(len(raw)))
                self.end_headers()
                self.wfile.write(raw)
                return
            handled_g, data_g, code_g = handle_extra_get(path, qd)
            if handled_g:
                self._send_json(data_g, code=code_g); return
            self._send_json({"status": "error", "message": "Not found"}, code=404)

        def do_POST(self) -> None:
            sp_p = urllib.parse.urlsplit(self.path); path, pq = sp_p.path, urllib.parse.parse_qs(sp_p.query)
            if path == "/api/ocr/upload_input":
                try:
                    ln_b = int(self.headers.get("Content-Length", "0") or 0)
                    raw_b = self.rfile.read(ln_b) if ln_b > 0 else b""
                    fn_q = urllib.parse.unquote((pq.get("filename") or ["dropped_file.pdf"])[0])
                    saved_p = save_dropped_input_file(fn_q, raw_b)
                    self._send_json({"status": "ok", "name": saved_p.name, "size_kb": max(1, round(len(raw_b)/1024, 1)), "message": f"✅ Đã nhận {saved_p.name}!"})
                except Exception as exc:
                    append_session_log(f"UPLOAD ERR: {exc}", "ERROR"); self._send_json({"status": "error", "message": str(exc)[:180]}, code=400)
                return
            body = self._read_json()
            if path == "/api/keys/import":
                res = add_or_bulk_import_keys(
                    raw_text=str(body.get("raw_text") or ""),
                    single_key=str(body.get("single_key") or ""),
                    email=str(body.get("email") or ""),
                    note=str(body.get("note") or ""),
                    vault_path=vault_path,
                )
                self._send_json({"status": "ok", **res})
                return
            if path == "/api/keys/update":
                ok = update_key_entry(
                    key_id=str(body.get("id") or ""),
                    email=body.get("email"),
                    note=body.get("note"),
                    enabled=body.get("enabled"),
                    vault_path=vault_path,
                )
                self._send_json({"status": "ok" if ok else "error"})
                return
            if path == "/api/keys/delete":
                ok = delete_key_entry(str(body.get("id") or ""), vault_path=vault_path)
                self._send_json({"status": "ok" if ok else "error"})
                return
            if path == "/api/probe":
                self._send_json({"status": "ok", **probe_matrix_live(vault_path=vault_path)})
                return
            if path == "/api/models/sync":
                self._send_json({"status": "ok", **discover_models_live(vault_path=vault_path)})
                return
            if path == "/api/test_rotation":
                self._send_json(test_rotation_live(vault_path=vault_path))
                return
            if path == "/api/cooldown/clear":
                self._send_json({"status": "ok", **clear_all_cooldowns(vault_path=vault_path)})
                return
            if path == "/api/open_folder":
                tgt = INPUT_DIR if body.get("which") == "input" else OUTPUT_DIR
                tgt.mkdir(parents=True, exist_ok=True)
                if os.name == "nt":
                    try:
                        subprocess.Popen(["explorer.exe", str(tgt)])
                    except Exception:
                        pass
                self._send_json({"status": "ok", "path": str(tgt)})
                return
            if path == "/api/drive/login_done":
                try:
                    from config import CHECKPOINT_DIR
                except ImportError:
                    from ocr_studio.config import CHECKPOINT_DIR
                CHECKPOINT_DIR.mkdir(parents=True, exist_ok=True)
                (CHECKPOINT_DIR / "DRIVE_LOGIN_OK.flag").write_text("OK", encoding="utf-8")
                self._send_json({"status": "ok", "message": "✅ Đã báo cho Edge tiếp tục quét thư mục Drive!"})
                return
            if path == "/api/drive/auto_intake":
                d_url = str(body.get("drive_url") or "").strip()
                if not d_url or ("drive.google.com" not in d_url and "docs.google.com" not in d_url):
                    self._send_json({"status": "error", "message": "Hãy dán đường link Google Drive (Folder Tổng hoặc File)!"}, code=400); return
                auto_ocr = bool(body.get("auto_ocr", True))
                max_files = max(1, min(300, int(body.get("max_files") or 200)))
                max_pages = max(1, min(200, int(body.get("max_pages") or 80)))
                with _OCR_LOCK:
                    if _OCR_STATE["running"]:
                        self._send_json({"status": "error", "message": "Một tiến trình OCR/Drive đang chạy, hãy chờ xong hoặc bấm Dừng An Toàn!"}, code=409); return
                    _OCR_STATE["running"] = True; _OCR_STATE["mode"] = "drive_auto"; _OCR_STATE["active_channel"] = "drive"
                    _OCR_STATE["log"] = "Đang khởi động trình quét Google Drive đệ quy (Edge)..."
                threading.Thread(target=_run_drive_auto_bg, args=(d_url, auto_ocr, max_files, max_pages), daemon=True).start()
                self._send_json({"status": "ok", "message": "🚀 Đã khởi động 1-Click Drive Recursive Intake!"})
                return
            if path == "/api/ocr/stop":
                try:
                    from config import CHECKPOINT_DIR
                    from modules.graceful_stop import request_web_stop
                except ImportError:
                    from ocr_studio.config import CHECKPOINT_DIR
                    from ocr_studio.modules.graceful_stop import request_web_stop
                fp_s = request_web_stop(CHECKPOINT_DIR, source="WEB_UI_STOP")
                self._send_json({"status": "ok", "flag": str(fp_s), "message": "Đã gửi lệnh PHANH MỀM — đang chốt luồng & lưu Google Drive!"})
                return
            handled_p, data_p, code_p = handle_extra_post(path, body, _OCR_LOCK, _OCR_STATE)
            if handled_p:
                self._send_json(data_p, code=code_p); return
            if path == "/api/ocr/run":
                mode = str(body.get("mode") or "hybrid")
                sel_f = body.get("selected_files") if isinstance(body.get("selected_files"), list) else None
                with _OCR_LOCK:
                    if _OCR_STATE["running"]:
                        self._send_json({"status": "busy", "message": "Đang có tác vụ chạy, vui lòng chờ xong!"}); return
                    _OCR_STATE["running"] = True; _OCR_STATE["mode"] = mode; _OCR_STATE["active_channel"] = "ocr"
                threading.Thread(target=_run_ocr_bg, args=(mode, sel_f), daemon=True).start()
                self._send_json({"status": "ok", "message": f"Đã khởi chạy tác vụ {mode.upper()}!"})
                return
            self._send_json({"status": "error", "message": "Unknown endpoint"}, code=404)

    return KeyHubHandler


def _check_existing_studio(host: str, port: int) -> str:
    try:
        import urllib.request
        with urllib.request.urlopen(f"http://{host}:{port}/api/state", timeout=1.2) as r:
            obj = json.loads(r.read().decode("utf-8", errors="replace"))
            return "S16_STUDIO" if obj.get("app") == "S16_STUDIO" else "OTHER"
    except Exception:
        return ""


def serve_key_hub(host: str = "127.0.0.1", port: int = 8765, open_browser: bool = True, vault_path: Path = VAULT_FILE) -> None:
    try:
        server = http.server.ThreadingHTTPServer((host, port), make_handler(vault_path))
    except OSError as exc:
        if _check_existing_studio(host, port) == "S16_STUDIO":
            print(f"[OK] Động cơ S16 Studio ĐANG CHẠY SẴN tại http://{host}:{port}/ (không cần mở trùng).")
            if open_browser: webbrowser.open(f"http://{host}:{port}/")
            return
        print(f"[LỖI CỔNG {port}] Cổng đang bị ứng dụng khác (vd ExamRadar cũ) chiếm dụng: {exc}")
        return
    actual_port = server.server_address[1]
    url = f"http://{host}:{actual_port}/"
    print("=" * 64)
    print(f"  S16 AI KEY HUB PRO ĐANG CHẠY TẠI: {url}")
    print("  Giữ cửa sổ này mở khi thao tác trên trình duyệt (Ctrl+C để tắt).")
    print("=" * 64)
    if open_browser:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nĐã đóng S16 AI Key Hub Pro.")
    finally:
        server.server_close()


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="S16 Local Web AI Key Hub Pro (AQ. & AIza)")
    ap.add_argument("--port", type=int, default=8765, help="Cổng localhost mặc định 8765")
    ap.add_argument("--no-browser", action="store_true", help="Không tự mở trình duyệt")
    args = ap.parse_args()
    serve_key_hub(port=args.port, open_browser=not args.no_browser)
