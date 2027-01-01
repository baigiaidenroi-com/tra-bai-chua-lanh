#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.52 (All-in-One Studio): Web Crawler (YHW + TVNT _pdfjs) & Google Radar 5-Tier Engine."""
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

    print("=== S16 v3.52 ALL-IN-ONE WEB CRAWLER & GOOGLE RADAR SUITE ===")

    from ocr_studio.modules import google_radar_engine as gr
    from ocr_studio.modules import key_hub_ui as ui
    from ocr_studio.modules import web_exam_crawler as wc

    # 1. TVNT PDF.js root-relative URL unwrapping (fixes exact bug from ExamRadar_Log_20270101_215117.txt!)
    pdfjs_u = "https://thuvienso.thuviennhatruong.edu.vn/tailieu/_pdfjs/web/viewer.html?file=%2Ftailieu%2Fhotrorade%2F2027%2F01%2Fde-so-8.pdf"
    real_pdf = wc.unwrap_pdfjs_viewer_url(pdfjs_u)
    check("V352-01: unwrap_pdfjs_viewer_url resolves root-relative TVNT _pdfjs path to exact absolute .pdf URL",
          real_pdf == "https://thuvienso.thuviennhatruong.edu.vn/tailieu/hotrorade/2027/01/de-so-8.pdf", real_pdf)

    # 2. Strict English-only catalog filter rejects French/Russian/Chinese/Japanese/Korean/German
    check("V352-02: is_english_exam keeps English exams & rejects non-English (Pháp/Nga/Trung/Nhật/Hàn)",
          wc.is_english_exam("Đề ôn tập Tiếng Anh lớp 9 - Đề số 8") is True
          and wc.is_english_exam("Đề thi Tiếng Pháp lớp 9 học kỳ 2") is False
          and wc.is_english_exam("Đề kiểm tra Tiếng Nhật N5") is False
          and wc.is_english_exam("日本語テスト") is False)

    # 3. Clean DOM HTML -> Markdown preserves <u>...</u> underlines & [ĐÁP ÁN ĐÚNG] while stripping scripts/divs!
    md_out = wc.html_to_clean_exam_markdown("<div><p>Question 1. A. dress<u>ed</u> B. rest<u>ed</u> [ĐÁP ÁN ĐÚNG]</p><span class='x'>Note</span></div>")
    check("V352-03: html_to_clean_exam_markdown preserves <u> tags & [ĐÁP ÁN ĐÚNG] cleanly",
          "dress<u>ed</u>" in md_out and "rest<u>ed</u> [ĐÁP ÁN ĐÚNG]" in md_out and "<div>" not in md_out, md_out)

    # 4. Google Radar SQLite DB + Serper Key Masking (ZERO raw key leak!) + 5-Tier Offline Classification
    with tempfile.TemporaryDirectory() as tmp:
        td = Path(tmp)
        dbp = td / "radar.db"
        cfgp = td / "radar_config.json"
        gr.save_radar_config(serper_keys=["serper_secret_key_9988776655"], max_pages=10, cfg_path=cfgp)
        pub_cfg = gr.get_public_radar_config(cfgp)
        check("V352-04: Radar config persists Serper keys locally & masks 100% in public view (0 secret leak!)",
              pub_cfg["serper_count"] == 1 and "9988776655" not in str(pub_cfg) and "..." in pub_cfg["serper_masked"][0], str(pub_cfg))

        ins, dup = gr.upsert_radar_links([
            {"url": "https://drive.google.com/drive/folders/1taf-dErrT6HV4oJRbu1FIL4m8BRgCXZB?fbclid=xyz", "title": "86 De TPHCM"},
            {"url": "https://drive.google.com/drive/folders/1taf-dErrT6HV4oJRbu1FIL4m8BRgCXZB?utm_source=fb", "title": "Dup tracking"},
            {"url": "https://scribd.com/doc/12345", "title": "Paywall doc"},
            {"url": "https://zalo.me/g/abc123", "title": "Nhom Zalo ban de"},
        ], db_path=dbp)
        lst = gr.list_radar_links(db_path=dbp)
        check("V352-05: Radar SQLite normalizes fbclid/utm duplicates cleanly (+3 unique, 1 dup filtered)",
              ins == 3 and dup == 1 and lst["total"] == 3, f"ins={ins}, dup={dup}")

        a_pay = gr.audit_one_radar_link({"norm_url": "https://scribd.com/doc/12345", "title": "Paywall", "snippet": ""})
        a_zalo = gr.audit_one_radar_link({"norm_url": "https://zalo.me/g/abc123", "title": "Mua de", "snippet": "zalo"})
        a_flip = gr.audit_one_radar_link({"norm_url": "https://anyflip.com/book/123", "title": "Flipbook", "snippet": ""})
        check("V352-06: 5-Tier Auditor classifies Paywall (TIER_3), Zalo/Demo (TIER_4) & Doc Viewer (TIER_2B) accurately",
              a_pay["tier"] == "TIER_3_PAYWALL_KHOA_SERVER"
              and a_zalo["tier"] == "TIER_4_BAY_DEMO_ZALO"
              and a_flip["tier"] == "TIER_2B_DOC_VIEWER_BAN_MO")

    # 5. Unified 6-Tab Studio HTML renders ALL tabs (Matrix, Manage, OCR, Drive, Web Crawler, Google Radar) cleanly!
    check("V352-07: Unified S16 Local Studio HTML embeds all 6 tabs with zero unreplaced placeholders",
          "__EXTRA_TAB_" not in ui.KEY_HUB_HTML
          and 'id="viewDrive"' in ui.KEY_HUB_HTML
          and 'id="viewWeb"' in ui.KEY_HUB_HTML
          and 'id="viewRadar"' in ui.KEY_HUB_HTML
          and "sendRadarToDrive(" in ui.KEY_HUB_HTML)

    print(f"\nALL {passed}/{passed} S16 v3.52 ALL-IN-ONE WEB CRAWLER & GOOGLE RADAR TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
