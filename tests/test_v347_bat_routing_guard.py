#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.47: Permanent Windows .BAT Control-Flow Safety Guard & --inspect-checkpoints."""
import re
import sys
import tempfile
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

ROOT = Path(__file__).resolve().parents[1]
for p in (ROOT, ROOT / "ocr_studio"):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))


def run_tests() -> int:
    passed = 0

    def check(name: str, cond: bool, detail: str = "") -> None:
        nonlocal passed
        assert cond, f"FAIL [{name}]: {detail}"
        passed += 1
        print(f"  [PASS] {name}")

    print("=== S16 v3.47 WINDOWS .BAT CONTROL-FLOW GUARD & CHECKPOINT INSPECTOR SUITE ===")

    # 1. Audit EVERY .bat file in project for duplicate labels & broken goto targets!
    dup_errs, broken_gotos = [], []
    for bf in list(ROOT.glob("*.bat")) + list((ROOT / "ocr_studio").glob("*.bat")):
        lines = bf.read_bytes().decode("utf-8", errors="replace").splitlines()
        labels: dict[str, int] = {}
        gotos: list[tuple[int, str]] = []
        for idx, ln in enumerate(lines, 1):
            s = ln.strip()
            if re.match(r"^:[A-Za-z0-9_]+$", s):
                lbl = s[1:].upper()
                if lbl in labels:
                    dup_errs.append(f"{bf.name}: duplicate :{lbl} at L{labels[lbl]} & L{idx}")
                labels[lbl] = idx
            for gm in re.finditer(r"\bgoto\s+:?([A-Za-z0-9_]+)\b", s, re.IGNORECASE):
                tgt = gm.group(1).upper()
                if tgt != "EOF":
                    gotos.append((idx, tgt))
        for ln_no, tgt in gotos:
            if tgt not in labels:
                broken_gotos.append(f"{bf.name}:L{ln_no} -> :{tgt}")
    check("V347-01: ZERO duplicate :LABELS and ZERO broken goto targets across ALL .bat files",
          not dup_errs and not broken_gotos, f"dups={dup_errs}, broken={broken_gotos}")

    # 2. Specifically guard 6_NAP_DE_OCR_TS10.bat: NO rmdir before first :LABEL, option 1 -> :OPT_HYBRID, option 8 requires Y/N!
    b6_lines = (ROOT / "6_NAP_DE_OCR_TS10.bat").read_bytes().decode("utf-8", errors="replace").splitlines()
    first_lbl_idx = next(i for i, l in enumerate(b6_lines) if re.match(r"^\s*:[A-Za-z0-9_]+\s*$", l))
    dispatch_blk = "\n".join(b6_lines[:first_lbl_idx])
    full_b6 = "\n".join(b6_lines)
    check("V347-02: 6_NAP_DE_OCR_TS10.bat dispatch block has ZERO destructive rmdir & routes 1->OPT_HYBRID, 7->OPT_INSPECT_CP, 8->OPT_CLEAR_CP",
          "rmdir" not in dispatch_blk.lower()
          and 'if "%S16_OCR_OPT%"=="1" goto :OPT_HYBRID' in dispatch_blk
          and 'if "%S16_OCR_OPT%"=="6" goto :OPT_SYNC' in dispatch_blk
          and 'if "%S16_OCR_OPT%"=="7" goto :OPT_INSPECT_CP' in dispatch_blk
          and 'if "%S16_OCR_OPT%"=="8" goto :OPT_CLEAR_CP' in dispatch_blk,
          dispatch_blk[-300:])

    check("V347-03: :OPT_CLEAR_CP requires explicit Y confirmation (default N cancels safely)",
          'if /i not "%S16_CP_CONFIRM%"=="Y"' in full_b6 and "[DA HUY]" in full_b6)

    # 3. Verify read-only checkpoint status report works cleanly
    from ocr_studio.modules.checkpoint_verifier import print_checkpoint_status_report
    from ocr_studio.modules.stage1_smart_intake import discover_and_classify_inputs
    with tempfile.TemporaryDirectory() as tmp:
        td = Path(tmp)
        inp = td / "in"; inp.mkdir()
        (inp / "sample.txt").write_text("Question 1. Hello? A. a B. b\n", encoding="utf-8")
        rows = print_checkpoint_status_report(inp, td / "vault", lambda p: p.stem, discover_and_classify_inputs)
        check("V347-04: print_checkpoint_status_report inspects benchmark_input read-only cleanly",
              len(rows) == 1 and rows[0]["status"] == "FRESH_RUN", str(rows))

    print(f"\nALL {passed}/{passed} S16 v3.47 .BAT ROUTING & CHECKPOINT INSPECTOR TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
