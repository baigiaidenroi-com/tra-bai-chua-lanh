#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
S16 1-CLICK AUTO-SETUP V3.1 (1_CAI_DAT_LAN_DAU.bat)
Tu dong doc & luu SAN 100% du lieu co san (Repo, staging, GAS Script ID, Deployment ID tu build-config.json,
GitHub Token ke thua tu .gh_universal_token.json / .s16_gh_config.json, clasp) KHONG hoi go lai!
Chi hoi neu may chua tung luu GitHub Token hoac chua dang nhap Google clasp.
"""
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

ROOT = Path(__file__).resolve().parent.parent
CFG_PATH = ROOT / "config_deploy.json"
BUILD_CFG_PATH = ROOT / "build-config.json"
TOKEN_STORE = Path.home() / ".gh_universal_token.json"
LEGACY_TOKENS = [
    TOKEN_STORE,
    Path.home() / ".s16_gh_config.json",
    Path.home() / ".s16_github_token.json",
    ROOT / ".s16_gh_config.json",
]
DEFAULT_REPO = "baigiaidenroi-com/tra-bai-chua-lanh"
DEFAULT_BRANCH = "staging"
DEFAULT_VERCEL = "https://tra-bai-chua-lanh-git-staging-bai-giai-den-roi.vercel.app/sandbox.html?sb=1"


def read_text_safe(p):
    try:
        return p.read_text(encoding="utf-8", errors="replace").strip() if p.exists() else ""
    except Exception:
        return ""


def find_win_cmd(name):
    if os.name == "nt":
        for cand in (
            Path(os.environ.get("APPDATA", "")) / "npm" / f"{name}.cmd",
            Path(os.environ.get("PROGRAMFILES", "")) / "nodejs" / f"{name}.cmd",
        ):
            if cand.exists():
                return str(cand)
        w = shutil.which(f"{name}.cmd") or shutil.which(f"{name}.exe") or shutil.which(name)
        return w
    return shutil.which(name)


def run_cmd_win(exe_path, args):
    if os.name == "nt" and str(exe_path).lower().endswith((".cmd", ".bat")):
        return subprocess.run(["cmd", "/c", str(exe_path)] + list(args))
    return subprocess.run([str(exe_path)] + list(args))


def extract_deploy_id(exec_url):
    m = re.search(r"/macros/s/(AKfycb[A-Za-z0-9_\-]+)/exec", str(exec_url or ""))
    return m.group(1) if m else ""


def load_auto_config():
    cfg = {}
    if CFG_PATH.exists():
        try:
            cfg = json.loads(CFG_PATH.read_text(encoding="utf-8"))
        except Exception:
            cfg = {}
    sb_url = ""
    if BUILD_CFG_PATH.exists():
        try:
            sb_url = str(json.loads(BUILD_CFG_PATH.read_text(encoding="utf-8")).get("sandbox_api_url") or "").strip()
        except Exception:
            pass
    sid = (
        cfg.get("gas_script_id")
        or read_text_safe(ROOT / ".s16_gas_staging_id.txt")
        or read_text_safe(ROOT / ".s16_gas_staging_id")
    )
    dep = (
        cfg.get("gas_deploy_id")
        or read_text_safe(ROOT / ".s16_gas_deploy_id")
        or read_text_safe(ROOT / ".s16_gas_deploy_id.txt")
        or extract_deploy_id(sb_url)
    )
    branch = str(cfg.get("github_branch") or DEFAULT_BRANCH).strip()
    if branch.lower() in ("main", "master", "production", "prod"):
        branch = DEFAULT_BRANCH
    return {
        "project": "TRA_BAI_CHUA_LANH_S16",
        "github_repo": cfg.get("github_repo") or DEFAULT_REPO,
        "github_branch": branch,
        "gas_script_id": sid,
        "gas_deploy_id": dep,
        "gas_sandbox_exec_url": cfg.get("gas_sandbox_exec_url") or sb_url,
        "vercel_staging_url": cfg.get("vercel_staging_url") or DEFAULT_VERCEL,
        "token_file_hint": "~/.gh_universal_token.json",
    }


def detect_and_sync_gh_token():
    for cand in LEGACY_TOKENS:
        if not cand.exists():
            continue
        try:
            obj = json.loads(cand.read_text(encoding="utf-8-sig"))
            tk = str(obj.get("token") or "").replace("oauth2:", "").strip()
            if tk:
                if cand != TOKEN_STORE and not TOKEN_STORE.exists():
                    TOKEN_STORE.write_text(json.dumps({"token": tk, "migratedFrom": cand.name}, indent=2) + "\n", encoding="utf-8")
                return tk, str(cand)
        except Exception:
            pass
    env_tk = os.environ.get("GITHUB_TOKEN", "").strip()
    if env_tk:
        return env_tk, "ENV:GITHUB_TOKEN"
    return "", ""


def save_gh_token(token):
    clean = str(token or "").replace("oauth2:", "").strip()
    if not clean:
        return False
    TOKEN_STORE.write_text(json.dumps({"token": clean, "savedBy": "S16_AutoSetup_V3"}, indent=2) + "\n", encoding="utf-8")
    return True


def run_wizard(edit_mode=False, auto_only=False):
    print("=" * 72)
    print("  1. CAI DAT TU DONG 1-CLICK (TU SAVE ALL DATA SAN CO - 0 GO LAI!)")
    print("=" * 72)

    cfg = load_auto_config()
    tk, tk_src = detect_and_sync_gh_token()
    node_exe = find_win_cmd("node")
    npm_exe = find_win_cmd("npm")
    clasp_exe = find_win_cmd("clasp")
    clasprc = Path.home() / ".clasprc.json"

    for d in ("_00__00_DROP_ZIP_HERE", "BACKUPS", "ARCHIVE_ZIPS"):
        (ROOT / d).mkdir(parents=True, exist_ok=True)
    drop_note = ROOT / "_00__00_DROP_ZIP_HERE" / "_THA_FILE_ZIP_VAO_DAY.txt"
    if not drop_note.exists():
        drop_note.write_text("Tha file .ZIP tai tu AI vao thu muc nay roi bam dup 2_CAP_NHAT_1_CLICK.bat.\n", encoding="utf-8")

    # Auto-save config_deploy.json + ID files immediately (ZERO questions!)
    CFG_PATH.write_text(json.dumps(cfg, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    if cfg.get("gas_script_id"):
        (ROOT / ".s16_gas_staging_id.txt").write_text(cfg["gas_script_id"] + "\n", encoding="utf-8")
    if cfg.get("gas_deploy_id"):
        (ROOT / ".s16_gas_deploy_id").write_text(cfg["gas_deploy_id"] + "\n", encoding="utf-8")

    print("\n[DA TU DONG LUU 100% THONG SO CO SAN VAO config_deploy.json]")
    print(f"  - Kho GitHub      : {cfg['github_repo']}  (nhanh: [{cfg['github_branch']}])")
    print(f"  - GAS Script ID   : {cfg['gas_script_id'] or 'CHUA CO'}")
    print(f"  - GAS Deploy ID   : {cfg['gas_deploy_id'] or 'TU DO KHI DAY'}")
    print(f"  - Vercel Staging  : {cfg['vercel_staging_url']}")
    print(f"  - GitHub Token    : {'DA KE THUA SAN (' + tk_src + ')' if tk else 'CHUA CO'}")
    print(f"  - Node.js         : {'OK' if node_exe else 'CHUA CAI (tai tai nodejs.org de dung clasp)'}")
    print(f"  - Google clasp    : {'OK' if clasp_exe else 'CHUA CAI'}")
    print(f"  - Dang nhap GAS   : {'DA DANG NHAP SAN (.clasprc.json)' if clasprc.exists() else 'CHUA DANG NHAP'}")

    if auto_only:
        return 0

    # Only prompt if GitHub Token is genuinely missing on this PC (or --edit)
    if (not tk) or edit_mode:
        print("\n[CHI CAN NHAP 1 LAN DUY NHAT - LUU AN TOAN NGOAI DU AN]")
        try:
            tk_in = input("  Dan GitHub Token (ghp_... / github_pat_..., Enter de bo qua): ").strip()
        except EOFError:
            tk_in = ""
        if tk_in:
            save_gh_token(tk_in)
            tk = tk_in
            print(f"  [OK] Da luu GitHub Token an toan tai: {TOKEN_STORE}")

    # Auto-install @google/clasp silently if missing and npm is installed
    if not clasp_exe and npm_exe:
        print("\n[TU DONG CAI @google/clasp DE DAY APPS SCRIPT 1-CLICK (CHAY 1 LAN)...]")
        run_cmd_win(npm_exe, ["install", "-g", "@google/clasp"])
        clasp_exe = find_win_cmd("clasp")

    # Auto-trigger clasp login ONLY if ~/.clasprc.json does not exist yet
    if clasp_exe and not clasprc.exists():
        print("\n[MO TRINH DUYET DANG NHAP GOOGLE APPS SCRIPT 1 LAN DUY NHAT...]")
        run_cmd_win(clasp_exe, ["login"])

    ready_git = bool(tk) or (ROOT / ".git").exists()
    ready_gas = bool(clasp_exe and clasprc.exists() and len(cfg.get("gas_script_id", "")) >= 20)
    print("\n" + "-" * 72)
    print(f"  TRANG THAI SAN SANG: GitHub/Vercel={'OK' if ready_git else 'CAN TOKEN'} | Apps Script={'OK' if ready_gas else 'CAN NODE/CLASP LOGIN'}")
    print("  => TU GIO CHI CAN THA FILE .ZIP VAO _00_DROP_ZIP_HERE\\ VA BAM DUP 2_CAP_NHAT_1_CLICK.bat!")
    print("  => (Neu _00_DROP_ZIP_HERE trong, bam 2_CAP_NHAT_1_CLICK.bat se tu dong day FULL code hien tai len ca Git + Apps Script!)")
    print("-" * 72)
    return 0


if __name__ == "__main__":
    sys.exit(run_wizard(edit_mode=("--edit" in sys.argv), auto_only=("--auto" in sys.argv)))
