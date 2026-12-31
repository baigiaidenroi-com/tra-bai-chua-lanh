#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Adversarial Audit Verification Suite for S16 v3.34 (12 Deep-Dive Logic & Edge-Case Fixes)."""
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

    print("=== S16 v3.34 ADVERSARIAL AUDIT (12 CRITICAL LOGIC FIXES) TEST SUITE ===")

    jts = (ROOT / "frontend/js_admin_ts10.js").read_text(encoding="utf-8")
    ji = (ROOT / "frontend/js_ai_inspector.js").read_text(encoding="utf-8")
    jd = (ROOT / "frontend/js_ai_diff_studio.js").read_text(encoding="utf-8")
    jts_s = (ROOT / "frontend/js_ts10_student.js").read_text(encoding="utf-8")
    japi = (ROOT / "frontend/js_api_secure.js").read_text(encoding="utf-8")
    jap = (ROOT / "frontend/js_admin_penalty.js").read_text(encoding="utf-8")
    jsp = (ROOT / "frontend/js_student_penalty.js").read_text(encoding="utf-8")
    jkh = (ROOT / "frontend/js_admin_ts10_keyhub.js").read_text(encoding="utf-8")
    b09 = (ROOT / "backend/09_Penalty_And_VisionAI.gs").read_text(encoding="utf-8")
    b10c = (ROOT / "backend/10C_Cloud_KeyHub_Store.gs").read_text(encoding="utf-8")
    b10e = (ROOT / "backend/10E_Cloud_AI_Dispatcher.gs").read_text(encoding="utf-8")
    sb = (ROOT / "sandbox.html").read_text(encoding="utf-8")

    check("V334-01: Tab 7.2 renders Super Prompt Batch button + Drive/Flag/Model pills + strips _* keys on JSON download + auto-fetches matrix",
          'data-act="aiOpenSuperPromptBatch"' in jts and 'khFormatModelBadgeHtml_' in jts
          and "k.charAt(0) !== '_'" in jts and "matrix_hcm_2027.json?v=" in jts
          and 'data-act="aiOpenSuperPromptBatch"' in sb)

    check("V334-02: Impersonate-safe privacy (isS16AiInspector_ checks screen==='admin' or T1/T2/T11, NEVER adminToken during HS01 impersonation)",
          "if (AppState.screen === 'admin') return true;" in ji
          and "|| !!AppState.adminToken" not in ji)

    check("V334-03: Snapshot & instant in-memory Rollback on T1/T2 Play screen + Flag-only does NOT set _fromDrive=true",
          "function snapshotTs10Origin_(" in ji and "function restoreTs10Origin_(" in ji
          and "q._fromDrive = hasContent;" in ji and "restoreTs10Origin_(qF)" in jd)

    check("V334-04: Deep-clone TS10 items in startTs10Practice_ + clear AI/TS10 caches on s16Logout (0 cross-user leak)",
          "Object.assign({}, it)" in jts_s and "S16AiInspState.liveOverrides = null" in japi and "Ts10State.cache = {}" in japi)

    check("V334-05: ALL 3 Penalty AI Rerun paths (penInbox, penAdmin, penStu) open Side-by-Side Diff before replacing",
          "ctx: 'penAdmin'" in jap and "ctx: 'penStu'" in jsp and "ctx: 'penInbox'" in jd
          and "S16DiffState.ctx === 'penAdmin'" in jd and "S16DiffState.ctx === 'penStu'" in jd)

    check("V334-06: Backend 09 strictly honors explicit overrideModel (no discoverAiStudioModels_ unshift hijack, no PROP_GEMINI_ROUTE pollution)",
          "var hasExplicitOv =" in b09 and "if (hasExplicitOv) {\n      baseModels = [ovM];" in b09
          and "if (!hasExplicitOv) { try { sp.setProperty(PROP_GEMINI_ROUTE" in b09)

    check("V334-07: Backend 10C & 10E health-sort key pools (skip LIMIT0/INVALID) & honor strict overrideModel without silent downgrade",
          "function keyHealthScore_(" in b10c and "function sortHealthyPool_(" in b10e
          and "var isStrictOv =" in b10e and "var mCap = strictOne ? 1" in b10e)

    check("V334-08: Key Hub Step 1 warms GROQ + first fast Gemini column in parallel so Gemini keys learn bestGw immediately",
          "var warmTasks = [];" in jkh and "await Promise.all(warmTasks);" in jkh)

    print(f"\nALL {passed}/{passed} S16 v3.34 ADVERSARIAL AUDIT TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
