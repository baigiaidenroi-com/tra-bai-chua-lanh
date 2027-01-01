#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""3-Channel Graceful Soft-Brake Controller (v3.50):
1) Non-blocking Windows CMD [Q] key watcher (ZERO 'Terminate batch job (Y/N)?' interruption!)
2) Web UI / external file flag (ocr_studio/checkpoints_vault/STOP_AN_TOAN.flag)
3) 1st Ctrl+C (SIGINT) triggers graceful drain + Local Atomic Save + Drive Delta Sync; 2nd Ctrl+C forces exit."""
from __future__ import annotations
from pathlib import Path
from typing import Any
import datetime
import signal
import sys
import threading
import time

STOP_FLAG_FILENAME = "STOP_AN_TOAN.flag"


def stop_flag_path(ckpt_dir: Path) -> Path:
    return ckpt_dir / STOP_FLAG_FILENAME


def request_web_stop(ckpt_dir: Path, source: str = "WEB_UI_STOP") -> Path:
    """Create soft-brake flag file from Local Web UI so running OCR pipeline stops cleanly & syncs Drive."""
    ckpt_dir.mkdir(parents=True, exist_ok=True)
    fp = stop_flag_path(ckpt_dir)
    fp.write_text(f"{source}|{datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n", encoding="utf-8")
    return fp


def clear_stop_flag(ckpt_dir: Path) -> None:
    try:
        stop_flag_path(ckpt_dir).unlink(missing_ok=True)
    except Exception:
        pass


class GracefulStopController:
    """Thread-safe soft-brake controller with exact resume position tracking."""

    def __init__(self, ckpt_dir: Path, enable_console_q: bool = True):
        self.ckpt_dir = ckpt_dir
        self.enable_console_q = bool(enable_console_q)
        self._stop_ev = threading.Event()
        self._watcher_done = threading.Event()
        self._lock = threading.RLock()
        self.reason: str = ""
        self.sigint_count: int = 0
        self._orig_sigint: Any = None
        self._watcher_thread: threading.Thread | None = None
        self.position: dict[str, Any] = {
            "file": "",
            "file_idx": 0,
            "files_total": 0,
            "stage": "INIT",
            "page": 0,
            "chunk": 0,
        }

    def update_position(
        self,
        file_name: str | None = None,
        file_idx: int | None = None,
        files_total: int | None = None,
        stage: str | None = None,
        page: int | None = None,
        chunk: int | None = None,
    ) -> None:
        with self._lock:
            if file_name is not None: self.position["file"] = file_name
            if file_idx is not None: self.position["file_idx"] = int(file_idx)
            if files_total is not None: self.position["files_total"] = int(files_total)
            if stage is not None: self.position["stage"] = stage
            if page is not None: self.position["page"] = int(page)
            if chunk is not None: self.position["chunk"] = int(chunk)

    def snapshot_position(self) -> dict[str, Any]:
        with self._lock:
            return dict(self.position)

    def format_position_line(self) -> str:
        p = self.snapshot_position()
        return (
            f"Tệp {p['file_idx']}/{p['files_total']} ({p['file'] or '—'}) | "
            f"Chặng: {p['stage']} | Trang: {p['page']} | Mẻ: {p['chunk']}"
        )

    def request_stop(self, reason: str) -> None:
        with self._lock:
            if not self._stop_ev.is_set():
                self.reason = reason
                self._stop_ev.set()
                print(
                    f"\n🛑 [PHANH MỀM — {reason}] Đang dừng nhận trang/mẻ mới, chốt luồng đang chạy, lưu Local & đồng bộ Google Drive...",
                    flush=True,
                )

    def is_stopping(self) -> bool:
        if self._stop_ev.is_set():
            return True
        if stop_flag_path(self.ckpt_dir).is_file():
            self.request_stop("NUT_STOP_WEB_UI")
            return True
        return False

    def _handle_sigint(self, signum, frame) -> None:
        with self._lock:
            self.sigint_count += 1
            cnt = self.sigint_count
        if cnt == 1:
            self.request_stop("CTRL_C_PHANH_MEM")
            print("  (Nhấn Ctrl+C lần 2 nếu muốn thoát cưỡng bức ngay — không khuyến khích)", flush=True)
        else:
            print("\n⚠️ [THOÁT CƯỠNG BỨC] Nhận Ctrl+C lần 2 -> dừng ngay lập tức!", flush=True)
            raise KeyboardInterrupt("Double Ctrl+C force exit")

    def _watch_loop(self) -> None:
        msvcrt_mod = None
        if self.enable_console_q and sys.platform == "win32":
            try:
                if sys.stdin and sys.stdin.isatty():
                    import msvcrt  # type: ignore[import-not-found]
                    msvcrt_mod = msvcrt
            except Exception:
                msvcrt_mod = None

        while not self._watcher_done.is_set() and not self._stop_ev.is_set():
            if stop_flag_path(self.ckpt_dir).is_file():
                self.request_stop("NUT_STOP_WEB_UI")
                break
            if msvcrt_mod is not None:
                try:
                    while msvcrt_mod.kbhit():
                        ch = msvcrt_mod.getwch()
                        if ch in ("q", "Q"):
                            self.request_stop("PHIM_Q_AN_TOAN")
                            break
                except Exception:
                    msvcrt_mod = None
            self._watcher_done.wait(0.25)

    def start(self) -> None:
        clear_stop_flag(self.ckpt_dir)
        self._stop_ev.clear()
        self._watcher_done.clear()
        self.reason = ""
        self.sigint_count = 0
        if threading.current_thread() is threading.main_thread():
            try:
                self._orig_sigint = signal.getsignal(signal.SIGINT)
                signal.signal(signal.SIGINT, self._handle_sigint)
            except Exception:
                self._orig_sigint = None
        self._watcher_thread = threading.Thread(target=self._watch_loop, name="s16-soft-brake", daemon=True)
        self._watcher_thread.start()

    def stop_watchers(self) -> None:
        self._watcher_done.set()
        if self._watcher_thread is not None and self._watcher_thread.is_alive():
            self._watcher_thread.join(timeout=0.8)
        self._watcher_thread = None
        if threading.current_thread() is threading.main_thread() and self._orig_sigint is not None:
            try:
                signal.signal(signal.SIGINT, self._orig_sigint)
            except Exception:
                pass
            self._orig_sigint = None
        clear_stop_flag(self.ckpt_dir)
