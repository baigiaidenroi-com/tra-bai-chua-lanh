#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Thread-safe local JSON vault for S16 AI Key Hub Pro (AQ. Vertex Express & AIza AI Studio)."""
from __future__ import annotations
import datetime
import hashlib
import json
import re
import atexit
import os
import threading
import time
from pathlib import Path
from typing import Any

try:
    from config import BASE_DIR, KEYS_FILE
except ImportError:
    from ocr_studio.config import BASE_DIR, KEYS_FILE

VAULT_FILE = BASE_DIR / "keys_vault.json"
_LOCK = threading.RLock()

DEFAULT_MODELS: list[dict[str, str]] = [
    {"id": "gemini-3.5-flash-lite", "label": "3.5-Lite", "tier": "500/ngày"},
    {"id": "gemini-3.1-flash-lite-preview", "label": "3.1-Lite", "tier": "500/ngày"},
    {"id": "gemini-3-flash-preview", "label": "3-Flash", "tier": "20/ngày"},
    {"id": "gemini-3.8-flash", "label": "3.8-Flash", "tier": "20/ngày"},
    {"id": "gemini-4-hydrogen", "label": "4-Hydrogen", "tier": "20/ngày"},
]
RETIRED_MODEL_REPLACEMENTS = {
    "gemini-2.0-flash": {"id": "gemini-3.5-flash-lite", "label": "3.5-Lite", "tier": "Tầng A"},
    "gemma-3-27b-it": {"id": "gemma-4-31b-it", "label": "gemma-4-31b", "tier": "Tầng B"},
}

EMAIL_RX = re.compile(r"([A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,})")
KEY_TOKEN_RX = re.compile(r"\b((?:AQ\.[A-Za-z0-9_\-\.]{16,}|AIza[0-9A-Za-z_\-]{25,}|gsk_[A-Za-z0-9]{20,}))\b")


def now_vn_str() -> str:
    return datetime.datetime.now().strftime("%d/%m/%Y %H:%M:%S")


def detect_key_kind(raw_key: str) -> str:
    s = str(raw_key or "").strip()
    if s.startswith("AQ."):
        return "AQ_VERTEX"
    if s.startswith("AIza"):
        return "AIZA_STUDIO"
    if s.startswith("gsk_"):
        return "GROQ"
    return "OTHER"


def mask_key(raw_key: str) -> str:
    s = str(raw_key or "").strip()
    if not s:
        return ""
    if len(s) <= 12:
        return s[:3] + "..." + s[-2:]
    return s[:6] + "..." + s[-4:]


def _key_id(raw_key: str) -> str:
    return "K_" + hashlib.sha256(raw_key.strip().encode("utf-8")).hexdigest()[:12]


def _default_vault() -> dict[str, Any]:
    return {
        "schema": "S16_KEY_HUB_V1",
        "updated_at": now_vn_str(),
        "last_probe_at": "",
        "models": [dict(m) for m in DEFAULT_MODELS],
        "keys": [],
    }


_USAGE_PENDING: dict[tuple[str, str], dict[str, Any]] = {}
_LAST_USAGE_FLUSH = 0.0


def _atomic_write(path: Path, data: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(f"{path.name}.{os.getpid()}.{threading.get_ident()}.tmp")
    payload = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    tmp.write_text(payload, encoding="utf-8")
    for attempt in range(4):
        try: tmp.replace(path); return
        except PermissionError:
            if attempt == 3:
                tmp.unlink(missing_ok=True); raise
            time.sleep(0.05 * (attempt + 1))


def _read_legacy_keys_txt(keys_txt: Path) -> list[dict[str, str]]:
    if not keys_txt.is_file():
        return []
    raw = keys_txt.read_text(encoding="utf-8-sig", errors="replace")
    return parse_bulk_keys_text(raw)


def load_vault(vault_path: Path = VAULT_FILE, legacy_keys_txt: Path = KEYS_FILE) -> dict[str, Any]:
    """Load local key vault; auto-migrates any real keys from legacy keys.txt on first run."""
    with _LOCK:
        if vault_path.is_file():
            try:
                obj = json.loads(vault_path.read_text(encoding="utf-8-sig"))
                if isinstance(obj, dict) and isinstance(obj.get("keys"), list):
                    if not isinstance(obj.get("models"), list) or not obj["models"]:
                        obj["models"] = [dict(m) for m in DEFAULT_MODELS]
                    else:
                        # Auto-upgrade retired 2025 model IDs to active late-2026 models
                        seen_ids = set()
                        upgraded = []
                        for m in obj["models"]:
                            mid = str((m or {}).get("id") or "")
                            rep = RETIRED_MODEL_REPLACEMENTS.get(mid, m)
                            rid = str((rep or {}).get("id") or "")
                            if rid and rid not in seen_ids:
                                seen_ids.add(rid)
                                upgraded.append(dict(rep))
                        obj["models"] = upgraded or [dict(m) for m in DEFAULT_MODELS]
                    return obj
            except Exception:
                pass
        vault = _default_vault()
        migrated = _read_legacy_keys_txt(legacy_keys_txt)
        if migrated:
            for item in migrated:
                _upsert_in_vault(vault, item["key"], item.get("email", ""), item.get("note", "Nhập từ keys.txt"))
            _atomic_write(vault_path, vault)
        return vault


def save_vault(vault: dict[str, Any], vault_path: Path = VAULT_FILE) -> None:
    with _LOCK:
        vault["updated_at"] = now_vn_str()
        _atomic_write(vault_path, vault)


def _upsert_in_vault(vault: dict[str, Any], raw_key: str, email: str = "", note: str = "") -> tuple[dict[str, Any], bool]:
    k = str(raw_key or "").strip()
    em = str(email or "").strip()
    nt = str(note or "").strip()
    kid = _key_id(k)
    for rec in vault["keys"]:
        if rec.get("id") == kid or rec.get("key") == k:
            if em:
                rec["email"] = em
            if nt:
                rec["note"] = nt
            rec["kind"] = detect_key_kind(k)
            return rec, False
    rec = {
        "id": kid,
        "email": em or f"gmail_{len(vault['keys']) + 1}@chua-gan",
        "key": k,
        "kind": detect_key_kind(k),
        "enabled": True,
        "note": nt,
        "uses": 0,
        "created_at": now_vn_str(),
        "probe": {},
    }
    vault["keys"].append(rec)
    return rec, True


def parse_bulk_keys_text(raw_text: str) -> list[dict[str, str]]:
    """Parse flexible bulk inputs: JSON array/object (VAM/S16), `email | key`, `email, key`, or plain keys."""
    txt = (raw_text or "").strip()
    if not txt:
        return []
    found: list[dict[str, str]] = []
    seen: set[str] = set()

    def _add(k: str, email: str = "", note: str = "") -> None:
        ks = k.strip()
        if not ks or ks in seen or "DAN_KEY" in ks.upper() or "KEY_CUA_THAY" in ks.upper():
            return
        seen.add(ks)
        found.append({"key": ks, "email": email.strip(), "note": note.strip()})

    # 1. Try JSON payload (e.g., export from VAM PRO / S16 Key Hub)
    if txt.startswith("[") or txt.startswith("{"):
        try:
            parsed = json.loads(txt)
            arr = parsed if isinstance(parsed, list) else (parsed.get("keys") or parsed.get("items") or [])
            if isinstance(arr, list):
                for obj in arr:
                    if isinstance(obj, dict):
                        k_val = str(obj.get("key") or obj.get("apiKey") or obj.get("api_key") or obj.get("value") or "").strip()
                        e_val = str(obj.get("email") or obj.get("gmail") or obj.get("account") or obj.get("label") or "").strip()
                        n_val = str(obj.get("note") or "").strip()
                        if len(k_val) >= 16:
                            _add(k_val, e_val, n_val)
                    elif isinstance(obj, str) and len(obj.strip()) >= 16:
                        _add(obj.strip())
                if found:
                    return found
        except Exception:
            pass

    # 2. Line-by-line smart extraction supporting `email | key`, `email, key`, `email key`, or alternating lines
    pending_email = ""
    for raw_ln in txt.splitlines():
        ln = raw_ln.strip()
        if not ln or ln.startswith("#"):
            continue
        m_key = KEY_TOKEN_RX.search(ln)
        m_em = EMAIL_RX.search(ln)
        if m_key:
            em = m_em.group(1) if m_em else pending_email
            pending_email = ""
            # Extract optional note after 2nd pipe if present
            parts = [p.strip() for p in ln.split("|")]
            note = parts[2] if len(parts) >= 3 else ""
            _add(m_key.group(1), em, note)
        elif m_em:
            pending_email = m_em.group(1)
        elif len(ln) >= 24 and " " not in ln and not ln.startswith("{"):
            _add(ln, pending_email)
            pending_email = ""
    return found


def add_or_bulk_import_keys(
    raw_text: str = "",
    single_key: str = "",
    email: str = "",
    note: str = "",
    vault_path: Path = VAULT_FILE,
) -> dict[str, Any]:
    with _LOCK:
        vault = load_vault(vault_path)
        added = updated = 0
        items = parse_bulk_keys_text(raw_text) if raw_text.strip() else []
        if single_key.strip():
            items.insert(0, {"key": single_key.strip(), "email": email.strip(), "note": note.strip()})
        for it in items:
            _, is_new = _upsert_in_vault(vault, it["key"], it.get("email", ""), it.get("note", ""))
            if is_new:
                added += 1
            else:
                updated += 1
        save_vault(vault, vault_path)
        return {"added": added, "updated": updated, "total": len(vault["keys"])}


def update_key_entry(
    key_id: str,
    email: str | None = None,
    note: str | None = None,
    enabled: bool | None = None,
    vault_path: Path = VAULT_FILE,
) -> bool:
    with _LOCK:
        vault = load_vault(vault_path)
        for rec in vault["keys"]:
            if rec.get("id") == key_id:
                if email is not None:
                    rec["email"] = email.strip()
                if note is not None:
                    rec["note"] = note.strip()
                if enabled is not None:
                    rec["enabled"] = bool(enabled)
                save_vault(vault, vault_path)
                return True
        return False


def delete_key_entry(key_id: str, vault_path: Path = VAULT_FILE) -> bool:
    with _LOCK:
        vault = load_vault(vault_path)
        before = len(vault["keys"])
        vault["keys"] = [r for r in vault["keys"] if r.get("id") != key_id]
        if len(vault["keys"]) != before:
            save_vault(vault, vault_path)
            return True
        return False


def flush_vault_usage(vault_path: Path = VAULT_FILE) -> int:
    """Flush buffered concurrent key-usage updates to disk in 1 atomic write (prevents WinError 5!)."""
    global _LAST_USAGE_FLUSH
    with _LOCK:
        if not _USAGE_PENDING or not vault_path.is_file(): _USAGE_PENDING.clear(); return 0
        pending = dict(_USAGE_PENDING)
        _USAGE_PENDING.clear()
        _LAST_USAGE_FLUSH = time.monotonic()
        vault = load_vault(vault_path)
        updated = 0
        by_key = {str(r.get("key") or ""): r for r in vault.get("keys") or []}
        for (rk, mdl), info in pending.items():
            rec = by_key.get(rk)
            if not rec: continue
            rec["uses"] = int(rec.get("uses", 0)) + int(info.get("ok_delta", 0))
            rec.setdefault("probe", {})[mdl] = info["cell"]
            updated += 1
        if updated: save_vault(vault, vault_path)
        return updated


atexit.register(flush_vault_usage)


def record_key_usage(raw_key: str, model: str, status: str, code: int = 200, gateway: str = "", message: str = "", vault_path: Path = VAULT_FILE, flush_now: bool = False) -> None:
    """Thread-safe buffered usage recorder (flushes at most every 8s or on exit -> 0 WinError 5!)."""
    with _LOCK:
        if not vault_path.is_file():
            return
        k_pair = (raw_key, model)
        prev = _USAGE_PENDING.get(k_pair) or {"ok_delta": 0}
        _USAGE_PENDING[k_pair] = {
            "ok_delta": int(prev["ok_delta"]) + (1 if status == "OK" else 0),
            "cell": {"status": status, "code": int(code), "gateway": gateway, "message": str(message or "")[:120], "checked_at": now_vn_str()},
        }
        if flush_now or vault_path != VAULT_FILE or (time.monotonic() - _LAST_USAGE_FLUSH >= 8.0):
            flush_vault_usage(vault_path)


def get_public_vault_view(vault_path: Path = VAULT_FILE) -> dict[str, Any]:
    """Return UI-safe vault snapshot (keys masked, never leaking full raw secrets to DOM)."""
    vault = load_vault(vault_path)
    models = vault.get("models") or list(DEFAULT_MODELS)
    model_ids = [m["id"] for m in models]
    public_keys = []
    model_alive = {mid: 0 for mid in model_ids}
    enabled_cnt = gemini_en = groq_en = groq_alive = 0

    for idx, rec in enumerate(vault.get("keys") or [], 1):
        en = bool(rec.get("enabled", True))
        kind = rec.get("kind") or detect_key_kind(rec.get("key", ""))
        probe = rec.get("probe") or {}
        if en:
            enabled_cnt += 1
            if kind == "GROQ":
                groq_en += 1
            else:
                gemini_en += 1
        if kind == "GROQ":
            g_ok = 1 if (probe.get("GROQ") or {}).get("status") == "OK" else 0
            if en and g_ok:
                groq_alive += 1
            alive_cnt, tot_m = g_ok, 1
        else:
            alive_cnt, tot_m = 0, len(model_ids)
            for mid in model_ids:
                if (probe.get(mid) or {}).get("status") == "OK":
                    alive_cnt += 1
                    if en:
                        model_alive[mid] += 1
        public_keys.append({
            "index": idx,
            "id": rec.get("id", ""),
            "email": rec.get("email", ""),
            "masked_key": mask_key(rec.get("key", "")),
            "kind": kind,
            "enabled": en,
            "note": rec.get("note", ""),
            "uses": int(rec.get("uses", 0)),
            "alive_count": alive_cnt,
            "total_models": tot_m,
            "probe": probe,
        })

    return {
        "updated_at": vault.get("updated_at", ""),
        "last_probe_at": vault.get("last_probe_at", ""),
        "total_keys": len(public_keys),
        "enabled_keys": enabled_cnt,
        "gemini_enabled": gemini_en,
        "groq_enabled": groq_en,
        "groq_alive": groq_alive,
        "models": [
            {**m, "alive": model_alive.get(m["id"], 0), "total": gemini_en}
            for m in models
        ],
        "keys": public_keys,
    }


def get_active_pools(vault_path: Path = VAULT_FILE, legacy_keys_txt: Path = KEYS_FILE) -> dict[str, list[str]]:
    """Return separated active Gemini (AQ./AIza) and Groq (gsk_) key pools + model lists."""
    vault = load_vault(vault_path, legacy_keys_txt=legacy_keys_txt)
    def _health_rank(rec: dict[str, Any]) -> int:
        pr = rec.get("probe") or {}
        if not pr: return 2
        sts = [str((v or {}).get("status") or "") for v in pr.values()]
        if "OK" in sts: return 0
        if all(s in ("INVALID", "LIMIT0") for s in sts): return 9
        return 4
    gem_recs, groq_recs = [], []
    for r in vault.get("keys", []):
        if not r.get("enabled", True) or not str(r.get("key") or "").strip(): continue
        (groq_recs if (r.get("kind") or detect_key_kind(str(r["key"]))) == "GROQ" else gem_recs).append(r)
    def _rank_keys(recs: list[dict[str, Any]]) -> list[str]:
        recs.sort(key=_health_rank)
        good = [r for r in recs if _health_rank(r) < 8]
        return [str(r["key"]).strip() for r in (good or recs)]
    gemini_keys, groq_keys = _rank_keys(gem_recs), _rank_keys(groq_recs)
    models = [str(m["id"]).strip() for m in vault.get("models", []) if str(m.get("id") or "").strip()]
    groq_live_models = [str(x).strip() for x in (vault.get("groq_live_models") or []) if str(x).strip()]
    return {
        "gemini_keys": gemini_keys,
        "gemini_models": models or [m["id"] for m in DEFAULT_MODELS],
        "groq_keys": groq_keys,
        "groq_live_models": groq_live_models,
    }


def get_active_keys_and_models(vault_path: Path = VAULT_FILE, legacy_keys_txt: Path = KEYS_FILE) -> tuple[list[str], list[str]]:
    """Backward-compatible helper returning active Gemini keys and model IDs."""
    pools = get_active_pools(vault_path, legacy_keys_txt=legacy_keys_txt)
    return pools["gemini_keys"], pools["gemini_models"]
