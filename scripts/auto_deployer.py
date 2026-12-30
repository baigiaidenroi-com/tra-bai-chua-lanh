#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
S16 1-CLICK AUTO-DEPLOYER V3.1 (2_CAP_NHAT_1_CLICK.bat & 3_KHOI_PHUC_BACKUP.bat)
- Co ZIP trong DROP_ZIP_HERE: Backup -> Giai nen (bao ve config may) -> Sync GS -> Build Manifest -> QA 9 Cong -> DAY CA GIT + APPS SCRIPT!
- DROP_ZIP_HERE trong: Tu dong dong bo FULL code hien tai -> Build Manifest -> QA 9 Cong -> DAY CA GIT + APPS SCRIPT (0 can go lenh tay)!
"""
import datetime
import importlib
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

SCRIPTS_DIR = Path(__file__).resolve().parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import deployer_remote

UTF8_ENV = dict(os.environ, PYTHONUTF8='1', PYTHONIOENCODING='utf-8')
ROOT = SCRIPTS_DIR.parent
DROP_DIR = ROOT / "DROP_ZIP_HERE"
BACKUP_DIR = ROOT / "BACKUPS"
ARCHIVE_DIR = ROOT / "ARCHIVE_ZIPS"
LOG_FILE = ROOT / "DEPLOY_LOG.txt"
CFG_PATH = ROOT / "config_deploy.json"

KNOWN_ROOT_DIRS = {
    "backend", "frontend", "scripts", "tests", "audit", "docs",
    "assets", "data", "GS_CAN_EDIT", "RAW_OCR_TS10", "ocr_studio"
}
BACKUP_SKIP_DIRS = {
    ".git", "node_modules", ".pov_chrome_profile", ".pov_chrome_profile_t2",
    ".pov_engine", "_BAO_CAO_ROBOT_POV", "BACKUPS", "ARCHIVE_ZIPS",
    "DROP_ZIP_HERE", "GUI_AI_CHAT_MOI", "__pycache__", ".vercel", ".s16_clasp_stage", "dist", ".venv", "benchmark_samples_auto"
}
PROTECTED_LOCAL_FILES = {
    "config_deploy.json", "build-config.json", ".s16_gas_staging_id.txt",
    ".s16_gas_staging_id", ".s16_gas_deploy_id", ".s16_gas_deploy_id.txt",
    ".s16_pov_pass_cache.json", "ocr_studio/keys.txt", "ocr_studio/keys_vault.json"
}


def ts_now():
    return datetime.datetime.now().strftime("%Y%m%d_%H%M%S")


def log_line(msg):
    ts = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    line = f"[{ts}] {msg}"
    print(line)
    try:
        with open(LOG_FILE, "a", encoding="utf-8") as f:
            f.write(line + "\n")
    except Exception:
        pass


def ensure_dirs():
    for d in (DROP_DIR, BACKUP_DIR, ARCHIVE_DIR):
        d.mkdir(parents=True, exist_ok=True)
    note = DROP_DIR / "_THA_FILE_ZIP_VAO_DAY.txt"
    if not note.exists():
        note.write_text("Tha file .ZIP tai tu AI vao thu muc nay roi bam dup 2_CAP_NHAT_1_CLICK.bat.\n", encoding="utf-8")


def read_text_safe(p):
    try:
        return p.read_text(encoding="utf-8", errors="replace").strip() if p.exists() else ""
    except Exception:
        return ""


def load_deploy_config():
    cfg = {}
    if CFG_PATH.exists():
        try:
            cfg = json.loads(CFG_PATH.read_text(encoding="utf-8-sig"))
        except Exception:
            cfg = {}
    sb_url = ""
    bc_p = ROOT / "build-config.json"
    if bc_p.exists():
        try:
            sb_url = str(json.loads(bc_p.read_text(encoding="utf-8-sig")).get("sandbox_api_url") or "").strip()
        except Exception:
            pass
    m_dep = re.search(r"/macros/s/(AKfycb[A-Za-z0-9_\-]+)/exec", sb_url)
    sid = cfg.get("gas_script_id") or read_text_safe(ROOT / ".s16_gas_staging_id.txt") or read_text_safe(ROOT / ".s16_gas_staging_id")
    dep = cfg.get("gas_deploy_id") or read_text_safe(ROOT / ".s16_gas_deploy_id") or read_text_safe(ROOT / ".s16_gas_deploy_id.txt") or (m_dep.group(1) if m_dep else "")
    return {
        "github_repo": cfg.get("github_repo") or "baigiaidenroi-com/tra-bai-chua-lanh",
        "github_branch": cfg.get("github_branch") or "staging",
        "gas_script_id": sid,
        "gas_deploy_id": dep,
        "vercel_staging_url": cfg.get("vercel_staging_url") or "https://tra-bai-chua-lanh-git-staging-bai-giai-den-roi.vercel.app/sandbox.html?sb=1",
    }


def create_backup():
    ensure_dirs()
    bk_path = BACKUP_DIR / f"backup_{ts_now()}.zip"
    cnt = 0
    with zipfile.ZipFile(bk_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for dirpath, dirnames, filenames in os.walk(ROOT):
            dirnames[:] = [d for d in dirnames if d not in BACKUP_SKIP_DIRS and not d.startswith(".pov_")]
            for fn in filenames:
                p = Path(dirpath) / fn
                rel_bk = p.relative_to(ROOT).as_posix()
                if p.suffix.lower() in (".zip", ".pyc") or fn in ("index.html", "sandbox.html") or rel_bk.startswith("ocr_studio/output/"):
                    continue
                try:
                    zf.write(p, rel_bk)
                    cnt += 1
                except Exception:
                    pass
    for old in sorted(BACKUP_DIR.glob("backup_*.zip"), key=lambda x: x.stat().st_mtime, reverse=True)[15:]:
        try:
            old.unlink()
        except Exception:
            pass
    log_line(f"[1/7 BACKUP] Da sao luu an toan: {bk_path.name} ({cnt} tep)")
    return bk_path


def detect_strip_prefix(names):
    clean = [
        n.replace("\\", "/").lstrip("/") for n in names
        if n and not n.endswith("/") and not n.startswith("__MACOSX/") and not n.endswith(".DS_Store")
    ]
    if not clean:
        return ""
    tops = {n.split("/", 1)[0] for n in clean if "/" in n}
    if not any("/" not in n for n in clean) and len(tops) == 1:
        top = next(iter(tops))
        if top not in KNOWN_ROOT_DIRS:
            return top + "/"
    return ""


def extract_zip_safe(zp, overwrite_config=False):
    root_res = ROOT.resolve()
    web_cnt, gas_cnt, skip_cnt, prot_cnt = 0, 0, 0, 0
    with zipfile.ZipFile(zp, "r") as zf:
        prefix = detect_strip_prefix(zf.namelist())
        for info in zf.infolist():
            if info.is_dir():
                continue
            raw = info.filename.replace("\\", "/").lstrip("/")
            if not raw or raw.startswith("__MACOSX/") or raw.endswith(".DS_Store"):
                skip_cnt += 1
                continue
            rel = raw[len(prefix):] if (prefix and raw.startswith(prefix)) else raw
            if not rel or ".." in Path(rel).parts:
                skip_cnt += 1
                continue
            dest = (ROOT / rel).resolve()
            try:
                dest.relative_to(root_res)
            except ValueError:
                skip_cnt += 1
                continue
            if rel in PROTECTED_LOCAL_FILES and dest.exists() and not overwrite_config:
                prot_cnt += 1
                continue
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(zf.read(info.filename))
            if rel.startswith(("backend/", "GS_CAN_EDIT/")) or dest.suffix.lower() == ".gs":
                gas_cnt += 1
            else:
                web_cnt += 1
    return web_cnt, gas_cnt, skip_cnt, prot_cnt


def sync_backend_to_gs_can_edit():
    be_dir, gs_dir = ROOT / "backend", ROOT / "GS_CAN_EDIT"
    if not be_dir.is_dir():
        return 0
    gs_dir.mkdir(parents=True, exist_ok=True)
    synced = 0
    for gs in sorted(be_dir.glob("*.gs")):
        data = gs.read_bytes()
        (gs_dir / gs.name).write_bytes(data)
        (gs_dir / (gs.name + ".txt")).write_bytes(data)
        synced += 1
    return synced


def run_build_and_qa():
    log_line("[4/7 BUILD] Bien dich lai HTML + BUILD_MANIFEST.json (bat buoc)...")
    rb = subprocess.run([sys.executable, str(ROOT / "scripts" / "build_s16_html.py")], cwd=str(ROOT), env=UTF8_ENV, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if rb.returncode != 0:
        log_line(f"[LOI BUILD] {(rb.stderr or rb.stdout).strip()[:320]}")
        return False
    log_line("[5/7 QA] Dang chay QA 9 Cong + Check Package + Unit Test R2...")
    checks = [
        [sys.executable, str(ROOT / "scripts" / "check_package.py")],
        [sys.executable, str(ROOT / "scripts" / "qa_auditor_s16.py")],
        [sys.executable, str(ROOT / "tests" / "test_s16_r2_audit_fixes.py")],
    ]
    if shutil.which("node"):
        checks.append(["node", str(ROOT / "scripts" / "check_syntax.cjs")])
        checks.append(["node", str(ROOT / "scripts" / "build_public.cjs")])
    for cmd in checks:
        r = subprocess.run(cmd, cwd=str(ROOT), env=UTF8_ENV, capture_output=True, text=True, encoding="utf-8", errors="replace")
        if r.returncode != 0:
            log_line(f"[LOI QA] That bai tai {Path(cmd[-1]).name}: {(r.stderr or r.stdout).strip()[-520:]}")
            return False
    log_line("[5/7 QA] PASS 100% — Du dieu kien day CA GitHub & Apps Script!")
    return True


def restore_from_zip(bk_zip):
    with zipfile.ZipFile(bk_zip, "r") as zf:
        zf.extractall(ROOT)
    sync_backend_to_gs_can_edit()


def cmd_deploy(dry_run=False, overwrite_config=False):
    ensure_dirs()
    cfg = load_deploy_config()
    print("=" * 72)
    print("  2. CAP NHAT 1-CLICK S16 V3.1 - TU DONG DAY ALL GIT + VERCEL + GAS")
    print("=" * 72)
    zips = sorted(DROP_DIR.glob("*.zip"), key=lambda x: x.stat().st_mtime)
    ts_str = ts_now()
    mode_lbl = ", ".join(z.name for z in zips) if zips else "FULL-SYNC-CODE-HIEN-TAI"
    log_line(f"=== BAT DAU 1-CLICK UPDATE ALL ({mode_lbl}) ===")
    bk_path = create_backup()

    tot_w = tot_g = tot_s = tot_p = 0
    zip_names = []
    if zips:
        for zp in zips:
            zip_names.append(zp.name)
            w, g, s, p = extract_zip_safe(zp, overwrite_config=overwrite_config)
            tot_w += w; tot_g += g; tot_s += s; tot_p += p
        synced = sync_backend_to_gs_can_edit()
        log_line(f"[2-3/7 UNZIP] Web={tot_w}, GAS={tot_g} (sync {synced} GS_CAN_EDIT), bao ve config={tot_p}, bo qua={tot_s}.")
    else:
        synced = sync_backend_to_gs_can_edit()
        log_line(f"[2-3/7 FULL SYNC] DROP_ZIP_HERE trong -> Tu dong dong bo FULL ma hien tai (sync {synced} GS_CAN_EDIT).")

    if not run_build_and_qa():
        log_line("[TU DONG QUAY LUI] QA/Build that bai -> Khoi phuc lai tu backup an toan!")
        restore_from_zip(bk_path)
        subprocess.run([sys.executable, str(ROOT / "scripts" / "build_s16_html.py")], cwd=str(ROOT), env=UTF8_ENV, capture_output=True)
        log_line("[DUNG AN TOAN] Khong day gi len GitHub/GAS. Giu nguyen ZIP trong DROP_ZIP_HERE.")
        return 1

    if dry_run:
        log_line("[DRY-RUN PASS] Backup + Unzip/Sync + Build + QA 9 Cong PASS 100% (san sang day CA Git + GAS).")
        return 0

    # ALWAYS UPDATE BOTH GITHUB/VERCEL [staging] AND GOOGLE APPS SCRIPT (35 .gs + fixed deploy ID)!
    importlib.reload(deployer_remote)
    ok_git = deployer_remote.auto_push_github(ROOT, cfg, zip_names, ts_str, log_line)
    ok_gas = deployer_remote.auto_deploy_gas(ROOT, cfg, ts_str, log_line)

    if ok_git and ok_gas:
        for zp in zips:
            shutil.move(str(zp), str(ARCHIVE_DIR / f"{ts_str}_{zp.name}"))
            log_line(f"[LUU TRU] Da chuyen {zp.name} vao ARCHIVE_ZIPS/")
        deployer_remote.run_health_checks(ROOT, cfg, log_line)
        log_line("=== HOAN TAT 1-CLICK UPDATE ALL 100% (GIT + VERCEL + APPS SCRIPT) ===")
        return 0
    log_line(f"[CHUA HOAN TAT] GitHub={'OK' if ok_git else 'LOI'} | GAS={'OK' if ok_gas else 'LOI'} -> Giu ZIP de chay lai.")
    return 1


def cmd_restore():
    ensure_dirs()
    bks = sorted(BACKUP_DIR.glob("backup_*.zip"), key=lambda x: x.stat().st_mtime, reverse=True)
    print("=" * 72)
    print("  3. KHOI PHUC BACKUP S16 (ROLLBACK 15 GIAY)")
    print("=" * 72)
    if not bks:
        print("Chua co ban sao luu nao trong BACKUPS/.")
        return 1
    for i, b in enumerate(bks, 1):
        print(f"  [{i}] {b.name} ({b.stat().st_size // 1024} KB)")
    sel = input("\nNhap so thu tu ban muon khoi phuc (Enter de huy): ").strip()
    if not sel.isdigit() or not (1 <= int(sel) <= len(bks)):
        print("Da huy khoi phuc.")
        return 0
    chosen = bks[int(sel) - 1]
    restore_from_zip(chosen)
    if not run_build_and_qa():
        log_line("[CANH BAO] Khoi phuc xong nhung QA bao loi!")
        return 1
    log_line(f"[OK] Da khoi phuc + build + QA thanh cong tu {chosen.name}!")
    if input("Day ngay ban khoi phuc len CA GitHub [staging] & GAS? (Y/N): ").strip().upper() == "Y":
        cfg = load_deploy_config()
        ts_str = ts_now()
        auto_push_github(ROOT, cfg, [chosen.name], ts_str, log_line)
        auto_deploy_gas(ROOT, cfg, ts_str, log_line)
    return 0


if __name__ == "__main__":
    mode = (sys.argv[1].lower() if len(sys.argv) > 1 else "deploy").strip()
    if mode == "restore":
        sys.exit(cmd_restore())
    sys.exit(cmd_deploy(
        dry_run=("--dry-run" in sys.argv),
        overwrite_config=("--overwrite-config" in sys.argv),
    ))
