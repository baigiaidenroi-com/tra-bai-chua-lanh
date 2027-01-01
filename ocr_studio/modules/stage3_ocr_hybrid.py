#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Stage 3: Hybrid OCR - Gemini Flash rotation + RapidOCR CPU + docqual Re-OCR + IPA repair."""
from __future__ import annotations
from pathlib import Path
from typing import Any
from concurrent.futures import ThreadPoolExecutor, as_completed
import json
import re
import threading
import time

try:
    from modules.key_lease_rotator import KeyRotator as _LeaseKeyRotator, TIER_C_RAPIDOCR_CPU, classify_ocr_tier, tier_rank
except ImportError:
    from ocr_studio.modules.key_lease_rotator import KeyRotator as _LeaseKeyRotator, TIER_C_RAPIDOCR_CPU, classify_ocr_tier, tier_rank

OCR_SYSTEM_PROMPT = (
    "Bạn là chuyên gia OCR đề thi Tiếng Anh học thuật. Chuyển CHỈ CHỮ IN MÀU ĐEN của đề gốc sang Markdown sạch, "
    "giữ đúng thứ tự 2 cột và giữ NGUYÊN VĂN khung tiêu đề đầu đề (Sở GD&ĐT, Đề chính thức, Năm học, Mã đề) và chân trang (Trang X/Y - Mã đề). "
    "QUY TẮC SỐNG CÒN: (1) Bọc mọi ký tự/cụm gạch chân bằng thẻ <u>...</u> (vd: work<u>ed</u>, <u>h</u>onesty). "
    "(2) BỎ QUA 100% chữ viết tay bút bi xanh/bút chì, mũi tên chú thích, chữ chú thích/gạch đè màu đỏ, watermark chéo mờ, khung chấm điểm, thanh công cụ web/Windows Photos. "
    "(3) KHÔNG coi dấu khoanh tròn tay (A)/(B)/(C)/(D) là đáp án. "
    "(4) BỎ QUA phần trang kế bên bị cắt dở ở mép ảnh; nếu câu bị mực/mép ảnh che mất chữ thì ghi [OCCLUDED], TUYỆT ĐỐI không tự bịa chữ."
)

PHONETIC_CUE_RX = re.compile(
    r"(?:underlined\s+part|pronounced\s+differently|ph[aá]t\s*[aâ]m\s+kh[aá]c|g[aạ]ch\s+ch[aâ]n|mistake|l[oỗ]i\s+sai)",
    re.IGNORECASE,
)
IPA_SLASH_RX = re.compile(r"(?<![<a-zA-Z0-9])/([^/<>\n\r]{2,28})/")
_RAPID_OCR_SINGLETON: Any = None
_RAPID_CPU_SEM = threading.Semaphore(1)


def normalize_ipa_and_unicode(text: str) -> str:
    """Repair common OCR Unicode/IPA artifacts while preserving <u>...</u> tags cleanly."""
    if not text: return ""
    out = text.replace("\ufeff", "").replace("\u200b", "").replace("\u00a0", " ")
    out = out.replace("“", '"').replace("”", '"').replace("’", "'").replace("‘", "'")
    out = re.sub(r"</u><u>", "", out)
    out = re.sub(r"<u>(\s*)</u>", r"\1", out)

    def _fix_ipa_match(m: re.Match) -> str:
        inner = m.group(1)
        low = inner.lower()
        # Only rewrite ASCII colon inside genuine phonetic IPA tokens (never timestamps/URLs)
        if any(ch.isdigit() for ch in inner) or "http" in low or "www" in low or inner.count(" ") > 1:
            return m.group(0)
        if ":" in inner and (any(ch in inner for ch in "ɪʊəɜɔæʌʃʒθðŋˈˌ") or re.fullmatch(r"[a-zA-Zː:'.,ˈˌ -]{2,24}", inner)):
            inner = inner.replace(":", "ː")
        return f"/{inner}/"

    out = IPA_SLASH_RX.sub(_fix_ipa_match, out)
    return out.strip()


def score_ocr_page_quality(markdown: str, expect_underline: bool = False) -> dict[str, Any]:
    """Page-level docqual quality scorer (0..100) to trigger surgical Re-OCR only on weak pages."""
    s = (markdown or "").strip()
    score = 100
    reasons: list[str] = []
    if len(s) < 15:
        return {"score": 0, "suspect": True, "reasons": ["too_short"]}

    bad_chars = len(re.findall(r"[\ufffd\x00-\x08\x0b\x0c\x0e-\x1f]", s))
    if bad_chars / max(1, len(s)) >= 0.02:
        score -= 35
        reasons.append("high_garbage_ratio")

    open_u = len(re.findall(r"<u>", s, re.IGNORECASE))
    close_u = len(re.findall(r"</u>", s, re.IGNORECASE))
    if open_u != close_u:
        score -= 20
        reasons.append("unbalanced_underline_tags")

    if s.count("```") % 2 == 1 or re.search(r"(?:^|\n)[A-D][\.\)]\s*$", s):
        score -= 30
        reasons.append("truncated_tail")

    needs_u = expect_underline or bool(PHONETIC_CUE_RX.search(s))
    if needs_u and open_u == 0:
        score -= 30
        reasons.append("missing_underline_in_phonetics")

    score = max(0, score)
    return {"score": score, "suspect": score < 75, "reasons": reasons}


def is_ocr_text_suspect(markdown: str, expect_underline: bool = False) -> bool:
    return bool(score_ocr_page_quality(markdown, expect_underline=expect_underline)["suspect"])


class KeyRotator(_LeaseKeyRotator):
    def try_budget(self, cap: int = 48) -> int: return super().try_budget(cap=cap)


def _classify_api_error(exc: Exception) -> str:
    msg = str(exc).lower()
    if any(t in msg for t in ("429", "resource_exhausted", "quota", "rate limit", "too many requests")):
        return "rate_limit"
    if any(t in msg for t in ("401", "403", "api_key_invalid", "permission_denied", "invalid api key")):
        return "invalid_key"
    if any(t in msg for t in ("404", "not found", "model")):
        return "model_missing"
    return "transient"


def _extract_gemini_text(resp: Any) -> str:
    """Safely extract text from google-genai response even if .text raises ValueError on safety block."""
    try:
        t = getattr(resp, "text", None)
        if t:
            return str(t)
    except Exception:
        pass
    try:
        parts = []
        for cand in (getattr(resp, "candidates", None) or []):
            content = getattr(cand, "content", None)
            for pt in (getattr(content, "parts", None) or []):
                pt_txt = getattr(pt, "text", None)
                if pt_txt:
                    parts.append(str(pt_txt))
        return "\n".join(parts)
    except Exception:
        return ""


def ocr_image_gemini(
    img_bytes: bytes,
    rotator: KeyRotator,
    page_no: int = 1,
    two_column: bool = False,
    extra_hint: str = "",
    max_attempts: int | None = None,
) -> tuple[str, str]:
    """Run Vision OCR via multi-gateway REST supporting BOTH AQ. (Vertex Express) & AIza keys."""
    if not rotator.has_live_keys():
        raise RuntimeError("No live Gemini API keys available.")
    try:
        from modules.key_hub_probe import call_gemini_rest
        from modules.key_hub_store import record_key_usage
    except ImportError:
        from ocr_studio.modules.key_hub_probe import call_gemini_rest
        from ocr_studio.modules.key_hub_store import record_key_usage

    col_hint = " Trang này có bố cục 2 CỘT: đọc trọn cột trái từ trên xuống rồi mới đọc cột phải." if two_column else ""
    user_prompt = (
        f"OCR trang {page_no} sang Markdown chuẩn. Giữ nguyên số câu, các đáp án A/B/C/D, bảng biểu "
        f"và bọc <u>...</u> cho mọi ký tự/từ bị gạch chân.{col_hint}"
        + (f" LƯU Ý BỔ SUNG: {extra_hint}" if extra_hint else "")
    )

    last_err = "No attempts executed"
    attempts = max(1, int(max_attempts)) if max_attempts is not None else rotator.try_budget(cap=48)
    img_mime = "image/jpeg" if (img_bytes and img_bytes[:2] == b"\xff\xd8") else "image/png"
    for attempt in range(attempts):
        key, model, wait_sec = rotator.acquire(exclusive=True) if hasattr(rotator, "release") else rotator.acquire()
        if not key or not model:
            if wait_sec > 0 and wait_sec <= 1.0:
                time.sleep(wait_sec); continue
            break
        if wait_sec > 15.0:
            if hasattr(rotator, "release"): rotator.release(key, model, ok=False)
            break
        if wait_sec > 0:
            time.sleep(min(wait_sec, 8.0))
        try:
            res = call_gemini_rest(api_key=key, model=model, prompt_text=user_prompt, image_bytes=img_bytes, image_mime=img_mime, system_instruction=OCR_SYSTEM_PROMPT, temperature=0.05, timeout_sec=30.0)
        finally:
            if hasattr(rotator, "release"): rotator.release(key, model, ok=False)
        record_key_usage(key, model, res["status"], res["code"], res["gateway"], res["error"])
        if res["ok"]:
            if hasattr(rotator, "release"): rotator.release(key, model, ok=True)
            txt = normalize_ipa_and_unicode(res["text"])
            if txt: return txt, f"gemini:{res['gateway']}:{model}"
            last_err = "Empty response from Gemini Vision OCR."; continue
        last_err = f"{res['gateway']}/{model} [{res['badge']}]: {res['error'][:120]}"
        st, http_c, err_low = res["status"], int(res.get("code") or 0), str(res.get("error") or "").lower()
        if st == "INVALID" and (http_c == 401 or "api key not valid" in err_low):
            rotator.mark_dead(key)
        elif st == "NOT_FOUND" or (http_c == 403 and "service_disabled" in err_low):
            if hasattr(rotator, "mark_model_dead"): rotator.mark_model_dead(model, threshold=1)
            else: rotator.mark_rate_limited(key, model, cooldown_sec=3600.0)
        elif st in ("INVALID", "RPD", "LIMIT0"):
            rotator.mark_rate_limited(key, model, cooldown_sec=43200.0)
        elif st in ("RPM", "QUOTA_429"):
            if hasattr(rotator, "mark_rpm_with_escalation"): rotator.mark_rpm_with_escalation(key, model)
            else: rotator.mark_rate_limited(key, model, cooldown_sec=65.0)
        elif st == "OVERLOAD":
            rotator.mark_rate_limited(key, model, cooldown_sec=20.0)
        else:
            rotator.mark_rate_limited(key, model, cooldown_sec=15.0)

    raise RuntimeError(f"Gemini Vision OCR failed on page {page_no}: {last_err}")


def _sort_rapidocr_reading_order(result: list[Any]) -> str:
    """Order RapidOCR boxes cleanly; handles 2-column exam pages on CPU."""
    items: list[tuple[float, float, float, str]] = []
    max_x = 1.0
    for row in result:
        if len(row) < 2: continue
        box, txt = row[0], str(row[1]).strip()
        if not txt or box is None: continue
        try:
            box_seq = box.tolist() if hasattr(box, "tolist") else list(box)
        except Exception:
            continue
        if not box_seq: continue
        pts = [[float(p[0]), float(p[1])] for p in box_seq if hasattr(p, "__len__") and len(p) >= 2]
        if not pts: continue
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        x0, x1, y0 = min(xs), max(xs), min(ys)
        max_x = max(max_x, x1)
        items.append((x0, x1, y0, txt))
    if not items: return ""

    mid = max_x * 0.50
    left = [it for it in items if it[1] < mid * 1.06]
    right = [it for it in items if it[0] > mid * 0.94]
    is_two_col = len(left) >= 6 and len(right) >= 6 and (len(left) + len(right)) >= int(len(items) * 0.72)

    if is_two_col:
        col_ids = {id(x) for x in left} | {id(x) for x in right}
        full_span = [it for it in items if id(it) not in col_ids]
        ordered = (
            sorted(full_span, key=lambda t: (round(t[2] / 14.0), t[0]))
            + sorted(left, key=lambda t: (round(t[2] / 14.0), t[0]))
            + sorted(right, key=lambda t: (round(t[2] / 14.0), t[0]))
        )
    else:
        ordered = sorted(items, key=lambda t: (round(t[2] / 14.0), t[0]))
    return "\n".join(it[3] for it in ordered)


def ocr_offline_cpu_onnx(img_bytes: bytes) -> str:
    """Offline 100% CPU fallback using RapidOCR (supports rapidocr_onnxruntime & rapidocr v2/v3)."""
    global _RAPID_OCR_SINGLETON
    if _RAPID_OCR_SINGLETON is None:
        try:
            from rapidocr_onnxruntime import RapidOCR
        except ImportError:
            from rapidocr import RapidOCR
        _RAPID_OCR_SINGLETON = RapidOCR()
    out = _RAPID_OCR_SINGLETON(img_bytes)
    if isinstance(out, tuple):
        result = out[0]
        if result is None or len(result) == 0: return ""
        return normalize_ipa_and_unicode(_sort_rapidocr_reading_order(result))
    boxes = getattr(out, "boxes", None)
    txts = getattr(out, "txts", None)
    if boxes is not None and txts is not None:
        rows = [[b, t, 1.0] for b, t in zip(boxes, txts) if str(t or "").strip()]; return normalize_ipa_and_unicode(_sort_rapidocr_reading_order(rows)) if rows else ""
    if txts is not None and len(txts) > 0: return normalize_ipa_and_unicode("\n".join(str(t) for t in txts if str(t or "").strip()))
    return ""


def load_checkpoint(ckpt_path: Path, expected_file_sha: str = "") -> dict[int, dict[str, Any]]:
    """Load page -> {markdown, engine, ocr_tier, quality_score} checkpoint map (file_sha256 verified)."""
    done: dict[int, dict[str, Any]] = {}
    if not ckpt_path.exists(): return done
    for line in ckpt_path.read_text(encoding="utf-8", errors="replace").splitlines():
        s = line.strip()
        if not s: continue
        try:
            rec = json.loads(s)
            r_sha = str(rec.get("file_sha256") or "")
            if expected_file_sha and r_sha and r_sha != expected_file_sha:
                continue
            pno = int(rec["page"])
            eng = str(rec.get("engine", "ckpt"))
            tier = str(rec.get("ocr_tier") or classify_ocr_tier(eng))
            done[pno] = {"markdown": str(rec.get("markdown", "")), "engine": eng, "ocr_tier": tier, "quality_score": int(rec.get("quality_score", 100))}
        except Exception:
            continue
    return done


def append_checkpoint(ckpt_path: Path, page: int, markdown: str, engine: str, quality_score: int = 100, file_sha256: str = "", ocr_tier: str = "") -> None:
    ckpt_path.parent.mkdir(parents=True, exist_ok=True)
    tier = ocr_tier or classify_ocr_tier(engine)
    payload = {"page": int(page), "engine": engine, "ocr_tier": tier, "quality_score": int(quality_score), "markdown": markdown}
    if file_sha256: payload["file_sha256"] = file_sha256
    with ckpt_path.open("a", encoding="utf-8") as f:
        f.write(json.dumps(payload, ensure_ascii=False) + "\n"); f.flush()


def ocr_pages_hybrid(
    rendered_pages: list[tuple[int, bytes]],
    ckpt_path: Path,
    rotator: KeyRotator | None = None,
    offline_only: bool = False,
    two_col_pages: set[int] | None = None,
    offline_fn=None,
    cloud_fn=None,
    reocr_threshold: int = 75,
    groq_vision_rotator: KeyRotator | None = None,
    groq_vision_fn=None,
    file_sha256: str = "",
    max_workers: int = 5,
    upgrade_degraded: bool = False,
    stop_ctrl=None,
    on_page_done=None,
) -> dict[int, dict[str, Any]]:
    """Parallel Key-Affined Vision OCR with dynamic cooldown recovery, TIER_C upgrade & serialized CPU fallback."""
    done = load_checkpoint(ckpt_path, expected_file_sha=file_sha256)
    two_col_set = two_col_pages or set()
    cpu_ocr = offline_fn or ocr_offline_cpu_onnx
    cloud_ocr = cloud_fn or ocr_image_gemini
    ckpt_lock = threading.Lock()
    pending: list[tuple[int, bytes]] = []

    has_live_vision = (not offline_only) and (
        (rotator is not None and rotator.has_live_keys())
        or (groq_vision_rotator is not None and groq_vision_rotator.has_live_keys())
    )
    for pno, img_bytes in rendered_pages:
        if pno in done:
            prev_eng = str(done[pno].get("engine", ""))
            prev_md = str(done[pno].get("markdown", ""))
            prev_tier = str(done[pno].get("ocr_tier") or classify_ocr_tier(prev_eng))
            valid_prev = prev_eng and (not prev_eng.lower().startswith("error")) and prev_eng != "empty" and "[OCR_ERROR]" not in prev_md and (prev_eng == "rapidocr:blank_page" or len(prev_md.strip()) >= 12)
            # Upgrade degraded TIER_C pages when Hybrid vision is requested & live!
            wants_upgrade = upgrade_degraded and has_live_vision and prev_tier == TIER_C_RAPIDOCR_CPU and prev_eng != "rapidocr:blank_page"
            if valid_prev and (not wants_upgrade) and ((not is_ocr_text_suspect(prev_md)) or ("+reocr" in prev_eng) or (offline_only and prev_eng.startswith("rapidocr"))):
                continue
        pending.append((pno, img_bytes))

    if not pending: return done

    def _ocr_single(pno: int, img_bytes: bytes) -> None:
        if stop_ctrl is not None and stop_ctrl.is_stopping(): return
        text, engine = "", ""
        img_mime = "image/jpeg" if (img_bytes and img_bytes[:2] == b"\xff\xd8") else "image/png"
        use_cloud = (not offline_only) and (rotator is not None) and rotator.has_live_keys()
        if use_cloud:
            wait_r = rotator.seconds_until_ready() if hasattr(rotator, "seconds_until_ready") else 0.0
            if wait_r > 20.0:
                rotator._exhausted_notice_done = True
                if not hasattr(rotator, "should_log_exhausted") or rotator.should_log_exhausted(60.0):
                    print(f"    [WARN] Dàn key Gemini tạm nghỉ (~{int(min(wait_r, 3600))}s) -> tạm dùng Groq Vision / RapidOCR CPU và tự hồi phục khi hết cooldown!", flush=True)
                use_cloud = False
            else:
                rotator._exhausted_notice_done = False

        if use_cloud:
            try:
                text, engine = cloud_ocr(img_bytes, rotator=rotator, page_no=pno, two_column=(pno in two_col_set))
                qual = score_ocr_page_quality(text)
                if qual["score"] < reocr_threshold and rotator.has_live_keys():
                    hint = "Khắc phục lỗi: " + ", ".join(qual["reasons"]) + ". Bắt buộc đủ thẻ <u>...</u> và không cắt cụt."
                    try:
                        text2, eng2 = cloud_ocr(img_bytes, rotator=rotator, page_no=pno, two_column=(pno in two_col_set), extra_hint=hint)
                        qual2 = score_ocr_page_quality(text2)
                        if qual2["score"] > qual["score"]:
                            text, engine = text2, eng2 + "+reocr"
                    except Exception: pass
            except Exception as exc:
                print(f"    [WARN] Trang {pno}: Gemini OCR lỗi ({str(exc)[:90]}) -> thử dự phòng.", flush=True)

        if not text and (not offline_only) and groq_vision_rotator is not None and groq_vision_rotator.has_live_keys():
            try:
                if groq_vision_fn is not None:
                    text, engine = groq_vision_fn(img_bytes, groq_vision_rotator, pno, pno in two_col_set)
                else:
                    try: from modules.key_hub_groq import call_groq_pool
                    except ImportError: from ocr_studio.modules.key_hub_groq import call_groq_pool
                    col_h = " Đọc trọn cột trái trước rồi sang cột phải." if (pno in two_col_set) else ""
                    g_res = call_groq_pool(groq_vision_rotator, prompt_text=f"OCR trang {pno} sang Markdown chuẩn, giữ <u>...</u> cho mọi chữ gạch chân.{col_h}", system_instruction=OCR_SYSTEM_PROMPT, image_bytes=img_bytes, image_mime=img_mime)
                    if g_res.get("ok"):
                        text, engine = normalize_ipa_and_unicode(g_res["text"]), f"groq_vision:{g_res.get('model', 'llama4')}"
                    elif not getattr(groq_vision_rotator, "_err_logged", False):
                        groq_vision_rotator._err_logged = True
                        print(f"    [WARN] Trang {pno}: Groq Vision trả lỗi [{g_res.get('badge','ERR')}]: {str(g_res.get('error',''))[:110]} -> chuyển RapidOCR CPU.", flush=True)
            except Exception as exc: print(f"    [WARN] Trang {pno}: Groq Vision lỗi ({str(exc)[:80]}) -> RapidOCR CPU.", flush=True)

        if not text:
            # Keep previous valid TIER_C page if upgrade attempt failed instead of degrading!
            prev_rec = done.get(pno)
            if prev_rec and classify_ocr_tier(prev_rec.get("engine", "")) == TIER_C_RAPIDOCR_CPU and len(str(prev_rec.get("markdown", "")).strip()) >= 12:
                return
            with _RAPID_CPU_SEM:
                try:
                    text = normalize_ipa_and_unicode(cpu_ocr(img_bytes))
                    engine = "rapidocr:cpu_onnx" if text.strip() else "rapidocr:blank_page"
                except Exception as exc:
                    text, engine = "", f"error:{type(exc).__name__}"
                    print(f"    [ERR] Trang {pno}: RapidOCR CPU không khả dụng ({exc})", flush=True)

        tier = classify_ocr_tier(engine)
        q_score = score_ocr_page_quality(text)["score"]
        with ckpt_lock:
            done[pno] = {"markdown": text, "engine": engine, "ocr_tier": tier, "quality_score": q_score}
            append_checkpoint(ckpt_path, pno, text, engine, quality_score=q_score, file_sha256=file_sha256, ocr_tier=tier)
        if on_page_done is not None:
            try: on_page_done(pno)
            except Exception: pass

    if offline_only or len(pending) <= 1:
        workers = 1
    else:
        g_w = rotator.recommended_workers(max_workers) if (rotator and hasattr(rotator, "recommended_workers")) else 1
        q_w = groq_vision_rotator.recommended_workers(max_workers) if (groq_vision_rotator and hasattr(groq_vision_rotator, "recommended_workers")) else 0
        workers = max(1, min(max_workers, max(g_w, q_w), len(pending)))

    if workers == 1:
        for pno, img_b in pending:
            if stop_ctrl is not None and stop_ctrl.is_stopping(): break
            _ocr_single(pno, img_b)
    else:
        with ThreadPoolExecutor(max_workers=workers) as ex:
            futs = [ex.submit(_ocr_single, pno, img_b) for pno, img_b in pending]
            for fut in as_completed(futs):
                fut.result()
    return done
