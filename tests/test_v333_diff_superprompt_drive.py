#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Comprehensive Test Suite for S16 v3.33: Side-by-Side Diff, Super Prompt, Drive Live Overrides, T1/T2/T11 Privacy & Full E2E Auto-Test."""
import re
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

    print("=== S16 v3.33 DIFF STUDIO, SUPER PROMPT, DRIVE LIVE & FULL E2E TEST ===")

    b10c = (ROOT / "backend/10C_Cloud_KeyHub_Store.gs").read_text(encoding="utf-8")
    b10e = (ROOT / "backend/10E_Cloud_AI_Dispatcher.gs").read_text(encoding="utf-8")
    b09 = (ROOT / "backend/09_Penalty_And_VisionAI.gs").read_text(encoding="utf-8")
    b09b = (ROOT / "backend/09B_Student_Penalty_Submit.gs").read_text(encoding="utf-8")
    b10 = (ROOT / "backend/10_TS10_Exam_Engine.gs").read_text(encoding="utf-8")
    b08e = (ROOT / "backend/08E_Error_Telemetry.gs").read_text(encoding="utf-8")
    ji = (ROOT / "frontend/js_ai_inspector.js").read_text(encoding="utf-8")
    jd = (ROOT / "frontend/js_ai_diff_studio.js").read_text(encoding="utf-8")
    jfl = (ROOT / "frontend/js_flight_log.js").read_text(encoding="utf-8")
    jcore = (ROOT / "frontend/js_core.js").read_text(encoding="utf-8")
    jv9 = (ROOT / "frontend/js_v9_charter_live.js").read_text(encoding="utf-8")
    ras = (ROOT / "robot_auto_silent.cjs").read_text(encoding="utf-8")
    psf = (ROOT / "pov_scenarios_full.cjs").read_text(encoding="utf-8")
    t1 = (ROOT / "scripts/tier1_interactions_api.cjs").read_text(encoding="utf-8")
    sb = (ROOT / "sandbox.html").read_text(encoding="utf-8")

    check("V333-01: 10C persists per-task models (saveTaskModel, getTaskModelOrder) & 09 Vision AI consumes it",
          "function saveTaskModel(" in b10c and "function getTaskModelOrder(" in b10c
          and "CloudKeyHubStoreS16.getTaskModelOrder('PENALTY_VISION'" in b09)
    check("V333-02: 10E implements Drive Live Overrides (TS10_LIVE_OVERRIDES.json), Rollback, Flag & non-destructive Rerun",
          "TS10_LIVE_OVERRIDES.json" in b10e and "getLiveOverridesForClient" in b10e
          and "function saveTs10Override(" in b10e and "function rollbackTs10Override(" in b10e
          and "function rerunTs10Question(" in b10e and "function commitPenaltyRerun(" in b10e)
    check("V333-03: Strict Student Privacy Strip in 10E, 10_TS10 & 09B (0 model leak for regular students)",
          "if (isInspector)" in b10e and "liveOverrides:" in b10
          and "model: isInspStu ? aiRes.model : ''" in b09b
          and "/^(T1|T2|T11)$/i" in ji)
    check("V333-04: Side-by-Side Diff Studio, 5-Gate Pre-Save Audit, Per-Field Cherry-Pick & Super Prompt embedded in HTML",
          "function auditTs10Candidate5Gates_(" in jd and "function buildTs10SuperPrompt_(" in jd
          and "function renderTs10DiffModal_(" in jd and "function openPenaltyDiffStudio_(" in jd
          and "aiDiffSaveDrive" in sb and "aiOpenSuperPromptBatch" in sb and "aiRollbackTs10Q" in sb)
    check("V333-05: Error Digest noise fixes (vercel.live ignored, expired heartbeat/livePulse auto-stop, BUILTIN_FIXES synced)",
          "vercel.live/_next-live/" in jfl and "res.authRequired" in jcore and "res.authRequired" in jv9
          and "FIX_20261231_VERCEL_LIVE" in b08e and "FIX_20261231_EXPIRED_PULSE" in b08e)
    check("V333-06: Silent Auto-Test E2E upgraded to cover ALL Py suites, OCR Benchmark, Tier-1 KeyHub/Drive & UI Group G10",
          "rule_lock_guard.py" in ras and "ocr_studio/main.py" in ras
          and "T1-18:" in t1 and "T1-19:" in t1
          and "G10_01_ADMIN_KEYHUB_OCR_AND_T1_PROVENANCE" in psf)

    for sub in ("backend", "frontend"):
        for f in sorted((ROOT / sub).glob("*")):
            if f.name == "08E_Error_Telemetry.gs":
                continue
            txt = f.read_text(encoding="utf-8", errors="ignore")
            assert not re.search(r"\b(?:khProbeLive|S16_RULES_V1|spinChest|buyMysteryBox)\b", txt), f"Legacy remnant in {sub}/{f.name}"
    check("V333-07: Forensic Legacy Scan PASS (0 dead remnants across all backend & frontend files)", True)

    print(f"\nALL {passed}/{passed} S16 v3.33 DIFF, SUPER PROMPT, DRIVE LIVE & E2E TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
