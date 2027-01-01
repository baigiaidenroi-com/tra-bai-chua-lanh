#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.45: RapidOCR NumPy ndarray Box Fix, Groq Vision Auto-JPEG & TeeStream/Win32 Auto-Open Log Folder."""
import sys
import tempfile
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

    print("=== S16 v3.45 RAPIDOCR NDARRAY, GROQ VISION & AUTO-OPEN LOG FOLDER SUITE ===")

    from ocr_studio.modules import stage3_ocr_hybrid as s3
    from ocr_studio.modules.flight_logger import OcrFlightLogger

    # 1. RapidOCR v2/v3 returns np.ndarray boxes of shape (4, 2) -> MUST NOT raise ValueError truth ambiguity!
    np_box_1 = np.array([[10.0, 20.0], [180.0, 20.0], [180.0, 40.0], [10.0, 40.0]], dtype=np.float32)
    np_box_2 = np.array([[10.0, 60.0], [220.0, 60.0], [220.0, 80.0], [10.0, 80.0]], dtype=np.float32)
    sorted_txt = s3._sort_rapidocr_reading_order([[np_box_2, "Question 2. Second line"], [np_box_1, "Question 1. First line"]])
    check("V345-01: _sort_rapidocr_reading_order handles real NumPy ndarray (4,2) boxes with ZERO truth ambiguity crash",
          sorted_txt.splitlines() == ["Question 1. First line", "Question 2. Second line"], repr(sorted_txt))

    # 2. Mock RapidOCR v3 output object with .boxes = np.ndarray(N, 4, 2) & .txts = tuple
    class FakeRapidOut:
        boxes = np.stack([np_box_1, np_box_2], axis=0)
        txts = ("Question 1. First line", "Question 2. Second line")

    orig_singleton = s3._RAPID_OCR_SINGLETON
    try:
        s3._RAPID_OCR_SINGLETON = lambda _b: FakeRapidOut()
        res_cpu = s3.ocr_offline_cpu_onnx(b"fake_png")
        check("V345-02: ocr_offline_cpu_onnx works cleanly on RapidOCR v3 numpy.ndarray boxes",
              "Question 1. First line" in res_cpu and "Question 2. Second line" in res_cpu, repr(res_cpu))
    finally:
        s3._RAPID_OCR_SINGLETON = orig_singleton

    # 3. Exhausted Gemini rotator skips redundant attempts after 1 notice & falls straight through to CPU cleanly!
    rot = s3.KeyRotator(keys=["AQ.MOCK_EXHAUSTED"], models=["gemini-3.5-flash-lite"])
    rot.mark_rate_limited("AQ.MOCK_EXHAUSTED", "gemini-3.5-flash-lite", cooldown_sec=3600.0)
    with tempfile.TemporaryDirectory() as tmp:
        ckpt = Path(tmp) / "c.jsonl"
        out_map = s3.ocr_pages_hybrid(
            [(1, b"p1"), (2, b"p2"), (3, b"p3")],
            ckpt, rotator=rot, offline_only=False,
            offline_fn=lambda _b: "Question 1. Recovered via CPU ONNX cleanly.",
        )
        check("V345-03: Exhausted Gemini pool immediately routes to fallback without 200x No-attempts spam",
              getattr(rot, "_exhausted_notice_done", False) is True
              and all(out_map[p]["engine"] == "rapidocr:cpu_onnx" for p in (1, 2, 3)), str(out_map))

    # 4. OcrFlightLogger TeeStream captures ALL stdout actions + page WARN/ERR + Interrupted (Red X / Ctrl+C) diag!
    with tempfile.TemporaryDirectory() as tmp:
        fl = OcrFlightLogger(run_tag="V345_TEE", log_root=Path(tmp), auto_open_folder=False)
        fl.install_runtime_hooks()
        try:
            print("[Tệp 1/8] Test action line recorded live")
            print("    [WARN] Trang 1: Simulated Groq Vision 429 warning")
            print("    [ERR] Trang 1: Simulated page error line")
        finally:
            fl.uninstall_runtime_hooks()
        err_p = fl.finalize_interrupted(reason="TAT_NGANG_CUA_SO_CMD_X")
        live_txt = fl.live_path.read_text(encoding="utf-8")
        err_txt = Path(err_p).read_text(encoding="utf-8")
        check("V345-04: FlightLogger TeeStream records ALL stdout actions + page WARN/ERR & writes FULL diag on force-close (Red X)",
              "Test action line recorded live" in live_txt
              and "Simulated Groq Vision 429 warning" in err_txt
              and "Simulated page error line" in err_txt
              and "TAT_NGANG_CUA_SO_CMD_X" in err_txt,
              f"err_p={err_p}")

    # 5. Verify Groq Vision auto-JPEG compression & Win32 SetConsoleCtrlHandler wiring
    kg_src = (ROOT / "ocr_studio/modules/key_hub_groq.py").read_text(encoding="utf-8")
    fl_src = (ROOT / "ocr_studio/modules/flight_logger.py").read_text(encoding="utf-8")
    b6_src = (ROOT / "6_NAP_DE_OCR_TS10.bat").read_bytes().decode("utf-8", errors="replace")
    check("V345-05: Groq Vision compresses >650KB PNG -> JPEG; Win32 SetConsoleCtrlHandler & BAT auto-open _LOGS_HE_THONG",
          "if len(image_bytes) > 650_000:" in kg_src and "image/jpeg" in kg_src
          and "SetConsoleCtrlHandler" in fl_src and "explorer.exe" in fl_src
          and "--open-log-folder" in b6_src and 'explorer "_LOGS_HE_THONG"' in b6_src)

    print(f"\nALL {passed}/{passed} S16 v3.45 RAPIDOCR NDARRAY, GROQ VISION & AUTO-LOG FOLDER TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
