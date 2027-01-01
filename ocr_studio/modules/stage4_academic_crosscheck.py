#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Stage 4G (GĐ 2): 2nd-Pass Examiner Academic Cross-Check & Unified Post-Processing Pipeline."""
from __future__ import annotations
from typing import Any
import json
import re
import time

try:
    from modules.stage3_ocr_hybrid import KeyRotator
    from modules.stage4_audit_repair import propagate_shared_passages
    from modules.stage4_exambank_extract import deduplicate_questions, repair_json_array
    from modules.stage4_phonetics_lexicon import verify_stress_and_phonetics_lexicon
    from modules.stage4_quality_guard import polish_extracted_questions, verify_and_fix_phonetics_deterministic
except ImportError:
    from ocr_studio.modules.stage3_ocr_hybrid import KeyRotator
    from ocr_studio.modules.stage4_audit_repair import propagate_shared_passages
    from ocr_studio.modules.stage4_exambank_extract import deduplicate_questions, repair_json_array
    from ocr_studio.modules.stage4_phonetics_lexicon import verify_stress_and_phonetics_lexicon
    from ocr_studio.modules.stage4_quality_guard import polish_extracted_questions, verify_and_fix_phonetics_deterministic

EXAMINER_CROSSCHECK_PROMPT = (
    "Bạn là Giám khảo chấm thi Tuyển sinh 10 Tiếng Anh của Sở GD&ĐT. "
    "Nhiệm vụ: KIỂM CHÉO LẠI đáp án (answer) và giải thích (explanation) cho từng câu hỏi JSON bên dưới để bắt lỗi AI làm ẩu ở lượt 1. "
    "ĐẶC BIỆT SOI KỸ 4 BẪY HAY SAI: "
    "(1) Error Identification: hòa hợp đại từ (vd: 'my son' số ít -> phải là 'him', KHÔNG phải 'them'!), thì quá khứ đơn ('in 1946' -> 'died'), trạng từ ('laughed happily'). "
    "(2) Word Stress & Phonetics: đếm đúng số âm tiết và trọng âm chuẩn Oxford/Cambridge (vd: hurricane=1, disaster/tornado/volcano=2). "
    "(3) Reading Comprehension: chỉ sửa evidence_quote bằng câu TRÍCH NGUYÊN VĂN 100% có trong passage. "
    "(4) Sentence Transformation: đảm bảo đúng ngữ pháp câu bị động, điều kiện, mệnh đề quan hệ không xác định. "
    "CHỈ trả về JSON Array chứa các câu CẦN SỬA (hoặc mảng rỗng [] nếu tất cả đã đúng 100%): "
    "[{\"id\":\"...\",\"answer\":\"...\",\"ipa\":[...],\"formula\":\"...\",\"explanation\":\"...\"}]."
)

HIGH_RISK_TOPICS = {
    "Error_Identification",
    "Phonetics_Stress",
    "Phonetics_Pronunciation",
    "Reading_Comprehension",
    "Sentence_Transformation",
}


def _norm_ws(s: str) -> str:
    return re.sub(r"\s+", " ", str(s or "").strip().lower())


def _strong_groq_rotator(groq_rotator) -> KeyRotator | None:
    """Filter out weak 8B models for academic cross-checking when strong 70B/120B/32B models are available."""
    if not groq_rotator or not groq_rotator.has_live_keys():
        return None
    strong_m = [m for m in (getattr(groq_rotator, "models", None) or []) if "8b" not in m.lower()]
    if not strong_m:
        strong_m = ["llama-3.3-70b-versatile", "openai/gpt-oss-120b", "qwen/qwen3-32b"]
    r = KeyRotator(keys=list(groq_rotator.keys), models=strong_m)
    r.dead_keys = set(getattr(groq_rotator, "dead_keys", set()))
    return r


def _select_crosscheck_candidates(questions: list[Any], verified_ids: set[str], max_items: int = 36) -> list[Any]:
    """Pick highest-risk unverified questions, prioritizing Error Identification & official Sở GD items."""
    scored: list[tuple[int, int, Any]] = []
    for idx, q in enumerate(questions):
        qid = getattr(q, "id", "") or getattr(q, "q_hash", "")
        if qid in verified_ids:
            continue
        topic = getattr(q, "topic", "")
        if topic not in HIGH_RISK_TOPICS:
            continue
        prio = 0
        if topic == "Error_Identification":
            prio += 4
        elif topic in ("Phonetics_Stress", "Phonetics_Pronunciation"):
            prio += 3
        elif topic == "Reading_Comprehension":
            prio += 2
        else:
            prio += 1
        if getattr(q, "source_citation", ""):
            prio += 2
        scored.append((-prio, idx, q))
    scored.sort(key=lambda t: (t[0], t[1]))
    return [t[2] for t in scored[:max_items]]


def _apply_verified_patch(q: Any, patch: dict[str, Any]) -> bool:
    """Safely apply a 2nd-pass examiner correction without ever breaking 5-Gate invariants."""
    new_ans = str(patch.get("answer") or "").strip()
    if not new_ans:
        return False
    tid = getattr(q, "ts10_topic", "03")
    if tid in ("01", "02", "03", "04", "05", "06") and len(getattr(q, "options", {}) or {}) >= 2:
        m = re.match(r"^\(?([A-Da-d])\)?(?:[\.\)]|\s|$)", new_ans)
        if not m or m.group(1).upper() not in (q.options or {}):
            return False
        new_ans = m.group(1).upper()

    changed = False
    cur_ans = str(getattr(q, "answer", "") or "").strip()
    if new_ans != cur_ans:
        q.answer = new_ans
        if tid in ("07", "09") and new_ans not in (q.accepted_answers or []):
            q.accepted_answers = [new_ans] + list(q.accepted_answers or [])
        changed = True

    new_exp = str(patch.get("explanation") or patch.get("explain_vi") or "").strip()
    if new_exp and (changed or not getattr(q, "explanation", "")):
        q.explanation = new_exp
        changed = True

    new_form = str(patch.get("formula") or "").strip()
    if new_form and (changed or not getattr(q, "formula", "")):
        q.formula = new_form

    new_ipa = patch.get("ipa")
    if tid in ("01", "02") and isinstance(new_ipa, list) and len([x for x in new_ipa if str(x).strip()]) == 4:
        q.ipa = [str(x).strip() for x in new_ipa]
        changed = True

    new_ev = str(patch.get("evidence_quote") or "").strip()
    if new_ev and tid in ("05", "06", "08") and _norm_ws(new_ev) in _norm_ws(getattr(q, "passage", "")):
        q.evidence_quote = new_ev
        changed = True

    return changed


def _call_crosscheck_batch(payload: list[dict[str, Any]], rotator, groq_rotator) -> list[dict[str, Any]]:
    prompt = "Kiểm chéo đáp án nhóm câu hỏi sau (chỉ trả về JSON Array các câu CẦN SỬA, hoặc []):\n" + json.dumps(payload, ensure_ascii=False)
    # Prefer Gemini strong model first for reasoning accuracy, fallback to strong Groq 70B/120B
    if rotator and rotator.has_live_keys():
        try:
            try:
                from modules.key_hub_probe import call_gemini_rest
                from modules.key_hub_store import record_key_usage
            except ImportError:
                from ocr_studio.modules.key_hub_probe import call_gemini_rest
                from ocr_studio.modules.key_hub_store import record_key_usage
            for _ in range(min(8, rotator.try_budget(cap=12))):
                key, model, wait_sec = rotator.acquire()
                if not key or not model or wait_sec > 20.0:
                    break
                if wait_sec > 0:
                    time.sleep(min(wait_sec, 6.0))
                res = call_gemini_rest(api_key=key, model=model, prompt_text=prompt, system_instruction=EXAMINER_CROSSCHECK_PROMPT, response_mime_type="application/json", temperature=0.05)
                record_key_usage(key, model, res["status"], res["code"], res["gateway"], res["error"])
                if res["ok"]:
                    return repair_json_array(res["text"])
                st, http_c = res["status"], int(res.get("code") or 0)
                if st == "INVALID" and (http_c == 401 or "api key not valid" in str(res.get("error") or "").lower()):
                    rotator.mark_dead(key)
                elif st in ("INVALID", "RPD", "LIMIT0"):
                    rotator.mark_rate_limited(key, model, cooldown_sec=43200.0)
                elif st in ("RPM", "QUOTA_429"):
                    rotator.mark_rate_limited(key, model, cooldown_sec=65.0)
                else:
                    rotator.mark_rate_limited(key, model, cooldown_sec=20.0)
        except Exception:
            pass

    strong_g = _strong_groq_rotator(groq_rotator)
    if strong_g:
        try:
            try:
                from modules.key_hub_groq import call_groq_pool
            except ImportError:
                from ocr_studio.modules.key_hub_groq import call_groq_pool
            g_res = call_groq_pool(strong_g, prompt_text=prompt, system_instruction=EXAMINER_CROSSCHECK_PROMPT)
            if isinstance(g_res, dict) and g_res.get("ok"):
                return repair_json_array(g_res.get("text") or "")
        except Exception:
            pass
    return []


def crosscheck_hard_questions(
    questions: list[Any],
    rotator=None,
    groq_rotator=None,
    verified_ids: set[str] | None = None,
    max_items: int = 36,
    batch_size: int = 6,
    call_fn=None,
) -> dict[str, int]:
    """Run 2nd-pass examiner cross-check on high-risk unverified questions."""
    v_ids = verified_ids or set()
    cands = _select_crosscheck_candidates(questions, v_ids, max_items=max_items)
    if not cands:
        return {"checked": 0, "fixed": 0, "batches": 0}
    has_ai = call_fn is not None or (rotator and rotator.has_live_keys()) or (groq_rotator and groq_rotator.has_live_keys())
    if not has_ai:
        return {"checked": 0, "fixed": 0, "batches": 0}

    q_by_id = {(getattr(q, "id", "") or getattr(q, "q_hash", "")): q for q in cands}
    fixed = 0
    batches = 0
    for i in range(0, len(cands), batch_size):
        chunk = cands[i : i + batch_size]
        batches += 1
        payload = [
            {
                "id": getattr(q, "id", "") or getattr(q, "q_hash", ""),
                "topic": q.topic,
                "stem": q.stem,
                "options": q.options,
                "passage": (q.passage or "")[:900],
                "current_answer": q.answer,
                "current_explanation": q.explanation,
            }
            for q in chunk
        ]
        patches = call_fn(payload) if call_fn is not None else _call_crosscheck_batch(payload, rotator, groq_rotator)
        for patch in patches:
            if not isinstance(patch, dict):
                continue
            target = q_by_id.get(str(patch.get("id") or "").strip())
            if target is not None and _apply_verified_patch(target, patch):
                fixed += 1
    return {"checked": len(cands), "fixed": fixed, "batches": batches}


def post_process_exam_bank(
    all_qs: list[Any],
    rotator=None,
    groq_rotator=None,
    run_crosscheck: bool = True,
) -> dict[str, Any]:
    """Unified GĐ 1 + GĐ 2 post-extraction pipeline: polish -> passage inherit -> dedup -> deterministic phonetics/stress -> 2nd-pass cross-check."""
    polished_cnt = polish_extracted_questions(all_qs)
    inherited_pas = propagate_shared_passages(all_qs)
    unique_qs, dups = deduplicate_questions(all_qs)
    ed_s_fixed = verify_and_fix_phonetics_deterministic(unique_qs)
    lex_res = verify_stress_and_phonetics_lexicon(unique_qs)
    verified_ids = set(lex_res.get("verified_ids") or set())
    # Also mark -ed/-s verified items as deterministic
    for q in unique_qs:
        if getattr(q, "ts10_topic", "") == "01" and "Đuôi -" in str(getattr(q, "formula", "")):
            verified_ids.add(getattr(q, "id", "") or getattr(q, "q_hash", ""))
    cc_stats = (
        crosscheck_hard_questions(unique_qs, rotator=rotator, groq_rotator=groq_rotator, verified_ids=verified_ids)
        if run_crosscheck
        else {"checked": 0, "fixed": 0, "batches": 0}
    )
    # Final deterministic lock so AI never overrides exact -ed/-s/lexicon rules
    verify_and_fix_phonetics_deterministic(unique_qs)
    verify_stress_and_phonetics_lexicon(unique_qs)
    polish_extracted_questions(unique_qs)
    return {
        "unique_qs": unique_qs,
        "dups": dups,
        "inherited_pas": inherited_pas,
        "polished_cnt": polished_cnt,
        "ed_s_fixed": ed_s_fixed,
        "lexicon_stress_fixed": lex_res["stress_fixed"],
        "lexicon_vowel_fixed": lex_res["vowel_fixed"],
        "crosscheck": cc_stats,
    }
