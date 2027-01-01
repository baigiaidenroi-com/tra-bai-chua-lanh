#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Stage 4C: 5-Gate ExamBank Auditor, Passage Inheritance, Surgical Repair (<=2) & Web AI Prompts."""
from __future__ import annotations
from pathlib import Path
from typing import Any
from concurrent.futures import ThreadPoolExecutor, as_completed
import json
import re
import time

try:
    from modules.stage4_exambank_extract import ExamQuestion, repair_json_array
    from modules.stage3_ocr_hybrid import _extract_gemini_text
    from modules.stage4_ts10_bridge import to_ts10_item
except ImportError:
    from ocr_studio.modules.stage4_exambank_extract import ExamQuestion, repair_json_array
    from ocr_studio.modules.stage3_ocr_hybrid import _extract_gemini_text
    from ocr_studio.modules.stage4_ts10_bridge import to_ts10_item

SURGICAL_SYSTEM_PROMPT = (
    "Bạn là chuyên gia kiểm toán đề thi Tiếng Anh Tuyển sinh 10 TP.HCM 2027. "
    "Nhiệm vụ: CHỈ vá bổ sung các trường còn thiếu (ipa, formula, evidence_quote, answer, explain_vi) "
    "cho danh sách câu hỏi JSON đầu vào. "
    "LUẬT CỨNG: (1) Giữ nguyên id, stem và mọi thẻ <u>...</u>; (2) Với Topic 01/02 bắt buộc đủ 4 IPA ứng với 4 phương án và 1 công thức formula; "
    "(3) Với Topic 05/06/08 bắt buộc trích evidence_quote KHỚP NGUYÊN VĂN 100% từ passage; "
    "(4) Chỉ trả về JSON Array hợp lệ."
)


def _norm_ws(s: str) -> str:
    return re.sub(r"\s+", " ", str(s or "").strip().lower())


def propagate_shared_passages(questions: list[ExamQuestion]) -> int:
    """Inherit parent Reading/Cloze/Dictionary passage to consecutive sibling questions lacking it."""
    inherited = 0
    last_passage_by_ctx: dict[tuple[str, str], tuple[int, str]] = {}
    for q in questions:
        if q.ts10_topic not in ("05", "06", "08"):
            continue
        ctx = (q.source_file, q.ts10_topic)
        if len((q.passage or "").strip()) >= 40:
            last_passage_by_ctx[ctx] = (q.page, q.passage.strip())
        elif ctx in last_passage_by_ctx:
            prev_page, prev_passage = last_passage_by_ctx[ctx]
            if abs(q.page - prev_page) <= 2:
                q.passage = prev_passage
                inherited += 1
    return inherited


def audit_question_5gates(q: ExamQuestion, seen_hashes: set[str]) -> list[tuple[str, str]]:
    """Run S16 5-Gate Audit on a single ExamQuestion -> list of (gate_id, reason)."""
    fails: list[tuple[str, str]] = []
    if len((q.stem or "").strip()) < 6:
        fails.append(("G1_CORE", "stem_too_short"))
    if not (q.answer or "").strip():
        fails.append(("G1_CORE", "missing_answer"))
    if q.ts10_topic in ("01", "02", "03", "04") and len(q.options or {}) < 2:
        fails.append(("G1_CORE", "missing_options"))

    if q.topic in ("Phonetics_Pronunciation", "Error_Identification"):
        has_u = ("<u>" in (q.stem or "").lower()) or any("<u>" in v.lower() for v in (q.options or {}).values())
        if not has_u:
            fails.append(("G2_UNDERLINE", "missing_u_tag"))

    if q.ts10_topic in ("01", "02"):
        opts = [q.options[k] for k in ("A", "B", "C", "D") if k in (q.options or {})]
        if len(opts) != 4 or len({o.strip().lower() for o in opts}) != 4:
            fails.append(("G3_PHONETICS", "need_4_unique_options"))
        if len([x for x in (q.ipa or []) if str(x).strip()]) != 4:
            fails.append(("G3_PHONETICS", "need_4_ipa"))
        if not (q.formula or "").strip():
            fails.append(("G3_PHONETICS", "missing_formula"))
        m_ans = re.match(r"^\(?([A-Da-d])\)?(?:[\.\)]|\s|$)", (q.answer or "").strip())
        if not m_ans:
            fails.append(("G3_PHONETICS", "answer_not_ABCD"))

    if q.ts10_topic in ("05", "06", "08"):
        pas = (q.passage or "").strip()
        ev = (q.evidence_quote or "").strip()
        if len(pas) < 20:
            fails.append(("G4_EVIDENCE", "missing_passage"))
        elif not ev or _norm_ws(ev) not in _norm_ws(pas):
            fails.append(("G4_EVIDENCE", "evidence_quote_not_verbatim_in_passage"))

    if q.q_hash and q.q_hash in seen_hashes:
        fails.append(("G5_UNIQUE", "duplicate_q_hash"))
    elif q.q_hash:
        seen_hashes.add(q.q_hash)

    return fails


def audit_questions_5gates(questions: list[ExamQuestion]) -> dict[str, Any]:
    """Audit full question list against S16 5 Gates and return structured diagnostics."""
    seen_hashes: set[str] = set()
    gate_counts = {"G1_CORE": 0, "G2_UNDERLINE": 0, "G3_PHONETICS": 0, "G4_EVIDENCE": 0, "G5_UNIQUE": 0}
    passed: list[ExamQuestion] = []
    failed_records: list[dict[str, Any]] = []

    for q in questions:
        fails = audit_question_5gates(q, seen_hashes)
        if not fails:
            passed.append(q)
        else:
            for gid, _ in fails:
                gate_counts[gid] = gate_counts.get(gid, 0) + 1
            failed_records.append({
                "id": q.id,
                "ts10_topic": q.ts10_topic,
                "topic": q.topic,
                "fails": [f"{g}:{r}" for g, r in fails],
                "question": q,
            })

    total = len(questions)
    pass_rate = round((len(passed) * 100.0 / total), 1) if total else 100.0
    return {
        "total": total,
        "passed_count": len(passed),
        "failed_count": len(failed_records),
        "pass_rate_pct": pass_rate,
        "gate_fail_counts": gate_counts,
        "passed_questions": passed,
        "failed_records": failed_records,
    }


def _merge_repaired_fields(target: ExamQuestion, patch: dict[str, Any]) -> bool:
    """Safely merge only missing/repaired fields without breaking existing <u> tags."""
    changed = False
    if not target.answer and str(patch.get("answer") or "").strip():
        target.answer = str(patch["answer"]).strip()
        changed = True
    if not target.formula and str(patch.get("formula") or "").strip():
        target.formula = str(patch["formula"]).strip()
        changed = True
    if not target.explanation and str(patch.get("explain_vi") or patch.get("explanation") or "").strip():
        target.explanation = str(patch.get("explain_vi") or patch.get("explanation")).strip()
        changed = True
    if target.ts10_topic in ("01", "02") and len(target.ipa) != 4:
        p_ipa = patch.get("ipa")
        if isinstance(p_ipa, list) and len([x for x in p_ipa if str(x).strip()]) == 4:
            target.ipa = [str(x).strip() for x in p_ipa]
            changed = True
    if target.ts10_topic in ("05", "06", "08"):
        ev = str(patch.get("evidence_quote") or "").strip()
        if ev and target.passage and _norm_ws(ev) in _norm_ws(target.passage):
            target.evidence_quote = ev
            changed = True
    return changed


def surgical_repair_questions(
    questions: list[ExamQuestion],
    rotator=None,
    max_passes: int = 2,
    batch_size: int = 6,
    repair_fn=None,
    groq_rotator=None,
) -> dict[str, Any]:
    """Run <=2 surgical micro-batch repair passes ONLY on failed questions."""
    passes_used = 0
    repaired_total = 0

    for _pass in range(max(0, min(2, max_passes))):
        audit = audit_questions_5gates(questions)
        fixable = [
            rec for rec in audit["failed_records"]
            if any(not f.startswith("G5_UNIQUE") for f in rec["fails"])
        ]
        if not fixable:
            break
        has_g = groq_rotator is not None and groq_rotator.has_live_keys()
        has_m = rotator is not None and rotator.has_live_keys()
        if repair_fn is None and not has_g and not has_m:
            break
        passes_used += 1
        pass_fixed = 0

        batch_jobs: list[tuple[list[dict[str, Any]], dict[str, ExamQuestion]]] = []
        for i in range(0, len(fixable), max(1, batch_size)):
            chunk = fixable[i : i + batch_size]
            payload, by_id = [], {}
            for rec in chunk:
                q = rec["question"]; by_id[q.id] = q
                payload.append({"id": q.id, "ts10_topic": q.ts10_topic, "missing_gates": rec["fails"], "passage": q.passage, "stem": q.stem, "options": q.options, "answer": q.answer})
            batch_jobs.append((payload, by_id))

        def _exec_repair_batch(pl: list[dict[str, Any]]) -> list[dict[str, Any]]:
            return (repair_fn(pl) or []) if repair_fn is not None else _call_gemini_surgical_repair(pl, rotator, groq_rotator=groq_rotator)

        workers_r = 1
        if repair_fn is None and len(batch_jobs) > 1:
            gw = groq_rotator.recommended_workers(4) if (groq_rotator and hasattr(groq_rotator, "recommended_workers")) else 0
            mw = rotator.recommended_workers(4) if (rotator and hasattr(rotator, "recommended_workers")) else 0
            workers_r = max(1, min(4, max(gw, mw), len(batch_jobs)))

        if workers_r == 1:
            for pl, by_id in batch_jobs:
                for patch in _exec_repair_batch(pl):
                    if isinstance(patch, dict) and str(patch.get("id") or "").strip() in by_id:
                        if _merge_repaired_fields(by_id[str(patch["id"]).strip()], patch): pass_fixed += 1
        else:
            with ThreadPoolExecutor(max_workers=workers_r) as ex:
                fmap = {ex.submit(_exec_repair_batch, pl): by_id for pl, by_id in batch_jobs}
                for fut in as_completed(fmap):
                    by_id = fmap[fut]
                    for patch in (fut.result() or []):
                        if isinstance(patch, dict) and str(patch.get("id") or "").strip() in by_id:
                            if _merge_repaired_fields(by_id[str(patch["id"]).strip()], patch): pass_fixed += 1

        repaired_total += pass_fixed
        if pass_fixed == 0:
            break

    final_audit = audit_questions_5gates(questions)
    return {
        "passes_used": passes_used,
        "repaired_count": repaired_total,
        "audit": final_audit,
    }


def _call_gemini_surgical_repair(payload: list[dict[str, Any]], rotator, groq_rotator=None) -> list[dict[str, Any]]:
    prompt = (
        "Vá bổ sung chính xác các trường còn thiếu cho danh sách câu hỏi JSON sau và trả về JSON Array:\n"
        + json.dumps(payload, ensure_ascii=False, indent=2)
    )
    if groq_rotator is not None and groq_rotator.has_live_keys():
        try:
            try:
                from modules.key_hub_groq import call_groq_pool
            except ImportError:
                from ocr_studio.modules.key_hub_groq import call_groq_pool
            g_res = call_groq_pool(groq_rotator, prompt_text=prompt, system_instruction=SURGICAL_SYSTEM_PROMPT)
            if g_res.get("ok"):
                repaired = repair_json_array(g_res["text"])
                if repaired:
                    return repaired
        except Exception:
            pass
    if not rotator or not rotator.has_live_keys():
        return []
    try:
        from modules.key_hub_probe import call_gemini_rest
        from modules.key_hub_store import record_key_usage
    except ImportError:
        from ocr_studio.modules.key_hub_probe import call_gemini_rest
        from ocr_studio.modules.key_hub_store import record_key_usage
    budget = rotator.try_budget(cap=36) if hasattr(rotator, "try_budget") else max(len(rotator.keys), 2)
    for attempt in range(budget):
        key, model, wait_sec = rotator.acquire()
        if not key or not model or wait_sec > 15.0:
            break
        if wait_sec > 0:
            time.sleep(min(wait_sec, 8.0))
        res = call_gemini_rest(
            api_key=key,
            model=model,
            prompt_text=prompt,
            system_instruction=SURGICAL_SYSTEM_PROMPT,
            response_mime_type="application/json",
            temperature=0.05,
        )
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
        elif st == "NOT_FOUND":
            rotator.mark_rate_limited(key, model, cooldown_sec=3600.0)
        elif st == "OVERLOAD":
            rotator.mark_rate_limited(key, model, cooldown_sec=20.0)
        else:
            rotator.mark_rate_limited(key, model, cooldown_sec=15.0)
    return []


def export_web_ai_repair_prompts(
    failed_records: list[dict[str, Any]],
    out_dir: Path,
    batch_tag: str = "s16_ocr",
    batch_size: int = 6,
) -> str:
    """Rail 2: Export copy-paste plain-text Prompt Pack for Gemini Web / ChatGPT Pro."""
    if not failed_records:
        return ""
    out_dir.mkdir(parents=True, exist_ok=True)
    out_path = out_dir / f"PROMPT_WEB_AI_BO_SUNG_{batch_tag}.txt"
    blocks: list[str] = [
        "S16 DUONG RAY 2 - GOI PROMPT BO SUNG NHANH QUA AI WEB PRO (GEMINI / CHATGPT)",
        "Cach dung: Copy tung ME ben duoi dan vao AI Web -> luu JSON tra ve vao RAW_OCR_TS10/01_CHO_XU_LY/ -> bam 6_NAP_DE_OCR_TS10.bat.",
        "========================================================================",
        "",
    ]
    for b_idx, start in enumerate(range(0, len(failed_records), max(1, batch_size)), 1):
        chunk = failed_records[start : start + batch_size]
        items = []
        for rec in chunk:
            item, missing = to_ts10_item(rec["question"])
            item["_can_bo_sung"] = missing or rec["fails"]
            items.append(item)
        blocks.append(f"=== ME PROMPT SO {b_idx} ({len(items)} CAU) ===")
        blocks.append(
            "Hay bo sung chinh xac cac truong ghi trong _can_bo_sung (ipa du 4 tu, formula, evidence_quote nguyen van trong passage, answer, explain_vi) "
            "roi xoa truong _can_bo_sung va tra ve duy nhat 1 mang JSON chuan TS10 (giu nguyen the <u>...</u>):"
        )
        blocks.append(json.dumps({"items": items}, ensure_ascii=False, indent=2))
        blocks.append("")

    out_path.write_text("\n".join(blocks) + "\n", encoding="utf-8")
    return str(out_path)
