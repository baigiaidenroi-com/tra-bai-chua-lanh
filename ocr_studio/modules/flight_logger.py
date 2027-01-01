#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Unified Flight Recorder for S16 PC OCR Studio & .BAT tools (Visible + Hidden Exceptions + Full Tracebacks)."""
from __future__ import annotations
from pathlib import Path
from typing import Any
import datetime
import json
import traceback

try:
    from config import S16_ROOT
except ImportError:
    from ocr_studio.config import S16_ROOT

LOG_ROOT = S16_ROOT / "_LOGS_HE_THONG"


class OcrFlightLogger:
    """Streams live logs from second 0 and records full tracebacks of every hidden/caught error."""

    def __init__(self, run_tag: str = "", log_root: Path | None = None):
        self.root = log_root or LOG_ROOT
        self.root.mkdir(parents=True, exist_ok=True)
        self.stamp = run_tag or datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
        self.live_path = self.root / f"OCR_LIVE_{self.stamp}.log"
        self.err_path = self.root / f"OCR_ERROR_DIAG_{self.stamp}.txt"
        self.errors: list[dict[str, Any]] = []
        self.events: list[str] = []
        self._write_live(f"=== S16 OCR FLIGHT RECORDER ({self.stamp}) ===\n")
        try:
            (self.root / "LATEST_OCR_LOG.txt").write_text(str(self.live_path), encoding="utf-8")
            (self.root / "LATEST_OCR_ERROR.txt").write_text("", encoding="utf-8")
        except Exception:
            pass

    def _ts(self) -> str:
        return datetime.datetime.now().strftime("%H:%M:%S")

    def _write_live(self, text: str) -> None:
        try:
            with self.live_path.open("a", encoding="utf-8") as f:
                f.write(text)
        except Exception:
            pass

    def info(self, msg: str) -> None:
        line = f"[{self._ts()}][INFO] {msg}"
        self.events.append(line)
        self._write_live(line + "\n")

    def warn(self, msg: str) -> None:
        line = f"[{self._ts()}][WARN] {msg}"
        self.events.append(line)
        self._write_live(line + "\n")

    def record_exception(self, stage: str, target: str, exc: BaseException) -> str:
        tb = traceback.format_exc()
        err_msg = f"{type(exc).__name__}: {exc}"
        rec = {"time": self._ts(), "stage": stage, "target": target, "error": err_msg, "traceback": tb}
        self.errors.append(rec)
        line = f"[{rec['time']}][ERR][{stage}] {target}: {err_msg}"
        self.events.append(line)
        self._write_live(line + "\n" + tb + "\n")
        return err_msg

    def finalize_report(self, summary: dict[str, Any]) -> str:
        """Write AI-ready FULL diagnostic report if any errors occurred; return error file path or ''."""
        self._write_live("\n=== TONG KET ME OCR ===\n" + json.dumps(summary, ensure_ascii=False, indent=2) + "\n")
        has_err = bool(self.errors) or bool(summary.get("failed_files"))
        if not has_err:
            return ""
        lines = [
            "========================================================================",
            f"S16 OCR STUDIO — BAO CAO FULL LOI TU DONG (FLIGHT RECORDER {self.stamp})",
            "========================================================================",
            "CHI THI CHO AI FIX: Doc truc tiep FULL TRACEBACK ben duoi de va dung dong code.",
            f"Thoi diem    : {datetime.datetime.now().strftime('%d/%m/%Y %H:%M:%S')}",
            f"So file loi  : {len(summary.get('failed_files') or [])} | Loi he thong: {len(self.errors)}",
            f"So cau trich : {summary.get('total_unique', 0)} | Bo qua: {len(summary.get('skipped_files') or [])}",
            f"Log day du   : {self.live_path}",
            "",
            "--- 1. CHI TIET FULL TRACEBACK CAC LOI PHAT SINH ---",
        ]
        for idx, e in enumerate(self.errors, 1):
            lines.append(f"\n[{idx}] [{e['time']}] [{e['stage']}] {e['target']}")
            lines.append(f"    Loi: {e['error']}")
            lines.append(e["traceback"].strip())
        if not self.errors and summary.get("failed_files"):
            for idx, ff in enumerate(summary["failed_files"], 1):
                lines.append(f"\n[{idx}] File: {ff.get('file')} -> {ff.get('error')}")
        lines.append("\n--- 2. 25 DONG HANH VI GAN NHAT ---")
        lines.extend(self.events[-25:])
        self.err_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
        try:
            (self.root / "LATEST_OCR_ERROR.txt").write_text(str(self.err_path), encoding="utf-8")
        except Exception:
            pass
        return str(self.err_path)


def read_latest_flight_log(max_chars: int = 12000) -> dict[str, Any]:
    """Read latest OCR error diagnostic (or live log) for Local Web UI / debugging."""
    err_ptr = LOG_ROOT / "LATEST_OCR_ERROR.txt"
    log_ptr = LOG_ROOT / "LATEST_OCR_LOG.txt"
    err_file = err_ptr.read_text(encoding="utf-8").strip() if err_ptr.is_file() else ""
    log_file = log_ptr.read_text(encoding="utf-8").strip() if log_ptr.is_file() else ""
    chosen = Path(err_file) if (err_file and Path(err_file).is_file()) else (Path(log_file) if (log_file and Path(log_file).is_file()) else None)
    text = chosen.read_text(encoding="utf-8", errors="replace")[-max_chars:] if chosen else "Chưa có log chạy OCR nào."
    return {"has_error": bool(err_file and Path(err_file).is_file()), "error_file": err_file, "log_file": log_file, "text": text}
