#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Stage 1: Gatekeeper - DOCX (<u>), PDF char-level <u>, banded XY-Cut 2-col & H/F strip."""
from __future__ import annotations
from collections import Counter
from pathlib import Path
from typing import Any
import re
import xml.etree.ElementTree as ET
import zipfile

W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
NS_MAP = {"w": W_NS}

CHAPTER_RX = re.compile(
    r"^(?:UNIT|TEST|PART|SECTION|TOPIC|CH[UƯ][OƠ]NG|CHUY[EÊ]N\s*[DĐ][EỀ]|[DĐ][EỀ]\s*(?:S[OỐ]|THI|LUY[EỆ]N)?\s*\d+)\b",
    re.IGNORECASE,
)
PHONETIC_HINT_RX = re.compile(
    r"(?:underlined\s+part|pronounced\s+differently|ph[aá]t\s*[aâ]m\s+kh[aá]c|g[aạ]ch\s+ch[aâ]n)",
    re.IGNORECASE,
)
BROKEN_FONT_RX = re.compile(r"(?:\ufffd|\(cid:\d+\)|[\x00-\x08\x0b\x0c\x0e-\x1f])")
PAGE_NUM_RX = re.compile(r"^(?:trang|page|p\.)?\s*\d{1,4}(?:\s*/\s*\d{1,4})?$", re.IGNORECASE)
CONTENT_PROTECT_RX = re.compile(
    r"^(?:question|c[aâ]u|\d{1,3}[\.\)]|[A-D][\.\)]|answer|[dđ][aá]p\s*[aá]n)\b",
    re.IGNORECASE,
)


def _clean_underline_tags(text: str) -> str:
    """Merge adjacent <u>a</u><u>b</u> tags and strip empty <u></u> wrappers."""
    out = re.sub(r"</u><u>", "", text)
    out = re.sub(r"<u>(\s*)</u>", r"\1", out)
    out = re.sub(r"<u>(\s+)", r"\1<u>", out)
    out = re.sub(r"(\s+)</u>", r"</u>\1", out)
    return out


def _walk_paragraph_runs(node: ET.Element, buf: list[str]) -> None:
    """Walk w:p children skipping nested w:txbxContent so floating textboxes never duplicate."""
    for child in list(node):
        tag = child.tag
        if tag.endswith(("}txbxContent", "}del", "}Fallback", "}instrText", "}fldInstrText")):
            continue
        if tag == f"{{{W_NS}}}r":
            rpr = child.find("w:rPr", NS_MAP)
            u_el = rpr.find("w:u", NS_MAP) if rpr is not None else None
            u_val = (u_el.attrib.get(f"{{{W_NS}}}val", "single") if u_el is not None else "").lower()
            is_u = u_el is not None and u_val != "none"
            for rch in list(child):
                rtag = rch.tag
                if rtag == f"{{{W_NS}}}t" and rch.text:
                    buf.append(f"<u>{rch.text}</u>" if (is_u and rch.text.strip()) else rch.text)
                elif rtag == f"{{{W_NS}}}tab":
                    buf.append(" ")
                elif rtag == f"{{{W_NS}}}br":
                    buf.append("\n")
        else:
            _walk_paragraph_runs(child, buf)


def _format_xml_paragraph(p_el: ET.Element) -> str:
    buf: list[str] = []
    _walk_paragraph_runs(p_el, buf)
    joined = _clean_underline_tags("".join(buf))
    lines = [re.sub(r"[ \t]+", " ", ln).strip() for ln in joined.split("\n")]
    return "\n".join(ln for ln in lines if ln)


def _collect_txbx_paragraphs(node: ET.Element, seen_paras: set[int], lines: list[str]) -> None:
    """Collect floating textbox paragraphs while skipping mc:Fallback duplicates & w:del."""
    for ch in list(node):
        if ch.tag.endswith(("}Fallback", "}del")):
            continue
        if ch.tag.endswith("}txbxContent"):
            for p in ch.findall("w:p", NS_MAP):
                if id(p) not in seen_paras:
                    seen_paras.add(id(p))
                    ps = _format_xml_paragraph(p)
                    if ps:
                        lines.append(ps)
        else:
            _collect_txbx_paragraphs(ch, seen_paras, lines)


def extract_docx_with_underline(filepath: Path) -> str:
    """Extract paragraphs, tables & floating textboxes from DOCX preserving <u> tags (0 dup)."""
    lines: list[str] = []
    seen_paras: set[int] = set()
    with zipfile.ZipFile(filepath, "r") as zf:
        xml_bytes = zf.read("word/document.xml")
    root = ET.fromstring(xml_bytes)
    body = root.find("w:body", NS_MAP)
    if body is None:
        return ""

    for child in list(body):
        tag = child.tag
        if tag == f"{{{W_NS}}}p":
            seen_paras.add(id(child))
            s = _format_xml_paragraph(child)
            if s:
                lines.append(s)
        elif tag == f"{{{W_NS}}}tbl":
            for row in child.findall(".//w:tr", NS_MAP):
                cells: list[str] = []
                for tc in row.findall("w:tc", NS_MAP):
                    c_parts = []
                    for p in tc.findall(".//w:p", NS_MAP):
                        seen_paras.add(id(p))
                        ps = _format_xml_paragraph(p)
                        if ps:
                            c_parts.append(ps)
                    cells.append(" ".join(c_parts).strip())
                if any(cells):
                    lines.append(" | ".join(cells))
        _collect_txbx_paragraphs(child, seen_paras, lines)

    return "\n".join(lines)


def sort_two_column_blocks(blocks: list[tuple[float, float, float, float, str]], page_width: float) -> tuple[str, bool]:
    """True horizontal-band XY-Cut: full-width banners split page into bands; each band sorts L->R."""
    clean = [b for b in blocks if len(b) >= 5 and str(b[4]).strip()]
    if not clean:
        return "", False
    pw = max(1.0, float(page_width or 1.0))
    left_all = [b for b in clean if b[2] <= pw * 0.55]
    right_all = [b for b in clean if b[0] >= pw * 0.45]
    is_two_col = len(left_all) >= 2 and len(right_all) >= 2 and (len(left_all) + len(right_all)) >= max(4, int(len(clean) * 0.50))
    if not is_two_col:
        ordered = sorted(clean, key=lambda b: (round(b[1] / 6.0), b[0]))
        return "\n".join(str(b[4]).strip() for b in ordered), False

    left_ids = {id(b) for b in left_all}
    right_ids = {id(b) for b in right_all}
    spans = sorted([b for b in clean if id(b) not in left_ids and id(b) not in right_ids], key=lambda b: (b[1], b[0]))
    cols = [b for b in clean if id(b) in left_ids or id(b) in right_ids]

    # Cut vertical axis at each full-span banner so mid-page section headings stay in place
    ordered: list[tuple[float, float, float, float, str]] = []
    y_cursor = -1e9
    for sp in spans:
        band = [b for b in cols if y_cursor <= b[1] < sp[1]]
        b_left = sorted([b for b in band if id(b) in left_ids], key=lambda b: (round(b[1] / 6.0), b[0]))
        b_right = sorted([b for b in band if id(b) in right_ids], key=lambda b: (round(b[1] / 6.0), b[0]))
        ordered.extend(b_left)
        ordered.extend(b_right)
        ordered.append(sp)
        y_cursor = sp[1]

    tail_band = [b for b in cols if b[1] >= y_cursor]
    ordered.extend(sorted([b for b in tail_band if id(b) in left_ids], key=lambda b: (round(b[1] / 6.0), b[0])))
    ordered.extend(sorted([b for b in tail_band if id(b) in right_ids], key=lambda b: (round(b[1] / 6.0), b[0])))
    return "\n".join(str(b[4]).strip() for b in ordered), True


def _normalize_hf_key(line: str) -> str:
    s = re.sub(r"\d+", "#", (line or "").strip().lower())
    return re.sub(r"\s+", " ", s)


def strip_repeated_headers_footers(
    pages_meta: list[dict[str, Any]],
    min_pages: int = 4,
    repeat_ratio: float = 0.40,
) -> int:
    """Remove recurring book headers, footers & standalone page numbers without touching questions."""
    text_pages = [p for p in pages_meta if not p.get("needs_ocr") and (p.get("raw_text") or "").strip()]
    if len(text_pages) < min_pages:
        return 0
    top_counts: Counter[str] = Counter()
    bot_counts: Counter[str] = Counter()
    for p in text_pages:
        lines = [ln.strip() for ln in p["raw_text"].splitlines() if ln.strip()]
        if not lines:
            continue
        if len(lines[0]) <= 95 and not CONTENT_PROTECT_RX.match(lines[0]):
            top_counts[_normalize_hf_key(lines[0])] += 1
        if len(lines[-1]) <= 95 and not CONTENT_PROTECT_RX.match(lines[-1]):
            bot_counts[_normalize_hf_key(lines[-1])] += 1

    threshold = max(3, int(len(text_pages) * repeat_ratio))
    bad_top = {k for k, v in top_counts.items() if v >= threshold}
    bad_bot = {k for k, v in bot_counts.items() if v >= threshold}

    removed = 0
    for p in text_pages:
        lines = [ln for ln in p["raw_text"].splitlines() if ln.strip()]
        if lines and not CONTENT_PROTECT_RX.match(lines[0].strip()) and (
            _normalize_hf_key(lines[0]) in bad_top or PAGE_NUM_RX.match(lines[0].strip())
        ):
            lines.pop(0)
            removed += 1
        if lines and not CONTENT_PROTECT_RX.match(lines[-1].strip()) and (
            _normalize_hf_key(lines[-1]) in bad_bot or PAGE_NUM_RX.match(lines[-1].strip())
        ):
            lines.pop()
            removed += 1
        p["raw_text"] = "\n".join(lines).strip()
    return removed


def _char_is_underlined(bbox: tuple[float, float, float, float], segs: list[tuple[float, float, float]]) -> bool:
    x0, _, x1, y1 = bbox
    cx = (x0 + x1) * 0.5
    for ux0, ux1, uy in segs:
        if (y1 - 2.5) <= uy <= (y1 + 4.5) and (ux0 - 0.8) <= cx <= (ux1 + 0.8):
            return True
    return False


def _recover_pdf_underlines(page, two_column: bool = False) -> tuple[str, int]:
    """Recover exact character-level horizontal vector underlines (e.g. work<u>ed</u>) on digital PDFs."""
    underline_segs: list[tuple[float, float, float]] = []
    try:
        for dr in page.get_drawings():
            rect = dr.get("rect")
            if not rect:
                continue
            w = rect.x1 - rect.x0
            h = rect.y1 - rect.y0
            if 2.0 <= w <= 180.0 and h <= 2.5:
                underline_segs.append((rect.x0, rect.x1, (rect.y0 + rect.y1) / 2.0))
    except Exception:
        pass

    if not underline_segs:
        if two_column:
            blocks = [(b[0], b[1], b[2], b[3], b[4]) for b in page.get_text("blocks") if len(b) >= 5]
            ordered_txt, _ = sort_two_column_blocks(blocks, float(page.rect.width or 1.0))
            return ordered_txt, 0
        return page.get_text("text").strip(), 0

    rawdict = page.get_text("rawdict")
    line_blocks: list[tuple[float, float, float, float, str]] = []
    u_spans = 0
    for blk in rawdict.get("blocks", []):
        if blk.get("type") != 0:
            continue
        for ln in blk.get("lines", []):
            lb = ln.get("bbox") or (0.0, 0.0, 0.0, 0.0)
            parts: list[str] = []
            for sp in ln.get("spans", []):
                for ch in sp.get("chars", []):
                    c = ch.get("c") or ""
                    cb = ch.get("bbox")
                    if not c:
                        continue
                    if cb and c.strip() and _char_is_underlined(cb, underline_segs):
                        parts.append(f"<u>{c}</u>")
                    else:
                        parts.append(c)
            cleaned = _clean_underline_tags("".join(parts)).strip()
            if cleaned:
                u_spans += cleaned.count("<u>")
                line_blocks.append((lb[0], lb[1], lb[2], lb[3], cleaned))

    if not line_blocks:
        return page.get_text("text").strip(), 0
    if two_column:
        ordered_txt, _ = sort_two_column_blocks(line_blocks, float(page.rect.width or 1.0))
        return ordered_txt, u_spans
    ordered_txt = "\n".join(b[4] for b in sorted(line_blocks, key=lambda item: (round(item[1] / 6.0), item[0]))).strip()
    return ordered_txt, u_spans


def _detect_heading(text: str) -> str:
    for ln in text.splitlines()[:10]:
        s = ln.strip()
        if s and CHAPTER_RX.search(s):
            return s[:90]
    return ""


def _image_coverage_ratio(page) -> float:
    try:
        page_area = max(1.0, float(page.rect.width * page.rect.height))
        img_area = 0.0
        for info in page.get_image_info(xrefs=False):
            bbox = info.get("bbox")
            if bbox and len(bbox) == 4:
                img_area += max(0.0, (bbox[2] - bbox[0]) * (bbox[3] - bbox[1]))
        return min(1.0, img_area / page_area)
    except Exception:
        return 0.0


def _classify_pdf_fallback_pypdf(filepath: Path, min_chars: int = 80) -> list[dict[str, Any]]:
    """Fallback PDF inspector when PyMuPDF is not installed (minimal CI sandboxes)."""
    from pypdf import PdfReader

    reader = PdfReader(str(filepath))
    if reader.is_encrypted and not reader.decrypt(""):
        raise RuntimeError(f"PDF bị khóa mật khẩu mở tệp: {filepath.name}")
    results: list[dict[str, Any]] = []
    for idx, page in enumerate(reader.pages):
        raw_plain = (page.extract_text() or "").strip()
        char_count = len(raw_plain)
        img_cnt = len(getattr(page, "images", []) or [])
        reasons: list[str] = []
        if char_count < min_chars:
            reasons.append("low_text")
        if img_cnt >= 1 and char_count < 250:
            reasons.append("scan_image")
        if PHONETIC_HINT_RX.search(raw_plain):
            reasons.append("phonetic_underline_vision")
        needs_ocr = bool(reasons)
        results.append({
            "page": idx + 1,
            "char_count": char_count,
            "image_count": img_cnt,
            "image_ratio": 1.0 if (img_cnt and char_count < min_chars) else 0.0,
            "two_column": False,
            "underline_hits": 0,
            "heading": _detect_heading(raw_plain),
            "needs_ocr": needs_ocr,
            "reasons": reasons,
            "raw_text": "" if needs_ocr else raw_plain,
        })
    strip_repeated_headers_footers(results)
    return results


def classify_pdf_pages(filepath: Path, min_chars: int = 80) -> list[dict[str, Any]]:
    """Inspect every PDF page: clean digital text (XY-Cut 2-col aware) vs Vision OCR needed."""
    try:
        try:
            import pymupdf as fitz
        except ImportError:
            import fitz
    except ImportError:
        return _classify_pdf_fallback_pypdf(filepath, min_chars=min_chars)

    results: list[dict[str, Any]] = []
    with fitz.open(str(filepath)) as pdf:
        if pdf.is_encrypted and not pdf.authenticate(""):
            raise RuntimeError(f"PDF bị khóa mật khẩu mở tệp: {filepath.name}")
        for idx, page in enumerate(pdf):
            raw_plain = page.get_text("text").strip()
            char_count = len(raw_plain)
            broken_hits = len(BROKEN_FONT_RX.findall(raw_plain))
            broken_ratio = (broken_hits / max(1, char_count)) if char_count else 0.0
            try:
                images, img_ratio = page.get_images(full=False), _image_coverage_ratio(page)
                blocks = [(b[0], b[1], b[2], b[3], b[4]) for b in page.get_text("blocks") if len(b) >= 5]
                _, two_col = sort_two_column_blocks(blocks, float(page.rect.width or 1.0))
                has_phonetic_cue = bool(PHONETIC_HINT_RX.search(raw_plain))
                recovered_text, u_hits = _recover_pdf_underlines(page, two_column=two_col)
            except Exception:
                images, img_ratio, two_col, has_phonetic_cue, recovered_text, u_hits = [], 0.0, False, False, "", 0
            reasons: list[str] = []
            if char_count < min_chars:
                reasons.append("low_text")
            if img_ratio >= 0.40:
                reasons.append("high_image_ratio")
            if len(images) >= 1 and char_count < 250:
                reasons.append("scan_image")
            if broken_ratio >= 0.03:
                reasons.append("broken_font")
            if has_phonetic_cue and u_hits == 0:
                reasons.append("phonetic_underline_vision")

            needs_ocr = bool(reasons)
            final_text = "" if needs_ocr else (recovered_text or raw_plain)
            results.append({
                "page": idx + 1,
                "char_count": char_count,
                "image_count": len(images),
                "image_ratio": round(img_ratio, 3),
                "two_column": two_col,
                "underline_hits": u_hits,
                "heading": _detect_heading(final_text or raw_plain),
                "needs_ocr": needs_ocr,
                "reasons": reasons,
                "raw_text": final_text,
            })
    strip_repeated_headers_footers(results)
    return results


def triage_input_file(filepath: Path, min_chars: int = 80) -> dict[str, Any]:
    """Unified Stage 1 entry point for DOCX, PDF, and image files."""
    ext = filepath.suffix.lower()
    if ext == ".docx":
        text = extract_docx_with_underline(filepath)
        return {
            "source_file": filepath.name,
            "file_type": "docx",
            "pages": [{
                "page": 1,
                "needs_ocr": False,
                "reasons": [],
                "two_column": False,
                "underline_hits": text.count("<u>"),
                "heading": _detect_heading(text),
                "raw_text": text,
            }],
        }
    if ext == ".pdf":
        return {
            "source_file": filepath.name,
            "file_type": "pdf",
            "pages": classify_pdf_pages(filepath, min_chars=min_chars),
        }
    return {
        "source_file": filepath.name,
        "file_type": "image",
        "pages": [{
            "page": 1,
            "needs_ocr": True,
            "reasons": ["standalone_image"],
            "two_column": False,
            "underline_hits": 0,
            "heading": "",
            "raw_text": "",
        }],
    }
