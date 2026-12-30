#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Stage 5: Ink-saving compact DOCX exporter preserving real Word underlines from <u>."""
from __future__ import annotations
from pathlib import Path
import re
from typing import Iterable

XML_ILLEGAL_RX = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x84\x86-\x9f]")
BOLD_TOKEN_RX = re.compile(r"(\*\*.*?\*\*)", re.DOTALL)


def _sanitize_xml_text(text: str) -> str:
    """Strip XML 1.0 illegal control bytes (e.g. \x0c form feed from PDFs) before python-docx."""
    return XML_ILLEGAL_RX.sub(" ", str(text or ""))

UNDERLINE_TOKEN_RX = re.compile(r"(<u>.*?</u>)", re.IGNORECASE | re.DOTALL)


def _add_underline_runs(paragraph, text: str, bold: bool = False) -> None:
    for utok in UNDERLINE_TOKEN_RX.split(text or ""):
        if not utok:
            continue
        low = utok.lower()
        if low.startswith("<u>") and low.endswith("</u>"):
            run = paragraph.add_run(utok[3:-4])
            run.underline = True
            if bold:
                run.bold = True
        else:
            run = paragraph.add_run(utok)
            if bold:
                run.bold = True


def _add_formatted_runs(paragraph, text: str, base_bold: bool = False) -> None:
    """Write text into a python-docx paragraph, supporting nested ** and <u> native Word styles."""
    for btok in BOLD_TOKEN_RX.split(_sanitize_xml_text(text)):
        if not btok:
            continue
        if btok.startswith("**") and btok.endswith("**") and len(btok) > 4:
            _add_underline_runs(paragraph, btok[2:-2], bold=True)
        else:
            _add_underline_runs(paragraph, btok, bold=base_bold)


def _apply_compact_style(paragraph, space_before: float = 0.0, space_after: float = 2.0) -> None:
    from docx.shared import Pt
    pf = paragraph.paragraph_format
    pf.space_before = Pt(space_before)
    pf.space_after = Pt(space_after)
    pf.line_spacing = 1.08


def export_exambank_to_docx(
    questions: Iterable,
    out_path: Path,
    title: str = "NGÂN HÀNG ĐỀ ÔN THI TIẾNG ANH — S16 OCR STUDIO",
    include_answer_key: bool = True,
) -> Path:
    """Generate a compact, print-ready .docx conserving ink and preserving Word underlines."""
    import docx
    from docx.shared import Cm, Pt

    q_list = list(questions)
    doc = docx.Document()

    # Narrow ink/paper-saving page margins (1.27 cm)
    for sec in doc.sections:
        sec.top_margin = Cm(1.27)
        sec.bottom_margin = Cm(1.27)
        sec.left_margin = Cm(1.27)
        sec.right_margin = Cm(1.27)

    normal = doc.styles["Normal"]
    normal.font.name = "Calibri"
    normal.font.size = Pt(10.5)

    p_title = doc.add_paragraph()
    _apply_compact_style(p_title, space_before=0, space_after=4)
    r_title = p_title.add_run(_sanitize_xml_text(title))
    r_title.bold = True
    r_title.font.size = Pt(13)

    p_meta = doc.add_paragraph()
    _apply_compact_style(p_meta, space_before=0, space_after=6)
    r_meta = p_meta.add_run(f"Tổng số câu: {len(q_list)} | Bảo toàn 100% gạch chân Word thật | Trình bày gọn tiết kiệm mực")
    r_meta.italic = True
    r_meta.font.size = Pt(9.5)

    # Group by topic while keeping stable order
    grouped: dict[str, list] = {}
    for q in q_list:
        topic = q.topic if hasattr(q, "topic") else str(q.get("topic", "Other"))
        grouped.setdefault(topic, []).append(q)

    global_idx = 0
    answer_rows: list[tuple[int, str, str, str]] = []

    for topic, items in grouped.items():
        p_sec = doc.add_paragraph()
        _apply_compact_style(p_sec, space_before=6, space_after=2)
        r_sec = p_sec.add_run(f"PHẦN CHUYÊN ĐỀ: {topic.replace('_', ' ').upper()} ({len(items)} câu)")
        r_sec.bold = True
        r_sec.font.size = Pt(11)

        last_passage = ""
        for q in items:
            global_idx += 1
            stem = q.stem if hasattr(q, "stem") else str(q.get("stem", ""))
            opts = q.options if hasattr(q, "options") else (q.get("options") or {})
            passage = q.passage if hasattr(q, "passage") else str(q.get("passage", ""))
            ans = q.answer if hasattr(q, "answer") else str(q.get("answer", ""))
            exp = q.explanation if hasattr(q, "explanation") else str(q.get("explanation", ""))
            formula = q.formula if hasattr(q, "formula") else str(q.get("formula", ""))

            if passage and passage != last_passage:
                p_pas = doc.add_paragraph()
                _apply_compact_style(p_pas, space_before=3, space_after=3)
                _add_formatted_runs(p_pas, passage)
                last_passage = passage

            p_q = doc.add_paragraph()
            _apply_compact_style(p_q, space_before=2, space_after=1)
            r_no = p_q.add_run(f"Question {global_idx}. ")
            r_no.bold = True
            _add_formatted_runs(p_q, stem)

            if isinstance(opts, dict) and opts:
                ordered_keys = [k for k in ("A", "B", "C", "D") if k in opts]
                short_all = all(len(str(opts[k])) <= 22 for k in ordered_keys)
                if short_all:
                    p_opt = doc.add_paragraph()
                    _apply_compact_style(p_opt, space_before=0, space_after=2)
                    for i_k, k in enumerate(ordered_keys):
                        if i_k > 0:
                            p_opt.add_run("     ")
                        rk = p_opt.add_run(f"{k}. ")
                        rk.bold = True
                        _add_formatted_runs(p_opt, str(opts[k]))
                else:
                    # 2 options per line to conserve vertical paper space
                    for pair_i in range(0, len(ordered_keys), 2):
                        p_opt = doc.add_paragraph()
                        _apply_compact_style(p_opt, space_before=0, space_after=1.5)
                        pair = ordered_keys[pair_i : pair_i + 2]
                        for j_k, k in enumerate(pair):
                            if j_k > 0:
                                p_opt.add_run("     |     ")
                            rk = p_opt.add_run(f"{k}. ")
                            rk.bold = True
                            _add_formatted_runs(p_opt, str(opts[k]))

            note_parts = [x for x in (formula, exp) if x]
            answer_rows.append((global_idx, ans or "-", topic, " => ".join(note_parts)))

    if include_answer_key and answer_rows:
        p_ak = doc.add_paragraph()
        _apply_compact_style(p_ak, space_before=8, space_after=3)
        r_ak = p_ak.add_run("BẢNG ĐÁP ÁN & GIẢI THÍCH NHANH")
        r_ak.bold = True
        r_ak.font.size = Pt(11)

        tbl = doc.add_table(rows=1, cols=4)
        tbl.style = "Table Grid"
        hdr = tbl.rows[0].cells
        for i, htxt in enumerate(("Câu", "Đáp án", "Chuyên đề", "Công thức / Giải thích")):
            hdr[i].text = htxt
        for q_idx, ans, topic, note in answer_rows:
            row = tbl.add_row().cells
            row[0].text = str(q_idx)
            row[1].text = _sanitize_xml_text(ans)
            row[2].text = _sanitize_xml_text(topic)
            _add_formatted_runs(row[3].paragraphs[0], note[:260])

    out_path.parent.mkdir(parents=True, exist_ok=True)
    doc.save(str(out_path))
    return out_path
