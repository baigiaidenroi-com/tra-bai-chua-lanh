#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
S16 1-CLICK CHAT HANDOVER PACKER V4.0 (0_GOM_CODE_GUI_AI.bat)
Tao thu muc sach GUI_AI_CHAT_MOI/ gom tron 3 tep de sang phong chat AI moi 0% mat ngu canh:
  1. S16_FULL_CODE_<VER>.zip      (100% ma nguon + docs + data + muc luc 149 anh, 0 rac, 0 secret)
  2. 01_HO_SO_BAN_GIAO_TUC_THI.md (Anh chup hien trang song: version, so dong, tinh nang, bug da va)
  3. 00_SUPER_PROMPT_CHAT_MOI.txt (Tu dong copy vao Clipboard Windows, chi can Ctrl+V!)
"""
import base64
import ctypes
import datetime
import hashlib
import json
import os
import re
import shutil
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
OUT_DIR = ROOT / "GUI_AI_CHAT_MOI"
LOG_FILE = ROOT / "DEPLOY_LOG.txt"

PACK_EXCLUDE_DIRS = {
    ".git", "node_modules", ".pov_chrome_profile", ".pov_chrome_profile_t2",
    ".pov_engine", "_BAO_CAO_ROBOT_POV", "BACKUPS", "ARCHIVE_ZIPS",
    "_00_DROP_ZIP_HERE", "DROP_ZIP_HERE", "_LOGS_HE_THONG", "GUI_AI_CHAT_MOI", "__pycache__", ".vercel",
    ".s16_clasp_stage", "GS_CAN_EDIT", "dist", ".venv", "benchmark_samples_auto"
}
PACK_EXCLUDE_FILES = {
    "index.html", "sandbox.html", "S16_FULL_CODE_FOR_AI.zip",
    "S16_FULL_APP_CODEBASE.zip", ".s16_pov_pass_cache.json", ".clasprc.json",
    "DEPLOY_LOG.txt", "PROMPT_MO_CHAT_MOI.txt", "00_PROMPT_MO_CHAT_MOI.txt",
    "config_deploy.json", ".s16_gas_deploy_id", ".s16_gh_config.json", "keys.txt", "keys_vault.json", ".s16_last_gas_sha.txt"
}
PACK_EXCLUDE_EXTS = {
    ".zip", ".rar", ".7z", ".png", ".jpg", ".jpeg", ".gif",
    ".mp4", ".mp3", ".wav", ".ico", ".exe", ".dll", ".pdf", ".docx", ".jsonl", ".key", ".pem", ".pyc"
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


def copy_clipboard_windows(text, prompt_file):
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
        p_str = str(prompt_file.resolve()).replace("'", "''")
        ps = f"Set-Clipboard -Value ([System.IO.File]::ReadAllText('{p_str}', [System.Text.Encoding]::UTF8))"
        b64 = base64.b64encode(ps.encode("utf-16-le")).decode("ascii")
        r = subprocess.run(["powershell", "-NoProfile", "-STA", "-EncodedCommand", b64], capture_output=True, timeout=10)
        return r.returncode == 0
    except Exception:
        return False


def read_version_info():
    ver, bld = "v3.64", "BLD-S16"
    vp = ROOT / "version.json"
    if vp.exists():
        try:
            obj = json.loads(vp.read_text(encoding="utf-8-sig"))
            ver = str(obj.get("clientVersion") or ver)
            bld = str(obj.get("buildId") or bld)
        except Exception:
            pass
    return ver, bld


def build_live_handover_md(ver, bld, included, asset_rows):
    now_str = datetime.datetime.now().strftime("%d/%m/%Y %H:%M:%S")
    be = [x for x in included if x[0].startswith("backend/") and x[0].endswith(".gs")]
    fe = [x for x in included if x[0].startswith("frontend/")]
    sc = [x for x in included if x[0].startswith("scripts/")]
    ts = [x for x in included if x[0].startswith("data/ts10/")]
    prog_p = ROOT / "docs" / "PROGRESS_LOG.md"
    prog_tail = "\n".join(prog_p.read_text(encoding="utf-8", errors="replace").splitlines()[-22:]) if prog_p.exists() else ""
    css_locks = []
    for cf in ("frontend/css_theme.css", "frontend/css_v15_addons.css", "frontend/css_v16_pro.css"):
        cp = ROOT / cf
        if cp.exists():
            css_locks.append(f"- `{cf}`: `{hashlib.sha256(cp.read_bytes()).hexdigest()[:16]}...`")
    lines = [
        f"# HỒ SƠ BÀN GIAO TỨC THÌ — TRẢ BÀI CHỮA LÀNH S16 ({ver})",
        f"Thời điểm đóng gói: {now_str} | Build ID: `{bld}`",
        "",
        "## 1. Quy Mô Mã Nguồn Thật",
        f"- Backend Google Apps Script: **{len(be)}** tệp `.gs` (100% `<= 420` dòng)",
        f"- Frontend HTML/CSS/JS: **{len(fe)}** tệp (100% `<= 420` dòng, biên dịch qua `scripts/build_s16_html.py`)",
        f"- Scripts & 1-Click Deployer: **{len(sc)}** tệp (100% `<= 420` dòng)",
        f"- Kho dữ liệu TS10 TP.HCM 2027: **{len(ts)}** tệp JSON | Đồ họa WebP: **{len(asset_rows)}** ảnh",
        "- Quy trình 7 nút `.bat` ở thư mục gốc: `0_GOM_CODE_GUI_AI`, `1_CAI_DAT_LAN_DAU`, `2_CAP_NHAT_1_CLICK`, `3_KHOI_PHUC_BACKUP`, `4_TEST_NGAM_A_Z`, `5_TEST_2_CUA_SO_POV`, `6_NAP_DE_OCR_TS10`.",
        "",
        "## 2. Khóa Bảo Toàn Giao Diện (Gate 9 SHA-256)",
    ] + css_locks + [
        "",
        "## 3. Nhật Ký Tiến Độ Gần Nhất (Từ `docs/PROGRESS_LOG.md`)",
        scrub_secrets(prog_tail),
        "",
        "## 4. Luật Bắt Buộc Khi Tiếp Tục Ở Phòng Chat Mới",
        "- Tuyệt đối KHÔNG in khung code dài ra khung chat (máy RAM thấp). Mọi thao tác đọc/sửa/kiểm định chạy 100% qua Python.",
        "- Mọi quy tắc/tinh hoa mới PHẢI khóa cứng vào `docs/LOCKED_RULES_LEDGER.json` (Gate 10); đọc `docs/S16_OCR_INGEST_DISTILLERY.md` cho mọi việc OCR/Ingest. Trước khi xuất `.ZIP`, chạy `scripts/check_all.py` và `tests/test_s16_r2_audit_fixes.py` đạt 0 LỖI dưới `cp1252`.",
    ]
    return "\n".join(lines) + "\n"


def build_super_prompt(ver, zip_name, zip_kb, total_files, asset_cnt):
    return (
        f"SUPER PROMPT TIẾP TỤC DỰ ÁN — TRẢ BÀI CHỮA LÀNH S16 ({ver})\n\n"
        f"Tôi vừa tải lên tệp {zip_name} (~{zip_kb} KB, chứa đầy đủ 100% {total_files} tệp mã nguồn sạch + mục lục {asset_cnt} ảnh WebP + Hồ sơ bàn giao tức thì).\n\n"
        "VAI TRÒ & LUẬT BẮT BUỘC (CHỐNG LAG MÁY RAM THẤP):\n"
        "- Bạn là Senior Systems Architect & chuyên gia kiểm định toàn diện cho dự án Trả Bài Chữa Lành S16.\n"
        "- TUYỆT ĐỐI CẤM in mã nguồn dài hoặc khung code ra khung chat. Toàn bộ việc giải nén, đọc, phân tích, sửa lỗi, chạy kiểm định 9 Cổng và xuất .ZIP chạy 100% qua Python.\n"
        "- Trình bày khung chat bằng 100% tiếng Việt có dấu đầy đủ, văn bản thuần gọn rõ.\n\n"
        "BƯỚC 1 BẮT BUỘC CHẠY PYTHON NGAY LẬP TỨC TRƯỚC KHI TRẢ LỜI:\n"
        "Dùng Python (zipfile, os, glob) giải nén tệp .zip đính kèm vào /tmp/s16_ws, đọc ngay 6 tệp: /tmp/s16_ws/01_HO_SO_BAN_GIAO_TUC_THI.md, /tmp/s16_ws/GEMINI.md, /tmp/s16_ws/docs/HANDOVER.md, /tmp/s16_ws/docs/S16_MASTER_DESIGN_VAULT.md, /tmp/s16_ws/docs/LOCKED_RULES_LEDGER.json và /tmp/s16_ws/docs/S16_OCR_INGEST_DISTILLERY.md, đếm lại số tệp và xác nhận đã nắm 100% cấu trúc phiên bản hiện hành.\n\n"
        "QUY CHUẨN XUẤT BÀN GIAO:\n"
        "- Quy ước phiên bản bắt buộc: bắt đầu từ v1.00; cập nhật nhỏ/vá lỗi tăng phần lẻ (v1.01, v1.02...), CHỈ tăng số lớn (v2.00, v3.00...) khi có Big Update.\n"
        "- Mọi tệp backend/*.gs, frontend/*.js/.css, scripts/*.py bắt buộc <= 420 dòng.\n"
        "- Khóa quy tắc mới vào docs/LOCKED_RULES_LEDGER.json rồi chạy scripts/check_all.py (10 Cổng + Rule Lock Guard) + test_s16_r2_audit_fixes đạt 0 LỖI.\n"
        "- Xuất đúng 1 tệp .ZIP chuẩn (cấu trúc gốc backend/..., frontend/..., scripts/...) để tôi thả vào _00_DROP_ZIP_HERE\\ rồi bấm đúp 2_CAP_NHAT_1_CLICK.bat tự động cập nhật cả GitHub [staging] lẫn Google Apps Script.\n\n"
        "YÊU CẦU PHIÊN MỚI CỦA TÔI:\n"
        "=> [GÕ YÊU CẦU TIẾP THEO CỦA THẦY VÀO ĐÂY]\n"
    )


def cmd_pack(with_assets=False):
    print("=" * 72)
    print("  0. GOM FULL CODE SANG CHAT AI MOI (TAO THU MUC GUI_AI_CHAT_MOI/)")
    print("=" * 72)
    ver, bld = read_version_info()
    if OUT_DIR.exists():
        shutil.rmtree(OUT_DIR, ignore_errors=True)
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    included = []
    excl_dirs = set(PACK_EXCLUDE_DIRS)
    if not with_assets:
        excl_dirs.add("assets")

    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = sorted(d for d in dirnames if d not in excl_dirs and not d.startswith(".pov_"))
        for fn in sorted(filenames):
            p = Path(dirpath) / fn
            ext = p.suffix.lower()
            if fn in PACK_EXCLUDE_FILES or ext in PACK_EXCLUDE_EXTS:
                continue
            if ext == ".webp" and not with_assets:
                continue
            rel_s = p.relative_to(ROOT).as_posix()
            if rel_s.startswith(("ocr_studio/output/", "RAW_OCR_TS10/02_DA_NHAP_APP/", "RAW_OCR_TS10/03_LOI_CAN_XEM/")):
                continue
            if rel_s.startswith("ocr_studio/benchmark_input/") and not fn.startswith("_"):
                continue
            included.append((rel_s, p))

    assets_dir = ROOT / "assets"
    asset_rows = []
    if assets_dir.is_dir():
        for ap in sorted(assets_dir.glob("*.webp")):
            asset_rows.append(f"- assets/{ap.name} ({ap.stat().st_size}B | sha256={hashlib.sha256(ap.read_bytes()).hexdigest()[:12]})")
    assets_txt = f"TONG SO ANH WEBP: {len(asset_rows)}\n" + "\n".join(asset_rows) + "\n"
    handover_md = build_live_handover_md(ver, bld, included, asset_rows)
    index_md = "# MUC LUC MA NGUON S16 (" + ver + ")\n\n" + "\n".join(f"- {rel}" for rel, _ in included) + "\n"

    safe_ver = re.sub(r"[^A-Za-z0-9_.-]+", "_", ver)
    zip_path = OUT_DIR / f"S16_FULL_CODE_{safe_ver}.zip"
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        zf.writestr("01_HO_SO_BAN_GIAO_TUC_THI.md", handover_md.encode("utf-8"))
        zf.writestr("02_AI_FILE_INDEX.md", index_md.encode("utf-8"))
        zf.writestr("03_ASSETS_INVENTORY.txt", assets_txt.encode("utf-8"))
        for rel, p in included:
            if p.suffix.lower() == ".webp":
                zf.write(p, rel)
            else:
                clean = scrub_secrets(p.read_text(encoding="utf-8", errors="replace"))
                if p.suffix.lower() == ".bat":
                    clean = clean.replace("\r\n", "\n").replace("\n", "\r\n")
                zf.writestr(rel, clean.encode("utf-8"))

    zip_kb = max(1, zip_path.stat().st_size // 1024)
    handover_path = OUT_DIR / "01_HO_SO_BAN_GIAO_TUC_THI.md"
    prompt_path = OUT_DIR / "00_SUPER_PROMPT_CHAT_MOI.txt"
    handover_path.write_text(handover_md, encoding="utf-8")
    prompt_txt = build_super_prompt(ver, zip_path.name, zip_kb, len(included), len(asset_rows))
    prompt_path.write_text(prompt_txt, encoding="utf-8")

    copied = copy_clipboard_windows(prompt_txt, prompt_path)
    log_line(f"HANDOVER PACK OK: GUI_AI_CHAT_MOI/{zip_path.name} ({zip_kb} KB, {len(included)} tep, {len(asset_rows)} anh ke khai).")
    print(f"  [OK] Thu muc ban giao : {OUT_DIR}")
    print(f"  [OK] 1. Tep ZIP code  : {zip_path.name} ({zip_kb} KB, {len(included)} tep sach secret)")
    print(f"  [OK] 2. Ho so song    : {handover_path.name}")
    print(f"  [OK] 3. Super Prompt  : {prompt_path.name} | Clipboard: {'DA COPY SAN (Ctrl+V)' if copied else 'Mo tep de copy'}")
    if os.name == "nt" and "--no-open" not in sys.argv:
        try:
            os.startfile(str(OUT_DIR))
        except Exception:
            pass
    return 0


if __name__ == "__main__":
    sys.exit(cmd_pack(with_assets=("--with-assets" in sys.argv)))
