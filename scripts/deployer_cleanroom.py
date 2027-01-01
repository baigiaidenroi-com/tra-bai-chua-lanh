#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Clean-Room Atomic Mirror, Diff-Write (Defender-friendly) & TS10 Smart-Merge for S16 Auto-Deployer."""
import json
import os
import re
import shutil
import zipfile
from pathlib import Path

KNOWN_ROOT_DIRS = {
    "backend", "frontend", "scripts", "tests", "audit", "docs",
    "assets", "data", "GS_CAN_EDIT", "RAW_OCR_TS10", "ocr_studio"
}
# Strictly mirrored code zones when applying a FULL release ZIP (NEVER touches user data!)
MANAGED_CODE_DIRS = ("backend", "frontend", "scripts", "tests", "docs", "audit", "ocr_studio/modules")
MANAGED_OCR_ROOT_NAMES = {"requirements.txt", "HUONG_DAN_CHAY.txt", "keys.example.txt"}
TS10_TOPIC_RX = re.compile(r"^data/ts10/0[1-9]_[^/]+\.json$")


def write_bytes_if_changed(dest: Path, raw: bytes) -> bool:
    """Write ONLY when content differs -> skips Windows Defender scans on unchanged files (5-10x faster!)."""
    if dest.is_file():
        try:
            if dest.stat().st_size == len(raw) and dest.read_bytes() == raw:
                return False
        except Exception:
            pass
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(raw)
    return True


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


def is_full_release_zip(rel_set) -> bool:
    """True ONLY when ZIP is a complete S16 release (prevents accidental pruning on small patch ZIPs)."""
    be_n = sum(1 for r in rel_set if r.startswith("backend/") and r.endswith(".gs"))
    fe_n = sum(1 for r in rel_set if r.startswith("frontend/"))
    sc_n = sum(1 for r in rel_set if r.startswith("scripts/"))
    return ("DEPLOY_FILES.json" in rel_set and "version.json" in rel_set and be_n >= 20 and fe_n >= 20 and sc_n >= 5)


def smart_merge_ts10_topic(dest: Path, new_raw: bytes):
    """Preserve 100% of teacher's locally OCR'd TS10 questions while merging any new ZIP seed items."""
    try:
        loc_obj = json.loads(dest.read_text(encoding="utf-8-sig"))
        zip_obj = json.loads(new_raw.decode("utf-8-sig"))
        loc_items = loc_obj.get("items") if isinstance(loc_obj, dict) else None
        zip_items = zip_obj.get("items") if isinstance(zip_obj, dict) else None
        if not isinstance(loc_items, list) or not isinstance(zip_items, list):
            return new_raw, False
        zip_keys = {str(it.get("q_hash") or it.get("id") or "") for it in zip_items if isinstance(it, dict)}
        has_local_extra = any(
            str(it.get("q_hash") or it.get("id") or "") not in zip_keys
            for it in loc_items if isinstance(it, dict)
        )
        if not has_local_extra:
            return new_raw, False
        seen = set()
        merged = []
        for it in loc_items + zip_items:
            if not isinstance(it, dict):
                continue
            k = str(it.get("q_hash") or f"{it.get('id', '')}|{it.get('prompt', '')}")
            if k not in seen:
                seen.add(k)
                merged.append(it)
        out_obj = dict(zip_obj)
        out_obj["items"] = merged
        return (json.dumps(out_obj, ensure_ascii=False, indent=2) + "\n").encode("utf-8"), True
    except Exception:
        return new_raw, False


def extract_zip_smart(root: Path, zp: Path, protected_files: set, overwrite_config: bool = False) -> dict:
    root_res = root.resolve()
    st = {"web": 0, "gas": 0, "unchanged": 0, "skip": 0, "prot": 0, "ts10_merged": 0, "rels": set()}
    with zipfile.ZipFile(zp, "r") as zf:
        prefix = detect_strip_prefix(zf.namelist())
        for info in zf.infolist():
            if info.is_dir():
                continue
            raw_name = info.filename.replace("\\", "/").lstrip("/")
            if not raw_name or raw_name.startswith("__MACOSX/") or raw_name.endswith(".DS_Store"):
                st["skip"] += 1
                continue
            rel = raw_name[len(prefix):] if (prefix and raw_name.startswith(prefix)) else raw_name
            if not rel or ".." in Path(rel).parts:
                st["skip"] += 1
                continue
            dest = (root / rel).resolve()
            try:
                dest.relative_to(root_res)
            except ValueError:
                st["skip"] += 1
                continue
            st["rels"].add(rel)
            if rel in protected_files and dest.exists() and not overwrite_config:
                st["prot"] += 1
                continue
            data = zf.read(info.filename)
            if TS10_TOPIC_RX.match(rel) and dest.is_file() and not overwrite_config:
                data, did_merge = smart_merge_ts10_topic(dest, data)
                if did_merge:
                    st["ts10_merged"] += 1
            if not write_bytes_if_changed(dest, data):
                st["unchanged"] += 1
                continue
            if rel.startswith(("backend/", "GS_CAN_EDIT/")) or dest.suffix.lower() == ".gs":
                st["gas"] += 1
            else:
                st["web"] += 1
    return st


def prune_orphan_code_files(root: Path, expected_rels: set, protected_files: set) -> list:
    """Delete obsolete old-version files inside MANAGED_CODE_DIRS ONLY; 100% safe for user data."""
    removed = []
    for drel in MANAGED_CODE_DIRS:
        base = root / drel
        if not base.is_dir():
            continue
        for p in sorted(base.rglob("*"), reverse=True):
            if p.is_dir():
                if p.name != "__pycache__":
                    try:
                        if not any(p.iterdir()):
                            p.rmdir()
                    except Exception:
                        pass
                continue
            if "__pycache__" in p.parts or p.suffix.lower() == ".pyc":
                continue
            rel = p.relative_to(root).as_posix()
            if rel in protected_files or rel in expected_rels:
                continue
            try:
                p.unlink()
                removed.append(rel)
            except Exception:
                pass
    ocr_root = root / "ocr_studio"
    if ocr_root.is_dir():
        for p in ocr_root.iterdir():
            if not p.is_file():
                continue
            rel = p.relative_to(root).as_posix()
            if rel in protected_files or rel in expected_rels:
                continue
            if p.suffix.lower() in (".py", ".bat") or p.name in MANAGED_OCR_ROOT_NAMES:
                try:
                    p.unlink()
                    removed.append(rel)
                except Exception:
                    pass
    # Prune stray obsolete root-level code/bat/guide files (NEVER touches config/user data!)
    for p in root.iterdir():
        if not p.is_file():
            continue
        rel = p.name
        if rel in protected_files or rel in expected_rels or rel in ("index.html", "sandbox.html", "DEPLOY_LOG.txt"):
            continue
        if p.suffix.lower() in (".bat", ".cjs") or re.match(r"^(?:HUONG_DAN_V\d|SHA256_TEP)", rel, re.I):
            try:
                p.unlink()
                removed.append(rel)
            except Exception:
                pass
    # Clean all __pycache__ clutter outside .venv & node_modules
    skip_pc = {".venv", "node_modules", ".git"}
    for dp, dns, _ in os.walk(root):
        dns[:] = [d for d in dns if d not in skip_pc]
        if "__pycache__" in dns:
            pc = Path(dp) / "__pycache__"
            try:
                shutil.rmtree(pc, ignore_errors=True)
                removed.append(pc.relative_to(root).as_posix() + "/")
            except Exception:
                pass
            dns.remove("__pycache__")
    return removed


def sync_backend_to_gs_can_edit(root: Path) -> int:
    be_dir, gs_dir = root / "backend", root / "GS_CAN_EDIT"
    if not be_dir.is_dir():
        return 0
    gs_dir.mkdir(parents=True, exist_ok=True)
    valid_names = set()
    synced = 0
    for gs in sorted(be_dir.glob("*.gs")):
        data = gs.read_bytes()
        valid_names.add(gs.name)
        valid_names.add(gs.name + ".txt")
        write_bytes_if_changed(gs_dir / gs.name, data)
        write_bytes_if_changed(gs_dir / (gs.name + ".txt"), data)
        synced += 1
    for old in list(gs_dir.iterdir()):
        if old.is_file() and old.name not in valid_names:
            try:
                old.unlink()
            except Exception:
                pass
    return synced


_VER_ZIP_RX = re.compile(r"v(\d+)\.(\d+)(?:\.(\d+))?", re.IGNORECASE)


def _zip_version_key(zp: Path) -> tuple[int, int, int, float]:
    m = _VER_ZIP_RX.search(zp.name)
    ver = (int(m.group(1)), int(m.group(2)), int(m.group(3) or 0)) if m else (0, 0, 0)
    try:
        mt = float(zp.stat().st_mtime)
    except Exception:
        mt = 0.0
    return (ver[0], ver[1], ver[2], mt)


def pick_latest_release_zips(zips: list[Path], archive_dir: Path) -> tuple[list[Path], list[str]]:
    """When multiple S16_FULL_CODE_v*.zip sit in _00_DROP_ZIP_HERE, keep ONLY the newest version & archive older ones."""
    if len(zips) <= 1:
        return list(zips), []
    full_zips = [z for z in zips if "S16_FULL_CODE" in z.name.upper()]
    other_zips = [z for z in zips if z not in full_zips]
    if len(full_zips) <= 1:
        return list(zips), []
    full_zips.sort(key=_zip_version_key)
    newest = full_zips[-1]
    older = full_zips[:-1]
    archived: list[str] = []
    archive_dir.mkdir(parents=True, exist_ok=True)
    for oz in older:
        try:
            dest = archive_dir / f"superseded_{oz.name}"
            if dest.exists():
                dest.unlink()
            shutil.move(str(oz), str(dest))
            archived.append(oz.name)
        except Exception:
            pass
    return [newest] + other_zips, archived


def purge_stale_version_artifacts(root: Path) -> list[str]:
    """Wipe stale outputs, old OCR checkpoints, old error logs & temp caches from previous versions.
    STRICTLY PROTECTS: keys_vault.json, keys.txt, benchmark_input/, assets/, .venv/, .pov_engine/, config, BACKUPS/, data/ts10/."""
    purged: list[str] = []

    def _clear_dir_contents(d: Path, keep_names: set[str] | None = None, keep_prefix: str = "") -> None:
        if not d.is_dir():
            return
        keep_n = keep_names or set()
        for child in list(d.iterdir()):
            if child.name in keep_n or (keep_prefix and child.name.startswith(keep_prefix)):
                continue
            try:
                if child.is_dir():
                    shutil.rmtree(child, ignore_errors=True)
                    purged.append(child.relative_to(root).as_posix() + "/")
                else:
                    child.unlink()
                    purged.append(child.relative_to(root).as_posix())
            except Exception:
                pass

    # 1. Salvage valid legacy checkpoints from output/checkpoints/ -> protected checkpoints_vault/, then wipe stale output/
    ocr_out = root / "ocr_studio" / "output"
    leg_cp = ocr_out / "checkpoints"
    vault_cp = root / "ocr_studio" / "checkpoints_vault"
    if leg_cp.is_dir():
        for cf in list(leg_cp.iterdir()):
            if cf.is_file() and cf.name.endswith((".jsonl", ".verified.json")):
                try:
                    raw_t = cf.read_text(encoding="utf-8", errors="replace").strip()
                    if raw_t and any(isinstance(json.loads(ln), dict) for ln in raw_t.splitlines()[:5] if ln.strip()):
                        vault_cp.mkdir(parents=True, exist_ok=True)
                        if not (vault_cp / cf.name).exists():
                            (vault_cp / cf.name).write_bytes(cf.read_bytes())
                except Exception:
                    pass
    _clear_dir_contents(ocr_out)
    ocr_out.mkdir(parents=True, exist_ok=True)

    # 2. Wipe synthetic benchmark cache
    bench_auto = root / "ocr_studio" / "benchmark_samples_auto"
    if bench_auto.is_dir():
        shutil.rmtree(bench_auto, ignore_errors=True)
        purged.append("ocr_studio/benchmark_samples_auto/")

    # 3. Clean stale OCR bridge artifacts (keep _* guides & user's manually dropped non-auto files in 01_CHO_XU_LY)
    raw_in = root / "RAW_OCR_TS10" / "01_CHO_XU_LY"
    if raw_in.is_dir():
        for f in list(raw_in.glob("ocr_ready_*.json")):
            try:
                f.unlink(); purged.append(f.relative_to(root).as_posix())
            except Exception:
                pass
    _clear_dir_contents(root / "RAW_OCR_TS10" / "02_DA_NHAP_APP", keep_prefix="_")
    _clear_dir_contents(root / "RAW_OCR_TS10" / "03_LOI_CAN_XEM", keep_prefix="_")

    # 4. Clean stale OCR logs/error pointers from previous versions (preserve LATEST_DEPLOY_LOG.txt)
    _clear_dir_contents(root / "_LOGS_HE_THONG", keep_names={"LATEST_DEPLOY_LOG.txt"})

    # 5. Clean stale POV pass cache & prune old test report folders (keep newest 1)
    pov_cache = root / ".s16_pov_pass_cache.json"
    if pov_cache.is_file():
        try:
            pov_cache.unlink(); purged.append(".s16_pov_pass_cache.json")
        except Exception:
            pass
    pov_root = root / "_BAO_CAO_ROBOT_POV"
    if pov_root.is_dir():
        run_dirs = sorted(
            [p for p in pov_root.iterdir() if p.is_dir() and (p.name.startswith("AUTO_SILENT_") or p.name.startswith("POV_"))],
            key=lambda x: x.stat().st_mtime,
            reverse=True,
        )
        for old_d in run_dirs[1:]:
            shutil.rmtree(old_d, ignore_errors=True)
            purged.append(old_d.relative_to(root).as_posix() + "/")

    # 6. Remove stray S16_FULL_CODE_v*.zip in project root & legacy empty DROP_ZIP_HERE
    for stray_z in list(root.glob("S16_FULL_CODE_v*.zip")):
        try:
            stray_z.unlink(); purged.append(stray_z.name)
        except Exception:
            pass
    leg_drop = root / "DROP_ZIP_HERE"
    if leg_drop.is_dir() and not any(leg_drop.iterdir()):
        try:
            leg_drop.rmdir(); purged.append("DROP_ZIP_HERE/")
        except Exception:
            pass

    return purged
