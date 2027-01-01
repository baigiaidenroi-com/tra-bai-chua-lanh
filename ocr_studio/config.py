#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Central configuration for S16 Hybrid 5-Stage OCR -> ExamBank Studio (v3.55)."""
from __future__ import annotations
from pathlib import Path
import shutil

OCR_STUDIO_VERSION = "v3.55"
BASE_DIR = Path(__file__).resolve().parent
S16_ROOT = BASE_DIR.parent
INPUT_DIR = BASE_DIR / "benchmark_input"
BENCHMARK_SAMPLES_DIR = BASE_DIR / "benchmark_samples_auto"
OUTPUT_DIR = BASE_DIR / "output"
CHECKPOINT_DIR = BASE_DIR / "checkpoints_vault"
KEYS_FILE = BASE_DIR / "keys.txt"
KEYS_EXAMPLE_FILE = BASE_DIR / "keys.example.txt"
TS10_INBOX_DIR = S16_ROOT / "RAW_OCR_TS10" / "01_CHO_XU_LY"

# Hardware-tuned defaults for Windows i5-8250U / 12GB RAM / MX130 2GB VRAM
PDF_RENDER_DPI = 220
ADAPTIVE_DPI_CLEAR = 200
ADAPTIVE_DPI_PHONETIC = 300
PARALLEL_API_WORKERS = 5
PARALLEL_REPAIR_WORKERS = 4
CHUNKING_SIGNATURE = "V349_ADAPTIVE_SKEL"
MAX_IMAGE_EDGE_PX = 2200
SIGN_UPSCALE_MIN_PX = 420
PAGES_PER_BATCH = 5
MAX_PAGES_PER_BATCH = 6
MIN_TEXT_CHARS_PER_PAGE = 80
EXTRACT_CHUNK_CHARS = 3600
EXTRACT_OVERLAP_LINES = 12

# Stage 2-4 GĐ2 practical tuning & 5-Gate Audit parameters
HEADER_FOOTER_MIN_PAGES = 4
HEADER_FOOTER_REPEAT_RATIO = 0.40
QUALITY_REOCR_THRESHOLD = 75
MAX_REOCR_PASSES = 1
MAX_SURGICAL_REPAIR_PASSES = 2
SURGICAL_MICRO_BATCH_SIZE = 6

# Primary Cloud OCR models (Model-First rotation with key pool)
GEMINI_MODELS = [
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
    "gemini-2.0-flash",
]

SUPPORTED_IMAGE_EXTS = {".jpg", ".jpeg", ".jfif", ".png", ".webp", ".bmp", ".tif", ".tiff"}
SUPPORTED_DOC_EXTS = {".docx", ".pdf", ".txt", ".md", ".json", ".zip"} | SUPPORTED_IMAGE_EXTS

EXAM_TOPICS = [
    "Phonetics_Pronunciation",
    "Phonetics_Stress",
    "Vocabulary_Collocation",
    "Word_Formation",
    "Prepositions_PhrasalVerbs",
    "Grammar_Tenses_Structures",
    "Error_Identification",
    "Communication_Speaking",
    "Reading_Cloze",
    "Reading_Comprehension",
    "Sentence_Transformation",
    "Signs_Notices",
    "Dictionary_Entry",
    "Other",
]

TOPIC_TO_TS10_ID = {
    "Phonetics_Pronunciation": "01",
    "Phonetics_Stress": "02",
    "Vocabulary_Collocation": "03",
    "Prepositions_PhrasalVerbs": "03",
    "Grammar_Tenses_Structures": "03",
    "Error_Identification": "03",
    "Communication_Speaking": "03",
    "Signs_Notices": "04",
    "Reading_Comprehension": "05",
    "Reading_Cloze": "06",
    "Word_Formation": "07",
    "Dictionary_Entry": "08",
    "Sentence_Transformation": "09",
    "Other": "03",
}

TS10_TOPIC_LABELS = {
    "01": "Phát âm (Phonetics)",
    "02": "Trọng âm (Word Stress)",
    "03": "Từ vựng & Ngữ pháp (MCQ)",
    "04": "Biển báo & Thông báo (Signs)",
    "05": "Đọc hiểu True/False & MCQ",
    "06": "Đọc điền từ (Guided Cloze)",
    "07": "Từ loại (Word Formation)",
    "08": "Tra từ điển (Dictionary Entry)",
    "09": "Viết lại câu (Transformation)",
}


def ensure_keys_file(keys_file: Path | None = None) -> Path:
    """Create local keys.txt from keys.example.txt if missing (never overwrites existing keys)."""
    target = keys_file or KEYS_FILE
    if not target.exists() and KEYS_EXAMPLE_FILE.exists():
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(KEYS_EXAMPLE_FILE, target)
    return target


def load_api_keys(keys_file: Path | None = None) -> list[str]:
    """Load active AQ. & AIza API keys from keys_vault.json (or explicit keys_file fallback)."""
    if keys_file is not None:
        if not keys_file.exists():
            return []
        seen: set[str] = set()
        keys: list[str] = []
        for raw in keys_file.read_text(encoding="utf-8-sig", errors="replace").splitlines():
            s = raw.strip()
            if not s or s.startswith("#") or "DAN_KEY" in s.upper() or "KEY_CUA_THAY" in s.upper():
                continue
            if s not in seen:
                seen.add(s)
                keys.append(s)
        return keys
    try:
        try:
            from modules.key_hub_store import get_active_keys_and_models
        except ImportError:
            from ocr_studio.modules.key_hub_store import get_active_keys_and_models
        k_list, _ = get_active_keys_and_models()
        return k_list
    except Exception:
        return load_api_keys(KEYS_FILE)


def load_all_key_pools() -> dict[str, list[str]]:
    """Return separated active Gemini (AQ./AIza) & Groq (gsk_) pools from AI Key Hub Pro."""
    try:
        try:
            from modules.key_hub_groq import GROQ_TEXT_MODELS, GROQ_VISION_MODELS
            from modules.key_hub_store import get_active_pools
        except ImportError:
            from ocr_studio.modules.key_hub_groq import GROQ_TEXT_MODELS, GROQ_VISION_MODELS
            from ocr_studio.modules.key_hub_store import get_active_pools
        p = get_active_pools()
        return {
            "gemini_keys": p["gemini_keys"],
            "gemini_models": p["gemini_models"],
            "groq_keys": p["groq_keys"],
            "groq_text_models": list(p.get("groq_live_models") or GROQ_TEXT_MODELS),
            "groq_vision_models": list(GROQ_VISION_MODELS),
        }
    except Exception:
        return {
            "gemini_keys": load_api_keys(KEYS_FILE),
            "gemini_models": list(GEMINI_MODELS),
            "groq_keys": [],
            "groq_text_models": ["llama-3.3-70b-versatile", "qwen/qwen3-32b", "llama-3.1-8b-instant"],
            "groq_vision_models": ["meta-llama/llama-4-scout-17b-16e-instruct"],
        }


def load_key_pool_and_models() -> tuple[list[str], list[str]]:
    """Return (active_gemini_keys, gemini_model_ids) from Web AI Key Hub Pro vault."""
    p = load_all_key_pools()
    return p["gemini_keys"], p["gemini_models"]
