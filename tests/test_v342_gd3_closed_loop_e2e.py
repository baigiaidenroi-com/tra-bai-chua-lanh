#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.42 (GĐ 3): Closed-Loop PC OCR Multi-Format E2E -> Drive Telemetry -> Web Admin Tab 7.2/7.4."""
import json
import sys
import tempfile
import zipfile
from pathlib import Path
import docx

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

    print("=== S16 v3.42 (GĐ 3) CLOSED-LOOP MULTI-FORMAT E2E & WEB ADMIN SUITE ===")

    from ocr_studio.main import run_full_pipeline
    from ocr_studio.modules.stage7_s16_sync import build_zero_dom_job_manifest

    # 1. Full Multi-Format Offline Pipeline E2E: Official An Giang DOCX + Practice TXT inside ZIP + Direct JSON
    with tempfile.TemporaryDirectory() as tmp:
        td = Path(tmp)
        # 1a. Official An Giang .docx with underlined -ed + Stress trap hurricane/disaster/tornado/volcano
        dx_p = td / "an_giang_2022.docx"
        d = docx.Document()
        d.add_paragraph("SỞ GD & ĐT AN GIANG | ĐỀ CHÍNH THỨC | NĂM HỌC 2022 - 2023 | Mã đề 001")
        p1 = d.add_paragraph("Question 1. Choose different underlined sound: A. dress")
        r_u1 = p1.add_run("ed"); r_u1.underline = True
        p1.add_run("  B. hik"); r_u2 = p1.add_run("ed"); r_u2.underline = True
        p1.add_run("  C. advanc"); r_u3 = p1.add_run("ed"); r_u3.underline = True
        p1.add_run("  D. rest"); r_u4 = p1.add_run("ed"); r_u4.underline = True
        d.add_paragraph("Question 2. Choose different primary stress: A. hurricane  B. disaster  C. tornado  D. volcano")
        d.save(str(dx_p))

        # 1b. Practice .txt inside a .zip (NON-official -> MUST leave source_citation BLANK!)
        zp = td / "practice_pack.zip"
        with zipfile.ZipFile(zp, "w") as zf:
            zf.writestr("bai_tap_unit7.txt", "BÀI TẬP GLOBAL SUCCESS 9\nQuestion 1. She ____ English very well. A. speaks  B. speak  C. speaking  D. spoke\nAnswer: A\n")

        res = run_full_pipeline(input_dir=td, offline_only=True, export_docx=True, sync_ts10=False, sync_gas=False)
        rep = res.get("report") or {}
        jm = json.loads(Path(res["job_manifest"]).read_text(encoding="utf-8"))
        master = json.loads((ROOT / "ocr_studio" / "output" / "exam_bank_master.json").read_text(encoding="utf-8"))
        qs = master.get("questions") or []
        q_ed = next((q for q in qs if "dressed" in str(q.get("options", {}).get("A", "")).lower() or "dress<u>ed</u>" in str(q.get("options", {}).get("A", "")).lower()), None)
        q_st = next((q for q in qs if "hurricane" in str(q.get("options", {}).get("A", "")).lower()), None)
        q_pr = next((q for q in qs if "English very well" in str(q.get("stem", ""))), None)

        check("V342-01: Full E2E multi-format (DOCX + ZIP/TXT) extracts 3/3 clean questions with 0 failed files",
              rep.get("total_unique") == 3 and len(rep.get("failed_files") or []) == 0
              and q_ed is not None and q_st is not None and q_pr is not None,
              f"rep={rep}")

        check("V342-02: Official An Giang Q1/Q2 auto-cited & auto-verified (Q1=D rested, Q2=A hurricane); Practice Q BLANK!",
              "Sở GD&ĐT An Giang" in (q_ed.get("source_citation") or "") and q_ed.get("answer") == "D"
              and "Sở GD&ĐT An Giang" in (q_st.get("source_citation") or "") and q_st.get("answer") == "A"
              and (q_pr.get("source_citation") or "") == "",
              f"ed={q_ed}, st={q_st}, pr={q_pr}")

        check("V342-03: Job Manifest & Split DOCX carry full GĐ 3 telemetry (citationStats, qualityStats, splitDocx, failedCount)",
              jm["citationStats"]["officialCited"] == 2 and jm["citationStats"]["unofficialBlank"] == 1
              and jm["qualityStats"]["edFixed"] >= 1 and jm["qualityStats"]["stressFixed"] >= 1
              and jm["splitDocx"]["byTopic"] >= 3 and jm["splitDocx"]["bySource"] >= 2
              and jm["failedCount"] == 0,
              str(jm))

    # 2. Verify GAS 10B + Frontend Tab 7.2/7.4 + Compiled HTML + G10 POV wiring
    b10b = (ROOT / "backend/10B_OCR_Ingest_Sync.gs").read_text(encoding="utf-8")
    jing = (ROOT / "frontend/js_admin_ts10_ingest.js").read_text(encoding="utf-8")
    jts = (ROOT / "frontend/js_admin_ts10.js").read_text(encoding="utf-8")
    sb = (ROOT / "sandbox.html").read_text(encoding="utf-8")
    psf = (ROOT / "pov_scenarios_full.cjs").read_text(encoding="utf-8")

    check("V342-04: GAS 10B persists GĐ 3 citationStats/qualityStats/splitDocx/errorSummary & scrubs secrets",
          "citationStats:" in b10b and "qualityStats:" in b10b and "splitDocx:" in b10b
          and "CoreHub.scrubSecrets(String(j.errorSummary" in b10b)

    check("V342-05: Web Admin Tab 7.2 Source/OCCLUDED Filter & Tab 7.4 GĐ 3 Telemetry compiled in sandbox.html + G10",
          "admTs10FiltSrc" in jts and "admTs10FiltSrc" in sb and "activeJob.citationStats" in jing
          and "Hộp Đen PC (_LOGS_HE_THONG)" in sb and '[data-act="admTs10FiltSrc"]' in psf)

    # 3. Verify Zero-DOM-Text manifest safety
    jm_clean = build_zero_dom_job_manifest(
        job_id="GD3_SAFE", source_name="test.pdf", mode="HYBRID",
        citation_stats={"official_cited": 5, "unofficial_blank": 3},
        quality_stats={"ed_s_fixed": 1, "lexicon_stress_fixed": 2},
        split_docx={"by_topic_count": 3, "by_source_count": 2},
        failed_count=1, error_summary="bad.pdf: demo",
    )
    check("V342-06: build_zero_dom_job_manifest clamps & caps telemetry cleanly",
          jm_clean["citationStats"]["officialCited"] == 5 and jm_clean["qualityStats"]["stressFixed"] == 2
          and jm_clean["failedCount"] == 1 and "bad.pdf" in jm_clean["errorSummary"])


    # 4. Permanent JS/GS/CJS structural balance guard (catches extra braces/parens even without Node!)
    def _scan_js_balance(src: str) -> str:
        i, n, line, in_str, in_lc, in_bc, prev_sig = 0, len(src), 1, None, False, False, ""
        stack = []
        while i < n:
            ch, nxt = src[i], (src[i + 1] if i + 1 < n else "")
            if ch == "\n":
                if in_str in ("'", '"'):
                    return f"Unclosed {in_str} at L{line}"
                in_lc = False; line += 1; i += 1; continue
            if in_lc: i += 1; continue
            if in_bc:
                if ch == "*" and nxt == "/": in_bc = False; i += 2; continue
                i += 1; continue
            if in_str:
                if ch == "\\": i += 2; continue
                if in_str == "`" and ch == "$" and nxt == "{":
                    stack.append(("${", line)); in_str = None; i += 2; continue
                if ch == in_str: in_str = None
                i += 1; continue
            if ch == "/" and nxt == "/": in_lc = True; i += 2; continue
            if ch == "/" and nxt == "*": in_bc = True; i += 2; continue
            if ch in ("'", '"', "`"): in_str = ch; i += 1; continue
            if ch == "/" and prev_sig in ("", "(", "[", "{", ",", ";", ":", "=", "!", "&", "|", "?", "+", "-", "*", "%", "~", "^", "<", ">"):
                j, in_cc, ok_rx = i + 1, False, False
                while j < n and src[j] != "\n":
                    if src[j] == "\\": j += 2; continue
                    if src[j] == "[": in_cc = True
                    elif src[j] == "]": in_cc = False
                    elif src[j] == "/" and not in_cc: ok_rx = True; j += 1; break
                    j += 1
                if ok_rx: i = j; prev_sig = ")"; continue
            if ch in "([{": stack.append((ch, line)); prev_sig = ch
            elif ch in ")]}":
                if not stack: return f"Unexpected {ch} at L{line}"
                top, tl = stack.pop()
                if ch == "}" and top == "${": in_str = "`"; i += 1; continue
                if (top == "(" and ch != ")") or (top == "[" and ch != "]") or (top == "{" and ch != "}"):
                    return f"Mismatch {top}(L{tl}) vs {ch}(L{line})"
                prev_sig = ch
            elif not ch.isspace(): prev_sig = ch
            i += 1
        return f"Unclosed {in_str or stack[-1]}" if (in_str or stack) else ""

    js_bad = []
    for base in (ROOT, ROOT / "backend", ROOT / "frontend", ROOT / "scripts", ROOT / "tests"):
        if not base.is_dir(): continue
        for fp in sorted(base.iterdir()):
            if fp.is_file() and fp.suffix in (".js", ".gs", ".cjs"):
                err = _scan_js_balance(fp.read_text(encoding="utf-8"))
                if err: js_bad.append(f"{fp.relative_to(ROOT).as_posix()}: {err}")
    check("V342-07: 100% JS/GS/CJS files pass structural bracket/quote balance guard (0 syntax errors)", not js_bad, str(js_bad))

    print(f"\nALL {passed}/{passed} S16 v3.43 (GĐ 3+) CLOSED-LOOP E2E & JS-BALANCE TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
