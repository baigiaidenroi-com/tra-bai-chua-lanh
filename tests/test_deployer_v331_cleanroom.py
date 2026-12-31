#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Comprehensive Test Suite for S16 v3.31 Clean-Room Mirror, Diff-Write, TS10 Smart-Merge & GAS Fingerprint."""
import json
import os
import sys
import tempfile
import time
import zipfile
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT / "scripts") not in sys.path:
    sys.path.insert(0, str(ROOT / "scripts"))

import deployer_cleanroom as cr
import deployer_remote as dr


def run_tests() -> int:
    passed = 0

    def check(name: str, cond: bool, detail: str = "") -> None:
        nonlocal passed
        assert cond, f"FAIL [{name}]: {detail}"
        passed += 1
        print(f"  [PASS] {name}")

    print("=== S16 v3.31 CLEAN-ROOM MIRROR, DIFF-WRITE & TS10 SMART-MERGE TEST ===")

    with tempfile.TemporaryDirectory() as tmp:
        rt = Path(tmp)
        # Seed simulated existing teacher workspace with old orphan code + user data!
        (rt / "backend").mkdir()
        (rt / "frontend").mkdir()
        (rt / "scripts").mkdir()
        (rt / "GS_CAN_EDIT").mkdir()
        (rt / "assets").mkdir()
        (rt / "ocr_studio" / ".venv" / "Scripts").mkdir(parents=True)
        (rt / "ocr_studio" / "benchmark_input").mkdir(parents=True)
        (rt / "RAW_OCR_TS10" / "01_CHO_XU_LY").mkdir(parents=True)
        (rt / "data" / "ts10").mkdir(parents=True)

        # Unchanged file (set old mtime to verify 0 rewrite!)
        unch = rt / "frontend" / "js_same.js"
        unch.write_text("var SAME = 1;\n", encoding="utf-8")
        old_mt = time.time() - 3600
        os.utime(unch, (old_mt, old_mt))

        # Old orphan files from a previous version
        (rt / "backend" / "99_DeadOld.gs").write_text("function old() {}", encoding="utf-8")
        (rt / "frontend" / "js_dead_old.js").write_text("var DEAD = 1;", encoding="utf-8")
        (rt / "GS_CAN_EDIT" / "99_DeadOld.gs").write_text("function old() {}", encoding="utf-8")
        (rt / "GS_CAN_EDIT" / "99_DeadOld.gs.txt").write_text("function old() {}", encoding="utf-8")

        # Sacred user data files (MUST survive Clean-Room pruning!)
        (rt / "assets" / "hero.webp").write_bytes(b"WEBP_USER")
        (rt / "ocr_studio" / ".venv" / "Scripts" / "python.exe").write_bytes(b"PY")
        (rt / "ocr_studio" / "keys_vault.json").write_text('{"keys":["SECRET"]}', encoding="utf-8")
        (rt / "ocr_studio" / "benchmark_input" / "de_thi_that.pdf").write_bytes(b"%PDF")
        (rt / "RAW_OCR_TS10" / "01_CHO_XU_LY" / "my_exam.json").write_text("{}", encoding="utf-8")
        (rt / "config_deploy.json").write_text('{"github_repo":"mine/repo"}', encoding="utf-8")

        # Teacher's local TS10 bank with 2 teacher-added questions + 1 seed
        (rt / "data" / "ts10" / "01_phonetics.json").write_text(json.dumps({
            "topic": "01",
            "items": [
                {"id": "SEED1", "q_hash": "h_seed1", "prompt": "Seed 1"},
                {"id": "T_OCR1", "q_hash": "h_ocr1", "prompt": "Teacher OCR 1"},
                {"id": "T_OCR2", "q_hash": "h_ocr2", "prompt": "Teacher OCR 2"},
            ]
        }), encoding="utf-8")

        # Build a synthetic FULL RELEASE ZIP (>=20 backend, >=20 frontend, >=5 scripts + DEPLOY_FILES + version.json)
        full_zp = rt / "S16_FULL_TEST.zip"
        with zipfile.ZipFile(full_zp, "w") as zf:
            zf.writestr("DEPLOY_FILES.json", "[]")
            zf.writestr("version.json", '{"clientVersion":"v3.31"}')
            zf.writestr("config_deploy.json", '{"github_repo":"overwrite_attempt"}')
            zf.writestr("frontend/js_same.js", "var SAME = 1;\n")
            for i in range(21):
                zf.writestr(f"backend/{i:02d}_Mod.gs", f"function m{i}() {{}}\n")
                zf.writestr(f"frontend/js_f{i:02d}.js", f"var F{i}=1;\n")
            for i in range(6):
                zf.writestr(f"scripts/sc_{i}.py", f"X={i}\n")
            zf.writestr("data/ts10/01_phonetics.json", json.dumps({
                "topic": "01",
                "items": [
                    {"id": "SEED1", "q_hash": "h_seed1", "prompt": "Seed 1"},
                    {"id": "SEED2", "q_hash": "h_seed2", "prompt": "Brand New Seed 2"},
                ]
            }))

        prot = {"config_deploy.json", "ocr_studio/keys_vault.json"}
        st = cr.extract_zip_smart(rt, full_zp, prot, overwrite_config=False)
        check("V331-01: Diff-Write skips identical js_same.js (mtime untouched, unchanged >= 1)",
              st["unchanged"] >= 1 and abs(unch.stat().st_mtime - old_mt) < 2.0, str(st))
        check("V331-02: Detects FULL release ZIP accurately", cr.is_full_release_zip(st["rels"]))

        pruned = cr.prune_orphan_code_files(rt, st["rels"], prot)
        cr.sync_backend_to_gs_can_edit(rt)
        check("V331-03: Clean-Room prunes obsolete backend/99_DeadOld.gs, frontend/js_dead_old.js & GS_CAN_EDIT orphans",
              not (rt / "backend" / "99_DeadOld.gs").exists()
              and not (rt / "frontend" / "js_dead_old.js").exists()
              and not (rt / "GS_CAN_EDIT" / "99_DeadOld.gs").exists()
              and not (rt / "GS_CAN_EDIT" / "99_DeadOld.gs.txt").exists()
              and "backend/99_DeadOld.gs" in pruned, str(pruned))

        check("V331-04: User Data Zone 100% untouched (assets, .venv, keys_vault, benchmark_input, RAW_OCR_TS10, config)",
              (rt / "assets" / "hero.webp").read_bytes() == b"WEBP_USER"
              and (rt / "ocr_studio" / ".venv" / "Scripts" / "python.exe").exists()
              and "SECRET" in (rt / "ocr_studio" / "keys_vault.json").read_text(encoding="utf-8")
              and (rt / "ocr_studio" / "benchmark_input" / "de_thi_that.pdf").exists()
              and (rt / "RAW_OCR_TS10" / "01_CHO_XU_LY" / "my_exam.json").exists()
              and "mine/repo" in (rt / "config_deploy.json").read_text(encoding="utf-8"))

        merged_ts = json.loads((rt / "data" / "ts10" / "01_phonetics.json").read_text(encoding="utf-8"))
        merged_ids = [it["id"] for it in merged_ts["items"]]
        check("V331-05: TS10 Smart-Merge preserves ALL teacher OCR questions AND adds new ZIP seed",
              st["ts10_merged"] == 1 and set(merged_ids) == {"SEED1", "T_OCR1", "T_OCR2", "SEED2"}, str(merged_ids))

        # Patch ZIP safety: 2-file patch ZIP is NOT treated as full release
        check("V331-06: Small patch ZIP returns is_full_release_zip=False (0 risk of pruning)",
              not cr.is_full_release_zip({"frontend/js_core.js", "version.json"}))

        # GAS SHA-256 fingerprint stability & sensitivity
        fp1 = dr.backend_gas_fingerprint(rt, "SCRIPT_A", "DEP_1")
        fp2 = dr.backend_gas_fingerprint(rt, "SCRIPT_A", "DEP_1")
        (rt / "backend" / "00_Mod.gs").write_text("function m0() { return 1; }\n", encoding="utf-8")
        fp3 = dr.backend_gas_fingerprint(rt, "SCRIPT_A", "DEP_1")
        check("V331-07: backend_gas_fingerprint is deterministic and detects 1-byte .gs change",
              fp1 == fp2 and fp1 != fp3)

    print(f"\nALL {passed}/{passed} S16 v3.31 CLEAN-ROOM & SPEED DEPLOYER TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
