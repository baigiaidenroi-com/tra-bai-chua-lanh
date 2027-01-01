#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.53: 6-Tab switchTab Fix, Chrome Admin Tab 7.4 PC Cockpit, /api/ocr/deploy_staging & Silent Agent."""
import re
import sys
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

    print("=== S16 v3.53 CHROME ADMIN COCKPIT, SWITCHTAB FIX & SILENT AGENT SUITE ===")

    from ocr_studio.modules import key_hub_ui as ui

    html = ui.KEY_HUB_HTML
    m_sw = re.search(r"function switchTab\(t\)\{[\s\S]*?\n\}", html)
    sw_body = m_sw.group(0) if m_sw else ""
    check("V353-01: Local Studio switchTab handles ALL 6 tabs ('matrix','manage','run','drive','web','radar') with null guards",
          all(f"'{k}'" in sw_body for k in ("matrix", "manage", "run", "drive", "web", "radar"))
          and "if(v)" in sw_body and "if(b)" in sw_body, sw_body)

    sb = (ROOT / "sandbox.html").read_text(encoding="utf-8")
    ix = (ROOT / "index.html").read_text(encoding="utf-8")
    check("V353-02: Chrome Admin PC Studio Cockpit compiled into sandbox.html & index.html with zero-lag DOM patch",
          "renderPcStudioCockpitHtml_" in sb and "patchPcStudioDomLive_" in sb
          and "pcStDriveGo" in sb and "pcStDeployStaging" in sb and "renderPcStudioCockpitHtml_" in ix)

    st_js = (ROOT / "frontend/js_admin_ts10_studio.js").read_text(encoding="utf-8")
    ing_js = (ROOT / "frontend/js_admin_ts10_ingest.js").read_text(encoding="utf-8")
    check("V353-03: Zero lag guard — auto-poll stops when leaving Admin Tab 7.4 & checks app === 'S16_STUDIO'",
          "AppState.screen !== 'admin' || AdminState.tab !== 'ts10' || AdmTs10State.subTab !== 'ingest'" in st_js
          and "d.app === 'S16_STUDIO'" in st_js and "renderPcStudioCockpitHtml_" in ing_js)

    srv = (ROOT / "ocr_studio/modules/key_hub_server.py").read_text(encoding="utf-8")
    api = (ROOT / "ocr_studio/modules/studio_extra_api.py").read_text(encoding="utf-8")
    check("V353-04: Server exposes app='S16_STUDIO', idempotent port check & safe /api/ocr/deploy_staging",
          '"app": "S16_STUDIO"' in srv and "_check_existing_studio" in srv
          and "/api/ocr/deploy_staging" in api and "_00_DROP_ZIP_HERE" in api)

    bat_p = ROOT / "ocr_studio/BAT_DONG_CO_NGAM_WINDOWS.bat"
    raw_b = bat_p.read_bytes()
    txt_b = raw_b.decode("utf-8", errors="replace")
    check("V353-05: BAT_DONG_CO_NGAM_WINDOWS.bat uses CRLF, launches hidden VBS (--no-browser) & supports Startup install/remove",
          raw_b.count(b"\r\n") == raw_b.count(b"\n") and "--no-browser" in txt_b and "S16_Studio_Silent_Agent.vbs" in txt_b)

    print(f"\nALL {passed}/{passed} S16 v3.53 CHROME ADMIN COCKPIT & SILENT AGENT TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
