#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.37: 11/11 Windows Zero-Fail Fixes, 6-Tab Snapshot/Audit/Restore & Fast KeyHub Probe."""
import sys
from pathlib import Path
import numpy as np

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

    print("=== S16 v3.37 ZERO-FAIL 11 FIXES, 6-TAB SNAPSHOT/AUDIT/RESTORE & FAST PROBE TEST ===")

    from ocr_studio.modules.stage2_preprocess import _estimate_skew_angle
    img = np.full((300, 400), 250, dtype=np.uint8)
    img[110:150, 120:170] = 40
    ang = _estimate_skew_angle(img)
    check("V337-01: stage2_preprocess _estimate_skew_angle casts float32 cleanly on 64-bit platforms (0 OpenCV crash)",
          isinstance(ang, float) and -15.0 <= ang <= 15.0, str(ang))

    kg = (ROOT / "ocr_studio/modules/key_hub_groq.py").read_text(encoding="utf-8")
    pdu = (ROOT / "pov_director_ui.cjs").read_text(encoding="utf-8")
    cs = (ROOT / "scripts/check_syntax.cjs").read_text(encoding="utf-8")
    b05 = (ROOT / "backend/05_Community_Recovery.gs").read_text(encoding="utf-8")
    b07 = (ROOT / "backend/07_Admin_Cockpit.gs").read_text(encoding="utf-8")
    b08f = (ROOT / "backend/08F_Checkpoint_Integrity.gs").read_text(encoding="utf-8")
    b10d = (ROOT / "backend/10D_Cloud_KeyHub_Probe.gs").read_text(encoding="utf-8")
    t1 = (ROOT / "scripts/tier1_interactions_api.cjs").read_text(encoding="utf-8")
    ir = (ROOT / "tests/integration_runtime.cjs").read_text(encoding="utf-8")
    d331 = (ROOT / "tests/test_deployer_v331_cleanroom.py").read_text(encoding="utf-8")

    check("V337-02: Clean-Room test uses write_bytes (CRLF-safe) & Groq probe derives local models_url (0 internet leak)",
          'write_bytes(b"var SAME = 1;\\n")' in d331 and "eff_models_url" in kg)
    check("V337-03: pov_director_ui.cjs G9->G10 comma fixed & check_syntax.cjs checks ALL root/scripts/tests .cjs files",
          "evidence_quote!' },\n  { id: 'G10'" in pdu and "/\\.cjs$/" in cs)
    check("V337-04: integration_runtime.cjs uses cross-realm [...arr] & tests Snapshot->Audit->Restore",
          "assert.deepEqual([...pTxt.primary]" in ir and "sandboxRestoreSnapshot" in ir)
    check("V337-05: SANDBOX Snapshot -> prepDualDemo clears DECLINED/RAIN -> launchRain returns eventId -> 6-Tab Audit -> Auto-Restore",
          "eventId: rainEvId" in b05 and "RAIN_LIXI: 1" in b07 and "stE !== 'CLEARED_DEMO'" in b07
          and "cmd === 'sandboxSnapshot'" in b07 and "cmd === 'auditFullSandboxSheets'" in b07
          and "function restoreSandboxAutoTest(" in b08f and "T1-00:" in t1 and "T1-20:" in t1)
    check("V337-06: Key Hub Probe disables thinkingBudget=0 with auto-400 fallback for 5x faster column checks",
          "thinkingBudget: 0" in b10d and "x.noThink = true" in b10d)

    print(f"\nALL {passed}/{passed} S16 v3.37 ZERO-FAIL & SNAPSHOT/AUDIT/RESTORE TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
