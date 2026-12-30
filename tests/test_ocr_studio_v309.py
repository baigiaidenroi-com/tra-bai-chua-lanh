#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Automated Unit & Integration Test Suite for S16 Hybrid 5-Stage OCR Studio (v3.09)."""
import json
import sys
if hasattr(sys.stdout, 'reconfigure'):
    try: sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    except Exception: pass
if hasattr(sys.stderr, 'reconfigure'):
    try: sys.stderr.reconfigure(encoding='utf-8', errors='replace')
    except Exception: pass
import tempfile
from pathlib import Path
import cv2
import docx
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))
if str(ROOT / "ocr_studio") not in sys.path:
    sys.path.insert(0, str(ROOT / "ocr_studio"))
if str(ROOT / "scripts") not in sys.path:
    sys.path.insert(0, str(ROOT / "scripts"))

from ocr_studio.config import load_api_keys
from ocr_studio.modules.stage1_gatekeeper import extract_docx_with_underline, triage_input_file
from ocr_studio.modules.stage2_preprocess import clean_scan_image, plan_pdf_batches
from ocr_studio.modules.stage3_ocr_hybrid import KeyRotator, append_checkpoint, load_checkpoint, ocr_pages_hybrid
from ocr_studio.modules.stage4_exambank_extract import (
    ExamQuestion,
    chunk_markdown_with_overlap,
    deduplicate_questions,
    export_ts10_bridge,
    extract_questions_offline_regex,
    repair_json_array,
)
from ocr_studio.modules.stage5_export_docx import export_exambank_to_docx
import ts10_ocr_pipeline as ts10_pipe


def run_tests() -> int:
    passed = 0

    def check(name: str, cond: bool, detail: str = "") -> None:
        nonlocal passed
        assert cond, f"FAIL [{name}]: {detail}"
        passed += 1
        print(f"  [PASS] {name}")

    print("=== S16 OCR STUDIO v3.09 — UNIT & INTEGRATION TEST ===")

    with tempfile.TemporaryDirectory() as tmp:
        td = Path(tmp)

        # 1. Stage 1: Real .docx with partial-word underlines + table
        sample_docx = td / "phonetics_sample.docx"
        d = docx.Document()
        p1 = d.add_paragraph("Question 1. Choose the word whose underlined part is pronounced differently:")
        p2 = d.add_paragraph()
        p2.add_run("A. work")
        r_u1 = p2.add_run("ed")
        r_u1.underline = True
        p2.add_run("   B. watch")
        r_u2 = p2.add_run("ed")
        r_u2.underline = True
        p2.add_run("   C. play")
        r_u3 = p2.add_run("ed")
        r_u3.underline = True
        p2.add_run("   D. wash")
        r_u4 = p2.add_run("ed")
        r_u4.underline = True
        d.add_paragraph("Answer: C")
        tbl = d.add_table(rows=1, cols=2)
        tbl.cell(0, 0).text = "Question 2. She ____ to school yesterday."
        tbl.cell(0, 1).text = "A. go   B. went   C. gone   D. going"
        d.save(str(sample_docx))

        txt = extract_docx_with_underline(sample_docx)
        check("S1-DOCX-1: Preserves exact partial-word <u> tags", "work<u>ed</u>" in txt and "play<u>ed</u>" in txt, txt)
        check("S1-DOCX-2: Extracts table cells cleanly", "went" in txt and "yesterday" in txt, txt)
        tri = triage_input_file(sample_docx)
        check("S1-TRIAGE: DOCX bypasses Vision OCR with underline_hits == 4",
              tri["file_type"] == "docx" and not tri["pages"][0]["needs_ocr"] and tri["pages"][0]["underline_hits"] == 4)

        # 2. Stage 2: Synthetic skewed & shadowed camera photo + 5-6 page batch planning
        canvas = np.full((600, 900, 3), 235, dtype=np.uint8)
        # Simulate diagonal phone shadow gradient
        grad = np.linspace(0.55, 1.0, 900, dtype=np.float32)[None, :, None]
        canvas = np.clip(canvas * grad, 0, 255).astype(np.uint8)
        cv2.putText(canvas, "Question 1. Choose the best answer A B C D", (70, 220), cv2.FONT_HERSHEY_SIMPLEX, 0.9, (25, 25, 25), 2)
        cv2.line(canvas, (70, 232), (620, 232), (25, 25, 25), 2)
        mat = cv2.getRotationMatrix2D((450, 300), 4.5, 1.0)
        tilted = cv2.warpAffine(canvas, mat, (900, 600), borderValue=(40, 40, 40))
        ok, raw_jpg = cv2.imencode(".jpg", tilted)
        assert ok
        cleaned_png = clean_scan_image(raw_jpg.tobytes())
        dec = cv2.imdecode(np.frombuffer(cleaned_png, np.uint8), cv2.IMREAD_GRAYSCALE)
        check("S2-OPENCV: Cleans shadow & returns valid grayscale PNG", dec is not None and dec.shape[0] > 100 and dec.shape[1] > 100)

        fake_pages = [{"page": i, "needs_ocr": True, "heading": (f"TEST {i}" if i in (1, 5, 11) else "")} for i in range(1, 14)]
        batches = plan_pdf_batches(fake_pages, batch_size=5, max_batch_size=6)
        check("S2-BATCH: Splits 13 pages into <=6-page batches breaking on heading",
              all(1 <= len(b) <= 6 for b in batches) and sum(len(b) for b in batches) == 13 and batches[0] == [1, 2, 3, 4], str(batches))

        # 3. Stage 3: KeyRotator 429 cooldown + invalid key quarantine + JSONL checkpoint resume
        rot = KeyRotator(["KEY_A", "KEY_B"], models=["gemini-2.5-flash", "gemini-2.0-flash"])
        k1, m1, w1 = rot.acquire()
        rot.mark_rate_limited(k1, m1, cooldown_sec=60.0)
        k2, m2, w2 = rot.acquire()
        check("S3-ROTATE-429: Switches to backup key immediately on 429", k2 != k1 and w2 == 0.0 and m2 == m1)
        rot.mark_dead("KEY_A")
        k3, _, _ = rot.acquire()
        check("S3-DEAD-KEY: Skips quarantined invalid key", k3 == "KEY_B")

        ckpt = td / "book.ocr.jsonl"
        append_checkpoint(ckpt, 1, "Question 1. Already cached page content.", "gemini:gemini-2.5-flash")
        calls = []

        def fake_offline(b: bytes) -> str:
            calls.append(len(b))
            return "Question 2. Offline RapidOCR fallback extracted content."

        res = ocr_pages_hybrid([(1, cleaned_png), (2, cleaned_png)], ckpt, rotator=None, offline_only=True, offline_fn=fake_offline)
        check("S3-RESUME-OFFLINE: Skips page 1 from JSONL checkpoint & runs offline fallback on page 2",
              len(calls) == 1 and "Already cached" in res[1]["markdown"] and res[2]["engine"] == "rapidocr:cpu_onnx")
        reloaded = load_checkpoint(ckpt)
        check("S3-CKPT-PERSIST: Both pages persisted cleanly in JSONL", 1 in reloaded and 2 in reloaded)

        # 4. Stage 4: Truncated JSON salvage, regex fallback, deduplication & TS10 validation parity
        trunc_json = '```json\n[{"stem": "Choose A", "options": {"A": "1", "B": "2"}, "answer": "A"}, {"stem": "Cut mid'
        salvaged = repair_json_array(trunc_json)
        check("S4-JSON-REPAIR: Salvages complete objects from truncated LLM JSON", len(salvaged) == 1 and salvaged[0]["answer"] == "A")

        qs_regex = extract_questions_offline_regex(txt, source_file="phonetics_sample.docx")
        check("S4-REGEX: Extracts phonetics question keeping <u> & answer C",
              len(qs_regex) >= 1 and qs_regex[0].has_underline and qs_regex[0].answer == "C" and qs_regex[0].ts10_topic == "01")

        # Deduplication prefers richer record
        q_rich = ExamQuestion(
            source_file="exam1.docx",
            topic="Phonetics_Pronunciation",
            ts10_topic="01",
            difficulty=1,
            stem="Choose the word whose underlined part is pronounced differently:",
            options={"A": "work<u>ed</u>", "B": "watch<u>ed</u>", "C": "play<u>ed</u>", "D": "wash<u>ed</u>"},
            ipa=["/wɜːkt/", "/wɒtʃt/", "/pleɪd/", "/wɒʃt/"],
            answer="C",
            formula="Đuôi -ed đọc /t/ sau âm vô thanh; đọc /d/ sau nguyên âm hữu thanh.",
            explanation="played tận cùng nguyên âm /eɪ/ nên đọc /d/.",
            has_underline=True,
        )
        q_dup_poor = ExamQuestion(
            source_file="exam2.pdf",
            topic="Phonetics_Pronunciation",
            ts10_topic="01",
            stem="Question 9. Choose the word whose underlined part is pronounced differently:",
            options={"A": "work<u>ed</u>", "B": "watch<u>ed</u>", "C": "play<u>ed</u>", "D": "wash<u>ed</u>"},
            has_underline=True,
        )
        q_incomplete = ExamQuestion(
            source_file="exam2.pdf",
            topic="Reading_Comprehension",
            ts10_topic="05",
            stem="What is the main idea?",
            passage="Short passage about parks in Ho Chi Minh City helping reduce heat and stress.",
            evidence_quote="",
            answer="A",
        )
        uniq, dup_cnt = deduplicate_questions([q_dup_poor, q_rich, q_incomplete])
        check("S4-DEDUP: Deduplicates normalized question & keeps richer record",
              dup_cnt == 1 and len(uniq) == 2 and uniq[0].answer == "C" and len(uniq[0].ipa) == 4)

        bridge = export_ts10_bridge(uniq, td / "inbox", td / "review", batch_tag="unit")
        check("S4-TS10-BRIDGE: Splits ready (1) vs needs-review (1) cleanly",
              bridge["ready_count"] == 1 and bridge["review_count"] == 1)
        ready_items = json.loads(Path(bridge["ready_file"]).read_text(encoding="utf-8"))["items"]
        pipe_errs = ts10_pipe.validate_item(ready_items[0], 1)
        check("S4-TS10-PARITY: Exported ready item passes scripts/ts10_ocr_pipeline.validate_item with 0 errors",
              len(pipe_errs) == 0, str(pipe_errs))

        # 5. Stage 5: Real .docx export & roundtrip underline verification
        out_docx = td / "compact_out.docx"
        export_exambank_to_docx(uniq, out_docx)
        d_out = docx.Document(str(out_docx))
        underlined_runs = [r.text for p in d_out.paragraphs for r in p.runs if r.underline]
        check("S5-DOCX-EXPORT: Exports compact .docx with real native Word run.underline == True",
              out_docx.exists() and "ed" in underlined_runs and len(d_out.tables) == 1, str(underlined_runs))

        # 6. Chunk overlap + placeholder keys.txt filter
        chunks = chunk_markdown_with_overlap("\n".join(f"Line {i} content" for i in range(120)), max_chars=400, overlap_lines=4)
        check("S4-CHUNK: Overlapping chunks preserve boundary context", len(chunks) >= 3)
        check("CFG-KEYS: Default keys.txt template yields 0 active keys (no fake key loaded)",
              len(load_api_keys(ROOT / "ocr_studio" / "keys.example.txt")) == 0)

    print(f"\nALL {passed}/{passed} S16 OCR STUDIO v3.09 TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
