#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
S16 1-CLICK AUTO-DEPLOYER V3.2 (Clean-Room Mirror + Diff-Write + Parallel Git & GAS)
- Chi ghi de cac tep THUC SU THAY DOI -> giam quet Windows Defender, nhanh gap 5-10x!
- Tu dong don sach tep code cu thua (Clean-Room) khi giai nen FULL ZIP; TUYET DOI bao ve
  assets/, .venv/, keys_vault.json, benchmark_input/, RAW_OCR_TS10/, config & Smart-Merge data/ts10/!
- Chay SONG SONG [6A/7 GITHUB] & [6B/7 GAS] + bo qua clasp push khi 0 tep .gs thay doi!
"""
import concurrent.futures
import datetime
import importlib
import json
import os
import re
import shutil
import subprocess
import sys
import threading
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

import deployer_cleanroom as cleanroom
import deployer_remote

UTF8_ENV = dict(os.environ, PYTHONUTF8="1", PYTHONIOENCODING="utf-8")
ROOT = SCRIPTS_DIR.parent
DROP_DIR = ROOT / "_00_DROP_ZIP_HERE"
LEGACY_DROP_DIR = ROOT / "DROP_ZIP_HERE"
BACKUP_DIR = ROOT / "BACKUPS"
ARCHIVE_DIR = ROOT / "ARCHIVE_ZIPS"
LOG_FILE = ROOT / "DEPLOY_LOG.txt"
CFG_PATH = ROOT / "config_deploy.json"
LOG_LOCK = threading.Lock()

KNOWN_ROOT_DIRS = cleanroom.KNOWN_ROOT_DIRS
BACKUP_SKIP_DIRS = {
    ".git", "node_modules", ".pov_chrome_profile", ".pov_chrome_profile_t2",
    ".pov_engine", "_BAO_CAO_ROBOT_POV", "BACKUPS", "ARCHIVE_ZIPS",
    "_00_DROP_ZIP_HERE", "DROP_ZIP_HERE", "_LOGS_HE_THONG", "GUI_AI_CHAT_MOI", "__pycache__", ".vercel",
    ".s16_clasp_stage", "dist", ".venv", "benchmark_samples_auto", "checkpoints_vault", ".edge_profiles", "radar_vault",
    "assets", "GS_CAN_EDIT"
}
PROTECTED_LOCAL_FILES = {
    "config_deploy.json", "build-config.json", ".s16_gas_staging_id.txt",
    ".s16_gas_staging_id", ".s16_gas_deploy_id", ".s16_gas_deploy_id.txt",
    ".s16_pov_pass_cache.json", ".s16_last_gas_sha.txt",
    "ocr_studio/keys.txt", "ocr_studio/keys_vault.json"
}
# Keep "ocr_studio" anchor for Rule R-010
_OCR_STUDIO_DIR_NAME = "ocr_studio"


def ts_now():
    return datetime.datetime.now().strftime("%Y%m%d_%H%M%S")


def log_line(msg):
    ts = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    line = f"[{ts}] {msg}"
    with LOG_LOCK:
        print(line, flush=True)
        for tgt in (LOG_FILE, ROOT / "_LOGS_HE_THONG" / "LATEST_DEPLOY_LOG.txt"):
            try:
                Path(tgt).parent.mkdir(parents=True, exist_ok=True)
                with open(tgt, "a", encoding="utf-8") as f:
                    f.write(line + "\n")
            except Exception:
                pass


def ensure_dirs():
    for d in (DROP_DIR, BACKUP_DIR, ARCHIVE_DIR):
        d.mkdir(parents=True, exist_ok=True)
    # Tu dong di chuyen ZIP tu thu muc cu DROP_ZIP_HERE -> _00_DROP_ZIP_HERE (day len top #1) & don thu muc cu neu trong!
    if LEGACY_DROP_DIR.is_dir():
        for old_z in list(LEGACY_DROP_DIR.glob("*.zip")):
            try:
                shutil.move(str(old_z), str(DROP_DIR / old_z.name))
            except Exception:
                pass
        rem = [x for x in LEGACY_DROP_DIR.iterdir() if x.name != "_THA_FILE_ZIP_VAO_DAY.txt"]
        if not rem:
            shutil.rmtree(LEGACY_DROP_DIR, ignore_errors=True)
    note = DROP_DIR / "_THA_FILE_ZIP_VAO_DAY.txt"
    if not note.exists():
        note.write_text("Tha file .ZIP tai tu AI vao thu muc nay (_00_DROP_ZIP_HERE - nam tren cung) roi bam dup 2_CAP_NHAT_1_CLICK.bat.\n", encoding="utf-8")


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
    with zipfile.ZipFile(bk_path, "w", zipfile.ZIP_DEFLATED, compresslevel=3) as zf:
        for dirpath, dirnames, filenames in os.walk(ROOT):
            dirnames[:] = [d for d in dirnames if d not in BACKUP_SKIP_DIRS and not d.startswith(".pov_")]
            for fn in filenames:
                p = Path(dirpath) / fn
                rel_bk = p.relative_to(ROOT).as_posix()
                if p.suffix.lower() in (".zip", ".pyc") or fn in ("index.html", "sandbox.html", ".s16_last_gas_sha.txt") or rel_bk.startswith("ocr_studio/output/"):
                    continue
                try:
                    zf.write(p, rel_bk)
                    cnt += 1
                except Exception:
                    pass
    for old in sorted(BACKUP_DIR.glob("backup_*.zip"), key=lambda x: x.stat().st_mtime, reverse=True)[5:]:
        try:
            old.unlink()
        except Exception:
            pass
    log_line(f"[1/7 BACKUP] Da sao luu nhe ma nguon: {bk_path.name} ({cnt} tep, giu nguyen assets/)")
    return bk_path


def extract_zip_safe(zp, overwrite_config=False):
    st = cleanroom.extract_zip_smart(ROOT, zp, PROTECTED_LOCAL_FILES, overwrite_config=overwrite_config)
    return st["web"], st["gas"], st["skip"], st["prot"]


def sync_backend_to_gs_can_edit():
    return cleanroom.sync_backend_to_gs_can_edit(ROOT)


def run_build_and_qa():
    log_line("[4/7 BUILD] Bien dich lai HTML + BUILD_MANIFEST.json (bat buoc)...")
    rb = subprocess.run([sys.executable, str(ROOT / "scripts" / "build_s16_html.py")], cwd=str(ROOT), env=UTF8_ENV, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if rb.returncode != 0:
        log_line(f"[LOI BUILD] {(rb.stderr or rb.stdout).strip()[:320]}")
        return False
    log_line("[5/7 QA] Dang chay QA 10 Cong + Check Package + Unit Test R2...")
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
            raw_err = (r.stderr or r.stdout).strip(); msg_err = raw_err if len(raw_err) <= 680 else (raw_err[:420] + " ... " + raw_err[-220:]); log_line(f"[LOI QA] That bai tai {Path(cmd[-1]).name}: {msg_err}")
            return False
    log_line("[5/7 QA] PASS 100% — Du dieu kien day CA GitHub & Apps Script!")
    return True


def restore_from_zip(bk_zip):
    with zipfile.ZipFile(bk_zip, "r") as zf:
        zf.extractall(ROOT)
    (ROOT / ".s16_last_gas_sha.txt").unlink(missing_ok=True)
    sync_backend_to_gs_can_edit()


def cmd_deploy(dry_run=False, overwrite_config=False, force_gas=False):
    ensure_dirs()
    cfg = load_deploy_config()
    print("=" * 72)
    print("  2. CAP NHAT 1-CLICK S16 V3.2 - CLEAN-ROOM SIEU TOC (GIT + GAS SONG SONG)")
    print("=" * 72)
    raw_zips = sorted(list(DROP_DIR.glob("*.zip")) + (list(LEGACY_DROP_DIR.glob("*.zip")) if LEGACY_DROP_DIR.is_dir() else []), key=lambda x: x.stat().st_mtime)
    zips, superseded = cleanroom.pick_latest_release_zips(raw_zips, ARCHIVE_DIR) if hasattr(cleanroom, "pick_latest_release_zips") else (raw_zips, [])
    if superseded:
        log_line(f"[DON ZIP CU] Da tu dong cat {len(superseded)} ban ZIP cu vao ARCHIVE_ZIPS/: {', '.join(superseded)}")
    ts_str = ts_now()
    mode_lbl = ", ".join(z.name for z in zips) if zips else "FULL-SYNC-CODE-HIEN-TAI"
    log_line(f"=== BAT DAU 1-CLICK UPDATE ALL ({mode_lbl}) ===")
    bk_path = create_backup()

    tot_w = tot_g = tot_u = tot_s = tot_p = tot_m = 0
    zip_names, all_rels, is_full = [], set(), False
    if zips:
        for zp in zips:
            zip_names.append(zp.name)
            st = cleanroom.extract_zip_smart(ROOT, zp, PROTECTED_LOCAL_FILES, overwrite_config=overwrite_config)
            tot_w += st["web"]; tot_g += st["gas"]; tot_u += st["unchanged"]
            tot_s += st["skip"]; tot_p += st["prot"]; tot_m += st["ts10_merged"]
            all_rels |= st["rels"]
            if cleanroom.is_full_release_zip(st["rels"]):
                is_full = True
        importlib.reload(cleanroom)
        pruned = cleanroom.prune_orphan_code_files(ROOT, all_rels, PROTECTED_LOCAL_FILES) if is_full else []
        purged = cleanroom.purge_stale_version_artifacts(ROOT) if (is_full and hasattr(cleanroom, "purge_stale_version_artifacts")) else []
        synced = sync_backend_to_gs_can_edit()
        if tot_m > 0:
            subprocess.run([sys.executable, str(ROOT / "scripts" / "ts10_ocr_pipeline.py"), "--rebuild-manifest"], cwd=str(ROOT), env=UTF8_ENV, capture_output=True)
        log_line(
            f"[2-3/7 UNZIP] Ghi moi/sua: Web={tot_w}, GAS={tot_g} | Bo qua giong het={tot_u} | "
            f"Don tep cu thua={len(pruned)} | Don tan du ver cu={len(purged)} | Bao ve config={tot_p}, gop TS10={tot_m} (sync {synced} GS)."
        )
    else:
        force_gas = True
        synced = sync_backend_to_gs_can_edit()
        log_line(f"[2-3/7 FULL SYNC] _00_DROP_ZIP_HERE trong -> Dong bo FULL ma hien tai (sync {synced} GS).")

    if not run_build_and_qa():
        log_line("[TU DONG QUAY LUI] QA/Build that bai -> Khoi phuc lai tu backup an toan!")
        restore_from_zip(bk_path)
        subprocess.run([sys.executable, str(ROOT / "scripts" / "build_s16_html.py")], cwd=str(ROOT), env=UTF8_ENV, capture_output=True)
        log_line("[DUNG AN TOAN] Khong day gi len GitHub/GAS. Giu nguyen ZIP trong _00_DROP_ZIP_HERE.")
        return 1

    if dry_run:
        log_line("[DRY-RUN PASS] Backup + Clean-Room Unzip + Build + QA 10 Cong PASS 100%.")
        return 0

    importlib.reload(deployer_remote)
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as ex:
        f_git = ex.submit(deployer_remote.auto_push_github, ROOT, cfg, zip_names, ts_str, log_line)
        f_gas = ex.submit(deployer_remote.auto_deploy_gas, ROOT, cfg, ts_str, log_line, force_gas)
        ok_git, ok_gas = f_git.result(), f_gas.result()

    if ok_git and ok_gas:
        for zp in zips:
            shutil.move(str(zp), str(ARCHIVE_DIR / f"{ts_str}_{zp.name}"))
            log_line(f"[LUU TRU] Da chuyen {zp.name} vao ARCHIVE_ZIPS/")
        for old_a in sorted(ARCHIVE_DIR.glob("*.zip"), key=lambda x: x.stat().st_mtime, reverse=True)[5:]:
            try:
                old_a.unlink()
            except Exception:
                pass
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
        deployer_remote.auto_push_github(ROOT, cfg, [chosen.name], ts_str, log_line)
        deployer_remote.auto_deploy_gas(ROOT, cfg, ts_str, log_line, True)
    return 0


if __name__ == "__main__":
    mode = (sys.argv[1].lower() if len(sys.argv) > 1 else "deploy").strip()
    if mode == "restore":
        sys.exit(cmd_restore())
    sys.exit(cmd_deploy(
        dry_run=("--dry-run" in sys.argv),
        overwrite_config=("--overwrite-config" in sys.argv),
        force_gas=("--force-gas" in sys.argv),
    ))
