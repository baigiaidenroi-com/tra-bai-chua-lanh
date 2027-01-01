#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Pure-stdlib Groq OpenAI-compatible REST client with live /models discovery (v3.21)."""
from __future__ import annotations
import base64
import json
import re
import time
import urllib.error
import urllib.request
from typing import Any

try:
    from modules.key_hub_store import now_vn_str, record_key_usage
except ImportError:
    from ocr_studio.modules.key_hub_store import now_vn_str, record_key_usage

GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions"
GROQ_MODELS_URL = "https://api.groq.com/openai/v1/models"

GROQ_TEXT_MODELS = [
    "llama-3.3-70b-versatile",
    "openai/gpt-oss-120b",
    "qwen/qwen3-32b",
    "meta-llama/llama-4-scout-17b-16e-instruct",
    "llama-3.1-8b-instant",
]
GROQ_VISION_MODELS = [
    "meta-llama/llama-4-scout-17b-16e-instruct",
]
GROQ_VISION_HINT_RX = re.compile(r"(?:vision|llama-4-scout|llama-4-maverick|pixtral|llava)", re.IGNORECASE)


def discover_groq_vision_models(api_key: str, timeout_sec: float = 10.0, models_url: str = GROQ_MODELS_URL) -> list[str]:
    """Query live Groq /models once to discover active Vision-capable models (0 hardcoded dead 404s!)."""
    disc = discover_groq_models(api_key, timeout_sec=timeout_sec, models_url=models_url)
    if not disc.get("ok"):
        return []
    raw_all = disc.get("all_models") or disc.get("models") or []
    found = [m for m in raw_all if GROQ_VISION_HINT_RX.search(m) and not GROQ_NON_CHAT_RX.search(m)]
    # Prefer scout first if available
    found.sort(key=lambda x: (0 if "scout" in x.lower() else 1, x))
    return found
GROQ_NON_CHAT_RX = re.compile(
    r"(?:whisper|tts|playai|orpheus|guard|safeguard|embed|distil-whisper|audio|speech|moderation)",
    re.IGNORECASE,
)
THINK_TAG_RX = re.compile(r"<think>[\s\S]*?</think>\s*", re.IGNORECASE)
RPD_HINTS = ("per day", "per_day", "rpd", "tokens per day", "tpd", "daily")


def _parse_groq_err(raw_body: str) -> str:
    try:
        obj = json.loads(raw_body)
        err = obj.get("error") if isinstance(obj, dict) else None
        if isinstance(err, dict):
            return str(err.get("message") or raw_body).strip()[:260]
    except Exception:
        pass
    return re.sub(r"\s+", " ", str(raw_body or "")).strip()[:240]


def classify_groq_http(code: int, err_text: str) -> tuple[str, str]:
    low = (err_text or "").lower()
    if code == 200:
        return "OK", "200"
    if code in (500, 502, 503, 504):
        return "OVERLOAD", str(code)
    if code == 429:
        if any(h in low for h in RPD_HINTS):
            return "RPD", "RPD"
        return "RPM", "RPM"
    if code in (401, 403):
        return "INVALID", str(code)
    if code == 404 or (code == 400 and ("model" in low and ("not found" in low or "decommissioned" in low or "does not exist" in low))):
        return "NOT_FOUND", "404"
    return "ERR", str(code or "ERR")


def _rank_groq_chat_models(model_ids: list[str]) -> list[str]:
    chat = [m for m in model_ids if m and not GROQ_NON_CHAT_RX.search(m)]
    preferred = [m for m in GROQ_TEXT_MODELS if m in chat]
    rest = [m for m in chat if m not in preferred]
    return preferred + rest


def discover_groq_models(
    api_key: str,
    timeout_sec: float = 12.0,
    models_url: str = GROQ_MODELS_URL,
) -> dict[str, Any]:
    """Query GET /openai/v1/models (free, 0 tokens) to find exact live Groq chat & vision models."""
    req = urllib.request.Request(
        models_url,
        headers={
            "Authorization": f"Bearer {api_key.strip()}",
            "Accept": "application/json",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) S16KeyHub/3.21",
        },
        method="GET",
    )
    t0 = time.perf_counter()
    try:
        with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
            code = int(resp.getcode() or 200)
            body = resp.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as he:
        code = int(he.code or 500)
        try:
            body = he.read().decode("utf-8", errors="replace")
        except Exception:
            body = str(he)
    except Exception as exc:
        return {"ok": False, "code": 0, "status": "ERR", "badge": "ERR", "models": [], "error": str(exc)[:200], "ms": int((time.perf_counter() - t0) * 1000)}

    ms = int((time.perf_counter() - t0) * 1000)
    if code == 200:
        try:
            obj = json.loads(body)
            raw_ids = [str(m.get("id") or "").strip() for m in (obj.get("data") or []) if isinstance(m, dict)]
            ranked = _rank_groq_chat_models(raw_ids)
            return {"ok": True, "code": 200, "status": "OK", "badge": "200", "models": ranked, "all_models": raw_ids, "error": "", "ms": ms}
        except Exception as exc:
            return {"ok": False, "code": 200, "status": "ERR", "badge": "JSON", "models": [], "error": str(exc)[:180], "ms": ms}
    err_msg = _parse_groq_err(body)
    st, badge = classify_groq_http(code, err_msg)
    return {"ok": False, "code": code, "status": st, "badge": badge, "models": [], "error": err_msg, "ms": ms}


def call_groq_rest(
    api_key: str,
    model: str,
    prompt_text: str,
    image_bytes: bytes | None = None,
    image_mime: str = "image/png",
    system_instruction: str = "",
    temperature: float = 0.05,
    max_tokens: int | None = None,
    timeout_sec: float = 45.0,
    endpoint_url: str = GROQ_CHAT_URL,
) -> dict[str, Any]:
    """Call Groq /openai/v1/chat/completions with text or base64 image payload."""
    messages: list[dict[str, Any]] = []
    if system_instruction:
        messages.append({"role": "system", "content": system_instruction})

    if image_bytes:
        send_bytes, send_mime = image_bytes, image_mime
        if len(image_bytes) > 650_000:
            try:
                import io
                from PIL import Image
                with Image.open(io.BytesIO(image_bytes)) as im_g:
                    im_g = im_g.convert("RGB")
                    if max(im_g.size) > 1600:
                        im_g.thumbnail((1600, 1600))
                    buf_g = io.BytesIO()
                    im_g.save(buf_g, format="JPEG", quality=82, optimize=True)
                    send_bytes, send_mime = buf_g.getvalue(), "image/jpeg"
            except Exception:
                pass
        b64 = base64.b64encode(send_bytes).decode("ascii")
        messages.append({
            "role": "user",
            "content": [
                {"type": "text", "text": prompt_text},
                {"type": "image_url", "image_url": {"url": f"data:{send_mime};base64,{b64}"}},
            ],
        })
    else:
        messages.append({"role": "user", "content": prompt_text})

    payload: dict[str, Any] = {"model": model, "messages": messages, "temperature": temperature}
    if max_tokens is not None:
        payload["max_tokens"] = int(max_tokens)

    req = urllib.request.Request(
        endpoint_url,
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {api_key.strip()}",
            "Content-Type": "application/json; charset=utf-8",
            "Accept": "application/json",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) S16KeyHub/3.21",
        },
        method="POST",
    )
    t0 = time.perf_counter()
    try:
        with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
            code = int(resp.getcode() or 200)
            body = resp.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as he:
        code = int(he.code or 500)
        try:
            body = he.read().decode("utf-8", errors="replace")
        except Exception:
            body = str(he)
    except Exception as exc:
        return {
            "ok": False, "status": "ERR", "badge": "ERR", "code": 0,
            "gateway": "GROQ", "model": model, "ms": int((time.perf_counter() - t0) * 1000),
            "text": "", "error": str(exc)[:220],
        }

    ms = int((time.perf_counter() - t0) * 1000)
    if code == 200:
        try:
            obj = json.loads(body)
            choices = obj.get("choices") or []
            raw_txt = str(((choices[0].get("message") or {}).get("content")) or "") if choices else ""
            clean_txt = THINK_TAG_RX.sub("", raw_txt).strip()
            return {
                "ok": True, "status": "OK", "badge": "200", "code": 200,
                "gateway": "GROQ", "model": model, "ms": ms, "text": clean_txt or raw_txt.strip() or "OK", "error": "",
            }
        except Exception as exc:
            return {
                "ok": False, "status": "ERR", "badge": "JSON", "code": 200,
                "gateway": "GROQ", "model": model, "ms": ms, "text": "", "error": str(exc)[:200],
            }

    err_msg = _parse_groq_err(body)
    st, badge = classify_groq_http(code, err_msg)
    return {
        "ok": False, "status": st, "badge": badge, "code": code,
        "gateway": "GROQ", "model": model, "ms": ms, "text": "", "error": err_msg,
    }


def probe_groq_key(
    api_key: str,
    model: str = "",
    timeout_sec: float = 12.0,
    endpoint_url: str = GROQ_CHAT_URL,
    models_url: str = GROQ_MODELS_URL,
) -> dict[str, Any]:
    """Auto-discover live Groq models via GET /models first, then verify 1 live chat ping -> ZERO fake 404!"""
    cand_models: list[str] = []
    if model:
        cand_models.append(model)
    else:
        eff_models_url = models_url
        if endpoint_url != GROQ_CHAT_URL and models_url == GROQ_MODELS_URL:
            eff_models_url = re.sub(r"/chat/completions/?$", "/models", endpoint_url)
        disc = discover_groq_models(api_key, timeout_sec=min(10.0, timeout_sec), models_url=eff_models_url)
        if not disc["ok"] and disc["status"] in ("INVALID", "RPM", "RPD"):
            return {
                "status": disc["status"], "badge": disc["badge"], "code": int(disc["code"]),
                "gateway": "GROQ", "model": "", "ms": int(disc.get("ms", 0)),
                "message": disc["error"][:140], "checked_at": now_vn_str(),
            }
        cand_models = (disc.get("models") or list(GROQ_TEXT_MODELS))[:3]

    last_res: dict[str, Any] = {"status": "ERR", "badge": "ERR", "code": 0, "model": "", "ms": 0, "error": "No Groq model available"}
    for m_id in cand_models:
        res = call_groq_rest(
            api_key=api_key,
            model=m_id,
            prompt_text="Reply OK",
            temperature=0.0,
            max_tokens=16,
            timeout_sec=timeout_sec,
            endpoint_url=endpoint_url,
        )
        last_res = res
        if res["ok"] or res["status"] in ("INVALID", "RPM", "RPD", "OVERLOAD"):
            break
    return {
        "status": last_res["status"],
        "badge": last_res["badge"],
        "code": int(last_res["code"]),
        "gateway": "GROQ",
        "model": last_res.get("model") or (cand_models[0] if cand_models else ""),
        "ms": int(last_res.get("ms", 0)),
        "message": str(last_res.get("error") or (f"Model sống: {last_res.get('model')}" if last_res.get("ok") else ""))[:140],
        "checked_at": now_vn_str(),
    }


def call_groq_pool(
    rotator,
    prompt_text: str,
    system_instruction: str = "",
    image_bytes: bytes | None = None,
    image_mime: str = "image/png",
    endpoint_url: str = GROQ_CHAT_URL,
) -> dict[str, Any]:
    """Rotate across all live Groq keys × models; auto-refreshes live /models if a model returns 404."""
    if not rotator or not rotator.has_live_keys():
        return {"ok": False, "status": "ERR", "error": "No live Groq keys"}

    refreshed = False
    budget = rotator.try_budget(cap=32) if hasattr(rotator, "try_budget") else max(len(rotator.keys), 2)
    last_res: dict[str, Any] = {"ok": False, "status": "ERR", "error": "No attempts executed"}
    for _ in range(budget):
        key, model, wait_sec = rotator.acquire(exclusive=True) if hasattr(rotator, "release") else rotator.acquire()
        if not key or not model:
            if wait_sec > 0 and wait_sec <= 1.0:
                time.sleep(wait_sec); continue
            break
        if wait_sec > 25.0:
            if hasattr(rotator, "release"): rotator.release(key, model, ok=False)
            break
        if wait_sec > 0:
            time.sleep(min(wait_sec, 6.0))
        try:
            res = call_groq_rest(
                api_key=key, model=model, prompt_text=prompt_text,
                image_bytes=image_bytes, image_mime=image_mime, system_instruction=system_instruction,
                temperature=0.05, max_tokens=(4096 if image_bytes else 6144),
                timeout_sec=30.0, endpoint_url=endpoint_url,
            )
        finally:
            if hasattr(rotator, "release"): rotator.release(key, model, ok=False)
        record_key_usage(key, "GROQ", res["status"], res["code"], "GROQ", res["error"])
        if res["ok"]:
            if hasattr(rotator, "release"): rotator.release(key, model, ok=True)
            return res
        last_res = res
        st = res["status"]
        if st == "INVALID":
            rotator.mark_dead(key)
        elif st == "RPD":
            rotator.mark_rate_limited(key, model, cooldown_sec=43200.0)
        elif st == "RPM":
            if hasattr(rotator, "mark_rpm_with_escalation"): rotator.mark_rpm_with_escalation(key, model)
            else: rotator.mark_rate_limited(key, model, cooldown_sec=65.0)
        elif st == "NOT_FOUND":
            if hasattr(rotator, "mark_model_dead"): rotator.mark_model_dead(model, threshold=1)
            else: rotator.mark_rate_limited(key, model, cooldown_sec=3600.0)
            if not refreshed:
                refreshed = True
                if image_bytes is not None:
                    v_live = discover_groq_vision_models(key)
                    for nm in v_live[:3]:
                        if nm not in rotator.models: rotator.models.append(nm)
                else:
                    disc = discover_groq_models(key)
                    if disc.get("ok") and disc.get("models"):
                        for nm in disc["models"][:4]:
                            if nm not in rotator.models: rotator.models.append(nm)
        elif st == "OVERLOAD":
            rotator.mark_rate_limited(key, model, cooldown_sec=18.0)
        else:
            rotator.mark_rate_limited(key, model, cooldown_sec=15.0)
    return last_res
