#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Stage 4B: ExamBank Topic Statistics & S16 TS10 TP.HCM 2027 Bridge Exporter."""
from __future__ import annotations
from pathlib import Path
from typing import Any, Iterable
import json
import re

try:
    from config import TS10_TOPIC_LABELS
except ImportError:
    from ocr_studio.config import TS10_TOPIC_LABELS


def _norm_ws(s: str) -> str:
    return re.sub(r"\s+", " ", str(s or "").strip().lower())


def build_topic_report(questions: Iterable, duplicates_removed: int = 0) -> dict[str, Any]:
    q_list = list(questions)
    by_topic: dict[str, int] = {}
    by_ts10: dict[str, int] = {}
    by_diff: dict[str, int] = {"1": 0, "2": 0, "3": 0}
    for q in q_list:
        by_topic[q.topic] = by_topic.get(q.topic, 0) + 1
        lbl = f"{q.ts10_topic} - {TS10_TOPIC_LABELS.get(q.ts10_topic, 'Khác')}"
        by_ts10[lbl] = by_ts10.get(lbl, 0) + 1
        dkey = str(getattr(q, "difficulty", 1))
        by_diff[dkey] = by_diff.get(dkey, 0) + 1
    return {
        "total_unique": len(q_list),
        "duplicates_removed": duplicates_removed,
        "with_underline": sum(1 for q in q_list if q.has_underline),
        "with_answer": sum(1 for q in q_list if q.answer),
        "by_difficulty": by_diff,
        "by_topic": dict(sorted(by_topic.items())),
        "by_ts10_topic": dict(sorted(by_ts10.items())),
    }


def to_ts10_item(q) -> tuple[dict[str, Any], list[str]]:
    """Convert ExamQuestion to S16 TS10 schema and validate against ts10_ocr_pipeline rules."""
    tid = q.ts10_topic if q.ts10_topic in TS10_TOPIC_LABELS else "03"
    raw_opts = [q.options[k] for k in ("A", "B", "C", "D") if k in q.options]
    prompt = q.stem
    if tid in ("01", "02") and raw_opts and not re.search(r"(?:^|\s)A[\.\)]\s+", prompt):
        labels = ["A", "B", "C", "D"]
        prompt = f"{prompt} " + "   ".join(f"{labels[i]}. {o}" for i, o in enumerate(raw_opts))
    # Student UI renders <u> in prompt (red underline) & escapes options[] (and feeds options[] to TTS)
    opts_list = [re.sub(r"</?u>", "", o, flags=re.IGNORECASE).strip() for o in raw_opts]
    ans_raw = str(q.answer or "").strip()
    if tid in ("01", "02", "03", "04"):
        m_ltr = re.match(r"^\(?([A-Da-d])\)?(?:[\.\)]|\s|$)", ans_raw)
        ans_clean = m_ltr.group(1).upper() if m_ltr else ans_raw.upper()
    else:
        ans_clean = ans_raw
    item: dict[str, Any] = {
        "id": q.id,
        "topic": tid,
        "level": q.difficulty,
        "prompt": prompt,
        "options": opts_list,
        "answer": ans_clean,
        "explain_vi": q.explanation,
        "formula": q.formula,
        "source_file": q.source_file,
        "ai_model": getattr(q, "ai_model", "") or "ocr_local",
        "source_citation": str(getattr(q, "source_citation", "") or "").strip(),
    }
    if tid in ("01", "02"):
        item["ipa"] = q.ipa
    if tid in ("05", "06", "08"):
        item["passage"] = q.passage
        item["evidence_quote"] = q.evidence_quote
    if tid in ("07", "09"):
        item["accepted_answers"] = q.accepted_answers or ([q.answer] if q.answer else [])
    also_list = [str(x).strip() for x in (getattr(q, "also_in", None) or []) if str(x).strip()]
    if also_list:
        item["also_in"] = also_list[:3]
    if not item["source_citation"]:
        item.pop("source_citation", None)

    missing: list[str] = []
    if getattr(q, "is_occluded", False):
        missing.append("occluded_or_cut")
    if len(prompt) < 6:
        missing.append("prompt")
    if not item["answer"]:
        missing.append("answer")
    if tid in ("01", "02"):
        if len(opts_list) != 4 or len({o.lower() for o in opts_list}) != 4:
            missing.append("4_unique_options")
        if len(q.ipa) != 4 or any(not str(x).strip() for x in q.ipa):
            missing.append("4_ipa")
        if not q.formula:
            missing.append("formula")
        if item["answer"] not in ("A", "B", "C", "D"):
            missing.append("answer_ABCD")
    elif tid in ("03", "04") and len(opts_list) < 2:
        missing.append("options")
    elif tid in ("05", "06", "08"):
        if len(q.passage) < 20:
            missing.append("passage")
        if not q.evidence_quote or _norm_ws(q.evidence_quote) not in _norm_ws(q.passage):
            missing.append("evidence_quote_in_passage")
    return item, missing


def export_ts10_bridge(
    questions: Iterable,
    inbox_dir: Path,
    review_dir: Path,
    batch_tag: str = "s16_ocr",
) -> dict[str, Any]:
    """Split TS10-ready items into RAW_OCR_TS10/01_CHO_XU_LY and incomplete items to review JSON."""
    ready: list[dict[str, Any]] = []
    needs_review: list[dict[str, Any]] = []
    skipped_listening = 0
    for q in questions:
        if getattr(q, "requires_audio", False):
            skipped_listening += 1
            continue
        item, missing = to_ts10_item(q)
        if not missing:
            ready.append(item)
        else:
            item["_missing_for_ts10"] = missing
            needs_review.append(item)

    ready_path = None
    review_path = None
    if ready:
        inbox_dir.mkdir(parents=True, exist_ok=True)
        ready_path = inbox_dir / f"ocr_ready_{batch_tag}.json"
        ready_path.write_text(json.dumps({"items": ready}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if needs_review:
        review_dir.mkdir(parents=True, exist_ok=True)
        review_path = review_dir / f"ts10_can_bo_sung_{batch_tag}.json"
        review_path.write_text(json.dumps({"items": needs_review}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    return {
        "ready_count": len(ready),
        "review_count": len(needs_review),
        "skipped_listening_count": skipped_listening,
        "ready_file": str(ready_path) if ready_path else "",
        "review_file": str(review_path) if review_path else "",
    }
