#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
S16 1-CLICK PACKER (0_GOM_CODE_GUI_AI.bat)
Gom sach 100% ma nguon S16 -> S16_FULL_CODE_FOR_AI.zip (0 rac Chrome, 0 secret)
va tu dong sao chep Super Prompt vao Clipboard Windows.
"""
import base64
import ctypes
import datetime
import io
import os
import re
import subprocess
import sys
import zipfile
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

ROOT = Path(__file__).resolve().parent.parent
LOG_FILE = ROOT / "DEPLOY_LOG.txt"
OUT_AI_ZIP = ROOT / "S16_FULL_CODE_FOR_AI.zip"
OUT_PROMPT_TXT = ROOT / "00_PROMPT_MO_CHAT_MOI.txt"

PACK_EXCLUDE_DIRS = {
    ".git", "node_modules", ".pov_chrome_profile", ".pov_chrome_profile_t2",
    ".pov_engine", "_BAO_CAO_ROBOT_POV", "BACKUPS", "ARCHIVE_ZIPS",
    "DROP_ZIP_HERE", "__pycache__", ".vercel", ".s16_clasp_stage",
    "assets", "GS_CAN_EDIT", "dist"
}
PACK_EXCLUDE_FILES = {
    "index.html", "sandbox.html", "S16_FULL_CODE_FOR_AI.zip",
    "S16_FULL_APP_CODEBASE.zip", ".s16_pov_pass_cache.json", ".clasprc.json",
    "DEPLOY_LOG.txt", "PROMPT_MO_CHAT_MOI.txt", "00_PROMPT_MO_CHAT_MOI.txt",
    "config_deploy.json", ".s16_gas_deploy_id"
}
PACK_EXCLUDE_EXTS = {
    ".zip", ".rar", ".7z", ".png", ".jpg", ".jpeg", ".webp", ".gif",
    ".mp4", ".mp3", ".wav", ".ico", ".exe", ".dll", ".pdf", ".key", ".pem", ".pyc"
}
SECRET_PATTERNS = [
    (re.compile(r"ghp_[A-Za-z0-9_]{20,}"), "[REDACTED_GITHUB_TOKEN]"),
    (re.compile(r"github_pat_[A-Za-z0-9_]{20,}"), "[REDACTED_GITHUB_PAT]"),
    (re.compile(r"AIza[0-9A-Za-z_\-]{30,}"), "[REDACTED_GEMINI_KEY]"),
    (re.compile(r"AQ\.[0-9A-Za-z_\-\.]{20,}"), "[REDACTED_GOOGLE_OAUTH]"),
    (re.compile(r"gsk_[A-Za-z0-9]{20,}"), "[REDACTED_GROQ_KEY]"),
]


def log_line(msg):
    ts = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    line = f"[{ts}] {msg}"
    print(line)
    try:
        with open(LOG_FILE, "a", encoding="utf-8") as f:
            f.write(line + "\n")
    except Exception:
        pass


def scrub_secrets(text):
    out = text
    for pat, repl in SECRET_PATTERNS:
        out = pat.sub(repl, out)
    return out


def copy_clipboard_windows(text):
    if os.name != "nt":
        return False
    try:
        user32, kernel32 = ctypes.windll.user32, ctypes.windll.kernel32
        user32.OpenClipboard.argtypes = [ctypes.c_void_p]
        user32.SetClipboardData.argtypes = [ctypes.c_uint, ctypes.c_void_p]
        kernel32.GlobalAlloc.argtypes = [ctypes.c_uint, ctypes.c_size_t]
        kernel32.GlobalAlloc.restype = ctypes.c_void_p
        kernel32.GlobalLock.argtypes = [ctypes.c_void_p]
        kernel32.GlobalLock.restype = ctypes.c_void_p
        kernel32.GlobalUnlock.argtypes = [ctypes.c_void_p]
        data = (text.replace("\r\n", "\n").replace("\n", "\r\n") + "\x00").encode("utf-16-le")
        if user32.OpenClipboard(None):
            try:
                user32.EmptyClipboard()
                h_mem = kernel32.GlobalAlloc(0x0002, len(data))
                if h_mem:
                    ptr = kernel32.GlobalLock(h_mem)
                    ctypes.memmove(ptr, data, len(data))
                    kernel32.GlobalUnlock(h_mem)
                    if user32.SetClipboardData(13, h_mem):
                        return True
            finally:
                user32.CloseClipboard()
    except Exception:
        pass
    try:
        p_str = str(OUT_PROMPT_TXT.resolve()).replace("'", "''")
        ps = f"Set-Clipboard -Value ([System.IO.File]::ReadAllText('{p_str}', [System.Text.Encoding]::UTF8))"
        b64 = base64.b64encode(ps.encode("utf-16-le")).decode("ascii")
        r = subprocess.run(["powershell", "-NoProfile", "-STA", "-EncodedCommand", b64], capture_output=True, timeout=10)
        return r.returncode == 0
    except Exception:
        return False


def build_super_prompt(total_files, inner_kb, outer_kb):
    return (
        "SUPER PROMPT KHOI DONG PHIEN MOI - TRA BAI CHUA LANH S16 (V9.0 + TS10 2027 FINAL)\n\n"
        f"Dinh kem la goi {OUT_AI_ZIP.name} (~{outer_kb} KB) gom:\n"
        "- 00_SUPER_PROMPT_START_HERE.md (lenh dieu huong)\n"
        "- 01_S16_V9_MASTER_SPEC_HANDOFF.md (dac ta V9.0 + TS10 2027)\n"
        "- 02_AI_FILE_INDEX.md va 03_ASSETS_INVENTORY.txt (muc luc ma nguon va 149 anh)\n"
        f"- S16_FULL_APP_CODEBASE.zip (~{inner_kb} KB, du 100% {total_files} tep ma nguon sach secret)\n\n"
        "LUAT BAT BUOC:\n"
        "1. Dung Python giai nen de quy 2 tang ZIP vao /tmp/s16_workspace, doc GEMINI.md, CODE_MAP.md va docs/HANDOVER.md truoc khi sua.\n"
        "2. Cam in ma nguon dai ra khung chat (may tinh RAM thap). Moi thao tac doc/sua/kiem dinh chay 100% qua Python.\n"
        "3. Moi tep backend/*.gs, frontend/*.js/.css va scripts/*.py bat buoc <= 420 dong.\n"
        "4. Khoa cung 0 byte thay doi voi frontend/css_theme.css, frontend/css_v15_addons.css, 149 anh assets/*.webp va COL_MAP.\n"
        "5. Chay scripts/build_s16_html.py, scripts/qa_auditor_s16.py va scripts/check_package.py dat 0 loi truoc khi xuat 1 file .ZIP chuan de tha vao DROP_ZIP_HERE\\ va bam 2_CAP_NHAT_1_CLICK.bat.\n"
    )


def cmd_pack():
    print("=" * 72)
    print("  0. GOM FULL CODE S16 GUI AI (SACH RAC + CHE BI MAT + COPY CLIPBOARD)")
    print("=" * 72)

    included = []
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = sorted(d for d in dirnames if d not in PACK_EXCLUDE_DIRS and not d.startswith(".pov_"))
        for fn in sorted(filenames):
            p = Path(dirpath) / fn
            if fn in PACK_EXCLUDE_FILES or p.suffix.lower() in PACK_EXCLUDE_EXTS:
                continue
            included.append((p.relative_to(ROOT).as_posix(), p))

    inner_buf = io.BytesIO()
    index_lines = ["# MUC LUC MA NGUON S16 (PACK CLEAN)", ""]
    with zipfile.ZipFile(inner_buf, "w", zipfile.ZIP_DEFLATED) as izf:
        for rel, p in included:
            raw = p.read_text(encoding="utf-8", errors="replace")
            clean = scrub_secrets(raw)
            izf.writestr(rel, clean.encode("utf-8"))
            index_lines.append(f"- {rel} ({len(clean.splitlines())} dong)")
    inner_bytes = inner_buf.getvalue()
    inner_kb = max(1, len(inner_bytes) // 1024)

    assets_dir = ROOT / "assets"
    assets_list = sorted(f.name for f in assets_dir.glob("*.webp")) if assets_dir.is_dir() else []
    assets_txt = f"TONG SO ANH WEBP: {len(assets_list)}\n" + "\n".join(f"- assets/{a}" for a in assets_list) + "\n"

    handoff_p = ROOT / "S16_V9_MASTER_SPEC_HANDOFF.md"
    handoff_txt = handoff_p.read_text(encoding="utf-8", errors="replace") if handoff_p.exists() else "# S16 MASTER SPEC\n"

    prompt_draft = build_super_prompt(len(included), inner_kb, inner_kb + 8)
    with zipfile.ZipFile(OUT_AI_ZIP, "w", zipfile.ZIP_DEFLATED) as ozf:
        ozf.writestr("00_SUPER_PROMPT_START_HERE.md", prompt_draft.encode("utf-8"))
        ozf.writestr("01_S16_V9_MASTER_SPEC_HANDOFF.md", scrub_secrets(handoff_txt).encode("utf-8"))
        ozf.writestr("02_AI_FILE_INDEX.md", ("\n".join(index_lines) + "\n").encode("utf-8"))
        ozf.writestr("03_ASSETS_INVENTORY.txt", assets_txt.encode("utf-8"))
        ozf.writestr("S16_FULL_APP_CODEBASE.zip", inner_bytes)

    outer_kb = max(1, OUT_AI_ZIP.stat().st_size // 1024)
    final_prompt = build_super_prompt(len(included), inner_kb, outer_kb)
    OUT_PROMPT_TXT.write_text(final_prompt, encoding="utf-8")
    copied = copy_clipboard_windows(final_prompt)
    log_line(f"PACK OK: {OUT_AI_ZIP.name} ({outer_kb} KB, {len(included)} tep ma nguon, {len(assets_list)} anh ke khai).")
    print(f"  [OK] Da tao goi: {OUT_AI_ZIP.name} ({outer_kb} KB)")
    print(f"  [OK] Da luu prompt: {OUT_PROMPT_TXT.name} | Clipboard: {'DA COPY SAN (Ctrl+V)' if copied else 'Mo tep .txt de copy'}")
    return 0


if __name__ == "__main__":
    sys.exit(cmd_pack())
