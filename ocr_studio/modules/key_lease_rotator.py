#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Thread-Safe KeyLease Rotator, Per-Key Cooldown, Session Dead-Model Ban & OCR Tier Classifier (v3.49)."""
from __future__ import annotations
from typing import Any
import threading
import time

TIER_A_DIGITAL = "TIER_A_DIGITAL"
TIER_A_GEMINI_VISION = "TIER_A_GEMINI_VISION"
TIER_B_GROQ_VISION = "TIER_B_GROQ_VISION"
TIER_C_RAPIDOCR_CPU = "TIER_C_RAPIDOCR_CPU"
TIER_ERR = "TIER_ERR"

TIER_RANKS = {
    TIER_A_DIGITAL: 4,
    TIER_A_GEMINI_VISION: 4,
    TIER_B_GROQ_VISION: 3,
    TIER_C_RAPIDOCR_CPU: 1,
    TIER_ERR: 0,
}


def classify_ocr_tier(engine: str) -> str:
    """Map OCR engine tag into deterministic quality tier (A=Digital/Gemini, B=Groq Vision, C=RapidOCR CPU)."""
    e = str(engine or "").strip().lower()
    if not e or e.startswith("error") or e == "empty":
        return TIER_ERR
    if e in ("digital", "docx", "text", "pdf_digital", "json_direct"):
        return TIER_A_DIGITAL
    if e.startswith("gemini") or "vertex" in e or "ai_studio" in e:
        return TIER_A_GEMINI_VISION
    if e.startswith("groq"):
        return TIER_B_GROQ_VISION
    if "rapidocr" in e or "cpu_onnx" in e:
        return TIER_C_RAPIDOCR_CPU
    return TIER_B_GROQ_VISION


def tier_rank(tier_or_engine: str) -> int:
    s = str(tier_or_engine or "").strip()
    if s in TIER_RANKS:
        return TIER_RANKS[s]
    return TIER_RANKS.get(classify_ocr_tier(s), 0)


class KeyRotator:
    """Thread-safe exclusive KeyLease rotator with per-key cooldown, min-interval & session dead-model blacklist.
    Backward-compatible with acquire() / mark_rate_limited() / mark_dead() / next_key() / try_budget()."""

    def __init__(self, keys: list[str], models: list[str] | None = None, min_interval_sec: float = 0.45):
        self.keys = list(keys)
        self.models = list(models or ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash"])
        self.min_interval_sec = max(0.0, float(min_interval_sec))
        self._lock = threading.RLock()
        self.idx = 0
        self.cooldown_until: dict[tuple[str, str], float] = {}
        self.key_next_ok: dict[str, float] = {}
        self.in_flight_keys: set[str] = set()
        self.dead_keys: set[str] = set()
        self.dead_models: set[str] = set()
        self.model_err_counts: dict[str, int] = {}
        self.rpm_hits: dict[tuple[str, str], int] = {}
        self._last_exhausted_log_ts = 0.0

    def active_models(self, model: str | None = None) -> list[str]:
        with self._lock:
            base = [model] if model else list(self.models)
            return [m for m in base if m and m not in self.dead_models]

    def live_keys(self) -> list[str]:
        with self._lock:
            return [k for k in self.keys if k not in self.dead_keys]

    def has_live_keys(self) -> bool:
        with self._lock:
            return bool(self.live_keys() and self.active_models())

    def next_key(self) -> str | None:
        with self._lock:
            live = self.live_keys()
            if not live:
                return None
            key = live[self.idx % len(live)]
            self.idx += 1
            return key

    def acquire(self, model: str | None = None, exclusive: bool = False) -> tuple[str | None, str | None, float]:
        """Pick first non-cooled (key, model) pair. If exclusive=True, reserves key until release()."""
        with self._lock:
            live = self.live_keys()
            target_models = self.active_models(model)
            if not live or not target_models:
                return None, None, 0.0
            now = time.monotonic()
            best_wait = 1e9
            best_pair: tuple[str, str] | None = None

            for mdl in target_models:
                for offset in range(len(live)):
                    key = live[(self.idx + offset) % len(live)]
                    if exclusive and key in self.in_flight_keys:
                        continue
                    pair_until = self.cooldown_until.get((key, mdl), 0.0)
                    key_until = self.key_next_ok.get(key, 0.0)
                    eff_until = max(pair_until, key_until)
                    if eff_until <= now:
                        self.idx = (self.idx + offset + 1) % len(live)
                        if exclusive:
                            self.in_flight_keys.add(key)
                        self.key_next_ok[key] = now + self.min_interval_sec
                        return key, mdl, 0.0
                    wait = eff_until - now
                    if wait < best_wait:
                        best_wait = wait
                        best_pair = (key, mdl)

            if best_pair:
                if exclusive:
                    self.in_flight_keys.add(best_pair[0])
                return best_pair[0], best_pair[1], max(0.0, best_wait)
            # All live keys currently leased in-flight by sibling workers -> tiny backoff
            if exclusive and self.in_flight_keys:
                return None, None, 0.25
            return None, None, 0.0

    def release(self, key: str | None, model: str | None = None, ok: bool = True) -> None:
        with self._lock:
            if key:
                self.in_flight_keys.discard(key)
                self.key_next_ok[key] = max(self.key_next_ok.get(key, 0.0), time.monotonic() + self.min_interval_sec)
            if ok and key and model:
                self.rpm_hits.pop((key, model), None)

    def seconds_until_ready(self) -> float:
        """Dynamically check how soon ANY (key, model) recovers (NEVER permanently disables Gemini!)."""
        with self._lock:
            live = self.live_keys()
            mdls = self.active_models()
            if not live or not mdls:
                return 1e9
            now = time.monotonic()
            best = 1e9
            for m in mdls:
                for k in live:
                    until = max(self.cooldown_until.get((k, m), 0.0), self.key_next_ok.get(k, 0.0))
                    if until <= now:
                        return 0.0
                    best = min(best, until - now)
            return best

    def should_log_exhausted(self, interval_sec: float = 60.0) -> bool:
        with self._lock:
            now = time.monotonic()
            if now - self._last_exhausted_log_ts >= interval_sec:
                self._last_exhausted_log_ts = now
                return True
            return False

    def mark_rate_limited(self, key: str, model: str, cooldown_sec: float = 20.0) -> None:
        with self._lock:
            self.in_flight_keys.discard(key)
            self.cooldown_until[(key, model)] = time.monotonic() + cooldown_sec

    def mark_rpm_with_escalation(self, key: str, model: str) -> float:
        """Per-key RPM cooldown (65s first hit; escalates to RPD 12h only if repeated >=3 consecutive times)."""
        with self._lock:
            self.in_flight_keys.discard(key)
            hits = self.rpm_hits.get((key, model), 0) + 1
            self.rpm_hits[(key, model)] = hits
            cd = 43200.0 if hits >= 3 else 65.0
            self.cooldown_until[(key, model)] = time.monotonic() + cd
            return cd

    def mark_model_dead(self, model: str, threshold: int = 1) -> bool:
        """Blacklist a 404/SERVICE_DISABLED model for the entire session (Fail-Fast: stops 7-min retry loops!)."""
        with self._lock:
            if not model:
                return False
            cnt = self.model_err_counts.get(model, 0) + 1
            self.model_err_counts[model] = cnt
            if cnt >= max(1, threshold):
                self.dead_models.add(model)
                return True
            return False

    def mark_dead(self, key: str) -> None:
        with self._lock:
            self.in_flight_keys.discard(key)
            self.dead_keys.add(key)

    def try_budget(self, cap: int = 48) -> int:
        with self._lock:
            live_cnt = len(self.live_keys())
            m_cnt = max(1, len(self.active_models()))
            return max(1, min(cap, max(live_cnt * m_cnt, live_cnt + 2, 3)))

    def recommended_workers(self, max_cap: int = 5) -> int:
        with self._lock:
            live_cnt = len(self.live_keys())
            if live_cnt <= 1 or not self.active_models():
                return 1
            return max(1, min(max_cap, live_cnt))
