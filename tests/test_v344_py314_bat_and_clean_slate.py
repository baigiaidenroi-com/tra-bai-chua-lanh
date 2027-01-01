#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.44: Python 3.14 Strict Regex Guard, Windows .BAT & Clean-Slate Auto-Purge on Upgrade."""
import ast
import re
import sys
import tempfile
import zipfile
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

ROOT = Path(__file__).resolve().parents[1]
for p in (ROOT, ROOT / "scripts", ROOT / "ocr_studio"):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))


def run_tests() -> int:
    passed = 0

    def check(name: str, cond: bool, detail: str = "") -> None:
        nonlocal passed
        assert cond, f"FAIL [{name}]: {detail}"
        passed += 1
        print(f"  [PASS] {name}")

    print("=== S16 v3.44 PYTHON 3.14 REGEX, .BAT ESCAPE & CLEAN-SLATE UPGRADE SUITE ===")

    # 1. STRICT Python 3.11-3.14 Regex Global Flag Guard across ALL .py files in repository!
    global_flag_rx = re.compile(r"\(\?[aiLmsux]+\)")
    bad_py_rx = []
    for base in (ROOT / "ocr_studio", ROOT / "scripts", ROOT / "tests"):
        if not base.is_dir():
            continue
        for pyf in sorted(base.rglob("*.py")):
            if ".venv" in pyf.parts or "__pycache__" in pyf.parts:
                continue
            src = pyf.read_text(encoding="utf-8", errors="replace")
            tree = ast.parse(src, filename=str(pyf))
            for node in ast.walk(tree):
                if isinstance(node, ast.Constant) and isinstance(node.value, str):
                    for m in global_flag_rx.finditer(node.value):
                        if m.start() != 0 and pyf.name != "test_v344_py314_bat_and_clean_slate.py":
                            bad_py_rx.append(f"{pyf.relative_to(ROOT).as_posix()}:L{getattr(node,'lineno',0)}:{m.group(0)}")
    check("V344-01: 100% Python files pass Python 3.14 strict regex global-flag audit (0 PatternError!)", not bad_py_rx, str(bad_py_rx))


    # 1B. STRICT Python 3.14 argparse help-string audit across ALL .py files (prevents ValueError: badly formed help string!)
    bad_arg_help = []
    for base in (ROOT / "ocr_studio", ROOT / "scripts", ROOT / "tests"):
        if not base.is_dir():
            continue
        for pyf in sorted(base.rglob("*.py")):
            if ".venv" in pyf.parts or "__pycache__" in pyf.parts:
                continue
            tree = ast.parse(pyf.read_text(encoding="utf-8", errors="replace"), filename=str(pyf))
            for node in ast.walk(tree):
                if isinstance(node, ast.Call):
                    fn = node.func.attr if isinstance(node.func, ast.Attribute) else (node.func.id if isinstance(node.func, ast.Name) else "")
                    if fn == "add_argument":
                        for kw in node.keywords:
                            if kw.arg == "help" and isinstance(kw.value, ast.Constant) and isinstance(kw.value.value, str):
                                try:
                                    _ = kw.value.value % {"prog": "p", "default": "d", "dest": "x", "type": "str", "choices": "a"}
                                except Exception as e:
                                    bad_arg_help.append(f"{pyf.relative_to(ROOT).as_posix()}:L{kw.value.lineno}: {e}")
    check("V344-01B: 100% Python argparse add_argument(help=...) pass Python 3.14 strict % formatting", not bad_arg_help, str(bad_arg_help))

    # 2. STRICT Windows .BAT unescaped `&` inside echo lines across ALL .bat files!
    bad_bats = []
    for bf in list(ROOT.glob("*.bat")) + list((ROOT / "ocr_studio").glob("*.bat")):
        lines = bf.read_bytes().decode("utf-8", errors="replace").splitlines()
        for idx, ln in enumerate(lines, 1):
            s = ln.strip()
            if s.lower().startswith(("echo ", "echo.")):
                in_q = False
                for ci, ch in enumerate(s):
                    if ch == '"':
                        in_q = not in_q
                    elif ch == "&" and not in_q and (ci == 0 or s[ci - 1] != "^"):
                        bad_bats.append(f"{bf.relative_to(ROOT).as_posix()}:L{idx}")
                        break
    check("V344-02: 100% Windows .bat files escape ^& inside echo statements cleanly", not bad_bats, str(bad_bats))

    # 3. Verify Q_CUE_ANY_RX works with re.IGNORECASE | re.MULTILINE on multiline exam chunks
    from ocr_studio.modules.stage4_quality_guard import chunk_has_question_candidates
    check("V344-03: stage4_quality_guard Q_CUE_ANY_RX matches multiline numbered items & rejects pure theory",
          chunk_has_question_candidates("Intro text\n1/ The government is trying to persuade people.") is True
          and chunk_has_question_candidates("Lý thuyết ngữ pháp: Chủ ngữ cộng động từ.") is False)

    # 4. Verify pick_latest_release_zips & purge_stale_version_artifacts clean ALL old leftovers while protecting user data!
    import deployer_cleanroom as dc
    with tempfile.TemporaryDirectory() as tmp:
        r = Path(tmp)
        drop = r / "_00_DROP_ZIP_HERE"; arch = r / "ARCHIVE_ZIPS"
        drop.mkdir(); arch.mkdir()
        z_old = drop / "S16_FULL_CODE_v3.42.zip"
        z_new = drop / "S16_FULL_CODE_v3.44.zip"
        z_old.write_bytes(b"old"); z_new.write_bytes(b"new")
        kept, moved = dc.pick_latest_release_zips([z_old, z_new], arch)
        check("V344-04: pick_latest_release_zips keeps ONLY newest v3.44 & auto-archives old v3.42",
              [z.name for z in kept] == ["S16_FULL_CODE_v3.44.zip"] and moved == ["S16_FULL_CODE_v3.42.zip"]
              and (arch / "superseded_S16_FULL_CODE_v3.42.zip").is_file(), f"kept={kept}, moved={moved}")

        # Populate stale leftovers + protected user data
        (r / "ocr_studio/output/checkpoints").mkdir(parents=True)
        (r / "ocr_studio/output/checkpoints/old.extract.jsonl").write_text("old", encoding="utf-8")
        (r / "ocr_studio/output/de_on_thi_tiet_kiem_muc.docx").write_bytes(b"old")
        (r / "ocr_studio/benchmark_input").mkdir(parents=True)
        (r / "ocr_studio/benchmark_input/my_exam.pdf").write_bytes(b"%PDF")
        (r / "ocr_studio/keys_vault.json").write_text('{"keys":[1]}', encoding="utf-8")
        (r / "RAW_OCR_TS10/01_CHO_XU_LY").mkdir(parents=True)
        (r / "RAW_OCR_TS10/01_CHO_XU_LY/ocr_ready_old.json").write_text("{}", encoding="utf-8")
        (r / "RAW_OCR_TS10/01_CHO_XU_LY/_HUONG_DAN.txt").write_text("keep", encoding="utf-8")
        (r / "RAW_OCR_TS10/03_LOI_CAN_XEM").mkdir(parents=True)
        (r / "RAW_OCR_TS10/03_LOI_CAN_XEM/bad.ERR.txt").write_text("err", encoding="utf-8")
        (r / "_LOGS_HE_THONG").mkdir(parents=True)
        (r / "_LOGS_HE_THONG/OCR_ERROR_DIAG_old.txt").write_text("err", encoding="utf-8")
        (r / "_LOGS_HE_THONG/LATEST_DEPLOY_LOG.txt").write_text("keep_deploy", encoding="utf-8")
        (r / "assets").mkdir(parents=True); (r / "assets/mai.webp").write_bytes(b"img")
        (r / "BACKUPS").mkdir(parents=True); (r / "BACKUPS/backup_1.zip").write_bytes(b"bk")
        (r / "S16_FULL_CODE_v3.38.zip").write_bytes(b"stray")

        purged = dc.purge_stale_version_artifacts(r)
        check("V344-05: purge_stale_version_artifacts wipes ALL old OCR outputs/checkpoints/logs/stray ZIPs",
              not (r / "ocr_studio/output/de_on_thi_tiet_kiem_muc.docx").exists()
              and not (r / "ocr_studio/output/checkpoints").exists()
              and not (r / "RAW_OCR_TS10/01_CHO_XU_LY/ocr_ready_old.json").exists()
              and not (r / "RAW_OCR_TS10/03_LOI_CAN_XEM/bad.ERR.txt").exists()
              and not (r / "_LOGS_HE_THONG/OCR_ERROR_DIAG_old.txt").exists()
              and not (r / "S16_FULL_CODE_v3.38.zip").exists()
              and len(purged) >= 6, str(purged))

        check("V344-06: Strictly PROTECTS keys_vault.json, benchmark_input/, assets/, BACKUPS/, _HUONG_DAN & LATEST_DEPLOY_LOG",
              (r / "ocr_studio/keys_vault.json").is_file()
              and (r / "ocr_studio/benchmark_input/my_exam.pdf").is_file()
              and (r / "assets/mai.webp").is_file()
              and (r / "BACKUPS/backup_1.zip").is_file()
              and (r / "RAW_OCR_TS10/01_CHO_XU_LY/_HUONG_DAN.txt").is_file()
              and (r / "_LOGS_HE_THONG/LATEST_DEPLOY_LOG.txt").is_file())

    print(f"\nALL {passed}/{passed} S16 v3.44 PY3.14, .BAT & CLEAN-SLATE UPGRADE TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
