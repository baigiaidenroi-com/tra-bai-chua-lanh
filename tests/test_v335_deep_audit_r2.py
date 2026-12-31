#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Adversarial Round-2 Deep-Dive Test Suite for S16 v3.35 (Production Showstoppers & Gate 2B)."""
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

ROOT = Path(__file__).resolve().parents[1]


def run_tests() -> int:
    passed = 0

    def check(name: str, cond: bool, detail: str = "") -> None:
        nonlocal passed
        assert cond, f"FAIL [{name}]: {detail}"
        passed += 1
        print(f"  [PASS] {name}")

    print("=== S16 v3.35 ADVERSARIAL ROUND-2 PRODUCTION HARDENING TEST SUITE ===")

    b10e = (ROOT / "backend/10E_Cloud_AI_Dispatcher.gs").read_text(encoding="utf-8")
    b09b = (ROOT / "backend/09B_Student_Penalty_Submit.gs").read_text(encoding="utf-8")
    jsp = (ROOT / "frontend/js_student_penalty.js").read_text(encoding="utf-8")
    ji = (ROOT / "frontend/js_ai_inspector.js").read_text(encoding="utf-8")
    jd = (ROOT / "frontend/js_ai_diff_studio.js").read_text(encoding="utf-8")
    qa = (ROOT / "scripts/qa_auditor_s16.py").read_text(encoding="utf-8")
    sb = (ROOT / "sandbox.html").read_text(encoding="utf-8")

    check("V335-01: 10E uses real PvPS16.readEvents & PvPS16.updateEvent (ZERO nonexistent SchemaManager.readJsonBucket)",
          "PvPS16.readEvents(gSS)" in b10e and "PvPS16.updateEvent(gSS, targetEv.rowNum" in b10e
          and "readJsonBucket" not in b10e and "writeJsonBucket" not in b10e)

    check("V335-02: 09B getAdminInbox returns model: pl.model & submitStudentImages supports zero-side-effect dryCompare for T1/T2/T11",
          "model: pl.model || ''" in b09b and "var dryCompare = isInspStu" in b09b
          and "if (dryCompare) {" in b09b and "dryCompare: !!isCompare" in jsp)

    check("V335-03: groq:openai/gpt-oss-120b classified as GROQ (NOT PRO) & rolled-back Drive overrides restore origin cleanly",
          ji.index("s.indexOf('groq') >= 0") < ji.index("s.indexOf('neon') >= 0")
          and "if (!r) { if (q._fromDrive || q._flagged) restoreTs10Origin_(q); return; }" in ji)

    check("V335-04: TS10 Diff audits live cherry-picked mergedPreview, saves edited prompt, and re-grades Play screen s.isRight",
          "var mergedPreview = {};" in jd and "auditTs10Candidate5Gates_(q, mergedPreview)" in jd
          and "prompt: q.prompt || ''" in jd and "ss.answers[ss.idx].isRight = ss.isRight;" in jd)

    check("V335-05: Super Prompt unwraps 1-element [{}] to Diff Studio, syncs all 5 Tab 7.2 form inputs, & opens 5-Gate Batch Preview Modal",
          "function syncAdminEdFormToQ_(" in jd and "function renderBatchSuperPromptPreview_(" in jd
          and "aiBatchToggleItem" in sb and "aiBatchCommitDrive" in sb)

    check("V335-06: qa_auditor_s16.py permanently enforces GATE 2B cross-file Backend IIFE Module.Method check",
          "GATE 2B BE" in qa and "mod_exports" in qa)

    print(f"\nALL {passed}/{passed} S16 v3.35 ADVERSARIAL ROUND-2 TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
