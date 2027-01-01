#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Stage 4E: Zero-Drop Guard, Spam Stripper, Theory Skipper, Clean Stem & Deterministic -ed/-s/-es Phonetics Verifier."""
from __future__ import annotations
from typing import Any
import re

THE_END_SPAM_RX = re.compile(
    r"(?im)^\s*(?:[-–—=*_]{2,}\s*(?:the\s*end|h[eế]t)\s*[-–—=*_]{2,}|ngu[oồ]n\s*s[uư]u\s*t[aầ]m\s*v[aà]\s*chia\s*s[eẻ])"
)
WATERMARK_LINE_RX = re.compile(
    r"(?im)^\s*(?:giaoandethitienganh\.info|tailieuchuan\.vn|loigiaihay\.com|vietjack\.com|de[0-9a-z]*\.vn|https?://(?:zalo\.me|www\.facebook\.com|docs\.google\.com|drive\.google\.com|www\.youtube\.com)/\S+)\s*$"
)
Q_LINE_RX = re.compile(
    r"^\s*(?:#{1,4}\s*)?(?:\*\*)?(?:Question|C[aâ]u)\s*(\d{1,3})\s*[:\.\)\/\-–]|^\s*(?:\*\*)?(\d{1,3})\s*[\.\)\/]\s+",
    re.IGNORECASE,
)
Q_CUE_ANY_RX = re.compile(
    r"(?:(?:Question|C[aâ]u)\s*\d{1,3}\s*[:\.\)\/\-–]|^\s*\d{1,3}\s*[\.\)\/]\s+\S|\bA[\.\)]\s+\S.{1,80}\bB[\.\)]\s+\S|_{3,}|→|->)",
    re.IGNORECASE | re.MULTILINE,
)
LEADING_QNO_RX = re.compile(r"^(?:Question|C[aâ]u)\s*\d{1,3}\s*[:\.\)\-–]\s*", re.IGNORECASE)
TRAIL_INSTR_RX = re.compile(
    r"\s+(?:Combine\s+the\s+two\s+sentences|Complete\s+the\s+sentences|Choose\s+the\s+(?:word|most\s+suitable|underlined)|Read\s+the\s+following|Mark\s+the\s+letter)\b.*$",
    re.IGNORECASE,
)

ED_ID_EXCEPTIONS = {"naked", "wicked", "beloved", "learned", "aged", "rugged", "sacred", "crooked"}
ED_VOICED_SE_EXCEPTIONS = {
    "used", "closed", "pleased", "caused", "raised", "praised", "advised", "surprised", "amused",
    "confused", "refused", "excused", "paused", "supposed", "realised", "realized", "organised", "organized", "exercised",
}
S_SILENT_GH_VOICED = {"sighs", "weighs", "ploughs", "plows", "highs", "boughs", "thighs"}


def clean_exam_markdown_for_extract(markdown: str) -> str:
    """Strip post-exam spam ads safely WITHOUT EVER truncating multi-exam books (e.g. 241-page compilations!)."""
    if not markdown:
        return ""
    out_lines: list[str] = []
    lines = markdown.splitlines()
    # Pre-scan last index containing any real exam marker so --- THE END --- mid-book NEVER truncates later exams!
    exam_cue_rx = re.compile(r"(?:SỞ\s*(?:GD|GIÁO\s*DỤC)|<!--\s*PAGE\s+\d+\s*-->|ĐỀ\s*(?:THI|MINH\s*HỌA|LUYỆN)|Question\s+\d+[\.\):]|Câu\s+\d+[\.\):]|ANSWER\s*KEY|ĐÁP\s*ÁN)", re.IGNORECASE)
    last_exam_idx = -1
    for idx_e in range(len(lines) - 1, -1, -1):
        if exam_cue_rx.search(lines[idx_e]):
            last_exam_idx = idx_e
            break
    for i, ln in enumerate(lines):
        if WATERMARK_LINE_RX.match(ln):
            continue
        if THE_END_SPAM_RX.match(ln):
            # Only truncate if NO exam content/page/answer-key exists anywhere after this line!
            if i >= last_exam_idx:
                break
            continue
        out_lines.append(ln)
    return "\n".join(out_lines).strip()


def chunk_has_question_candidates(chunk_text: str) -> bool:
    """Skip pure Vietnamese grammar-theory chunks (0 question cues) to save 30-50% tokens on textbooks."""
    txt = (chunk_text or "").strip()
    if len(txt) < 25:
        return False
    return bool(Q_CUE_ANY_RX.search(txt))


def chunk_markdown_by_questions(markdown: str, max_questions: int = 12, max_chars: int = 3600) -> list[str]:
    """Adaptive sweet-spot splitter: <=12 short MCQs (3600 chars) or <=7 Reading/Cloze items (2500 chars) with passage."""
    clean_md = clean_exam_markdown_for_extract(markdown)
    if not clean_md:
        return []
    lines = clean_md.splitlines()
    chunks: list[str] = []
    cur_lines: list[str] = []
    cur_q_cnt = 0
    cur_chars = 0
    active_passage = ""
    pending_para: list[str] = []

    def _flush() -> None:
        nonlocal cur_lines, cur_q_cnt, cur_chars
        if cur_lines:
            chunks.append("\n".join(cur_lines).strip())
            cur_lines, cur_q_cnt, cur_chars = [], 0, 0

    for ln in lines:
        s = ln.strip()
        is_q = bool(Q_LINE_RX.match(ln))
        is_hdr = bool(re.search(r"(?:SỞ\s*(?:GD|GIÁO\s*DỤC)|^<!--\s*PAGE|\b(?:Read\s+the\s+following|Choose\s+the\s+(?:word|most|underlined)|Complete\s+the\s+sentences|Combine\s+the\s+two)\b)", s, re.IGNORECASE))

        if is_hdr and re.search(r"\b(?:Choose\s+the\s+(?:word|most|underlined)|Complete\s+the|Combine\s+the|SỞ\s*(?:GD|GIÁO\s*DỤC))", s, re.IGNORECASE):
            active_passage = ""
            pending_para = []

        if not is_q and not is_hdr and len(s) >= 85 and not re.match(r"^[A-D][\.\)]\s+", s):
            pending_para.append(s)
            if sum(len(x) for x in pending_para) >= 160:
                active_passage = "\n".join(pending_para)
        elif is_q:
            if pending_para and sum(len(x) for x in pending_para) >= 160:
                active_passage = "\n".join(pending_para)
            pending_para = []
            eff_max_q = min(max_questions, 7) if active_passage else max_questions
            eff_max_c = min(max_chars, 2500) if active_passage else max_chars
            if cur_q_cnt >= eff_max_q or (cur_q_cnt >= 2 and cur_chars >= eff_max_c):
                _flush()
                if active_passage:
                    cur_lines.append(active_passage)
                    cur_chars += len(active_passage) + 1
            cur_q_cnt += 1

        cur_lines.append(ln)
        cur_chars += len(ln) + 1

    _flush()
    return [c for c in chunks if c.strip()]


def _extract_expected_qnos(text: str) -> list[str]:
    qnos: list[str] = []
    seen: set[str] = set()
    for ln in (text or "").splitlines():
        m = Q_LINE_RX.match(ln)
        if m:
            qn = m.group(1) or m.group(2) or ""
            if qn and qn not in seen:
                seen.add(qn)
                qnos.append(qn)
    return qnos


def recover_dropped_questions(
    chunk_text: str,
    ai_questions: list[Any],
    regex_extract_fn,
    source_file: str,
    page_hint: int,
) -> tuple[list[Any], list[str]]:
    """Zero-Drop Guard: if LLM truncated and dropped any Question N from chunk, recover immediately via regex!"""
    expected = _extract_expected_qnos(chunk_text)
    if not expected:
        return ai_questions, []
    got = {str(getattr(q, "question_no", "") or "").strip() for q in ai_questions}
    missing_nos = [n for n in expected if n not in got]
    if not missing_nos:
        return ai_questions, []

    rx_qs = regex_extract_fn(chunk_text, source_file=source_file, page_hint=page_hint)
    rx_map = {str(getattr(q, "question_no", "") or "").strip(): q for q in rx_qs}
    recovered_nos: list[str] = []
    merged = list(ai_questions)
    for mn in missing_nos:
        rq = rx_map.get(mn)
        if rq is not None:
            rq.ai_model = "regex_zero_drop_recovery"
            merged.append(rq)
            recovered_nos.append(mn)
    return merged, recovered_nos


def classify_ed_sound(word_raw: str) -> str | None:
    """Return exact -ed ending sound ('/ɪd/', '/t/', or '/d/') for English verbs/adjectives ending in -ed."""
    w = re.sub(r"[^a-z]", "", re.sub(r"</?u>", "", str(word_raw or ""), flags=re.I).strip().lower())
    if not w.endswith("ed") or len(w) <= 3:
        return None
    if w in ED_ID_EXCEPTIONS:
        return "/ɪd/"
    if w in ED_VOICED_SE_EXCEPTIONS:
        return "/d/"
    stem, stem_e = w[:-2], w[:-1]
    if stem.endswith(("t", "d")) or stem_e.endswith(("te", "de")):
        return "/ɪd/"
    if stem.endswith(("sh", "ch", "ss", "s", "x", "p", "k", "f", "gh", "ph")) or stem_e.endswith(("ce", "se", "ke", "pe", "fe")):
        if w in ("sighed", "weighed", "ploughed", "plowed"):
            return "/d/"
        return "/t/"
    return "/d/"


def classify_s_es_sound(word_raw: str) -> str | None:
    """Return exact -s/-es ending sound ('/ɪz/', '/s/', or '/z/') for plural nouns / 3rd-person singular verbs."""
    w = re.sub(r"[^a-z]", "", re.sub(r"</?u>", "", str(word_raw or ""), flags=re.I).strip().lower())
    if not w.endswith("s") or len(w) <= 3 or w.endswith("ss"):
        return None
    if w in S_SILENT_GH_VOICED:
        return "/z/"
    if w.endswith(("ches", "shes", "sses", "xes", "zes", "ces", "ges", "ses")):
        if w.endswith(("ses",)) and not re.search(r"(?:ss|ch|sh|x|z|c|g)es$", w) and w in ("uses", "closes", "causes", "raises", "praises", "advises", "houses", "roses", "noses", "buses", "classes", "glasses", "passes", "misses", "dresses", "kisses", "boxes", "watches", "washes", "finishes", "teaches", "reaches", "changes", "pages", "ages", "stages", "places", "faces", "races", "prices", "slices", "dances", "chances", "sentences", "exercises", "practices"):
            return "/ɪz/"
        if w.endswith(("ches", "shes", "sses", "xes", "zes", "ces", "ges")):
            return "/ɪz/"
    base = w[:-1]
    if base.endswith(("p", "k", "t", "f", "ph", "gh", "pe", "ke", "te", "fe", "th")):
        if base.endswith("th") and w in ("clothes", "bathes", "breathes", "smooths"):
            return "/z/"
        return "/s/"
    return "/z/"


def verify_and_fix_phonetics_deterministic(questions: list[Any]) -> int:
    """Deterministically verify & auto-correct -ed and -s/-es phonetics items (0 AI hallucination!)."""
    fixed = 0
    for q in questions:
        if getattr(q, "ts10_topic", "") != "01":
            continue
        opts = getattr(q, "options", None) or {}
        if not isinstance(opts, dict) or not all(k in opts for k in ("A", "B", "C", "D")):
            continue
        vals = [str(opts[k]) for k in ("A", "B", "C", "D")]
        low_vals = [v.lower() for v in vals]
        plain_vals = [re.sub(r"</?u>", "", v, flags=re.I).strip() for v in vals]

        mode, sounds = "", []
        if all("<u>ed</u>" in lv or pv.lower().endswith("ed") for lv, pv in zip(low_vals, plain_vals)):
            if any("<u>ed</u>" in lv or "<u>" not in lv for lv in low_vals):
                mode, sounds = "ed", [classify_ed_sound(v) for v in vals]
        elif all(("<u>s</u>" in lv or "<u>es</u>" in lv) for lv in low_vals):
            mode, sounds = "s", [classify_s_es_sound(v) for v in vals]
        if not mode or any(s is None for s in sounds):
            continue

        counts = {s: sounds.count(s) for s in set(sounds)}
        odd_sounds = [s for s, c in counts.items() if c == 1]
        if len(odd_sounds) != 1 or len(counts) != 2:
            continue
        odd_sound = odd_sounds[0]
        odd_idx = sounds.index(odd_sound)
        correct_letter = ("A", "B", "C", "D")[odd_idx]
        cur_ans = str(getattr(q, "answer", "") or "").strip().upper()[:1]
        cur_ipa = list(getattr(q, "ipa", None) or [])
        if cur_ans != correct_letter or cur_ipa != sounds:
            q.answer = correct_letter
            q.ipa = sounds
            other_sound = [s for s in counts if s != odd_sound][0]
            if mode == "ed":
                q.formula = "Đuôi -ed đọc /ɪd/ sau âm /t, d/; đọc /t/ sau âm vô thanh /p, k, f, s, ʃ, tʃ/; đọc /d/ sau các âm hữu thanh còn lại."
                q.explanation = f"{correct_letter}. {plain_vals[odd_idx]} có đuôi -ed đọc là {odd_sound}, khác với 3 từ còn lại đọc là {other_sound}."
            else:
                q.formula = "Đuôi -s/-es đọc /ɪz/ sau /s, z, ʃ, tʃ, dʒ, ks/; đọc /s/ sau âm vô thanh /p, k, t, f, θ/; đọc /z/ sau các âm hữu thanh còn lại."
                q.explanation = f"{correct_letter}. {plain_vals[odd_idx]} có đuôi -s/-es đọc là {odd_sound}, khác với 3 từ còn lại đọc là {other_sound}."
            fixed += 1
    return fixed


def polish_extracted_questions(questions: list[Any]) -> int:
    """Clean duplicate Question prefixes, trailing section instructions & restore full sibling passages."""
    cleaned = 0
    for q in questions:
        orig = str(getattr(q, "stem", "") or "").strip()
        s = TRAIL_INSTR_RX.sub("", orig).strip()
        s = LEADING_QNO_RX.sub("", s).strip()
        s = re.sub(r"\s*\(\d+(?:\.\d+)?\s*points?\)\s*(?:Question|C[aâ]u)\s*\d+\s*[:\.\)]\s*", " ", s, flags=re.IGNORECASE).strip()
        if getattr(q, "ts10_topic", "") not in ("01", "02") and len(getattr(q, "options", {}) or {}) == 4:
            m_inline = re.search(r"\s+A[\.\)]\s+.+\s+B[\.\)]\s+.+\s+C[\.\)]\s+.+\s+D[\.\)]\s+.+$", s)
            if m_inline and m_inline.start() >= 10:
                s = s[: m_inline.start()].strip()
        if s and s != orig:
            q.stem = s
            cleaned += 1

    full_pass_by_ctx: dict[tuple[str, str], tuple[int, str]] = {}
    for q in questions:
        if getattr(q, "ts10_topic", "") not in ("05", "06", "08"):
            continue
        ctx = (str(getattr(q, "source_file", "")), str(q.ts10_topic))
        pas = str(getattr(q, "passage", "") or "").strip()
        if len(pas) >= 240:
            full_pass_by_ctx[ctx] = (int(getattr(q, "page", 1) or 1), pas)
        elif ctx in full_pass_by_ctx:
            p_page, full_p = full_pass_by_ctx[ctx]
            if abs(int(getattr(q, "page", 1) or 1) - p_page) <= 2 and (not pas or len(pas) < int(len(full_p) * 0.55)):
                q.passage = full_p
                cleaned += 1
    return cleaned
