#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.46: Persistent checkpoints_vault, 6-Layer Full-Content Double-Check & Exact Resume."""
import json
import sys
import tempfile
from pathlib import Path
import docx

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

ROOT = Path(__file__).resolve().parents[1]
for p in (ROOT, ROOT / "scripts", ROOT / "ocr_studio"):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))


def run_tests() -> int:
    passed = 0

    def check(name: str, cond: bool, detail: str = "") -> None:
        nonlocal passed
        assert cond, f"FAIL [{name}]: {detail}"
        passed += 1
        print(f"  [PASS] {name}")

    print("=== S16 v3.46 PERSISTENT CHECKPOINT VAULT & 6-LAYER DOUBLE-CHECK RESUME SUITE ===")

    import deployer_cleanroom as dc
    from ocr_studio.modules import checkpoint_verifier as cv
    from ocr_studio.modules.stage4_exambank_extract import ExamQuestion

    with tempfile.TemporaryDirectory() as tmp:
        td = Path(tmp)
        vault = td / "checkpoints_vault"
        vault.mkdir()
        sample_f = td / "exam_hanoi.txt"
        sample_f.write_text("Question 1. She ____ to school. A. go B. goes\nQuestion 2. They ____ here. A. is B. are\n", encoding="utf-8")
        sha1, sz1 = cv.compute_file_fingerprint(sample_f)
        q1 = ExamQuestion(source_file="exam_hanoi.txt", question_no="1", stem="She ____ to school.", options={"A": "go", "B": "goes"}, answer="B")
        q2 = ExamQuestion(source_file="exam_hanoi.txt", question_no="2", stem="They ____ here.", options={"A": "is", "B": "are"}, answer="B")

        saved = cv.save_verified_file_certificate(
            vault, "exam_hanoi", "TEXT_MARKDOWN", sha1, sz1, sample_f.read_text(encoding="utf-8"),
            [q1, q2], {"pages_total": 1, "pages_done": 1, "batches_total": 0, "batches_done": 0}, [], 0, 0,
        )
        r_full = cv.verify_file_checkpoint_full(sample_f, "exam_hanoi", vault)
        check("V346-01: Full-content Double-Check returns FULL_VERIFIED (0s skip) when SHA + MD + Questions all match",
              saved is True and r_full["status"] == "FULL_VERIFIED" and len(r_full["questions"]) == 2, str(r_full))

        sample_f.write_text(sample_f.read_text(encoding="utf-8") + "Question 3. Extra Q.\n", encoding="utf-8")
        r_edit = cv.verify_file_checkpoint_full(sample_f, "exam_hanoi", vault)
        check("V346-02: Edited input file (same name, changed SHA-256) invalidates stale cert -> FRESH_RUN",
              r_edit["status"] == "FRESH_RUN" and "SHA-256" in r_edit["reason"], str(r_edit))

        pdf_f = td / "book.pdf"; pdf_f.write_bytes(b"%PDF-mock-content")
        psha, psz = cv.compute_file_fingerprint(pdf_f)
        ocr_jl = vault / "book.ocr.jsonl"
        ocr_jl.write_text(
            json.dumps({"page": 1, "engine": "gemini:VERTEX:3.5", "quality_score": 95, "markdown": "Question 1. Good OCR page 1 text.", "file_sha256": psha}) + "\n"
            + json.dumps({"page": 2, "engine": "error:ValueError", "quality_score": 0, "markdown": "", "file_sha256": psha}) + "\n"
            + '{"page": 3, "engine": "gemini", "markdo',
            encoding="utf-8",
        )
        valid_p, bad_ln, err_p = cv.load_verified_ocr_pages(ocr_jl, expected_file_sha=psha)
        r_part = cv.verify_file_checkpoint_full(pdf_f, "book", vault)
        not_saved = cv.save_verified_file_certificate(vault, "book", "PDF_ANY", psha, psz, "md", [q1], {"pages_total": 2, "pages_done": 2}, [1, 2], failed_ocr_pages=1, failed_batches=0)
        check("V346-03: Rejects error:ValueError & torn EOF line, keeps valid page 1 -> PARTIAL_RESUME (refuses false FULL cert!)",
              list(valid_p.keys()) == [1] and bad_ln == 1 and err_p == 1 and r_part["status"] == "PARTIAL_RESUME" and not_saved is False,
              f"valid={list(valid_p.keys())}, bad={bad_ln}, err={err_p}, part={r_part['status']}")

        ch_txt = "Question 1. First ____? A. a B. b\nQuestion 2. Second ____? A. c B. d"
        md_sha = cv.compute_extract_md_sha(ch_txt, sha1)
        ok_bad, _, why_bad = cv.is_valid_extract_chunk_record(ch_txt, {"md_sha": md_sha, "chunk": 1, "questions": [q1.model_dump()]}, md_sha)
        ok_good, qs_good, _ = cv.is_valid_extract_chunk_record(ch_txt, {"md_sha": md_sha, "chunk": 1, "questions": [q1.model_dump(), q2.model_dump()]}, md_sha)
        check("V346-04: Extract chunk verifier rejects partial chunk missing Q2 & accepts complete 2/2 chunk",
              ok_bad is False and "missing_qnos:2" in why_bad and ok_good is True and len(qs_good) == 2,
              f"bad=({ok_bad},{why_bad}), good=({ok_good},{len(qs_good)})")

        root_sim = td / "proj"
        (root_sim / "ocr_studio/checkpoints_vault").mkdir(parents=True)
        (root_sim / "ocr_studio/checkpoints_vault/keep_v2.verified.json").write_text('{"schema":"S16_CP_V2"}', encoding="utf-8")
        (root_sim / "ocr_studio/output/checkpoints").mkdir(parents=True)
        (root_sim / "ocr_studio/output/checkpoints/salvage.ocr.jsonl").write_text('{"page":1,"engine":"rapidocr:cpu_onnx","markdown":"Question 1. Valid text"}\n', encoding="utf-8")
        (root_sim / "ocr_studio/output/old.docx").write_bytes(b"old")
        dc.purge_stale_version_artifacts(root_sim)
        check("V346-05: Upgrade clean-slate PROTECTS checkpoints_vault/ 100%, salvages valid legacy .jsonl & wipes stale output/",
              (root_sim / "ocr_studio/checkpoints_vault/keep_v2.verified.json").is_file()
              and (root_sim / "ocr_studio/checkpoints_vault/salvage.ocr.jsonl").is_file()
              and not (root_sim / "ocr_studio/output/old.docx").exists())

        from ocr_studio import main as ocr_main
        inp_e2e = td / "e2e_in"; inp_e2e.mkdir()
        dx = inp_e2e / "mini_resume.docx"
        d = docx.Document()
        d.add_paragraph("Question 1. She ____ English daily. A. speaks  B. speak  C. spoke  D. speaking")
        d.save(str(dx))
        orig_cp = ocr_main.CHECKPOINT_DIR
        try:
            ocr_main.CHECKPOINT_DIR = td / "e2e_vault"
            r1 = ocr_main.run_full_pipeline(input_dir=inp_e2e, offline_only=True, export_docx=False, sync_ts10=False, sync_gas=False)
            r2 = ocr_main.run_full_pipeline(input_dir=inp_e2e, offline_only=True, export_docx=False, sync_ts10=False, sync_gas=False)
            st1 = (r1["report"].get("checkpoint_audit") or [{}])[0].get("status")
            st2 = (r2["report"].get("checkpoint_audit") or [{}])[0].get("status")
            check("V346-06: E2E 2-Run proves Run 1 = FRESH_RUN (saves cert) -> Run 2 = FULL_VERIFIED (instant 0s resume, same questions!)",
                  st1 == "FRESH_RUN" and st2 == "FULL_VERIFIED" and r1["report"]["total_unique"] == r2["report"]["total_unique"] == 1,
                  f"st1={st1}, st2={st2}, q1={r1['report']['total_unique']}, q2={r2['report']['total_unique']}")
        finally:
            ocr_main.CHECKPOINT_DIR = orig_cp

    print(f"\nALL {passed}/{passed} S16 v3.46 PERSISTENT CHECKPOINT & 6-LAYER DOUBLE-CHECK TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
