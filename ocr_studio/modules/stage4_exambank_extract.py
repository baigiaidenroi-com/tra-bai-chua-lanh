#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Stage 4: Structured ExamBank Extraction, JSON Truncation Repair & Deduplication."""
from __future__ import annotations
from typing import Any
import hashlib
import json
import re
import time
from pydantic import BaseModel, Field

try:
    from config import EXAM_TOPICS, TOPIC_TO_TS10_ID
    from modules.stage3_ocr_hybrid import _extract_gemini_text
    from modules.stage4_ts10_bridge import build_topic_report, export_ts10_bridge, to_ts10_item
except ImportError:
    from ocr_studio.config import EXAM_TOPICS, TOPIC_TO_TS10_ID
    from ocr_studio.modules.stage3_ocr_hybrid import _extract_gemini_text
    from ocr_studio.modules.stage4_ts10_bridge import build_topic_report, export_ts10_bridge, to_ts10_item

EXTRACT_SYSTEM_PROMPT = (
    "Bạn là chuyên gia biên soạn Ngân hàng Đề Tiếng Anh THCS & Tuyển sinh 10 TP.HCM 2027. "
    "Từ văn bản đề thi Markdown đầu vào, trích xuất TẤT CẢ câu hỏi thành một mảng JSON hợp lệ (JSON Array). "
    "Mỗi phần tử gồm: question_no (str), topic (thuộc danh sách chuyên đề chuẩn), difficulty (1|2|3), "
    "passage (str nếu là bài đọc/đục lỗ/từ điển), evidence_quote (str nguyên văn trong passage nếu có), "
    "stem (str, giữ nguyên thẻ <u>...</u>), options (object {A,B,C,D}), "
    "ipa (list 4 chuỗi IPA nếu là Phonetics/Stress), answer (str), accepted_answers (list str nếu tự luận), "
    "formula (str công thức giải ngắn gọn), explanation (str giải thích tiếng Việt gọn rõ). "
    "KHÔNG chép dòng tiêu đề phần (Choose the word.../Combine...) hay Question N. vào stem; luôn điền đủ cả answer cho câu tự luận. CHỈ trả về JSON hợp lệ."
)

Q_SPLIT_RX = re.compile(r"(?m)^(?=(?:#{1,4}\s*)?(?:\*\*)?(?:(?:Question|C[aâ]u)\s*\d+\s*[:\.\)\/\-–]|\d{1,3}\s*[\.\)\/]))")
OPT_RX = re.compile(
    r"(?:^|\s)(?:\*\*)?(?:\(([A-Da-d])\)|([A-Da-d])[\.\)])(?:\*\*)?\s*(.+?)"
    r"(?=(?:\s+(?:\*\*)?(?:\([A-Da-d]\)|[A-Da-d][\.\)])(?:\*\*)?\s)|$)",
    re.DOTALL,
)
OPT_START_RX = re.compile(
    r"(?:^|\n|\s)(?:\*\*)?(?:\([Aa]\)|[Aa][\.\)])(?:\*\*)?\s+[^\n]{1,120}?"
    r"(?:\s+)(?:\*\*)?(?:\([Bb]\)|[Bb][\.\)])(?:\*\*)?\s+",
    re.DOTALL,
)
ANS_RX = re.compile(r"(?:^|\n|[ \t]{2,}|\|)(?:\*\*)?(?:Answer|[DĐ][aá]p[ \t]*[aá]n|Key)(?:\*\*)?[ \t]*[:\-][ \t]*([^\n]+)", re.IGNORECASE)


class ExamQuestion(BaseModel):
    id: str = ""
    source_file: str
    page: int = 1
    question_no: str = ""
    topic: str = Field(default="Other")
    ts10_topic: str = Field(default="03")
    difficulty: int = Field(default=1)
    passage: str = ""
    evidence_quote: str = ""
    stem: str
    options: dict[str, str] = Field(default_factory=dict)
    ipa: list[str] = Field(default_factory=list)
    answer: str = ""
    accepted_answers: list[str] = Field(default_factory=list)
    formula: str = ""
    explanation: str = ""
    has_underline: bool = False
    q_hash: str = ""
    source_citation: str = ""
    source_confidence: str = ""
    also_in: list[str] = Field(default_factory=list)
    ai_model: str = ""
    requires_audio: bool = False
    is_occluded: bool = False


def _norm_ws(s: str) -> str:
    return re.sub(r"\s+", " ", str(s or "").strip().lower())


def question_fingerprint(stem: str, options: dict[str, str]) -> str:
    """Normalized SHA-256 prefix to deduplicate identical questions across exams (keeps <u>)."""
    joined = stem + " " + " ".join(f"{k}:{v}" for k, v in sorted((options or {}).items()))
    norm = _norm_ws(joined.replace("**", ""))
    norm = re.sub(r"^(?:question|c[aâ]u)\s*\d+\s*[:\.\)]\s*", "", norm)
    norm = re.sub(r"^\d{1,3}\s*[\.\)]\s*", "", norm)
    return hashlib.sha256(norm.encode("utf-8")).hexdigest()[:16]


def infer_topic_heuristic(stem: str, options: dict[str, str], passage: str = "") -> str:
    low = (stem + " " + " ".join(options.values())).lower()
    if any(k in low for k in ("pronounced", "phát âm", "underlined part")):
        return "Phonetics_Pronunciation"
    if any(k in low for k in ("mistake", "incorrect", "lỗi sai", "needs correction")):
        return "Error_Identification"
    if any(k in low for k in ("stress", "trọng âm")):
        return "Phonetics_Stress"
    if any(k in low for k in ("rewrite", "viết lại câu", "closest in meaning", "same meaning", "best made from the given cues")):
        return "Sentence_Transformation"
    if any(k in low for k in ("word form", "correct form of the word", "từ loại")):
        return "Word_Formation"
    if any(k in low for k in ("sign", "notice", "biển báo")):
        return "Signs_Notices"
    if any(k in low for k in ("dictionary", "entry", "từ điển")):
        return "Dictionary_Entry"
    if passage:
        return "Reading_Cloze" if ("____" in passage or re.search(r"\(\d+\)", passage)) else "Reading_Comprehension"
    if "<u>" in low:
        if len(options) == 4 and all(len(v.split()) <= 2 for v in options.values()):
            return "Phonetics_Pronunciation"
        return "Error_Identification"
    return "Grammar_Tenses_Structures"


def repair_json_array(raw_text: str) -> list[dict[str, Any]]:
    """Parse JSON array safely even when wrapped in fences or truncated mid-object."""
    txt = (raw_text or "").strip()
    m = re.search(r"```(?:json)?\s*([\s\S]*?)```", txt, re.IGNORECASE)
    if m:
        txt = m.group(1).strip()
    start = txt.find("[")
    if start == -1:
        obj_start = txt.find("{")
        if obj_start != -1:
            try:
                obj = json.loads(txt[obj_start:])
                if isinstance(obj, dict) and isinstance(obj.get("items"), list):
                    return obj["items"]
                if isinstance(obj, dict) and isinstance(obj.get("questions"), list):
                    return obj["questions"]
            except Exception:
                return []
        return []
    sub = txt[start:]
    try:
        data = json.loads(sub)
        return data if isinstance(data, list) else []
    except json.JSONDecodeError:
        last_close = sub.rfind("}")
        while last_close > 0:
            candidate = sub[: last_close + 1].rstrip(", \n\r\t") + "]"
            try:
                data = json.loads(candidate)
                if isinstance(data, list):
                    return data
            except json.JSONDecodeError:
                last_close = sub.rfind("}", 0, last_close)
    return []


def chunk_markdown_with_overlap(markdown: str, max_chars: int = 3600, overlap_lines: int = 12) -> list[str]:
    """Split long document Markdown into overlapping chunks preserving cross-page questions."""
    lines = [ln for ln in (markdown or "").splitlines()]
    if not lines:
        return []
    chunks: list[str] = []
    cur: list[str] = []
    cur_len = 0
    for ln in lines:
        if cur and cur_len + len(ln) + 1 > max_chars:
            chunks.append("\n".join(cur))
            cur = cur[-overlap_lines:] if overlap_lines > 0 else []
            cur_len = sum(len(x) + 1 for x in cur)
        cur.append(ln)
        cur_len += len(ln) + 1
    if cur:
        chunks.append("\n".join(cur))
    return chunks


def _coerce_options(raw_opts: Any) -> dict[str, str]:
    if isinstance(raw_opts, dict):
        out = {}
        for k, v in raw_opts.items():
            kk = str(k).strip().upper()[:1]
            if kk in ("A", "B", "C", "D") and str(v).strip():
                out[kk] = str(v).strip()
        return out
    if isinstance(raw_opts, list):
        letters = ["A", "B", "C", "D"]
        return {letters[i]: str(v).strip() for i, v in enumerate(raw_opts[:4]) if str(v).strip()}
    return {}


def _build_question(raw: dict[str, Any], source_file: str, page_hint: int) -> ExamQuestion | None:
    stem = str(raw.get("stem") or raw.get("prompt") or "").strip()
    if len(stem) < 4:
        return None
    opts = _coerce_options(raw.get("options"))
    passage = str(raw.get("passage") or "").strip()
    topic = str(raw.get("topic") or "").strip()
    if topic not in EXAM_TOPICS:
        topic = infer_topic_heuristic(stem, opts, passage)
    ts10_id = TOPIC_TO_TS10_ID.get(topic, "03")
    try:
        diff_i = max(1, min(3, int(raw.get("difficulty", 1))))
    except Exception:
        diff_i = 1
    has_u = ("<u>" in stem.lower()) or any("<u>" in v.lower() for v in opts.values())
    ipa_raw = raw.get("ipa")
    ipa_list = [str(x).strip() for x in ipa_raw if str(x).strip()] if isinstance(ipa_raw, list) else []
    acc_raw = raw.get("accepted_answers")
    acc_list = [str(x).strip() for x in acc_raw if str(x).strip()] if isinstance(acc_raw, list) else []
    q = ExamQuestion(
        source_file=source_file,
        ai_model=str(raw.get("ai_model") or "offline_regex").strip(),
        page=int(raw.get("page") or page_hint or 1),
        question_no=str(raw.get("question_no") or "").strip(),
        topic=topic,
        ts10_topic=ts10_id,
        difficulty=diff_i,
        passage=passage,
        evidence_quote=str(raw.get("evidence_quote") or "").strip(),
        stem=stem,
        options=opts,
        ipa=ipa_list,
        answer=str(raw.get("answer") or "").strip() or (acc_list[0] if acc_list else ""),
        accepted_answers=acc_list,
        formula=str(raw.get("formula") or "").strip(),
        explanation=str(raw.get("explanation") or raw.get("explain_vi") or "").strip(),
        has_underline=has_u,
    )
    q.q_hash = question_fingerprint(q.stem, q.options)
    return q


ANSWER_KEY_HDR_RX = re.compile(r"(?im)^(?:#{1,4}\s*)?(?:\*\*)?(?:ANSWER\s*KEY|[DĐ][AÁ]P\s*[AÁ]N(?:\s*THAM\s*KH[AẢ]O)?)(?:\*\*)?\s*[:\-]?\s*$")
ANSWER_PAIR_RX = re.compile(r"(?:^|[\s,|;])(?:Question|C[aâ]u)?\s*(\d{1,3})\s*[\.\-:\)]\s*([A-D])(?=[\s,|;]|$)", re.IGNORECASE)


def apply_trailing_answer_key(text: str, questions: list[ExamQuestion]) -> int:
    """Parse trailing Answer Key / ĐÁP ÁN section (1.A 2.C...) and backfill missing answers."""
    if not text or not questions:
        return 0
    m = ANSWER_KEY_HDR_RX.search(text)
    if not m:
        return 0
    key_section = text[m.end() :]
    key_map: dict[str, str] = {}
    for pm in ANSWER_PAIR_RX.finditer(key_section):
        key_map[pm.group(1)] = pm.group(2).upper()
    filled = 0
    for q in questions:
        if not q.answer and q.question_no and q.question_no in key_map:
            q.answer = key_map[q.question_no]
            filled += 1
    return filled


def extract_questions_offline_regex(text: str, source_file: str, page_hint: int = 1) -> list[ExamQuestion]:
    """Deterministic zero-API parser for cleanly formatted DOCX/OCR exam text."""
    m_key = ANSWER_KEY_HDR_RX.search(text or "")
    body_text = (text or "")[: m_key.start()] if m_key else (text or "")
    blocks = [b.strip() for b in Q_SPLIT_RX.split(body_text) if b.strip()]
    questions: list[ExamQuestion] = []
    pending_passage = ""
    for blk in blocks:
        m_no = re.match(r"^(?:#{1,4}\s*)?(?:\*\*)?(?:Question|C[aâ]u)?\s*(\d{1,3})\s*[:\.\)\/\-–](?:\*\*)?\s*(.*)$", blk, re.IGNORECASE | re.DOTALL)
        if not m_no:
            clean_p = re.sub(r"<!--\s*PAGE\s+\d+\s*-->", "", blk).strip()
            if len(clean_p) >= 120 and ("." in clean_p or "____" in clean_p):
                pending_passage = clean_p
            continue
        qno, body = m_no.group(1), m_no.group(2).strip()
        ans = ""
        m_ans = ANS_RX.search(body)
        if m_ans:
            ans = m_ans.group(1).strip().strip("*").strip()
            body = body[: m_ans.start()].strip()
        opt_starts = list(OPT_START_RX.finditer(body))
        first_opt = opt_starts[-1] if opt_starts else None
        opts: dict[str, str] = {}
        stem = body
        if first_opt:
            stem_part = body[: first_opt.start()].strip()
            opts_part = body[first_opt.start() :].strip()
            for om in OPT_RX.finditer(opts_part.replace("\n", " ")):
                lbl = (om.group(1) or om.group(2) or "").upper()
                val = re.sub(r"\s+", " ", om.group(3) or "").strip()
                if lbl in ("A", "B", "C", "D") and val:
                    opts[lbl] = val
            if len(opts) >= 2:
                stem = stem_part if stem_part else f"Question {qno}"
        q = _build_question(
            {"question_no": qno, "stem": stem, "options": opts, "answer": ans, "passage": pending_passage, "page": page_hint},
            source_file=source_file,
            page_hint=page_hint,
        )
        pending_passage = ""
        if q:
            questions.append(q)
    apply_trailing_answer_key(text or "", questions)
    return questions


def extract_questions_gemini(
    chunk_text: str,
    source_file: str,
    page_hint: int,
    rotator,
    groq_rotator=None,
    groq_call_fn=None,
) -> list[ExamQuestion]:
    """Extract ExamQuestion list: tries Groq (gsk_) FIRST to save Gemini quota, falls back to Gemini -> Regex."""
    topics_str = ", ".join(EXAM_TOPICS)
    prompt = (
        f"Danh sách chuyên đề hợp lệ: [{topics_str}].\n"
        f"Trích xuất toàn bộ câu hỏi trong đoạn văn bản sau (tệp: {source_file}, trang ~{page_hint}) "
        f"thành JSON Array chuẩn, giữ nguyên thẻ <u>...</u>:\n\n{chunk_text}"
    )
    if groq_rotator is not None and groq_rotator.has_live_keys():
        try:
            if groq_call_fn is not None:
                g_res = groq_call_fn(groq_rotator, prompt, EXTRACT_SYSTEM_PROMPT)
            else:
                try:
                    from modules.key_hub_groq import call_groq_pool
                except ImportError:
                    from ocr_studio.modules.key_hub_groq import call_groq_pool
                g_res = call_groq_pool(groq_rotator, prompt_text=prompt, system_instruction=EXTRACT_SYSTEM_PROMPT)
            if isinstance(g_res, dict) and g_res.get("ok"):
                items = repair_json_array(g_res.get("text") or "")
                g_tag = f"groq:{g_res.get('model') or 'groq'}"
                out = [q for raw in items if isinstance(raw, dict) and (q := _build_question({**raw, "ai_model": g_tag}, source_file, page_hint))]
                if out:
                    return out
        except Exception:
            pass

    if not rotator or not rotator.has_live_keys():
        return extract_questions_offline_regex(chunk_text, source_file, page_hint)
    try:
        from modules.key_hub_probe import call_gemini_rest
        from modules.key_hub_store import record_key_usage
    except ImportError:
        from ocr_studio.modules.key_hub_probe import call_gemini_rest
        from ocr_studio.modules.key_hub_store import record_key_usage
    budget = rotator.try_budget(cap=36) if hasattr(rotator, "try_budget") else max(len(rotator.keys), 2)
    for attempt in range(budget):
        key, model, wait_sec = rotator.acquire(exclusive=True) if hasattr(rotator, "release") else rotator.acquire()
        if not key or not model:
            if wait_sec > 0 and wait_sec <= 1.0: time.sleep(wait_sec); continue
            break
        if wait_sec > 25.0:
            if hasattr(rotator, "release"): rotator.release(key, model, ok=False)
            break
        if wait_sec > 0: time.sleep(min(wait_sec, 8.0))
        try:
            res = call_gemini_rest(api_key=key, model=model, prompt_text=prompt, system_instruction=EXTRACT_SYSTEM_PROMPT, response_mime_type="application/json", temperature=0.05, timeout_sec=30.0)
        finally:
            if hasattr(rotator, "release"): rotator.release(key, model, ok=False)
        record_key_usage(key, model, res["status"], res["code"], res["gateway"], res["error"])
        if res["ok"]:
            if hasattr(rotator, "release"): rotator.release(key, model, ok=True)
            items = repair_json_array(res["text"])
            out = [q for raw in items if isinstance(raw, dict) and (q := _build_question({**raw, "ai_model": model}, source_file, page_hint))]
            if out: return out
            continue
        st, http_c, err_low = res["status"], int(res.get("code") or 0), str(res.get("error") or "").lower()
        if st == "INVALID" and (http_c == 401 or "api key not valid" in err_low): rotator.mark_dead(key)
        elif st == "NOT_FOUND" or (http_c == 403 and "service_disabled" in err_low):
            if hasattr(rotator, "mark_model_dead"): rotator.mark_model_dead(model, threshold=1)
            else: rotator.mark_rate_limited(key, model, cooldown_sec=3600.0)
        elif st in ("INVALID", "RPD", "LIMIT0"): rotator.mark_rate_limited(key, model, cooldown_sec=43200.0)
        elif st in ("RPM", "QUOTA_429"):
            if hasattr(rotator, "mark_rpm_with_escalation"): rotator.mark_rpm_with_escalation(key, model)
            else: rotator.mark_rate_limited(key, model, cooldown_sec=65.0)
        else: rotator.mark_rate_limited(key, model, cooldown_sec=20.0)
    return extract_questions_offline_regex(chunk_text, source_file, page_hint)


def _richness_score(q: ExamQuestion) -> int:
    return (
        (3 if q.answer else 0)
        + (2 if q.explanation else 0)
        + (2 if len(q.ipa) == 4 else 0)
        + (2 if q.evidence_quote else 0)
        + (1 if q.has_underline else 0)
        + len(q.options)
    )


def deduplicate_questions(questions: list[ExamQuestion]) -> tuple[list[ExamQuestion], int]:
    """Deduplicate by normalized fingerprint, keeping the richest version of duplicates."""
    by_fp: dict[str, int] = {}
    unique: list[ExamQuestion] = []
    dups = 0
    for q in questions:
        fp = q.q_hash or question_fingerprint(q.stem, q.options)
        q.q_hash = fp
        if fp in by_fp:
            dups += 1
            prev_idx = by_fp[fp]
            prev = unique[prev_idx]
            winner, loser = (q, prev) if (_richness_score(q) + (4 if q.source_citation else 0)) > (_richness_score(prev) + (4 if prev.source_citation else 0)) else (prev, q)
            if not winner.source_citation and loser.source_citation:
                winner.source_citation, winner.source_confidence = loser.source_citation, loser.source_confidence
            elif winner.source_citation and loser.source_citation and loser.source_citation != winner.source_citation and loser.source_citation not in winner.also_in:
                winner.also_in.append(loser.source_citation)
            unique[prev_idx] = winner
            continue
        by_fp[fp] = len(unique)
        unique.append(q)
    for idx, q in enumerate(unique, 1):
        if not q.id:
            q.id = f"OCR_TS{q.ts10_topic}_L{q.difficulty}_{idx:04d}"
    return unique, dups


__all__ = [
    "ExamQuestion",
    "apply_trailing_answer_key",
    "build_topic_report",
    "chunk_markdown_with_overlap",
    "deduplicate_questions",
    "export_ts10_bridge",
    "extract_questions_gemini",
    "extract_questions_offline_regex",
    "infer_topic_heuristic",
    "question_fingerprint",
    "repair_json_array",
    "to_ts10_item",
]
