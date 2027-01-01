#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Stage 0A (v3.51): Google Drive URL Normalizer, 6-Signal Folder Classifier, Auth Downloader & PDF Builder."""
from __future__ import annotations
from pathlib import Path
from typing import Any
import io
import re
import urllib.parse
import zipfile

KNOWN_FILE_EXTS = (".pdf", ".docx", ".doc", ".zip", ".rar", ".png", ".jpg", ".jpeg", ".webp", ".txt", ".md", ".xlsx", ".pptx", ".json")


def normalize_drive_url(raw_url: str) -> str:
    """Strip fbclid/utm/usp tracking params while preserving resourcekey & id."""
    u = (raw_url or "").strip()
    if not u:
        return ""
    p = urllib.parse.urlsplit(u)
    qs = [(k, v) for k, v in urllib.parse.parse_qsl(p.query) if k.lower() in ("resourcekey", "id")]
    return urllib.parse.urlunsplit((p.scheme, p.netloc, p.path, urllib.parse.urlencode(qs), ""))


def safe_drive_slug(name: str, max_len: int = 52) -> str:
    s = re.sub(r'[\\/:*?"<>|\r\n\t]+', "_", str(name or "").strip())
    s = re.sub(r"\s+", " ", s).strip(" ._")
    return (s[:max_len].strip(" ._")) or "item"


def classify_drive_row_entry(row: dict[str, Any]) -> bool:
    """6-Signal Deterministic Folder Detector for Google Drive List & Grid views."""
    if row.get("explicit_folder"):
        return True
    name = str(row.get("name") or "").strip()
    aria = str(row.get("aria") or "").lower()
    size_txt = str(row.get("size_txt") or "").strip()
    low_name = name.lower()
    if any(low_name.endswith(ext) for ext in KNOWN_FILE_EXTS):
        return False
    if any(k in aria for k in ("google drive folder", "thư mục", "folder", "shared folder")):
        return True
    if row.get("has_folder_svg"):
        return True
    if size_txt in ("—", "-", "–", "") and not re.search(r"\.[a-z0-9]{2,4}$", low_name):
        return True
    return False


def detect_magic_ext(raw: bytes, orig_name: str = "") -> str:
    head = raw[:16]
    if head.startswith(b"%PDF"):
        return ".pdf"
    if head.startswith(b"\x89PNG"):
        return ".png"
    if head.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if head.startswith(b"PK\x03\x04"):
        try:
            with zipfile.ZipFile(io.BytesIO(raw), "r") as zf:
                if "word/document.xml" in set(zf.namelist()):
                    return ".docx"
        except Exception:
            pass
        return ".docx" if orig_name.lower().endswith(".docx") else ".zip"
    return ""


def try_auth_direct_download(ctx, file_id: str, base_no_ext: Path, orig_name: str = "", rk: str = "") -> Path | None:
    """Tier 1: Fast original download using Playwright's authenticated Edge cookie jar."""
    rk_q = f"&resourcekey={urllib.parse.quote(rk)}" if rk else ""
    urls = [
        f"https://drive.usercontent.google.com/download?id={file_id}&export=download&confirm=t{rk_q}",
        f"https://drive.google.com/uc?export=download&id={file_id}{rk_q}",
        f"https://docs.google.com/document/d/{file_id}/export?format=docx",
    ]
    for dl_url in urls:
        try:
            resp = ctx.request.get(dl_url, timeout=22000)
            if resp.status != 200:
                continue
            ctype = (resp.headers.get("content-type") or "").lower()
            raw = resp.body()
            if len(raw) < 900 or "text/html" in ctype or raw[:32].lstrip().startswith((b"<!DOCTYPE", b"<html", b"<HTML")):
                continue
            ext = detect_magic_ext(raw, orig_name=orig_name)
            if not ext:
                continue
            out_p = Path(str(base_no_ext) + ext)
            out_p.parent.mkdir(parents=True, exist_ok=True)
            out_p.write_bytes(raw)
            return out_p
        except Exception:
            continue
    return None


def build_pdf_from_jpegs(pages: list[dict[str, Any]], out_pdf_path: Path) -> Path:
    """Assemble captured high-res JPEG page buffers into a clean, zero-recompression PDF."""
    chunks: list[bytes] = []
    offset = 0
    offsets = [0]

    def _push(b: bytes) -> None:
        nonlocal offset
        chunks.append(b)
        offset += len(b)

    _push(b"%PDF-1.4\n%\xff\xff\xff\xff\n")
    n = len(pages)
    kids = " ".join(f"{3 + i * 3 + 2} 0 R" for i in range(n))
    offsets.append(offset); _push(b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n")
    offsets.append(offset); _push(f"2 0 obj\n<< /Type /Pages /Kids [{kids}] /Count {n} >>\nendobj\n".encode("ascii"))

    for i, pg in enumerate(pages):
        jpg, w, h = pg["jpg"], int(pg["w"]), int(pg["h"])
        img_id, cnt_id, pg_id = 3 + i * 3, 4 + i * 3, 5 + i * 3
        pw, ph = 595, max(200, round((h / max(1, w)) * 595))
        offsets.append(offset)
        _push(f"{img_id} 0 obj\n<< /Type /XObject /Subtype /Image /Width {w} /Height {h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length {len(jpg)} >>\nstream\n".encode("ascii"))
        _push(jpg); _push(b"\nendstream\nendobj\n")
        stream = f"q {pw} 0 0 {ph} 0 0 cm /Im0 Do Q\n".encode("ascii")
        offsets.append(offset); _push(f"{cnt_id} 0 obj\n<< /Length {len(stream)} >>\nstream\n".encode("ascii"))
        _push(stream); _push(b"endstream\nendobj\n")
        offsets.append(offset)
        _push(f"{pg_id} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 {pw} {ph}] /Resources << /XObject << /Im0 {img_id} 0 R >> >> /Contents {cnt_id} 0 R >>\nendobj\n".encode("ascii"))

    xref_pos = offset
    _push(f"xref\n0 {len(offsets)}\n0000000000 65535 f \n".encode("ascii"))
    for off in offsets[1:]:
        _push(f"{off:010d} 00000 n \n".encode("ascii"))
    _push(f"trailer\n<< /Size {len(offsets)} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF".encode("ascii"))
    out_pdf_path.parent.mkdir(parents=True, exist_ok=True)
    tmp = out_pdf_path.with_suffix(".pdf.tmp")
    with tmp.open("wb") as f:
        for ch in chunks:
            f.write(ch)
    tmp.replace(out_pdf_path)
    return out_pdf_path
