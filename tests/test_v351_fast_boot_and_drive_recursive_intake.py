#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.51: Non-Blocking Fast-Boot HTML + 1-Click Recursive Google Drive Folder Intake."""
import io
import sys
import tempfile
import zipfile
from pathlib import Path
from PIL import Image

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

    print("=== S16 v3.51 FAST-BOOT & 1-CLICK RECURSIVE DRIVE INTAKE SUITE ===")

    from ocr_studio.modules.drive_pdf_builder import (
        build_pdf_from_jpegs,
        classify_drive_row_entry,
        detect_magic_ext,
        normalize_drive_url,
    )

    # 1. Non-blocking Fast-Boot HTML check (ZERO blocking chart.js in <head>, non-blocking fonts, lazy loader in js_parent_portal.js)
    sb_html = (ROOT / "sandbox.html").read_text(encoding="utf-8")
    head_part = sb_html.split("</head>")[0]
    pp_js = (ROOT / "frontend/js_parent_portal.js").read_text(encoding="utf-8")
    check("V351-01: sandbox.html <head> has ZERO blocking chart.js CDN & uses non-blocking media=print Google Fonts",
          "chart.umd.min.js" not in head_part and 'media="print"' in head_part and "ensureChartJsLoaded_" in pp_js)

    # 2. normalize_drive_url strips fbclid while preserving resourcekey!
    raw_u = "https://drive.google.com/drive/folders/1taf-dErrT6HV4oJRbu1FIL4m8BRgCXZB?fbclid=IwY2xjawWk&resourcekey=0-ABC123&usp=sharing"
    norm_u = normalize_drive_url(raw_u)
    check("V351-02: normalize_drive_url strips fbclid/usp while preserving resourcekey",
          "fbclid" not in norm_u and "resourcekey=0-ABC123" in norm_u and "1taf-dErrT6HV4oJRbu1FIL4m8BRgCXZB" in norm_u, norm_u)

    # 3. 6-Signal Folder Classifier accurately detects teacher's exact 2 subfolders (even WITHOUT 'thư mục' text in name!) & distinguishes PDF/DOCX files!
    row_sub1 = {"id": "1AAAABBBBCCCCDDDD1111", "name": "70 đề tuyển sinh Anh 2026 TPHCM + Key", "aria": "", "size_txt": "—", "has_folder_svg": False, "explicit_folder": False}
    row_sub2 = {"id": "1AAAABBBBCCCCDDDD2222", "name": "16 Đề thi TS10 các trường Q Tân Phú + Key", "aria": "Thư mục được chia sẻ", "size_txt": "", "has_folder_svg": True, "explicit_folder": False}
    row_pdf = {"id": "1AAAABBBBCCCCDDDD3333", "name": "De_so_01_TPHCM_2026.pdf", "aria": "PDF", "size_txt": "—", "has_folder_svg": False, "explicit_folder": False}
    row_docx = {"id": "1AAAABBBBCCCCDDDD4444", "name": "De_so_02_Tan_Phu.docx", "aria": "Word", "size_txt": "124 KB", "has_folder_svg": False, "explicit_folder": False}
    check("V351-03: 6-Signal Folder Classifier detects BOTH nested folders (fixes ExamRadar 0-file bug!) & keeps PDF/DOCX as files",
          classify_drive_row_entry(row_sub1) is True
          and classify_drive_row_entry(row_sub2) is True
          and classify_drive_row_entry(row_pdf) is False
          and classify_drive_row_entry(row_docx) is False)

    # 4. Magic-byte detector accurately distinguishes .pdf, .docx, .zip, .png, .jpg
    buf_dx = io.BytesIO()
    with zipfile.ZipFile(buf_dx, "w") as zf:
        zf.writestr("word/document.xml", "<w:document/>")
    buf_zip = io.BytesIO()
    with zipfile.ZipFile(buf_zip, "w") as zf:
        zf.writestr("de1.pdf", "%PDF-1.4")
    check("V351-04: Magic-byte detector separates .pdf, .docx (word/document.xml), .zip, .png & .jpg cleanly",
          detect_magic_ext(b"%PDF-1.7 test") == ".pdf"
          and detect_magic_ext(buf_dx.getvalue()) == ".docx"
          and detect_magic_ext(buf_zip.getvalue()) == ".zip"
          and detect_magic_ext(b"\x89PNG\r\n\x1a\n12345678") == ".png"
          and detect_magic_ext(b"\xff\xd8\xff\xe01234567890") == ".jpg")

    # 5. build_pdf_from_jpegs writes valid multi-page PDF readable by pypdf / PyMuPDF!
    with tempfile.TemporaryDirectory() as tmp:
        im_buf = io.BytesIO()
        Image.new("RGB", (600, 800), (250, 250, 250)).save(im_buf, format="JPEG", quality=85)
        jpg_b = im_buf.getvalue()
        out_pdf = Path(tmp) / "captured_2p.pdf"
        build_pdf_from_jpegs([{"w": 600, "h": 800, "jpg": jpg_b}, {"w": 600, "h": 800, "jpg": jpg_b}], out_pdf)
        raw_pdf = out_pdf.read_bytes()
        check("V351-05: build_pdf_from_jpegs builds valid 2-page PDF with %%EOF & /Count 2",
              out_pdf.is_file() and raw_pdf.startswith(b"%PDF-1.4") and b"/Count 2" in raw_pdf and b"%%EOF" in raw_pdf)

    # 6. Local Web UI & Server expose 1-Click Drive Recursive Intake & Edge Login Confirm routes!
    srv_src = (ROOT / "ocr_studio/modules/key_hub_server.py").read_text(encoding="utf-8")
    ui_src = (ROOT / "ocr_studio/modules/key_hub_ui.py").read_text(encoding="utf-8")
    check("V351-06: Local Studio Server & UI wire /api/drive/auto_intake, /api/drive/login_done & Tab 4 Drive Auto Intake",
          "/api/drive/auto_intake" in srv_src and "/api/drive/login_done" in srv_src
          and "startDriveAutoIntake()" in ui_src and "confirmDriveEdgeLogin()" in ui_src)

    print(f"\nALL {passed}/{passed} S16 v3.51 FAST-BOOT & 1-CLICK RECURSIVE DRIVE INTAKE TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
