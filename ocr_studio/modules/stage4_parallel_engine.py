#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Stage 4H (v3.49): Parallel Extraction Pool, Skeleton-First Dual-Lane, Full-Book Answer Linker & Page Coverage Gate."""
from __future__ import annotations
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Any
import json
import re
import threading
import time

try:
    from config import EXAM_TOPICS, TOPIC_TO_TS10_ID
    from modules.checkpoint_verifier import is_valid_extract_chunk_record
    from modules.stage4_exambank_extract import (
        ExamQuestion,
        apply_trailing_answer_key,
        extract_questions_gemini,
        extract_questions_offline_regex,
        repair_json_array,
    )
    from modules.stage4_quality_guard import chunk_has_question_candidates, recover_dropped_questions
    from modules.stage4_source_citation import format_official_citation
except ImportError:
    from ocr_studio.config import EXAM_TOPICS, TOPIC_TO_TS10_ID
    from ocr_studio.modules.checkpoint_verifier import is_valid_extract_chunk_record
    from ocr_studio.modules.stage4_exambank_extract import (
        ExamQuestion,
        apply_trailing_answer_key,
        extract_questions_gemini,
        extract_questions_offline_regex,
        repair_json_array,
    )
    from ocr_studio.modules.stage4_quality_guard import chunk_has_question_candidates, recover_dropped_questions
    from ocr_studio.modules.stage4_source_citation import format_official_citation

SKELETON_ENRICH_SYSTEM_PROMPT = (
    "Bạn là chuyên gia biên soạn Ngân hàng Đề Tiếng Anh THCS & Tuyển sinh 10 TP.HCM 2027. "
    "Các câu hỏi đã được tách sẵn NGUYÊN VĂN (question_no, stem, options). "
    "KHÔNG lặp lại stem/options/passage để tiết kiệm 65% token! "
    "CHỈ trả về JSON Array gọn gồm đúng các trường: "
    "[{\"question_no\":\"1\",\"topic\":\"...\",\"difficulty\":1,\"answer\":\"A\",\"accepted_answers\":[],"
    "\"ipa\":[],\"formula\":\"...\",\"explanation\":\"...\",\"evidence_quote\":\"...\"}]. "
    "Đủ 4 IPA cho Phonetics/Stress; trích nguyên văn evidence_quote cho Reading/Cloze. CHỈ trả JSON hợp lệ."
)

# Full-book answer key parser (supports both `1. A` / `1-B` AND text answers `1. goes`, `2. was sleeping`!)
FULLBOOK_KEY_HDR_RX = re.compile(
    r"(?im)^\s*(?:#{1,4}\s*)?(?:\*\*)?(?:ANSWER\s*KEY|KEYS?|[DĐ][AÁ]P\s*[AÁ]N(?:\s*(?:CHI\s*TI[EẾ]T|THAM\s*KH[AẢ]O|CHU[AẨ]N))?|H[UƯ][OỚ]NG\s*D[AẪ]N\s*GI[AẢ]I)(?:\*\*)?\s*[:\-–]?\s*$"
)
TEXT_ANS_LINE_RX = re.compile(
    r"^\s*(?:Question|C[aâ]u)?\s*(\d{1,3})\s*[\.\-:\)]\s*([^\n]{1,140})$",
    re.IGNORECASE,
)


def _call_skeleton_enrich_ai(
    skeletons: list[ExamQuestion],
    rotator,
    groq_rotator=None,
) -> list[dict[str, Any]]:
    """Send compact skeleton list to Groq (primary) or Gemini -> receive lightweight metadata JSON (~65% fewer tokens)."""
    topics_str = ", ".join(EXAM_TOPICS)
    compact = [
        {
            "question_no": q.question_no,
            "stem": q.stem[:260],
            "options": q.options,
            "passage_head": (q.passage or "")[:420],
        }
        for q in skeletons
    ]
    prompt = f"Chuyên đề hợp lệ: [{topics_str}].\nĐiền đáp án & giải thích gọn cho nhóm câu hỏi sau:\n" + json.dumps(compact, ensure_ascii=False)

    if groq_rotator is not None and groq_rotator.has_live_keys():
        try:
            try:
                from modules.key_hub_groq import call_groq_pool
            except ImportError:
                from ocr_studio.modules.key_hub_groq import call_groq_pool
            g_res = call_groq_pool(groq_rotator, prompt_text=prompt, system_instruction=SKELETON_ENRICH_SYSTEM_PROMPT)
            if isinstance(g_res, dict) and g_res.get("ok"):
                arr = repair_json_array(g_res.get("text") or "")
                if arr:
                    return [{**r, "_ai_model": f"groq:{g_res.get('model') or 'groq'}"} for r in arr if isinstance(r, dict)]
        except Exception:
            pass

    if rotator is not None and rotator.has_live_keys():
        try:
            try:
                from modules.key_hub_probe import call_gemini_rest
                from modules.key_hub_store import record_key_usage
            except ImportError:
                from ocr_studio.modules.key_hub_probe import call_gemini_rest
                from ocr_studio.modules.key_hub_store import record_key_usage
            budget = min(12, rotator.try_budget(cap=18))
            for _ in range(budget):
                key, model, wait_sec = rotator.acquire(exclusive=True)
                if not key or not model:
                    if wait_sec > 0 and wait_sec <= 1.0:
                        time.sleep(wait_sec)
                        continue
                    break
                if wait_sec > 20.0:
                    rotator.release(key, model, ok=False)
                    break
                if wait_sec > 0:
                    time.sleep(min(wait_sec, 6.0))
                try:
                    res = call_gemini_rest(api_key=key, model=model, prompt_text=prompt, system_instruction=SKELETON_ENRICH_SYSTEM_PROMPT, response_mime_type="application/json", temperature=0.05, timeout_sec=30.0)
                finally:
                    rotator.release(key, model, ok=False)
                record_key_usage(key, model, res["status"], res["code"], res["gateway"], res["error"])
                if res["ok"]:
                    rotator.release(key, model, ok=True)
                    arr = repair_json_array(res["text"])
                    if arr:
                        return [{**r, "_ai_model": model} for r in arr if isinstance(r, dict)]
                    continue
                st, hc = res["status"], int(res.get("code") or 0)
                if st == "INVALID" and (hc == 401 or "api key not valid" in str(res.get("error") or "").lower()):
                    rotator.mark_dead(key)
                elif st == "NOT_FOUND" or (hc == 403 and "service_disabled" in str(res.get("error") or "").lower()):
                    rotator.mark_model_dead(model, threshold=1)
                elif st in ("INVALID", "RPD", "LIMIT0"):
                    rotator.mark_rate_limited(key, model, cooldown_sec=43200.0)
                elif st in ("RPM", "QUOTA_429"):
                    rotator.mark_rpm_with_escalation(key, model)
                else:
                    rotator.mark_rate_limited(key, model, cooldown_sec=20.0)
        except Exception:
            pass
    return []


def extract_chunk_smart(
    ch_txt: str,
    source_file: str,
    page_hint: int,
    rotator,
    groq_rotator=None,
    offline_only: bool = False,
    no_extract_ai: bool = False,
) -> tuple[list[ExamQuestion], list[str], str]:
    """Dual-Lane Extractor:
    - Lane A (Skeleton-First): when deterministic regex cleanly parses >=4 structured questions -> preserve 100% verbatim text & enrich metadata only (~65% fewer tokens, 0 drops!).
    - Lane B (Full AI + Zero-Drop): for unstructured/reading/complex chunks."""
    has_ai = (not offline_only) and (not no_extract_ai) and (
        (rotator is not None and rotator.has_live_keys())
        or (groq_rotator is not None and groq_rotator.has_live_keys())
    )
    rx_qs = extract_questions_offline_regex(ch_txt, source_file=source_file, page_hint=page_hint)
    if not has_ai:
        return rx_qs, [], "offline_regex"

    # Check if Skeleton-First qualifies: >=4 structured items with clean options or transformation arrows & no complex multi-paragraph passage
    structured_cnt = sum(1 for q in rx_qs if len(q.options) >= 2 or "→" in q.stem or "->" in q.stem)
    has_big_passage = any(len(q.passage or "") >= 160 for q in rx_qs)
    if len(rx_qs) >= 4 and structured_cnt >= int(len(rx_qs) * 0.85) and not has_big_passage:
        meta_rows = _call_skeleton_enrich_ai(rx_qs, rotator=rotator, groq_rotator=groq_rotator)
        if meta_rows:
            by_qno = {str(r.get("question_no") or "").strip(): r for r in meta_rows}
            matched = 0
            for q in rx_qs:
                m = by_qno.get(str(q.question_no or "").strip())
                if not m:
                    continue
                matched += 1
                tp = str(m.get("topic") or "").strip()
                if tp in EXAM_TOPICS:
                    q.topic = tp
                    q.ts10_topic = TOPIC_TO_TS10_ID.get(tp, q.ts10_topic)
                try:
                    q.difficulty = max(1, min(3, int(m.get("difficulty") or q.difficulty)))
                except Exception:
                    pass
                ans = str(m.get("answer") or "").strip()
                acc = [str(x).strip() for x in (m.get("accepted_answers") or []) if str(x).strip()]
                if ans and not q.answer:
                    q.answer = ans
                elif not q.answer and acc:
                    q.answer = acc[0]
                if acc and not q.accepted_answers:
                    q.accepted_answers = acc
                ipa = [str(x).strip() for x in (m.get("ipa") or []) if str(x).strip()]
                if len(ipa) == 4 and q.ts10_topic in ("01", "02"):
                    q.ipa = ipa
                if m.get("formula") and not q.formula:
                    q.formula = str(m["formula"]).strip()
                exp = str(m.get("explanation") or m.get("explain_vi") or "").strip()
                if exp and not q.explanation:
                    q.explanation = exp
                if m.get("_ai_model"):
                    q.ai_model = str(m["_ai_model"])
            if matched >= max(2, len(rx_qs) // 2):
                return rx_qs, [], "skeleton_enrich"

    # Lane B: Full AI extraction + Zero-Drop recovery
    qs = extract_questions_gemini(ch_txt, source_file=source_file, page_hint=page_hint, rotator=rotator, groq_rotator=groq_rotator)
    qs, rec_nos = recover_dropped_questions(ch_txt, qs, extract_questions_offline_regex, source_file, page_hint)
    return qs, rec_nos, "full_ai"


def extract_sections_parallel(
    fp: Path,
    sec_chunk_pairs: list[tuple[dict[str, Any], list[str]]],
    raw_chunks: dict[int, dict[str, Any]],
    md_sha: str,
    ext_ckpt: Path,
    rotator,
    groq_rotator=None,
    offline_only: bool = False,
    no_extract_ai: bool = False,
    max_workers: int = 5,
    chunk_page_hint_fn=None,
    stop_ctrl=None,
    on_chunk_done=None,
) -> tuple[list[ExamQuestion], int, int]:
    """Run Stage 4 extraction across sections in parallel (up to 5 I/O threads) while preserving exact deterministic order!"""
    tasks: list[tuple[int, int, str, int, dict[str, Any] | None]] = []
    c_idx = 0
    last_page = 1
    for s_idx, (sec, sec_chunks) in enumerate(sec_chunk_pairs):
        sec_meta = sec.get("meta")
        for ch_txt in sec_chunks:
            c_idx += 1
            p_hint = chunk_page_hint_fn(ch_txt, last_page) if chunk_page_hint_fn else last_page
            last_page = p_hint
            if not chunk_has_question_candidates(ch_txt):
                continue
            tasks.append((s_idx, c_idx, ch_txt, p_hint, sec_meta))

    tot_tasks = max(1, len(tasks))
    results_by_sec: dict[int, list[tuple[int, list[ExamQuestion]]]] = {}
    resumed_chunks = 0
    pending_tasks: list[tuple[int, int, str, int, dict[str, Any] | None]] = []

    for s_idx, cid, ch_txt, p_hint, sec_meta in tasks:
        if cid in raw_chunks:
            ok_c, cached_qs, _ = is_valid_extract_chunk_record(ch_txt, raw_chunks[cid], md_sha)
            if ok_c:
                results_by_sec.setdefault(s_idx, []).append((cid, cached_qs))
                resumed_chunks += 1
                continue
        pending_tasks.append((s_idx, cid, ch_txt, p_hint, sec_meta))

    # Determine safe worker count
    if offline_only or no_extract_ai or len(pending_tasks) <= 1:
        workers = 1
    else:
        g_w = groq_rotator.recommended_workers(max_workers) if groq_rotator else 0
        m_w = rotator.recommended_workers(max_workers) if rotator else 0
        workers = max(1, min(max_workers, max(g_w, m_w), len(pending_tasks)))

    ckpt_lock = threading.Lock()
    done_cnt = 0
    t0 = time.perf_counter()

    def _run_one(item: tuple[int, int, str, int, dict[str, Any] | None]) -> tuple[int, int, list[ExamQuestion], list[str]]:
        s_idx, cid, ch_txt, p_hint, sec_meta = item
        if stop_ctrl is not None and stop_ctrl.is_stopping(): return s_idx, cid, [], []
        qs, rec_nos, _lane = extract_chunk_smart(
            ch_txt, source_file=fp.name, page_hint=p_hint,
            rotator=rotator, groq_rotator=groq_rotator,
            offline_only=offline_only, no_extract_ai=no_extract_ai,
        )
        for q_it in qs:
            if sec_meta and not q_it.source_citation:
                q_it.source_citation = format_official_citation(sec_meta, question_no=q_it.question_no)
                q_it.source_confidence = "VERIFIED_HEADER"
        with ckpt_lock:
            ext_ckpt.parent.mkdir(parents=True, exist_ok=True)
            with ext_ckpt.open("a", encoding="utf-8") as f:
                f.write(json.dumps({"md_sha": md_sha, "chunk": cid, "verified_empty": len(qs) == 0, "questions": [q.model_dump() for q in qs]}, ensure_ascii=False) + "\n")
                f.flush()
        if on_chunk_done is not None:
            try: on_chunk_done(cid, p_hint)
            except Exception: pass
        return s_idx, cid, qs, rec_nos

    if workers == 1:
        for item in pending_tasks:
            if stop_ctrl is not None and stop_ctrl.is_stopping(): break
            s_idx, cid, qs, rec_nos = _run_one(item)
            results_by_sec.setdefault(s_idx, []).append((cid, qs))
            done_cnt += 1
            if rec_nos:
                print(f"    [Zero-Drop Guard] Cứu {len(rec_nos)} câu AI rơi ({', '.join(rec_nos[:8])})", flush=True)
            if len(pending_tasks) >= 4 and (done_cnt == 1 or done_cnt % 4 == 0 or done_cnt == len(pending_tasks)):
                el = max(0.1, time.perf_counter() - t0)
                eta = int((el / done_cnt) * max(0, len(pending_tasks) - done_cnt))
                print(f"    [Tầng 4 {fp.name[:24]}] Mẻ {done_cnt}/{len(pending_tasks)} ({int(done_cnt*100/len(pending_tasks))}% · trang ~{item[3]} · ETA ~{eta}s)", flush=True)
    else:
        print(f"    [Tầng 4 Song Song] Mở {workers} luồng KeyLease cho {len(pending_tasks)} mẻ ({fp.name[:28]})...", flush=True)
        # Rolling window submission so soft-brake [Q] stops scheduling new chunks immediately!
        with ThreadPoolExecutor(max_workers=workers) as ex:
            it_idx, fut_map = 0, {}
            while (it_idx < len(pending_tasks) and not (stop_ctrl and stop_ctrl.is_stopping())) or fut_map:
                while it_idx < len(pending_tasks) and len(fut_map) < workers * 2 and not (stop_ctrl and stop_ctrl.is_stopping()):
                    it_cur = pending_tasks[it_idx]; it_idx += 1
                    fut_map[ex.submit(_run_one, it_cur)] = it_cur
                if not fut_map: break
                done_f = next(as_completed(list(fut_map.keys())))
                it_meta = fut_map.pop(done_f)
                s_idx, cid, qs, rec_nos = done_f.result()
                if not qs and (stop_ctrl and stop_ctrl.is_stopping()): continue
                results_by_sec.setdefault(s_idx, []).append((cid, qs))
                done_cnt += 1
                if rec_nos: print(f"    [Zero-Drop Guard] Cứu {len(rec_nos)} câu AI rơi ({', '.join(rec_nos[:8])})", flush=True)
                if len(pending_tasks) >= 4 and (done_cnt == 1 or done_cnt % 5 == 0 or done_cnt == len(pending_tasks)):
                    el = max(0.1, time.perf_counter() - t0); eta = int((el / done_cnt) * max(0, len(pending_tasks) - done_cnt))
                    print(f"    [Tầng 4×{workers} {fp.name[:22]}] {done_cnt}/{len(pending_tasks)} mẻ ({int(done_cnt*100/len(pending_tasks))}% · trang ~{it_meta[3]} · ETA ~{eta}s)", flush=True)

    # Restore exact deterministic order per section & apply trailing answer key!
    file_qs: list[ExamQuestion] = []
    for s_idx, (sec, _) in enumerate(sec_chunk_pairs):
        sec_qs: list[ExamQuestion] = []
        for _, q_list in sorted(results_by_sec.get(s_idx, []), key=lambda t: t[0]):
            sec_qs.extend(q_list)
        apply_trailing_answer_key(sec["markdown"], sec_qs)
        file_qs.extend(sec_qs)
    return file_qs, resumed_chunks, tot_tasks


def link_full_book_answer_keys(full_md: str, questions: list[ExamQuestion]) -> int:
    """Link both MCQ (`1. A`) and short text answers (`1. goes`) from trailing ĐÁP ÁN / ANSWER KEY blocks across whole book."""
    if not full_md or not questions:
        return 0
    missing_qs = [q for q in questions if not (q.answer or "").strip()]
    if not missing_qs:
        return 0
    filled = apply_trailing_answer_key(full_md, missing_qs)

    # Second pass: parse text answer lines after any ANSWER KEY / ĐÁP ÁN header for remaining unanswered items
    rem = [q for q in questions if not (q.answer or "").strip()]
    if not rem:
        return filled
    ans_map: dict[str, str] = {}
    for m in FULLBOOK_KEY_HDR_RX.finditer(full_md):
        tail = full_md[m.end() : m.end() + 4000]
        for ln in tail.splitlines():
            s = ln.strip()
            if not s or s.startswith("<!--"):
                continue
            if re.search(r"^(?:SỞ\s*(?:GD|GIÁO\s*DỤC)|UNIT\s+\d+|CHUYÊN\s*ĐỀ|PART\s+[IVX0-9])", s, re.I):
                break
            mt = TEXT_ANS_LINE_RX.match(s)
            if mt:
                qno, val = mt.group(1), mt.group(2).strip().strip("*").strip()
                if qno not in ans_map and val and len(val) <= 120:
                    ans_map[qno] = val
    for q in rem:
        val = ans_map.get(str(q.question_no or "").strip())
        if val:
            if q.options and re.match(r"^[A-Da-d](?:[\.\)]|\s|$)", val):
                q.answer = val[0].upper()
            else:
                q.answer = val
                if val not in q.accepted_answers:
                    q.accepted_answers.append(val)
            filled += 1
    return filled


def check_page_coverage(pages_total: int, questions: list[ExamQuestion], full_md: str = "") -> dict[str, Any]:
    """Page Coverage Gate: detect silent tail truncation (like Cô Giang stopping at page 38/241!)."""
    p_tot = max(1, int(pages_total or 1))
    q_pages = [int(getattr(q, "page", 1) or 1) for q in questions]
    max_q_page = max(q_pages) if q_pages else 0
    pct = round((max_q_page * 100.0) / p_tot, 1) if p_tot else 100.0
    warning = ""
    ok = True
    if p_tot >= 12 and max_q_page < int(p_tot * 0.72):
        # Check if remaining tail pages are explicitly Answer Key / Solutions
        m_tail = re.search(rf"<!--\s*PAGE\s+{max_q_page + 1}\s*-->([\s\S]*)$", full_md or "")
        tail_txt = m_tail.group(1) if m_tail else ""
        is_answer_appendix = bool(FULLBOOK_KEY_HDR_RX.search(tail_txt[:2500]))
        if not is_answer_appendix:
            ok = False
            warning = f"Độ phủ trang thấp bất thường: chỉ trích xuất tới trang {max_q_page}/{p_tot} ({pct}%) — nghi bị cắt cụt hoặc thiếu OCR!"
    return {
        "pages_total": p_tot,
        "max_extracted_page": max_q_page,
        "coverage_pct": pct,
        "coverage_ok": ok,
        "warning": warning,
    }
