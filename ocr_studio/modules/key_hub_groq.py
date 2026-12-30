#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Pure-stdlib Groq OpenAI-compatible REST client (gsk_...) for S16 OCR Studio v3.20."""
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
GROQ_TEXT_MODELS = [
    "llama-3.3-70b-versatile",
    "qwen/qwen3-32b",
    "llama-3.1-8b-instant",
]
GROQ_VISION_MODELS = [
    "meta-llama/llama-4-scout-17b-16e-instruct",
]
GROQ_PROBE_MODEL = "llama-3.3-70b-versatile"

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
        b64 = base64.b64encode(image_bytes).decode("ascii")
        messages.append({
            "role": "user",
            "content": [
                {"type": "text", "text": prompt_text},
                {"type": "image_url", "image_url": {"url": f"data:{image_mime};base64,{b64}"}},
            ],
        })
    else:
        messages.append({"role": "user", "content": prompt_text})

    payload: dict[str, Any] = {
        "model": model,
        "messages": messages,
        "temperature": temperature,
    }
    if max_tokens is not None:
        payload["max_tokens"] = int(max_tokens)

    req = urllib.request.Request(
        endpoint_url,
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {api_key.strip()}",
            "Content-Type": "application/json; charset=utf-8",
            "Accept": "application/json",
            "User-Agent": "S16-OCR-Studio/3.20",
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
            if clean_txt:
                return {
                    "ok": True, "status": "OK", "badge": "200", "code": 200,
                    "gateway": "GROQ", "model": model, "ms": ms, "text": clean_txt, "error": "",
                }
            return {
                "ok": False, "status": "ERR", "badge": "EMPTY", "code": 200,
                "gateway": "GROQ", "model": model, "ms": ms, "text": "", "error": "Empty Groq response",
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


def probe_groq_key(api_key: str, model: str = GROQ_PROBE_MODEL, timeout_sec: float = 12.0, endpoint_url: str = GROQ_CHAT_URL) -> dict[str, Any]:
    """Probe 1 Groq key live (tiny 8-token ping) returning VAM-style health cell."""
    res = call_groq_rest(
        api_key=api_key,
        model=model,
        prompt_text="Reply OK",
        temperature=0.0,
        max_tokens=8,
        timeout_sec=timeout_sec,
        endpoint_url=endpoint_url,
    )
    return {
        "status": res["status"],
        "badge": res["badge"],
        "code": int(res["code"]),
        "gateway": "GROQ",
        "model": model,
        "ms": int(res.get("ms", 0)),
        "message": res["error"][:120],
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
    """Rotate across all live Groq keys × models with RPM/RPD/INVALID cooldowns."""
    if not rotator or not rotator.has_live_keys():
        return {"ok": False, "status": "ERR", "error": "No live Groq keys"}

    budget = rotator.try_budget(cap=32) if hasattr(rotator, "try_budget") else max(len(rotator.keys), 2)
    last_res: dict[str, Any] = {"ok": False, "status": "ERR", "error": "No attempts executed"}
    for _ in range(budget):
        key, model, wait_sec = rotator.acquire()
        if not key or not model or wait_sec > 15.0:
            break
        if wait_sec > 0:
            time.sleep(min(wait_sec, 6.0))
        res = call_groq_rest(
            api_key=key,
            model=model,
            prompt_text=prompt_text,
            image_bytes=image_bytes,
            image_mime=image_mime,
            system_instruction=system_instruction,
            temperature=0.05,
            endpoint_url=endpoint_url,
        )
        record_key_usage(key, "GROQ", res["status"], res["code"], "GROQ", res["error"])
        if res["ok"]:
            return res
        last_res = res
        st = res["status"]
        if st == "INVALID":
            rotator.mark_dead(key)
        elif st == "RPD":
            rotator.mark_rate_limited(key, model, cooldown_sec=43200.0)
        elif st == "RPM":
            rotator.mark_rate_limited(key, model, cooldown_sec=65.0)
        elif st == "NOT_FOUND":
            rotator.mark_rate_limited(key, model, cooldown_sec=3600.0)
        elif st == "OVERLOAD":
            rotator.mark_rate_limited(key, model, cooldown_sec=18.0)
    return last_res
