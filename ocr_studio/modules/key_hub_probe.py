#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Multi-gateway Gemini REST client (AQ. Vertex Express + AIza AI Studio) & Live Key×Model Prober."""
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
    from modules.key_hub_store import DEFAULT_MODELS, VAULT_FILE, detect_key_kind, load_vault, mask_key, now_vn_str, save_vault
except ImportError:
    from ocr_studio.modules.key_hub_store import DEFAULT_MODELS, VAULT_FILE, detect_key_kind, load_vault, mask_key, now_vn_str, save_vault

GATEWAY_BASES = {
    "VERTEX_V1": "https://aiplatform.googleapis.com/v1/publishers/google/models/",
    "VERTEX_V1B1": "https://aiplatform.googleapis.com/v1beta1/publishers/google/models/",
    "AI_STUDIO": "https://generativelanguage.googleapis.com/v1beta/models/",
}

RPD_HINTS = ("perday", "per_day", "daily", "requestsperday", "rpd", "quota exceeded for metric", "day")


def gateways_for_key(api_key: str) -> list[str]:
    """Try AI Studio first (covers AI Studio AQ. & AIza in 1 call), then Vertex Express v1 -> v1beta1."""
    if detect_key_kind(api_key) == "AQ_VERTEX":
        return ["AI_STUDIO", "VERTEX_V1", "VERTEX_V1B1"]
    return ["AI_STUDIO", "VERTEX_V1"]


def parse_api_error_text(raw_body: str) -> str:
    try:
        obj = json.loads(raw_body)
        err = obj.get("error") if isinstance(obj, dict) else None
        if isinstance(err, dict):
            msg = str(err.get("message") or "").strip()
            tags = []
            for d in (err.get("details") or []):
                if not isinstance(d, dict):
                    continue
                if d.get("reason"):
                    tags.append(f"reason={d['reason']}")
                if d.get("retryDelay"):
                    tags.append(f"retry={d['retryDelay']}")
                md = d.get("metadata")
                if isinstance(md, dict):
                    if md.get("quota_limit_value") is not None:
                        tags.append(f"limit={md['quota_limit_value']}")
                    if md.get("quota_location"):
                        tags.append(f"loc={md['quota_location']}")
                for v in (d.get("violations") or []):
                    if isinstance(v, dict):
                        if v.get("quotaId"):
                            tags.append(f"quotaId={v['quotaId']}")
                        if v.get("quotaValue") is not None:
                            tags.append(f"limit={v['quotaValue']}")
            prefix = f"[{' | '.join(tags)}] " if tags else ""
            return (prefix + msg).strip()[:320]
    except Exception:
        pass
    return re.sub(r"\s+", " ", str(raw_body or "")).strip()[:240]


def classify_http_result(code: int, err_text: str) -> tuple[str, str]:
    """Strictly truthful HTTP classifier: OK | OVERLOAD | LIMIT0 | RPD | RPM | QUOTA_429 | INVALID | NOT_FOUND | ERR."""
    low = (err_text or "").lower()
    if code == 200:
        return "OK", "200"
    if code in (500, 502, 503, 504):
        return "OVERLOAD", str(code)
    if code == 429:
        if re.search(r'limit[:=]\s*0\b|quota_limit_value["\']?\s*[:=]\s*["\']?0\b', low):
            return "LIMIT0", "HẠN=0"
        if any(h in low for h in RPD_HINTS):
            return "RPD", "RPD"
        if re.search(r"perminute|per_minute|per minute|\brpm\b|\btpm\b|requestsperminute", low):
            return "RPM", "RPM"
        return "QUOTA_429", "429"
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
        return ("\n".join(thoughts).strip() or "OK")
    return ""


def _invoke_single_gateway(
    gateway: str,
    model: str,
    api_key: str,
    payload: dict[str, Any],
    timeout_sec: float = 45.0,
) -> tuple[int, str]:
    base = GATEWAY_BASES[gateway]
    url = f"{base}{urllib.parse.quote(model, safe='')}:generateContent?key={urllib.parse.quote(api_key, safe='')}"
    data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        headers={"Content-Type": "application/json; charset=utf-8", "Accept": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
            return int(resp.getcode() or 200), resp.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as he:
        body = ""
        try:
            body = he.read().decode("utf-8", errors="replace")
        except Exception: body = str(he)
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
    """Call Gemini/Gemma via REST with automatic AQ. (Vertex Express) / AIza (AI Studio) routing."""
    parts: list[dict[str, Any]] = []
    if image_bytes:
        parts.append({
            "inlineData": {
                "mimeType": image_mime,
                "data": base64.b64encode(image_bytes).decode("ascii"),
            }
        })
    parts.append({"text": prompt_text})

    gen_cfg: dict[str, Any] = {"temperature": temperature}
    if response_mime_type and not model.lower().startswith("gemma"):
        gen_cfg["responseMimeType"] = response_mime_type
    if max_output_tokens is not None:
        gen_cfg["maxOutputTokens"] = int(max_output_tokens)
    if is_probe and not model.lower().startswith("gemma") and re.search(r"gemini-(?:2\.5|3|4|helium|argon|hydrogen)", model, re.I):
        gen_cfg["thinkingConfig"] = {"thinkingBudget": 0}

    payload: dict[str, Any] = {
        "contents": [{"role": "user", "parts": parts}],
        "generationConfig": gen_cfg,
    }
    if system_instruction:
        if model.lower().startswith("gemma"):
            parts[-1]["text"] = system_instruction + "\n\n" + prompt_text
        else:
            payload["systemInstruction"] = {"parts": [{"text": system_instruction}]}

    gws = [gateway_override] if gateway_override in GATEWAY_BASES else gateways_for_key(api_key)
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
                    return {
                        "ok": True, "status": "OK", "badge": "200", "code": 200,
                        "gateway": gw, "model": model, "ms": ms, "text": txt, "error": "",
                    }
                last_res = {"ok": False, "status": "ERR", "badge": "EMPTY", "code": 200, "gateway": gw, "ms": ms, "text": "", "error": "Empty response"}
            except Exception as exc:
                last_res = {"ok": False, "status": "ERR", "badge": "JSON", "code": 200, "gateway": gw, "ms": ms, "text": "", "error": str(exc)}
            continue

        err_msg = parse_api_error_text(body)
        st, badge = classify_http_result(code, err_msg)
        last_res = {
            "ok": False, "status": st, "badge": badge, "code": code,
            "gateway": gw, "model": model, "ms": ms, "text": "", "error": err_msg,
        }
        # 429 RPM/RPD or 503 overload on primary gateway means key+model exists on this gateway -> stop trying other gateways
        if code == 400 and "thinking" in err_msg.lower() and "thinkingConfig" in gen_cfg:
            gen_cfg.pop("thinkingConfig", None)
            c2, b2 = _invoke_single_gateway(gw, model, api_key, payload, timeout_sec=timeout_sec)
            if c2 == 200:
                t2 = _extract_rest_text(json.loads(b2), allow_thought_fallback=is_probe)
                if t2: return {"ok": True, "status": "OK", "badge": "200", "code": 200, "gateway": gw, "model": model, "ms": int((time.perf_counter() - t0) * 1000), "text": t2, "error": ""}
        if st in ("RPM", "RPD", "LIMIT0", "QUOTA_429", "OVERLOAD"):
            return last_res

    return last_res


def probe_single_cell(api_key: str, model: str, timeout_sec: float = 14.0) -> dict[str, Any]:
    res = call_gemini_rest(
        api_key=api_key,
        model=model,
        prompt_text="Reply OK",
        temperature=0.0,
        max_output_tokens=64,
        timeout_sec=timeout_sec,
        is_probe=True,
    )
    return {"status": res["status"], "badge": res["badge"], "code": int(res["code"]), "gateway": res["gateway"], "ms": int(res.get("ms", 0)), "message": res["error"][:220], "checked_at": now_vn_str()}


def probe_matrix_live(vault_path: Path = VAULT_FILE, max_workers: int = 8) -> dict[str, Any]:
    """Probe every enabled Gemini (Key × Model) & Groq (1 cell) concurrently and persist snapshot."""
    try:
        from modules.key_hub_groq import probe_groq_key
    except ImportError:
        from ocr_studio.modules.key_hub_groq import probe_groq_key

    vault = load_vault(vault_path)
    models = vault.get("models") or list(DEFAULT_MODELS)
    active_recs = [r for r in vault.get("keys", []) if r.get("enabled", True) and r.get("key")]
    try:
        from modules.key_hub_groq import discover_groq_models
    except ImportError:
        from ocr_studio.modules.key_hub_groq import discover_groq_models

    # Discover live Groq models once using first active Groq key so every Groq row probes a real live model
    groq_live: list[str] = []
    for r in active_recs:
        if (r.get("kind") or detect_key_kind(r["key"])) == "GROQ":
            d = discover_groq_models(r["key"], timeout_sec=10.0)
            if d.get("ok") and d.get("models"):
                groq_live = list(d["models"])
                vault["groq_live_models"] = groq_live[:8]
                break

    def _probe_one_key(rec: dict[str, Any]) -> tuple[dict[str, Any], dict[str, dict[str, Any]], int]:
        is_g = (rec.get("kind") or detect_key_kind(rec["key"])) == "GROQ"
        out_cells: dict[str, dict[str, Any]] = {}
        if is_g:
            out_cells["GROQ"] = probe_groq_key(rec["key"], model=(groq_live[0] if groq_live else ""))
            return rec, out_cells, 1
        cnt = 0
        dead_cell: dict[str, Any] | None = None
        for idx_m, m in enumerate(models):
            mid = m["id"]
            if dead_cell is not None:
                out_cells[mid] = dict(dead_cell)
                cnt += 1
                continue
            if idx_m > 0:
                time.sleep(0.35)
            cell = probe_single_cell(rec["key"], mid)
            out_cells[mid] = cell
            cnt += 1
            if cell.get("status") == "INVALID":
                dead_cell = cell
        return rec, out_cells, cnt

    total_cells = 0
    if active_recs:
        workers = max(1, min(max_workers, len(active_recs)))
        with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as ex:
            for rec, out_cells, cnt in ex.map(_probe_one_key, active_recs):
                rec.setdefault("probe", {}).update(out_cells)
                total_cells += cnt

    vault["last_probe_at"] = now_vn_str()
    save_vault(vault, vault_path)
    return {"probed_keys": len(active_recs), "probed_cells": total_cells, "last_probe_at": vault["last_probe_at"], "groq_models": groq_live[:4]}


def discover_models_live(vault_path: Path = VAULT_FILE) -> dict[str, Any]:
    """Sync available flash/gemma models from AI Studio or keep curated Vertex Express defaults."""
    vault = load_vault(vault_path)
    active_keys = [r["key"] for r in vault.get("keys", []) if r.get("enabled", True) and r.get("key") and (r.get("kind") or detect_key_kind(r["key"])) != "GROQ"]
    discovered: list[str] = []
    for k in active_keys[:4]:
        try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models?key={urllib.parse.quote(k, safe='')}"
            req = urllib.request.Request(url, headers={"Accept": "application/json"}, method="GET")
            with urllib.request.urlopen(req, timeout=10) as resp:
                data = json.loads(resp.read().decode("utf-8", errors="replace"))
            for m in data.get("models") or []:
                methods = m.get("supportedGenerationMethods") or []
                nm = str(m.get("name") or "").replace("models/", "").strip()
                if "generateContent" in methods and re.match(r"^(?:gemini-|gemma-4)", nm, re.I) and not re.search(r"tts|image|live|embed|transcribe|robotics|audio|neon|carbon|omni|-pro\b|gemini-2\.0|gemini-1\.", nm, re.I):
                    if nm not in discovered:
                        discovered.append(nm)
            if discovered:
                break
        except Exception:
            continue

    existing_ids = {m["id"] for m in vault.get("models", [])}
    added = 0
    for nm in discovered[:10]:
        if nm not in existing_ids:
            tier = "Tầng B" if nm.startswith("gemma") else ("Tầng S" if "2.5-flash" in nm or "3-flash" in nm else "Tầng A")
            short = nm.replace("gemini-", "").replace("-preview", "")[:14]
            vault.setdefault("models", []).append({"id": nm, "label": short, "tier": tier})
            existing_ids.add(nm)
            added += 1
    save_vault(vault, vault_path)
    return {"discovered": len(discovered), "added": added, "models": vault.get("models", [])}


def test_rotation_live(vault_path: Path = VAULT_FILE) -> dict[str, Any]:
    """Run 1 real rotating test call (Groq fast pool + Gemini AQ./AIza pool) to verify live execution."""
    try:
        from modules.key_hub_groq import GROQ_TEXT_MODELS, call_groq_rest, discover_groq_models
    except ImportError:
        from ocr_studio.modules.key_hub_groq import GROQ_TEXT_MODELS, call_groq_rest, discover_groq_models

    vault = load_vault(vault_path)
    models = [m["id"] for m in (vault.get("models") or DEFAULT_MODELS)]
    active_recs = [r for r in vault.get("keys", []) if r.get("enabled", True) and r.get("key")]
    if not active_recs:
        return {"ok": False, "message": "Chưa có key nào đang bật! Hãy thêm key AQ., AIza hoặc Groq (gsk_) trước."}

    groq_recs = [r for r in active_recs if (r.get("kind") or detect_key_kind(r["key"])) == "GROQ"]
    gem_recs = [r for r in active_recs if (r.get("kind") or detect_key_kind(r["key"])) != "GROQ"]
    tried = 0
    last_err = ""

    # Try Groq first for instant Text/JSON check, then Gemini AQ./AIza
    g_models = list(vault.get("groq_live_models") or [])
    if groq_recs and not g_models:
        d_g = discover_groq_models(groq_recs[0]["key"], timeout_sec=10.0)
        g_models = list(d_g.get("models") or GROQ_TEXT_MODELS)
        if d_g.get("ok") and d_g.get("models"):
            vault["groq_live_models"] = g_models[:8]
    g_mdl = g_models[0] if g_models else GROQ_TEXT_MODELS[0]
    for rec in groq_recs:
        tried += 1
        res = call_groq_rest(rec["key"], g_mdl, "Trả lời ngắn gọn đúng 2 chữ: S16 OK", max_tokens=24, timeout_sec=12.0)
        rec.setdefault("probe", {})["GROQ"] = {
            "status": res["status"], "badge": res["badge"], "code": int(res["code"]),
            "gateway": "GROQ", "model": g_mdl, "ms": int(res.get("ms", 0)),
            "message": res["error"][:120], "checked_at": now_vn_str(),
        }
        if res["ok"]:
            rec["uses"] = int(rec.get("uses", 0)) + 1
            save_vault(vault, vault_path)
            return {
                "ok": True, "email": rec.get("email", ""), "masked_key": mask_key(rec["key"]),
                "kind": "GROQ", "gateway": "GROQ", "model": g_mdl,
                "ms": res["ms"], "reply": res["text"][:100], "tried": tried,
            }
        last_err = f"{rec.get('email')} (GROQ): {res['badge']} {res['error'][:70]}"

    for mid in models:
        for rec in gem_recs:
            tried += 1
            res = call_gemini_rest(rec["key"], mid, "Trả lời ngắn gọn đúng 2 chữ: S16 OK", max_output_tokens=64, timeout_sec=14.0, is_probe=True)
            rec.setdefault("probe", {})[mid] = {
                "status": res["status"], "badge": res["badge"], "code": int(res["code"]),
                "gateway": res["gateway"], "ms": int(res.get("ms", 0)),
                "message": res["error"][:120], "checked_at": now_vn_str(),
            }
            if res["ok"]:
                rec["uses"] = int(rec.get("uses", 0)) + 1
                save_vault(vault, vault_path)
                return {
                    "ok": True,
                    "email": rec.get("email", ""),
                    "masked_key": mask_key(rec["key"]),
                    "kind": rec.get("kind", ""),
                    "gateway": res["gateway"],
                    "model": mid,
                    "ms": res["ms"],
                    "reply": res["text"][:100],
                    "tried": tried,
                }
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
