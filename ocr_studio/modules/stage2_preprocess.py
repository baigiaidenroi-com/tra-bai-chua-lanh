#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Stage 2: Adaptive OpenCV preprocessing (single-pass decode/deskew, shadow fix) & PDF batching."""
from __future__ import annotations
from pathlib import Path
from typing import Any
import gc
import cv2
import numpy as np


def _ensure_safe_dimensions(img: np.ndarray, max_edge: int = 2200, min_sign_edge: int = 420) -> np.ndarray:
    """Keep RAM usage bounded on 12GB PCs while upscaling tiny signs/notices."""
    h, w = img.shape[:2]
    longest = max(h, w)
    if longest > max_edge:
        scale = max_edge / float(longest)
        return cv2.resize(img, (max(1, int(w * scale)), max(1, int(h * scale))), interpolation=cv2.INTER_AREA)
    if 0 < longest < min_sign_edge:
        scale = min(2.0, 720.0 / float(longest))
        return cv2.resize(img, (max(1, int(w * scale)), max(1, int(h * scale))), interpolation=cv2.INTER_CUBIC)
    return img


def _estimate_skew_angle(gray: np.ndarray) -> float:
    """Estimate document tilt angle safely across ALL OpenCV/NumPy versions (0 numpy.int32 unpack crash!)."""
    try:
        edges = cv2.Canny(gray, 50, 150, apertureSize=3)
        h, w = gray.shape[:2]
        min_len = max(40, w // 12)
        lines = cv2.HoughLinesP(edges, 1, np.pi / 180.0, threshold=70, minLineLength=min_len, maxLineGap=15)
        angles: list[float] = []
        if lines is not None:
            flat_lines = np.asarray(lines, dtype=np.float32).reshape(-1, 4)
            for row in flat_lines[:250]:
                dx, dy = float(row[2] - row[0]), float(row[3] - row[1])
                if abs(dx) < 10.0:
                    continue
                ang = float(np.degrees(np.arctan2(dy, dx)))
                if -15.0 <= ang <= 15.0:
                    angles.append(ang)
        if len(angles) >= 3:
            return float(np.median(angles))

        coords = np.column_stack(np.where(gray < 170))
        if len(coords) > 250:
            pts = coords[:, ::-1].astype(np.float32)
            ang = float(cv2.minAreaRect(pts)[-1])
            ang = -(90.0 + ang) if ang < -45.0 else -ang
            if -15.0 <= ang <= 15.0:
                return ang
    except Exception:
        return 0.0
    return 0.0


def _analyze_gray_quality(gray: np.ndarray) -> dict[str, Any]:
    h, w = gray.shape[:2]
    blur_score = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    grid_vals: list[float] = []
    gh, gw = max(1, h // 4), max(1, w // 4)
    for r in range(4):
        for c in range(4):
            patch = gray[r * gh : min(h, (r + 1) * gh), c * gw : min(w, (c + 1) * gw)]
            if patch.size:
                grid_vals.append(float(np.percentile(patch, 85)))
    shadow_std = float(np.std(grid_vals)) if grid_vals else 0.0
    bg_median = float(np.median(grid_vals)) if grid_vals else 255.0
    skew_deg = round(_estimate_skew_angle(gray), 2)

    if shadow_std >= 14.0 or bg_median < 195.0:
        profile = "heavy_phone_shadow"
    elif blur_score < 180.0 or bg_median < 238.0:
        profile = "soft_photocopy"
    else:
        profile = "clean_digital"

    return {
        "width": w,
        "height": h,
        "blur_score": round(blur_score, 1),
        "shadow_std": round(shadow_std, 1),
        "bg_median": round(bg_median, 1),
        "skew_deg": skew_deg,
        "profile": profile,
    }


def _to_uint8(arr: np.ndarray) -> np.ndarray:
    if arr.dtype == np.uint8:
        return arr
    if arr.dtype == np.uint16:
        return (arr >> 8).astype(np.uint8)
    if np.issubdtype(arr.dtype, np.floating):
        hi = 255.0 if float(arr.max() if arr.size else 1.0) <= 1.0 else 1.0
        return np.clip(arr * hi, 0, 255).astype(np.uint8)
    return np.clip(arr, 0, 255).astype(np.uint8)


def _decode_to_bgr_white_bg(img_bytes: bytes) -> np.ndarray | None:
    """Decode JPEG/PNG/WebP/16-bit/RGBA/EXIF into upright 8-bit BGR preserving ink colors on white bg."""
    try:
        import io
        from PIL import Image, ImageOps
        with Image.open(io.BytesIO(img_bytes)) as pil_im:
            pil_im = ImageOps.exif_transpose(pil_im)
            if pil_im.mode in ("RGBA", "LA") or (pil_im.mode == "P" and "transparency" in pil_im.info):
                rgba = pil_im.convert("RGBA")
                bg = Image.new("RGBA", rgba.size, (255, 255, 255, 255))
                rgb = Image.alpha_composite(bg, rgba).convert("RGB")
            else:
                rgb = pil_im.convert("RGB")
            return cv2.cvtColor(np.array(rgb, dtype=np.uint8), cv2.COLOR_RGB2BGR)
    except Exception:
        pass
    arr = np.frombuffer(img_bytes, dtype=np.uint8)
    raw = cv2.imdecode(arr, cv2.IMREAD_UNCHANGED)
    if raw is None:
        return None
    raw = _to_uint8(raw)
    if raw.ndim == 2:
        return cv2.cvtColor(raw, cv2.COLOR_GRAY2BGR)
    if raw.shape[2] == 4:
        alpha = raw[:, :, 3:4].astype(np.float32) / 255.0
        bgr = raw[:, :, :3].astype(np.float32) * alpha + 255.0 * (1.0 - alpha)
        return np.clip(bgr, 0, 255).astype(np.uint8)
    return raw[:, :, :3]


def _enhance_luma_preserve_color(bgr: np.ndarray, profile: str) -> np.ndarray:
    """Remove phone shadows & sharpen text strictly on CIE-LAB L channel while keeping ink colors vivid."""
    if profile == "clean_digital":
        return bgr
    lab = cv2.cvtColor(bgr, cv2.COLOR_BGR2LAB)
    l_ch, a_ch, b_ch = cv2.split(lab)
    strength = "soft" if profile == "soft_photocopy" else "heavy"
    norm = _remove_phone_shadows(l_ch, strength=strength)
    clahe = cv2.createCLAHE(clipLimit=(1.5 if strength == "soft" else 2.0), tileGridSize=(8, 8))
    enh = clahe.apply(norm)
    blur = cv2.GaussianBlur(enh, (0, 0), sigmaX=(0.9 if strength == "soft" else 1.0))
    w_s = 1.28 if strength == "soft" else 1.38
    l_sharp = cv2.addWeighted(enh, w_s, blur, 1.0 - w_s, 0)
    return cv2.cvtColor(cv2.merge((l_sharp, a_ch, b_ch)), cv2.COLOR_LAB2BGR)


def _decode_to_gray_white_bg(img_bytes: bytes) -> np.ndarray | None:
    """Decode any image (EXIF phone photo, 16-bit scan PNG, RGBA transparent) -> upright 8-bit gray."""
    try:
        import io
        from PIL import Image, ImageOps

        with Image.open(io.BytesIO(img_bytes)) as pil_im:
            pil_im = ImageOps.exif_transpose(pil_im)
            if pil_im.mode in ("I;16", "I;16B", "I;16L", "I", "F"):
                arr_raw = np.array(pil_im)
                max_v = float(arr_raw.max()) if arr_raw.size else 0.0
                if max_v > 255.0:
                    arr_u8 = np.clip((arr_raw.astype(np.float32) / max_v) * 255.0, 0, 255).astype(np.uint8)
                else:
                    arr_u8 = np.clip(arr_raw, 0, 255).astype(np.uint8)
                return arr_u8
            if pil_im.mode in ("RGBA", "LA") or (pil_im.mode == "P" and "transparency" in pil_im.info):
                rgba = pil_im.convert("RGBA")
                bg = Image.new("RGBA", rgba.size, (255, 255, 255, 255))
                merged = Image.alpha_composite(bg, rgba).convert("L")
                return np.array(merged, dtype=np.uint8)
            return np.array(pil_im.convert("L"), dtype=np.uint8)
    except Exception:
        pass

    arr = np.frombuffer(img_bytes, np.uint8)
    raw = cv2.imdecode(arr, cv2.IMREAD_UNCHANGED)
    if raw is None:
        return None
    raw = _to_uint8(raw)
    if raw.ndim == 2:
        return raw
    if raw.shape[2] == 4:
        alpha = raw[:, :, 3:4].astype(np.float32) / 255.0
        bgr = raw[:, :, :3].astype(np.float32)
        comp = np.clip(bgr * alpha + 255.0 * (1.0 - alpha), 0, 255).astype(np.uint8)
        return cv2.cvtColor(comp, cv2.COLOR_BGR2GRAY)
    return cv2.cvtColor(raw[:, :, :3], cv2.COLOR_BGR2GRAY)


def analyze_image_quality(img_bytes: bytes) -> dict[str, Any]:
    """Measure sharpness, lighting unevenness & tilt to pick optimal preprocessing profile."""
    gray = _decode_to_gray_white_bg(img_bytes)
    if gray is None:
        return {"width": 0, "height": 0, "blur_score": 0.0, "shadow_std": 0.0, "skew_deg": 0.0, "profile": "soft_photocopy"}
    return _analyze_gray_quality(gray)


def _remove_phone_shadows(gray: np.ndarray, strength: str = "heavy") -> np.ndarray:
    """Suppress uneven lighting / camera shadows while preserving thin table lines & <u>."""
    h, w = gray.shape[:2]
    div = 24 if strength == "heavy" else 30
    k = max(21, min(55, (min(h, w) // div) | 1))
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
    bg = cv2.morphologyEx(gray, cv2.MORPH_CLOSE, kernel)
    bg = cv2.medianBlur(bg, min(25, k))
    bg = np.where(bg < 12, 12, bg)
    return np.clip((gray.astype(np.float32) / bg.astype(np.float32)) * 255.0, 0, 255).astype(np.uint8)


def _rotate_if_skewed(gray: np.ndarray, angle: float) -> np.ndarray:
    if 0.5 < abs(angle) < 15.0:
        h, w = gray.shape[:2]
        mat = cv2.getRotationMatrix2D((w / 2.0, h / 2.0), angle, 1.0)
        return cv2.warpAffine(
            gray, mat, (w, h),
            flags=cv2.INTER_CUBIC,
            borderMode=cv2.BORDER_CONSTANT,
            borderValue=(255, 255, 255) if gray.ndim == 3 else 255,
        )
    return gray


def _trim_dark_margins(gray: np.ndarray, pad: int = 16) -> np.ndarray:
    """Trim outer dark phone-table borders without cropping exam text."""
    h, w = gray.shape[:2]
    if h < 120 or w < 120:
        return gray
    g2d = cv2.cvtColor(gray, cv2.COLOR_BGR2GRAY) if gray.ndim == 3 else gray
    _, thresh = cv2.threshold(g2d, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (5, 5))
    opened = cv2.morphologyEx(thresh, cv2.MORPH_OPEN, kernel)
    ys, xs = np.where(opened > 0)
    if len(xs) < 100 or len(ys) < 100:
        return gray
    x0, x1 = max(0, int(xs.min()) - pad), min(w, int(xs.max()) + pad)
    y0, y1 = max(0, int(ys.min()) - pad), min(h, int(ys.max()) + pad)
    if (x1 - x0) * (y1 - y0) >= 0.45 * h * w and (x1 - x0) < w * 0.98:
        return gray[y0:y1, x0:x1]
    return gray


def clean_scan_image(
    img_bytes: bytes,
    max_edge: int = 2200,
    min_sign_edge: int = 420,
    trim_margins: bool = True,
    keep_color: bool = False,
    output_format: str = "png",
) -> bytes:
    """Single-decode adaptive enhancer for camera photos & scans -> clean PNG bytes (LAB-RGB when keep_color=True)."""
    if keep_color:
        bgr = _decode_to_bgr_white_bg(img_bytes)
        if bgr is None:
            return img_bytes
        bgr = _ensure_safe_dimensions(bgr, max_edge=max_edge, min_sign_edge=min_sign_edge)
        gray_q = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
        quality = _analyze_gray_quality(gray_q)
        enhanced = _enhance_luma_preserve_color(bgr, quality["profile"])
        processed = _rotate_if_skewed(enhanced, float(quality["skew_deg"]))
        final_img = _trim_dark_margins(processed) if (trim_margins and quality["profile"] != "clean_digital") else processed
        if output_format == "jpeg":
            ok, encoded = cv2.imencode(".jpg", final_img, [cv2.IMWRITE_JPEG_QUALITY, 85])
        else:
            ok, encoded = cv2.imencode(".png", final_img, [cv2.IMWRITE_PNG_COMPRESSION, 3])
        return encoded.tobytes() if ok else img_bytes
    gray = _decode_to_gray_white_bg(img_bytes)
    if gray is None:
        return img_bytes

    gray = _ensure_safe_dimensions(gray, max_edge=max_edge, min_sign_edge=min_sign_edge)
    quality = _analyze_gray_quality(gray)
    profile = quality["profile"]
    skew_deg = float(quality["skew_deg"])

    if profile == "clean_digital":
        processed = _rotate_if_skewed(gray, skew_deg)
    elif profile == "soft_photocopy":
        norm = _remove_phone_shadows(gray, strength="soft")
        clahe = cv2.createCLAHE(clipLimit=1.5, tileGridSize=(8, 8))
        enhanced = clahe.apply(norm)
        blurred = cv2.GaussianBlur(enhanced, (0, 0), sigmaX=0.9)
        sharpened = cv2.addWeighted(enhanced, 1.28, blurred, -0.28, 0)
        processed = _rotate_if_skewed(sharpened, skew_deg)
    else:
        norm = _remove_phone_shadows(gray, strength="heavy")
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
        enhanced = clahe.apply(norm)
        blurred = cv2.GaussianBlur(enhanced, (0, 0), sigmaX=1.0)
        sharpened = cv2.addWeighted(enhanced, 1.38, blurred, -0.38, 0)
        processed = _rotate_if_skewed(sharpened, skew_deg)

    final_img = _trim_dark_margins(processed) if (trim_margins and profile != "clean_digital") else processed
    ok, encoded = cv2.imencode(".png", final_img, [cv2.IMWRITE_PNG_COMPRESSION, 3])
    return encoded.tobytes() if ok else img_bytes


def plan_pdf_batches(
    pages_meta: list[dict[str, Any]],
    batch_size: int = 5,
    max_batch_size: int = 6,
) -> list[list[int]]:
    """Group OCR-needed pages into 5-6 page batches, breaking cleanly at chapter headings."""
    ocr_pages = [p for p in pages_meta if p.get("needs_ocr")]
    if not ocr_pages:
        return []
    batches: list[list[int]] = []
    cur: list[int] = []
    for p in ocr_pages:
        pno = int(p["page"])
        has_heading = bool(p.get("heading"))
        if cur and (len(cur) >= max_batch_size or (len(cur) >= max(3, batch_size - 1) and has_heading)):
            batches.append(cur)
            cur = [pno]
        else:
            cur.append(pno)
            if len(cur) >= batch_size and not has_heading:
                batches.append(cur)
                cur = []
    if cur:
        batches.append(cur)
    return batches


def render_pdf_batch(
    pdf_path: Path,
    page_numbers: list[int],
    dpi: int = 200,
    enhance: bool = True,
    keep_color: bool = False,
    high_dpi_pages: set[int] | None = None,
    high_dpi: int = 300,
) -> list[tuple[int, bytes]]:
    """Adaptive-DPI renderer: 200 DPI JPEG Q85 for clear text pages; 300 DPI lossless PNG for phonetic/blur pages."""
    out: list[tuple[int, bytes]] = []
    hi_set = high_dpi_pages or set()
    try:
        try:
            import pymupdf as fitz
        except ImportError:
            import fitz

        mat_std = fitz.Matrix(dpi / 72.0, dpi / 72.0)
        mat_hi = fitz.Matrix(high_dpi / 72.0, high_dpi / 72.0)
        with fitz.open(str(pdf_path)) as pdf:
            if pdf.is_encrypted and not pdf.authenticate(""):
                raise RuntimeError(f"PDF bị khóa mật khẩu mở tệp: {pdf_path.name}")
            for pno in page_numbers:
                if pno < 1 or pno > len(pdf):
                    continue
                is_hi = pno in hi_set
                pix = pdf[pno - 1].get_pixmap(matrix=(mat_hi if is_hi else mat_std), alpha=False)
                raw = pix.tobytes("png")
                del pix
                if enhance:
                    try:
                        fmt = "png" if (is_hi or not keep_color) else "jpeg"
                        raw = clean_scan_image(raw, keep_color=keep_color, output_format=fmt)
                    except Exception:
                        pass
                out.append((pno, raw))
    except ImportError:
        import io
        import pypdfium2 as pdfium

        doc = pdfium.PdfDocument(str(pdf_path))
        for pno in page_numbers:
            if pno < 1 or pno > len(doc):
                continue
            is_hi = pno in hi_set
            scale = min(3.0 if is_hi else 2.2, (high_dpi if is_hi else dpi) / 72.0)
            pil_img = doc[pno - 1].render(scale=scale).to_pil()
            buf = io.BytesIO()
            pil_img.save(buf, format="PNG")
            raw = buf.getvalue()
            del pil_img
            if enhance:
                try:
                    fmt = "png" if (is_hi or not keep_color) else "jpeg"
                    raw = clean_scan_image(raw, keep_color=keep_color, output_format=fmt)
                except Exception:
                    pass
            out.append((pno, raw))
        doc.close()
    gc.collect()
    return out
