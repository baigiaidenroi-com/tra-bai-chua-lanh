#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Stage 1B: Universal Smart Intake — Auto-Discover & Classify PDF, DOCX, Images, TXT/MD, JSON, ZIP."""
from __future__ import annotations
from pathlib import Path
from typing import Any
import json
import re
import zipfile

SUPPORTED_IMAGE_EXTS = {".jpg", ".jpeg", ".jfif", ".png", ".webp", ".bmp", ".tif", ".tiff"}
SUPPORTED_TEXT_EXTS = {".txt", ".md"}
SUPPORTED_JSON_EXTS = {".json"}
SUPPORTED_ARCHIVE_EXTS = {".zip"}
MAX_ZIP_FILES = 120
MAX_ZIP_UNCOMPRESSED_BYTES = 200 * 1024 * 1024


def natural_sort_key(path: Path | str) -> list[Any]:
    """Sort file names naturally so Trang_2 comes before Trang_10."""
    parts = re.split(r"(\d+)", str(path).lower())
    return [int(p) if p.isdigit() else p for p in parts]


def _should_ignore_name(name: str) -> bool:
    low = name.lower()
    return (
        not name
        or name.startswith(("~$", ".", "_THA_", "_HUONG_DAN"))
        or low in ("desktop.ini", "thumbs.db", ".ds_store")
    )


def classify_input_file(fp: Path) -> str:
    """Classify any dropped file into an explicit processing route."""
    ext = fp.suffix.lower()
    if ext == ".docx":
        return "DOCX_DIGITAL"
    if ext == ".pdf":
        return "PDF_ANY"
    if ext in SUPPORTED_IMAGE_EXTS:
        return "IMAGE_PHOTO"
    if ext in SUPPORTED_TEXT_EXTS:
        return "TEXT_MARKDOWN"
    if ext in SUPPORTED_JSON_EXTS:
        return "JSON_DIRECT"
    if ext in SUPPORTED_ARCHIVE_EXTS:
        return "ARCHIVE_ZIP"
    if ext == ".doc":
        return "LEGACY_DOC"
    return "UNSUPPORTED"


def unpack_zip_safely(zip_path: Path, dest_dir: Path) -> tuple[list[Path], list[dict[str, str]]]:
    """Safely extract supported files from a dropped .zip with strict zip-slip & size guards."""
    extracted: list[Path] = []
    skipped: list[dict[str, str]] = []
    dest_resolved = dest_dir.resolve()
    total_bytes = 0
    try:
        with zipfile.ZipFile(zip_path, "r") as zf:
            for info in zf.infolist():
                if info.is_dir():
                    continue
                raw_name = info.filename.replace("\\", "/")
                if raw_name.startswith("__MACOSX/") or "/__MACOSX/" in raw_name:
                    continue
                raw_parts = [p for p in raw_name.split("/") if p]
                # Strict zip-slip check BEFORE building target path!
                if raw_name.startswith("/") or re.match(r"^[A-Za-z]:", raw_name) or ".." in raw_parts:
                    skipped.append({"file": f"{zip_path.name}/{raw_name}", "reason": "Chặn đường dẫn không an toàn (zip-slip)"})
                    continue
                base = raw_parts[-1] if raw_parts else ""
                if _should_ignore_name(base):
                    continue
                if len(extracted) >= MAX_ZIP_FILES:
                    skipped.append({"file": f"{zip_path.name}/{raw_name}", "reason": f"Vượt giới hạn {MAX_ZIP_FILES} tệp/ZIP"})
                    break
                total_bytes += int(info.file_size or 0)
                if total_bytes > MAX_ZIP_UNCOMPRESSED_BYTES:
                    skipped.append({"file": f"{zip_path.name}/{raw_name}", "reason": "Vượt giới hạn 200MB giải nén an toàn"})
                    break
                target = (dest_resolved / Path(*raw_parts)).resolve()
                if dest_resolved not in target.parents and target != dest_resolved:
                    skipped.append({"file": f"{zip_path.name}/{raw_name}", "reason": "Chặn đường dẫn không an toàn (zip-slip)"})
                    continue
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(zf.read(info))
                extracted.append(target)
    except Exception as exc:
        skipped.append({"file": zip_path.name, "reason": f"Tệp ZIP lỗi: {str(exc)[:120]}"})
    return sorted(extracted, key=natural_sort_key), skipped


def discover_and_classify_inputs(input_dir: Path, temp_root: Path | None = None) -> dict[str, Any]:
    """Recursively scan input_dir (including subfolders & .zip) and classify every file cleanly."""
    items: list[dict[str, Any]] = []
    skipped: list[dict[str, str]] = []
    counts: dict[str, int] = {}
    if not input_dir.is_dir():
        return {"items": items, "skipped": skipped, "counts": counts}

    raw_files = sorted(
        (p for p in input_dir.rglob("*") if p.is_file() and not _should_ignore_name(p.name)),
        key=natural_sort_key,
    )

    def _register(fp: Path, origin_label: str) -> None:
        route = classify_input_file(fp)
        if route == "LEGACY_DOC":
            skipped.append({"file": origin_label, "reason": "Tệp Word cũ .doc — hãy mở bằng Word -> Save As .docx để tách chuẩn 100%."})
            return
        if route == "UNSUPPORTED":
            skipped.append({"file": origin_label, "reason": f"Định dạng chưa hỗ trợ ({fp.suffix or 'không đuôi'})."})
            return
        counts[route] = counts.get(route, 0) + 1
        items.append({"path": fp, "route": route, "origin": origin_label})

    zip_idx = 0
    for fp in raw_files:
        rel = fp.relative_to(input_dir).as_posix()
        route = classify_input_file(fp)
        if route == "ARCHIVE_ZIP":
            if temp_root is None:
                skipped.append({"file": rel, "reason": "Bỏ qua ZIP ở chế độ chỉ soi nhanh."})
                continue
            zip_idx += 1
            sub_dir = temp_root / f"zip_{zip_idx:02d}_{fp.stem[:24]}"
            sub_dir.mkdir(parents=True, exist_ok=True)
            inner_files, z_skip = unpack_zip_safely(fp, sub_dir)
            skipped.extend(z_skip)
            for inner_p in inner_files:
                if classify_input_file(inner_p) == "ARCHIVE_ZIP":
                    skipped.append({"file": f"{rel}/{inner_p.name}", "reason": "Không hỗ trợ ZIP lồng ZIP."})
                    continue
                _register(inner_p, f"{rel}/{inner_p.relative_to(sub_dir).as_posix()}")
            continue
        _register(fp, rel)

    return {"items": items, "skipped": skipped, "counts": counts}


def load_direct_json_questions(json_path: Path, build_question_fn) -> list[Any]:
    """Load pre-formatted TS10/ExamBank JSON dropped into benchmark_input directly (0 AI tokens)."""
    raw_txt = json_path.read_text(encoding="utf-8-sig", errors="replace").strip()
    if not raw_txt:
        return []
    data = json.loads(raw_txt)
    rows = data if isinstance(data, list) else (data.get("items") or data.get("questions") or [])
    if not isinstance(rows, list):
        return []
    out: list[Any] = []
    for idx, row in enumerate(rows, 1):
        if not isinstance(row, dict):
            continue
        norm = dict(row)
        if "stem" not in norm and "prompt" in norm:
            norm["stem"] = norm["prompt"]
        if "explanation" not in norm and "explain_vi" in norm:
            norm["explanation"] = norm["explain_vi"]
        if "difficulty" not in norm and "level" in norm:
            norm["difficulty"] = norm["level"]
        if "question_no" not in norm:
            norm["question_no"] = str(idx)
        norm.setdefault("ai_model", "json_direct")
        q = build_question_fn(norm, source_file=json_path.name, page_hint=1)
        if q is not None:
            sc = str(row.get("source_citation") or "").strip()
            if sc:
                q.source_citation = sc
                q.source_confidence = str(row.get("source_confidence") or "MANUAL").strip()
            out.append(q)
    return out
