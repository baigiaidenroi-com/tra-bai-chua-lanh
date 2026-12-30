#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Multi-gateway Gemini REST client (AQ./AIza auto-gateway AI_STUDIO<->VERTEX) & Wave-by-Wave Prober (v3.22)."""
from __future__ import annotations
import base64
import concurrent.futures
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

try:
    from modules.key_hub_store import (
        DEFAULT_MODELS,
        VAULT_FILE,
        detect_key_kind,
        load_vault,
        mask_key,
        now_vn_str,
        save_vault,
    )
except ImportError:
    from ocr_studio.modules.key_hub_store import (
        DEFAULT_MODELS,
        VAULT_FILE,
        detect_key_kind,
        load_vault,
        mask_key,
        now_vn_str,
        save_vault,
    )

GATEWAY_BASES = {
    "AI_STUDIO": "https://generativelanguage.googleapis.com/v1beta/models/",
    "VERTEX_V1": "https://aiplatform.googleapis.com/v1/publishers/google/models/",
    "VERTEX_V1B1": "https://aiplatform.googleapis.com/v1beta1/publishers/google/models/",
}
AI_STUDIO_LIST_URL = "https://generativelanguage.googleapis.com/v1beta/models"
RPD_HINTS = ("perday", "per_day", "daily", "requestsperday", "rpd", "quota exceeded for metric", "day")


def gateways_for_key(api_key: str, preferred_gateway: str = "") -> list[str]:
    """Always try AI_STUDIO + VERTEX fallbacks (never drop AI_STUDIO for AQ. keys!)."""
    if preferred_gateway in GATEWAY_BASES:
        rest = [g for g in ("AI_STUDIO", "VERTEX_V1", "VERTEX_V1B1") if g != preferred_gateway]
        return [preferred_gateway] + rest
    if detect_key_kind(api_key) == "AQ_VERTEX":
        return ["AI_STUDIO", "VERTEX_V1", "VERTEX_V1B1"]
    return ["AI_STUDIO", "VERTEX_V1"]


def parse_api_error_text(raw_body: str) -> str:
    try:
        obj = json.loads(raw_body)
        err = obj.get("error") if isinstance(obj, dict) else None
        if isinstance(err, dict):
            msg = str(err.get("message") or "").strip()
            details = err.get("details") or []
            extra = (" " + json.dumps(details, ensure_ascii=False)[:160]) if details else ""
            return (msg + extra).strip()[:260]
    except Exception:
        pass
    return re.sub(r"\s+", " ", str(raw_body or "")).strip()[:220]


def classify_http_result(code: int, err_text: str) -> tuple[str, str]:
    """Map HTTP code + body to Matrix badge: OK | OVERLOAD | RPM | RPD | INVALID | NOT_FOUND | ERR."""
    low = (err_text or "").lower()
    if code == 200:
        return "OK", "200"
    if code in (500, 502, 503, 504):
        return "OVERLOAD", str(code)
    if code == 429:
        return ("RPD", "RPD") if any(h in low for h in RPD_HINTS) else ("RPM", "RPM")
    if code in (401, 403) or (code == 400 and any(t in low for t in ("api key not valid", "api_key_invalid", "invalid api key"))):
        return "INVALID", str(code)
    if code == 404:
        return "NOT_FOUND", "404"
    return "ERR", str(code or "ERR")


def _extract_rest_text(resp_json: dict[str, Any], allow_thought_fallback: bool = False) -> str:
    cands = resp_json.get("candidates") or []
    visible: list[str] = []
    thoughts: list[str] = []
    for cand in cands[:1]:
        content = cand.get("content") or {}
        for pt in content.get("parts") or []:
            t = pt.get("text")
            if not t:
                continue
            if pt.get("thought") is True:
                thoughts.append(str(t))
            else:
                visible.append(str(t))
    if visible:
        return "\n".join(visible).strip()
    if allow_thought_fallback and (thoughts or cands):
        return "\n".join(thoughts).strip() or "OK"
    return ""


def discover_gemini_gateway(api_key: str, timeout_sec: float = 10.0) -> tuple[str, list[str]]:
    """0-token GET /v1beta/models check: determines if AQ./AIza key uses AI_STUDIO or VERTEX_V1 + lists live models."""
    url = f"{AI_STUDIO_LIST_URL}?key={urllib.parse.quote(api_key, safe='')}"
    req = urllib.request.Request(url, headers={"Accept": "application/json"}, method="GET")
    try:
        with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
            if int(resp.getcode() or 200) == 200:
                data = json.loads(resp.read().decode("utf-8", errors="replace"))
                live: list[str] = []
                for m in data.get("models") or []:
                    mths = m.get("supportedGenerationMethods") or []
                    nm = str(m.get("name") or "").replace("models/", "").strip()
                    if "generateContent" in mths and re.search(r"gemini-(?:2\.5|3|4)|gemma-(?:3|4)", nm, re.I):
                        if nm not in live:
                            live.append(nm)
                return "AI_STUDIO", live
    except Exception:
        pass
    return "VERTEX_V1", []


def _invoke_single_gateway(gateway: str, model: str, api_key: str, payload: dict[str, Any], timeout_sec: float = 45.0) -> tuple[int, str]:
    base = GATEWAY_BASES[gateway]
    url = f"{base}{urllib.parse.quote(model, safe='')}:generateContent?key={urllib.parse.quote(api_key, safe='')}"
    req = urllib.request.Request(
        url,
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "application/json; charset=utf-8", "Accept": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
            return int(resp.getcode() or 200), resp.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as he:
        try:
            body = he.read().decode("utf-8", errors="replace")
        except Exception:
            body = str(he)
        return int(he.code or 500), body
    except Exception as exc:
        return 0, str(exc)


def call_gemini_rest(
    api_key: str,
    model: str,
    prompt_text: str,
    image_bytes: bytes | None = None,
    image_mime: str = "image/png",
    system_instruction: str = "",
    response_mime_type: str = "",
    temperature: float = 0.05,
    max_output_tokens: int | None = None,
    timeout_sec: float = 45.0,
    gateway_override: str = "",
    is_probe: bool = False,
) -> dict[str, Any]:
    """Call Gemini/Gemma via REST with full AI_STUDIO + VERTEX_V1 + VERTEX_V1B1 fallback."""
    parts: list[dict[str, Any]] = []
    if image_bytes:
        parts.append({"inlineData": {"mimeType": image_mime, "data": base64.b64encode(image_bytes).decode("ascii")}})
    parts.append({"text": prompt_text})

    gen_cfg: dict[str, Any] = {"temperature": temperature}
    if response_mime_type and not model.lower().startswith("gemma"):
        gen_cfg["responseMimeType"] = response_mime_type
    if max_output_tokens is not None:
        gen_cfg["maxOutputTokens"] = int(max_output_tokens)

    payload: dict[str, Any] = {"contents": [{"role": "user", "parts": parts}], "generationConfig": gen_cfg}
    if system_instruction:
        if model.lower().startswith("gemma"):
            parts[-1]["text"] = system_instruction + "\n\n" + prompt_text
        else:
            payload["systemInstruction"] = {"parts": [{"text": system_instruction}]}

    gws = gateways_for_key(api_key, preferred_gateway=gateway_override)
    last_res: dict[str, Any] = {"ok": False, "status": "ERR", "badge": "ERR", "code": 0, "gateway": "", "text": "", "error": ""}

    for gw in gws:
        t0 = time.perf_counter()
        code, body = _invoke_single_gateway(gw, model, api_key, payload, timeout_sec=timeout_sec)
        ms = int((time.perf_counter() - t0) * 1000)
        if code == 200:
            try:
                parsed = json.loads(body)
                txt = _extract_rest_text(parsed, allow_thought_fallback=is_probe)
                if txt:
                    return {"ok": True, "status": "OK", "badge": "200", "code": 200, "gateway": gw, "model": model, "ms": ms, "text": txt, "error": ""}
                last_res = {"ok": False, "status": "ERR", "badge": "EMPTY", "code": 200, "gateway": gw, "ms": ms, "text": "", "error": "Empty response"}
            except Exception as exc:
                last_res = {"ok": False, "status": "ERR", "badge": "JSON", "code": 200, "gateway": gw, "ms": ms, "text": "", "error": str(exc)}
            continue

        err_msg = parse_api_error_text(body)
        st, badge = classify_http_result(code, err_msg)
        last_res = {"ok": False, "status": st, "badge": badge, "code": code, "gateway": gw, "model": model, "ms": ms, "text": "", "error": err_msg}
        if st in ("RPM", "RPD", "OVERLOAD"):
            return last_res
    return last_res


def probe_single_cell(api_key: str, model: str, preferred_gateway: str = "", timeout_sec: float = 14.0) -> dict[str, Any]:
    res = call_gemini_rest(
        api_key=api_key, model=model, prompt_text="Reply OK", temperature=0.0,
        max_output_tokens=64, timeout_sec=timeout_sec, gateway_override=preferred_gateway, is_probe=True,
    )
    return {
        "status": res["status"], "badge": res["badge"], "code": int(res["code"]),
        "gateway": res["gateway"], "model": model, "ms": int(res.get("ms", 0)),
        "message": res["error"][:120], "checked_at": now_vn_str(),
    }


def probe_matrix_live(vault_path: Path = VAULT_FILE, max_workers: int = 8) -> dict[str, Any]:
    """Wave-by-wave live prober: Step 0 discovers AI_STUDIO vs VERTEX & Groq models (0 token); Step 1 probes 1 model wave at a time."""
    try:
        from modules.key_hub_groq import discover_groq_models, probe_groq_key
    except ImportError:
        from ocr_studio.modules.key_hub_groq import discover_groq_models, probe_groq_key

    vault = load_vault(vault_path)
    models = vault.get("models") or list(DEFAULT_MODELS)
    active_recs = [r for r in vault.get("keys", []) if r.get("enabled", True) and r.get("key")]
    gem_recs = [r for r in active_recs if (r.get("kind") or detect_key_kind(r["key"])) != "GROQ"]
    groq_recs = [r for r in active_recs if (r.get("kind") or detect_key_kind(r["key"])) == "GROQ"]

    # Step 0: Free 0-token gateway & model discovery
    groq_live: list[str] = []
    if groq_recs:
        d_g = discover_groq_models(groq_recs[0]["key"], timeout_sec=10.0)
        if d_g.get("ok") and d_g.get("models"):
            groq_live = list(d_g["models"])
            vault["groq_live_models"] = groq_live[:8]

    if gem_recs:
        with concurrent.futures.ThreadPoolExecutor(max_workers=min(max_workers, len(gem_recs))) as ex:
            futs = {ex.submit(discover_gemini_gateway, r["key"], 10.0): r for r in gem_recs}
            for fut in concurrent.futures.as_completed(futs):
                rec = futs[fut]
                try:
                    gw, _ = fut.result()
                    rec["gateway"] = gw
                except Exception:
                    rec["gateway"] = "AI_STUDIO"

    total_cells = 0
    # Wave 0: Probe all Groq keys in parallel (1 req/key)
    if groq_recs:
        g_mdl = groq_live[0] if groq_live else ""
        with concurrent.futures.ThreadPoolExecutor(max_workers=min(max_workers, len(groq_recs))) as ex:
            futs = {ex.submit(probe_groq_key, r["key"], g_mdl): r for r in groq_recs}
            for fut in concurrent.futures.as_completed(futs):
                rec = futs[fut]
                rec.setdefault("probe", {})["GROQ"] = fut.result()
                total_cells += 1

    # Waves 1..M: 1 model wave across all Gemini keys (1 req/key/wave + 0.45s gap -> 0 self-DDoS RPM!)
    dead_ids: set[str] = set()
    for w_idx, m in enumerate(models):
        if w_idx > 0:
            time.sleep(0.45)
        wave_recs = [r for r in gem_recs if r.get("id") not in dead_ids]
        if not wave_recs:
            break
        with concurrent.futures.ThreadPoolExecutor(max_workers=min(max_workers, len(wave_recs))) as ex:
            futs = {ex.submit(probe_single_cell, r["key"], m["id"], str(r.get("gateway") or "")): r for r in wave_recs}
            for fut in concurrent.futures.as_completed(futs):
                rec = futs[fut]
                cell = fut.result()
                rec.setdefault("probe", {})[m["id"]] = cell
                total_cells += 1
                if cell.get("status") == "OK" and cell.get("gateway"):
                    rec["gateway"] = cell["gateway"]
                elif cell.get("status") == "INVALID":
                    dead_ids.add(str(rec.get("id") or ""))
                    for nm in models[w_idx + 1 :]:
                        rec.setdefault("probe", {})[nm["id"]] = dict(cell, model=nm["id"])

    vault["last_probe_at"] = now_vn_str()
    save_vault(vault, vault_path)
    return {"probed_keys": len(active_recs), "probed_cells": total_cells, "last_probe_at": vault["last_probe_at"], "groq_models": groq_live[:4]}


def discover_models_live(vault_path: Path = VAULT_FILE) -> dict[str, Any]:
    """Sync live models from AI Studio & Groq /models endpoints."""
    try:
        from modules.key_hub_groq import discover_groq_models
    except ImportError:
        from ocr_studio.modules.key_hub_groq import discover_groq_models

    vault = load_vault(vault_path)
    active = [r for r in vault.get("keys", []) if r.get("enabled", True) and r.get("key")]
    discovered: list[str] = []
    for r in active:
        if (r.get("kind") or detect_key_kind(r["key"])) == "GROQ":
            dg = discover_groq_models(r["key"], timeout_sec=10.0)
            if dg.get("ok") and dg.get("models"):
                vault["groq_live_models"] = list(dg["models"])[:8]
                break
    for r in active:
        if (r.get("kind") or detect_key_kind(r["key"])) != "GROQ":
            gw, live_m = discover_gemini_gateway(r["key"], timeout_sec=10.0)
            r["gateway"] = gw
            if live_m:
                discovered = live_m
                break
    existing_ids = {m["id"] for m in vault.get("models", [])}
    added = 0
    for nm in discovered[:6]:
        if nm not in existing_ids:
            tier = "Tầng B" if nm.startswith("gemma") else ("Tầng S" if any(t in nm for t in ("3.1-flash-lite", "3-flash", "3.5-flash")) else "Tầng A")
            vault.setdefault("models", []).append({"id": nm, "label": nm.replace("gemini-", "").replace("-preview", "")[:14], "tier": tier})
            existing_ids.add(nm)
            added += 1
    save_vault(vault, vault_path)
    return {"discovered": len(discovered), "added": added, "models": vault.get("models", []), "groq_models": vault.get("groq_live_models", [])}


def test_rotation_live(vault_path: Path = VAULT_FILE) -> dict[str, Any]:
    """Run 1 real rotating test call (Groq fast pool first, then Gemini AQ./AIza pool)."""
    try:
        from modules.key_hub_groq import GROQ_TEXT_MODELS, call_groq_rest, discover_groq_models
    except ImportError:
        from ocr_studio.modules.key_hub_groq import GROQ_TEXT_MODELS, call_groq_rest, discover_groq_models

    vault = load_vault(vault_path)
    models = [m["id"] for m in (vault.get("models") or DEFAULT_MODELS)]
    active_recs = [r for r in vault.get("keys", []) if r.get("enabled", True) and r.get("key")]
    if not active_recs:
        return {"ok": False, "message": "Chưa có key nào đang bật!"}

    groq_recs = [r for r in active_recs if (r.get("kind") or detect_key_kind(r["key"])) == "GROQ"]
    gem_recs = [r for r in active_recs if (r.get("kind") or detect_key_kind(r["key"])) != "GROQ"]
    tried = 0
    last_err = ""

    g_models = list(vault.get("groq_live_models") or [])
    if groq_recs and not g_models:
        d_g = discover_groq_models(groq_recs[0]["key"], timeout_sec=10.0)
        g_models = list(d_g.get("models") or GROQ_TEXT_MODELS)
        if d_g.get("ok") and d_g.get("models"):
            vault["groq_live_models"] = g_models[:8]
    g_mdl = g_models[0] if g_models else GROQ_TEXT_MODELS[0]
    for rec in groq_recs:
        tried += 1
        res = call_groq_rest(rec["key"], g_mdl, "Trả lời ngắn gọn: S16 OK", max_tokens=24, timeout_sec=12.0)
        rec.setdefault("probe", {})["GROQ"] = {
            "status": res["status"], "badge": res["badge"], "code": int(res["code"]),
            "gateway": "GROQ", "model": g_mdl, "ms": int(res.get("ms", 0)),
            "message": res["error"][:120], "checked_at": now_vn_str(),
        }
        if res["ok"]:
            rec["uses"] = int(rec.get("uses", 0)) + 1
            save_vault(vault, vault_path)
            return {"ok": True, "email": rec.get("email", ""), "masked_key": mask_key(rec["key"]), "kind": "GROQ", "gateway": "GROQ", "model": g_mdl, "ms": res["ms"], "reply": res["text"][:100], "tried": tried}
        last_err = f"{rec.get('email')} (GROQ): {res['badge']} {res['error'][:70]}"

    for mid in models:
        for rec in gem_recs:
            tried += 1
            res = call_gemini_rest(rec["key"], mid, "Trả lời ngắn gọn: S16 OK", max_output_tokens=64, timeout_sec=14.0, gateway_override=str(rec.get("gateway") or ""), is_probe=True)
            rec.setdefault("probe", {})[mid] = {
                "status": res["status"], "badge": res["badge"], "code": int(res["code"]),
                "gateway": res["gateway"], "model": mid, "ms": int(res.get("ms", 0)),
                "message": res["error"][:120], "checked_at": now_vn_str(),
            }
            if res["ok"]:
                rec["gateway"] = res["gateway"]
                rec["uses"] = int(rec.get("uses", 0)) + 1
                save_vault(vault, vault_path)
                return {"ok": True, "email": rec.get("email", ""), "masked_key": mask_key(rec["key"]), "kind": rec.get("kind", ""), "gateway": res["gateway"], "model": mid, "ms": res["ms"], "reply": res["text"][:100], "tried": tried}
            last_err = f"{rec.get('email')} ({mid}): {res['badge']} {res['error'][:70]}"
    save_vault(vault, vault_path)
    return {"ok": False, "tried": tried, "message": f"Đã thử {tried} lượt nhưng tất cả đều bận/lỗi. Cuối: {last_err}"}


def clear_all_cooldowns(vault_path: Path = VAULT_FILE) -> dict[str, Any]:
    vault = load_vault(vault_path)
    cleared = 0
    for rec in vault.get("keys", []):
        probe = rec.get("probe") or {}
        for mid in list(probe.keys()):
            if (probe[mid] or {}).get("status") in ("RPM", "RPD", "OVERLOAD"):
                del probe[mid]
                cleared += 1
    save_vault(vault, vault_path)
    return {"cleared": cleared}
