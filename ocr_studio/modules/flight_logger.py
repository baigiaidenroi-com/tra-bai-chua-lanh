#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Unified Flight Recorder for S16 PC OCR Studio & .BAT tools:
- Streams 100% stdout/stderr actions + warnings + errors to _LOGS_HE_THONG/OCR_LIVE_<STAMP>.log from second 0.
- Builds _LOGS_HE_THONG/OCR_ERROR_DIAG_<STAMP>.txt whenever any file/page error or warning occurs.
- Auto-opens _LOGS_HE_THONG/ folder on normal finish, crash, Ctrl+C, AND Red-X CMD close (Win32 CTRL_CLOSE_EVENT)!"""
from __future__ import annotations
from pathlib import Path
from typing import Any
import atexit
import datetime
import json
import os
import re
import subprocess
import sys
import threading
import traceback

try:
    from config import S16_ROOT
except ImportError:
    from ocr_studio.config import S16_ROOT

LOG_ROOT = S16_ROOT / "_LOGS_HE_THONG"
_WARN_ERR_RX = re.compile(r"(?:\[(?:ERR|WARN|LỖI|CẢNH BÁO)\]|Traceback|Error:|Exception:|LỖI TỆP)", re.IGNORECASE)
_DETACHED_FLAGS = 0x00000008 | 0x00000200  # DETACHED_PROCESS | CREATE_NEW_PROCESS_GROUP


class _TeeStream:
    """Mirror every console print line straight to the flight logger in real time."""

    def __init__(self, orig_stream, logger: "OcrFlightLogger", is_err: bool = False):
        self._orig = orig_stream
        self._logger = logger
        self._is_err = is_err
        self._buf = ""

    def write(self, data: str) -> int:
        s = str(data or "")
        n = 0
        try:
            n = self._orig.write(s)
        except Exception:
            n = len(s)
        self._buf += s
        while "\n" in self._buf:
            line, self._buf = self._buf.split("\n", 1)
            self._logger._capture_console_line(line, is_err=self._is_err)
        return n

    def flush(self) -> None:
        if self._buf.strip():
            self._logger._capture_console_line(self._buf, is_err=self._is_err)
            self._buf = ""
        try:
            self._orig.flush()
        except Exception:
            pass

    def isatty(self) -> bool:
        try:
            return bool(self._orig.isatty())
        except Exception:
            return False

    def __getattr__(self, name: str) -> Any:
        return getattr(self._orig, name)


class OcrFlightLogger:
    """Full action + error flight recorder with Win32 CTRL_CLOSE_EVENT auto-open folder support."""

    def __init__(self, run_tag: str = "", log_root: Path | None = None, auto_open_folder: bool = False, on_abrupt_close=None):
        self.root = log_root or LOG_ROOT
        self.root.mkdir(parents=True, exist_ok=True)
        self.stamp = run_tag or datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
        self.live_path = self.root / f"OCR_LIVE_{self.stamp}.log"
        self.err_path = self.root / f"OCR_ERROR_DIAG_{self.stamp}.txt"
        self.auto_open_folder = bool(auto_open_folder)
        self._on_abrupt_close = on_abrupt_close
        self.errors: list[dict[str, Any]] = []
        self.console_issues: list[str] = []
        self.events: list[str] = []
        self._lock = threading.RLock()
        self._orig_stdout = None
        self._orig_stderr = None
        self._tee_installed = False
        self._finalized = False
        self._folder_opened = False
        self._win_handler_ref = None

        self._write_live(f"=== S16 OCR FLIGHT RECORDER ({self.stamp}) ===\n")
        try:
            (self.root / "LATEST_OCR_LOG.txt").write_text(str(self.live_path), encoding="utf-8")
            (self.root / "LATEST_OCR_ERROR.txt").write_text("", encoding="utf-8")
            (self.root / ".last_opened_stamp").write_text("", encoding="utf-8")
        except Exception:
            pass

    def _ts(self) -> str:
        return datetime.datetime.now().strftime("%H:%M:%S")

    def _write_live(self, text: str) -> None:
        with self._lock:
            try:
                with self.live_path.open("a", encoding="utf-8") as f:
                    f.write(text)
                    f.flush()
            except Exception:
                pass

    def _capture_console_line(self, line: str, is_err: bool = False) -> None:
        clean = str(line or "").rstrip("\r\n")
        if not clean.strip():
            return
        tag = "STDERR" if is_err else "OUT"
        stamped = f"[{self._ts()}][{tag}] {clean}"
        with self._lock:
            self.events.append(stamped)
            if len(self.events) > 2000:
                self.events = self.events[-1500:]
            if is_err or _WARN_ERR_RX.search(clean):
                if len(self.console_issues) < 600:
                    self.console_issues.append(stamped)
        self._write_live(stamped + "\n")

    def install_runtime_hooks(self) -> None:
        """Install stdout/stderr tee, atexit hook & Win32 CTRL_CLOSE_EVENT handler."""
        if not self._tee_installed:
            self._orig_stdout = sys.stdout
            self._orig_stderr = sys.stderr
            sys.stdout = _TeeStream(self._orig_stdout, self, is_err=False)  # type: ignore[assignment]
            sys.stderr = _TeeStream(self._orig_stderr, self, is_err=True)   # type: ignore[assignment]
            self._tee_installed = True
        atexit.register(self._on_process_exit)
        self._register_win32_close_handler()

    def uninstall_runtime_hooks(self) -> None:
        if self._tee_installed:
            try:
                sys.stdout.flush()
                sys.stderr.flush()
            except Exception:
                pass
            if self._orig_stdout is not None:
                sys.stdout = self._orig_stdout
            if self._orig_stderr is not None:
                sys.stderr = self._orig_stderr
            self._tee_installed = False

    def _register_win32_close_handler(self) -> None:
        if sys.platform != "win32" or self._win_handler_ref is not None:
            return
        try:
            import ctypes
            handler_type = ctypes.WINFUNCTYPE(ctypes.c_bool, ctypes.c_uint)

            def _ctrl_handler(ctrl_type: int) -> bool:
                # 0=CTRL_C, 1=CTRL_BREAK, 2=CTRL_CLOSE (Red X!), 5=LOGOFF, 6=SHUTDOWN
                if ctrl_type in (0, 1, 2, 5, 6):
                    reason = {0: "CTRL_C", 1: "CTRL_BREAK", 2: "TAT_NGANG_CUA_SO_CMD_X", 5: "LOGOFF", 6: "SHUTDOWN"}.get(ctrl_type, str(ctrl_type))
                    if self._on_abrupt_close is not None:
                        try: self._on_abrupt_close(reason)
                        except Exception: pass
                    self.finalize_interrupted(reason=reason)
                    self.open_log_folder_once()
                    # Return False so Windows continues normal shutdown AFTER Explorer is spawned!
                    return False
                return False

            ref = handler_type(_ctrl_handler)
            if ctypes.windll.kernel32.SetConsoleCtrlHandler(ref, True):
                self._win_handler_ref = ref
        except Exception:
            pass

    def _on_process_exit(self) -> None:
        if not self._finalized:
            self.finalize_interrupted(reason="PROCESS_EXIT")
        if self.auto_open_folder:
            self.open_log_folder_once()

    def info(self, msg: str) -> None:
        line = f"[{self._ts()}][INFO] {msg}"
        with self._lock:
            self.events.append(line)
        self._write_live(line + "\n")

    def warn(self, msg: str) -> None:
        line = f"[{self._ts()}][WARN] {msg}"
        with self._lock:
            self.events.append(line)
            if len(self.console_issues) < 600:
                self.console_issues.append(line)
        self._write_live(line + "\n")

    def record_exception(self, stage: str, target: str, exc: BaseException) -> str:
        tb = traceback.format_exc()
        err_msg = f"{type(exc).__name__}: {exc}"
        rec = {"time": self._ts(), "stage": stage, "target": target, "error": err_msg, "traceback": tb}
        with self._lock:
            self.errors.append(rec)
            line = f"[{rec['time']}][ERR][{stage}] {target}: {err_msg}"
            self.events.append(line)
            if len(self.console_issues) < 600:
                self.console_issues.append(line)
        self._write_live(line + "\n" + tb + "\n")
        return err_msg

    def finalize_interrupted(self, reason: str = "INTERRUPTED") -> str:
        if self._finalized:
            return str(self.err_path) if self.err_path.is_file() else ""
        self._write_live(f"\n=== [{self._ts()}] DUNG GIUA CHUNG ({reason}) — DA LUU TOAN BO LOG ===\n")
        return self.finalize_report({"status": f"INTERRUPTED:{reason}", "total_unique": 0, "failed_files": [{"file": "RUN_INTERRUPTED", "error": reason}]})

    def finalize_report(self, summary: dict[str, Any]) -> str:
        """Write AI-ready FULL diagnostic report whenever ANY exception, failed file, or page WARN/ERR occurred."""
        with self._lock:
            if self._finalized:
                return str(self.err_path) if self.err_path.is_file() else ""
            self._finalized = True
        self._write_live("\n=== TONG KET ME OCR ===\n" + json.dumps(summary, ensure_ascii=False, indent=2) + "\n")
        has_err = bool(self.errors) or bool(summary.get("failed_files")) or bool(self.console_issues)
        if not has_err:
            return ""
        lines = [
            "========================================================================",
            f"S16 OCR STUDIO — BAO CAO FULL LOI & SU KIEN (FLIGHT RECORDER {self.stamp})",
            "========================================================================",
            "CHI THI CHO AI FIX: Doc truc tiep FULL TRACEBACK & LOG LOI ben duoi de va dung dong code.",
            f"Thoi diem       : {datetime.datetime.now().strftime('%d/%m/%Y %H:%M:%S')}",
            f"Trang thai      : {summary.get('status', 'DONE')}",
            f"So file loi     : {len(summary.get('failed_files') or [])} | Exception: {len(self.errors)} | Canh bao/Loi trang: {len(self.console_issues)}",
            f"So cau trich    : {summary.get('total_unique', 0)} | Bo qua: {len(summary.get('skipped_files') or [])}",
            f"Log day du 100% : {self.live_path}",
            "",
            "--- 1. FULL TRACEBACK CAC LOI PHAT SINH ---",
        ]
        for idx, e in enumerate(self.errors, 1):
            lines.append(f"\n[{idx}] [{e['time']}] [{e['stage']}] {e['target']}")
            lines.append(f"    Loi: {e['error']}")
            lines.append(e["traceback"].strip())
        if not self.errors and summary.get("failed_files"):
            for idx, ff in enumerate(summary["failed_files"], 1):
                lines.append(f"\n[{idx}] File: {ff.get('file')} -> {ff.get('error')}")
        if self.console_issues:
            lines.append(f"\n--- 2. TOAN BO CANH BAO & LOI TUNG TRANG ({len(self.console_issues)} dong, mau dau + cuoi) ---")
            if len(self.console_issues) <= 80:
                lines.extend(self.console_issues)
            else:
                lines.extend(self.console_issues[:40])
                lines.append(f"... (da rut gon {len(self.console_issues) - 80} dong lap — xem day du trong {self.live_path.name}) ...")
                lines.extend(self.console_issues[-40:])
        lines.append("\n--- 3. 35 DONG HANH VI GAN NHAT ---")
        lines.extend(self.events[-35:])
        self.err_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
        try:
            (self.root / "LATEST_OCR_ERROR.txt").write_text(str(self.err_path), encoding="utf-8")
        except Exception:
            pass
        return str(self.err_path)

    def open_log_folder_once(self) -> bool:
        """Open _LOGS_HE_THONG/ folder in Windows Explorer (highlighting latest error/log) exactly once."""
        with self._lock:
            if self._folder_opened:
                return False
            self._folder_opened = True
        if os.environ.get("S16_NO_OPEN_LOG_FOLDER") == "1":
            return False
        target = self.err_path if self.err_path.is_file() else self.live_path
        try:
            (self.root / ".last_opened_stamp").write_text(self.stamp, encoding="utf-8")
        except Exception:
            pass
        if sys.platform != "win32":
            return False
        try:
            cmd = ["explorer.exe", f"/select,{target}"] if target.is_file() else ["explorer.exe", str(self.root)]
            subprocess.Popen(cmd, creationflags=_DETACHED_FLAGS, close_fds=True)
            return True
        except Exception:
            try:
                os.startfile(str(self.root))  # type: ignore[attr-defined]
                return True
            except Exception:
                return False


def read_latest_flight_log(max_chars: int = 12000) -> dict[str, Any]:
    """Read latest OCR error diagnostic (or live log) for Local Web UI / debugging."""
    err_ptr = LOG_ROOT / "LATEST_OCR_ERROR.txt"
    log_ptr = LOG_ROOT / "LATEST_OCR_LOG.txt"
    err_file = err_ptr.read_text(encoding="utf-8").strip() if err_ptr.is_file() else ""
    log_file = log_ptr.read_text(encoding="utf-8").strip() if log_ptr.is_file() else ""
    chosen = Path(err_file) if (err_file and Path(err_file).is_file()) else (Path(log_file) if (log_file and Path(log_file).is_file()) else None)
    text = chosen.read_text(encoding="utf-8", errors="replace")[-max_chars:] if chosen else "Chưa có log chạy OCR nào."
    return {"has_error": bool(err_file and Path(err_file).is_file()), "error_file": err_file, "log_file": log_file, "text": text}
