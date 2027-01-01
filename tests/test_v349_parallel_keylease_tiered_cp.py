#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.49 (Nhịp 1): Parallel KeyLease, Dynamic Recovery, Skeleton-First, 241p Cô Giang Fix, Coverage Gate & Tiered CP."""
import json
import sys
import tempfile
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import cv2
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

    print("=== S16 v3.49 (NHỊP 1) PARALLEL KEYLEASE, COVERAGE GATE & TIERED CP SUITE ===")

    from ocr_studio.modules import checkpoint_verifier as cv
    from ocr_studio.modules import key_hub_store as ks
    from ocr_studio.modules import stage3_ocr_hybrid as s3
    from ocr_studio.modules.key_lease_rotator import KeyRotator, TIER_A_GEMINI_VISION, TIER_C_RAPIDOCR_CPU, classify_ocr_tier
    from ocr_studio.modules.stage2_preprocess import clean_scan_image
    from ocr_studio.modules.stage4_exambank_extract import ExamQuestion
    from ocr_studio.modules.stage4_parallel_engine import check_page_coverage, extract_sections_parallel, link_full_book_answer_keys
    from ocr_studio.modules.stage4_quality_guard import chunk_markdown_by_questions, clean_exam_markdown_for_extract

    # 1. CRITICAL FIX: Multi-exam 241-page book (Cô Giang) with `--- THE END ---` at page 38 + >40 lines of answers MUST NOT truncate pages 39-241!
    big_book = (
        "<!-- PAGE 1 -->\nSỞ GD & ĐT HÀ NỘI\nĐỀ CHÍNH THỨC\nQuestion 1. First exam? A. a B. b\n"
        "--- THE END ---\n"
        + "\n".join(f"Ghi chú quảng cáo dòng {k}" for k in range(45))
        + "\n<!-- PAGE 39 -->\nSỞ GD & ĐT BẮC NINH\nĐỀ CHÍNH THỨC\nQuestion 1. Second exam at page 39? A. x B. y\n"
        + "<!-- PAGE 241 -->\nQuestion 40. Final question at page 241? A. m B. n\n--- THE END ---\nhttps://zalo.me/g/spam\n"
    )
    cleaned_book = clean_exam_markdown_for_extract(big_book)
    check("V349-01: clean_exam_markdown_for_extract preserves ALL 241 pages past mid-book --- THE END --- & still strips trailing spam!",
          "Second exam at page 39" in cleaned_book and "Final question at page 241" in cleaned_book and "zalo.me/g/spam" not in cleaned_book,
          cleaned_book[-200:])

    # 2. Thread-safe KeyLease Rotator: exclusive lease prevents 2 threads grabbing same key + dynamic recovery after cooldown + Fail-Fast dead model ban!
    rot = KeyRotator(keys=["K1", "K2", "K3"], models=["m-bad", "m-good"], min_interval_sec=0.02)
    rot.mark_model_dead("m-bad", threshold=1)
    k_a, m_a, w_a = rot.acquire(exclusive=True)
    k_b, m_b, w_b = rot.acquire(exclusive=True)
    k_c, m_c, w_c = rot.acquire(exclusive=True)
    check("V349-02: KeyLease bans dead model Fail-Fast & issues 3 distinct exclusive keys concurrently (0 collision!)",
          m_a == m_b == m_c == "m-good" and len({k_a, k_b, k_c}) == 3 and w_a == w_b == w_c == 0.0,
          f"got={(k_a,m_a),(k_b,m_b),(k_c,m_c)}")
    rot.release(k_a, m_a); rot.release(k_b, m_b); rot.release(k_c, m_c)

    # Dynamic cooldown recovery (0.12s cooldown -> seconds_until_ready drops to 0.0 automatically!)
    for k in ("K1", "K2", "K3"):
        rot.mark_rate_limited(k, "m-good", cooldown_sec=0.12)
    wait_before = rot.seconds_until_ready()
    time.sleep(0.16)
    wait_after = rot.seconds_until_ready()
    check("V349-03: Per-key cooldown dynamically recovers automatically after expiry (NO permanent Gemini lockout!)",
          wait_before > 0.0 and wait_after == 0.0, f"before={wait_before}, after={wait_after}")

    # 3. Concurrent record_key_usage() + flush_vault_usage() -> ZERO WinError 5 / file corruption under 6 threads!
    with tempfile.TemporaryDirectory() as tmp:
        vp = Path(tmp) / "keys_vault.json"
        ks.save_vault({"schema": "S16_KEY_HUB_V1", "keys": [{"id": "k1", "key": "K1", "email": "a@g.com", "kind": "GROQ", "enabled": True, "uses": 0, "probe": {}}]}, vp)
        def _spam_rec(i: int):
            ks.record_key_usage("K1", "GROQ", "OK", 200, "GROQ", f"call-{i}", vault_path=vp)
        with ThreadPoolExecutor(max_workers=6) as ex:
            list(ex.map(_spam_rec, range(18)))
        ks.flush_vault_usage(vp)
        loaded_v = ks.load_vault(vp)
        check("V349-04: Concurrent 6-thread record_key_usage + atomic temp file succeeds with exact uses=18 (0 WinError 5)",
              loaded_v["keys"][0]["uses"] == 18, str(loaded_v["keys"][0]))

    # 4. Adaptive JPEG Q85 encoding produces valid JPEG bytes (0xFFD8) much smaller than PNG!
    img = np.full((600, 450, 3), 245, dtype=np.uint8)
    cv2.putText(img, "Question 1. Adaptive DPI JPEG Test", (20, 120), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (15, 15, 15), 2)
    ok, raw_png = cv2.imencode(".png", img); assert ok
    out_jpg = clean_scan_image(raw_png.tobytes(), keep_color=True, output_format="jpeg", trim_margins=False)
    check("V349-05: Adaptive clean_scan_image(output_format='jpeg') emits valid JPEG bytes (starts with FFD8)",
          out_jpg[:2] == b"\xff\xd8" and len(out_jpg) > 500, f"len={len(out_jpg)}")

    # 5. Parallel Vision OCR + TIER_C Degraded Upgrade + Dynamic Gemini recovery!
    with tempfile.TemporaryDirectory() as tmp:
        ckpt = Path(tmp) / "book.ocr.jsonl"
        # Pre-seed page 1 as TIER_A (Gemini) & page 2 as TIER_C (RapidOCR degraded)
        s3.append_checkpoint(ckpt, 1, "Question 1. Already high-quality Gemini page 1.", "gemini:VERTEX_V1:gemini-3.5-flash-lite", 96, "SHA1", TIER_A_GEMINI_VISION)
        s3.append_checkpoint(ckpt, 2, "Question 2. Degraded CPU page 2 text.", "rapidocr:cpu_onnx", 82, "SHA1", TIER_C_RAPIDOCR_CPU)
        upgraded_pages = []
        def mock_cloud(img_b, rotator, page_no, two_column=False, extra_hint=""):
            upgraded_pages.append(page_no)
            return f"Question {page_no}. Upgraded crisp Gemini Vision text with <u>ed</u>!", "gemini:VERTEX_V1:gemini-3.5-flash-lite"
        rot_v = KeyRotator(keys=["AQ.K1", "AQ.K2"], models=["gemini-3.5-flash-lite"])
        out_m = s3.ocr_pages_hybrid([(1, b"p1"), (2, b"p2"), (3, b"p3")], ckpt, rotator=rot_v, cloud_fn=mock_cloud, file_sha256="SHA1", max_workers=2, upgrade_degraded=True)
        check("V349-06: Parallel Vision skips TIER_A page 1, upgrades TIER_C page 2 & OCRs new page 3 -> all TIER_A!",
              1 not in upgraded_pages and 2 in upgraded_pages and 3 in upgraded_pages
              and all(out_m[p]["ocr_tier"] == TIER_A_GEMINI_VISION for p in (1, 2, 3)),
              f"upgraded={upgraded_pages}, tiers={[(p, out_m[p]['ocr_tier']) for p in (1,2,3)]}")

    # 6. Page Coverage Gate + Full-Book Answer-Key Linker (both MCQ & text answers!) + Adaptive Chunking
    q_low = [ExamQuestion(source_file="cg.pdf", page=38, question_no="1", stem="She ____ here.", options={"A": "is", "B": "are"})]
    cov_fail = check_page_coverage(241, q_low, "<!-- PAGE 39 -->\nQuestion 1. Still more exam questions here!")
    cov_ok = check_page_coverage(241, [ExamQuestion(source_file="cg.pdf", page=235, question_no="40", stem="Final Q?")], "")
    check("V349-07: Page Coverage Gate flags truncated 38/241 book & passes full 235/241 book",
          cov_fail["coverage_ok"] is False and "38/241" in cov_fail["warning"] and cov_ok["coverage_ok"] is True,
          f"fail={cov_fail}, ok={cov_ok}")

    q_txt_ans = [
        ExamQuestion(source_file="eb.pdf", question_no="1", stem="She (go) ____ to school.", options={}),
        ExamQuestion(source_file="eb.pdf", question_no="2", stem="They ____ happy. A. is B. are", options={"A": "is", "B": "are"}),
    ]
    md_with_keys = "Question 1...\nANSWER KEY\n1. goes\n2. B\n"
    n_linked = link_full_book_answer_keys(md_with_keys, q_txt_ans)
    check("V349-08: Full-Book Answer-Key Linker fills both text ('goes') & MCQ ('B') answers cleanly",
          n_linked == 2 and q_txt_ans[0].answer == "goes" and q_txt_ans[1].answer == "B",
          f"linked={n_linked}, q0={q_txt_ans[0].answer!r}, q1={q_txt_ans[1].answer!r}")

    # 7. Tiered Checkpoint PARTIAL_DEGRADED & chunking_signature invalidation (preserving .ocr.jsonl!)
    with tempfile.TemporaryDirectory() as tmp:
        td = Path(tmp)
        vault = td / "vault"; vault.mkdir()
        src_f = td / "book.pdf"; src_f.write_bytes(b"%PDF-tier-test")
        fsha, fsz = cv.compute_file_fingerprint(src_f)
        s3.append_checkpoint(vault / "book.ocr.jsonl", 1, "Question 1. Degraded CPU text line.", "rapidocr:cpu_onnx", 85, fsha, TIER_C_RAPIDOCR_CPU)
        cv.save_verified_file_certificate(
            vault, "book", "PDF_ANY", fsha, fsz, "<!-- PAGE 1 -->\nQuestion 1. Degraded CPU text line.",
            [ExamQuestion(source_file="book.pdf", page=1, question_no="1", stem="Degraded CPU text line.")],
            {"pages_total": 1, "pages_done": 1, "batches_total": 1, "batches_done": 1}, [1], 0, 0,
            degraded_ocr_pages=[1], page_coverage={"coverage_ok": True},
        )
        res_deg = cv.verify_file_checkpoint_full(src_f, "book", vault)
        check("V349-09: Tiered Checkpoint flags TIER_C files as PARTIAL_DEGRADED (never locks poisoned RapidOCR as FULL_VERIFIED!)",
              res_deg["status"] == "PARTIAL_DEGRADED" and res_deg.get("degraded_ocr_pages") == [1], str(res_deg))

    print(f"\nALL {passed}/{passed} S16 v3.49 (NHỊP 1) PARALLEL KEYLEASE, COVERAGE GATE & TIERED CP TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
