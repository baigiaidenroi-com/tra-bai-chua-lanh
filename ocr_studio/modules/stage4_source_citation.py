#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Stage 4D: Zero-Fake Official So GD&DT Source Citation Engine + Listening & Occluded Filter."""
from __future__ import annotations
from typing import Any
import re

UNOFFICIAL_DISQUALIFIER_RX = re.compile(
    r"(?:đề\s*thi\s*thử|thi\s*thử|đề\s*minh\s*họa|minh\s*họa|tham\s*khảo|đề\s*ôn\s*tập|ôn\s*tập"
    r"|bài\s*tập|phiếu\s*bài|worksheet|practice\s*test|mock\s*test|sample\s*test|global\s*success"
    r"|kiểm\s*tra\s*(?:giữa|cuối|học\s*k|15\s*phút|1\s*tiết)|trường\s*thcs|trường\s*thpt"
    r"|phòng\s*giáo\s*dục|phòng\s*gd|đề\s*luyện|tài\s*liệu\s*ôn|chuyên\s*đề\s*ôn)",
    re.IGNORECASE,
)

SECTION_RESET_RX = re.compile(
    r"(?m)^\s*(?:#{1,4}\s*)?(?:\*\*)?(?:đề\s*(?:thi\s*thử|minh\s*họa|luyện|ôn\s*tập|kiểm\s*tra|số)\s*\d*"
    r"|practice\s*test\s*\d*|mock\s*test\s*\d*|test\s+\d+\b|unit\s+\d+\b|bài\s*tập\s+(?:tổng\s*hợp|unit|tuần)"
    r"|trường\s*(?:thcs|thpt)|phòng\s*(?:giáo\s*dục|gd))",
    re.IGNORECASE,
)

SO_GD_HEADER_RX = re.compile(
    r"sở\s*(?:giáo\s*dục\s*(?:và|&)\s*đào\s*tạo|gd\s*[&\-–\/]?\s*đt)\s*[:\-–|\n\r ]*([A-ZÀ-Ỹa-zà-ỹ.\- ]{0,42})",
    re.IGNORECASE,
)

OFFICIAL_PROOF_RX = re.compile(
    r"(?:đề\s*(?:thi\s*)?chính\s*thức|kỳ\s*thi\s*tuyển\s*sinh\s*(?:vào\s*)?lớp\s*10|đề\s*thi\s*tuyển\s*sinh\s*(?:vào\s*)?lớp\s*10)",
    re.IGNORECASE,
)

SCHOOL_YEAR_RX = re.compile(r"(?:năm\s*học|năm\s*thi|khóa\s*ngày)?\s*(20\d{2})\s*[-–/]\s*(20\d{2})", re.IGNORECASE)
EXAM_DATE_RX = re.compile(r"ngày\s*thi\s*[:\-]?\s*(\d{1,2}\s*/\s*\d{1,2}\s*/\s*20\d{2})", re.IGNORECASE)
EXAM_CODE_RX = re.compile(r"mã\s*đề(?:\s*thi)?\s*[:\-]?\s*([A-Z0-9]{2,8})\b", re.IGNORECASE)
FOOTER_CODE_RX = re.compile(r"trang\s*(\d{1,2})\s*/\s*(\d{1,2})\s*[-–|·,\s]*mã\s*đề(?:\s*thi)?\s*[:\-]?\s*([A-Z0-9]{2,8})\b", re.IGNORECASE)

LISTENING_START_RX = re.compile(
    r"(?:you\s+will\s+hear\b|listen\s+to\s+(?:the\s+)?(?:audio|recording|conversation|talk|dialogue)"
    r"|part\s*(?:i|1)\s*[:.\-–]?\s*listening\b|section\s*(?:a|1)\s*[:.\-–]?\s*listening\b"
    r"|^\s*(?:#{1,4}\s*)?(?:\*\*)?listening\b|nghe\s+(?:đoạn\s+)?(?:băng|ghi\s*âm|audio))",
    re.IGNORECASE | re.MULTILINE,
)

NON_LISTENING_START_RX = re.compile(
    r"(?:indicate\s+the\s+best\s+option\s+to\s+complete|indicate\s+the\s+word\s+whose\s+underlined"
    r"|position\s+of\s+primary\s+stress|closest\s+in\s+meaning|opposite\s+in\s+meaning"
    r"|read\s+the\s+following\s+(?:passage|announcement|advertisement|notice|sign|text|letter)"
    r"|choose\s+the\s+correct\s+(?:word|answer|sentence|form)|give\s+the\s+correct\s+(?:tense|form)"
    r"|identify\s+the\s+underlined|rewrite\s+the\s+following|best\s+made\s+from\s+the\s+given\s+cues"
    r"|best\s+arrangement\s+of\s+utterances|part\s*(?:ii|iii|iv|2|3|4)\b|section\s*(?:b|c|d|2|3)\b"
    r"|\b(?:phonetics|pronunciation|vocabulary|grammar|reading|writing|use\s+of\s+english)\b)",
    re.IGNORECASE,
)

OCCLUDED_MARKER_RX = re.compile(r"\[(?:OCCLUDED|B[IỊ]\s*CHE|UNREADABLE|CUT\s*OFF)\]", re.IGNORECASE)

PROVINCE_ALIASES = {
    "ha noi": "Hà Nội", "tp ha noi": "Hà Nội", "thanh pho ha noi": "Hà Nội",
    "tp ho chi minh": "TP.HCM", "tp. ho chi minh": "TP.HCM", "tp.hcm": "TP.HCM", "tphcm": "TP.HCM",
    "ho chi minh": "TP.HCM", "thanh pho ho chi minh": "TP.HCM",
    "bac ninh": "Bắc Ninh", "ha nam": "Hà Nam", "da nang": "Đà Nẵng", "hai phong": "Hải Phòng",
    "can tho": "Cần Thơ", "nghe an": "Nghệ An", "thanh hoa": "Thanh Hóa", "nam dinh": "Nam Định",
    "hai duong": "Hải Dương", "thai binh": "Thái Bình", "vinh phuc": "Vĩnh Phúc", "hung yen": "Hưng Yên",
    "dong nai": "Đồng Nai", "binh duong": "Bình Dương", "ba ria vung tau": "Bà Rịa - Vũng Tàu",
    "khanh hoa": "Khánh Hòa", "lam dong": "Lâm Đồng", "quang ninh": "Quảng Ninh",
    "thua thien hue": "Thừa Thiên Huế", "hue": "TP. Huế", "ninh binh": "Ninh Bình",
    "phu tho": "Phú Thọ", "quang nam": "Quảng Nam", "binh dinh": "Bình Định", "dak lak": "Đắk Lắk",
}

STOP_PROVINCE_TOKENS = re.compile(
    r"\b(?:đề|kỳ|thi|chính|thức|tuyển|sinh|môn|năm|học|thời|gian|mã|họ|tên|số|báo|danh|ngày)\b.*$",
    re.IGNORECASE,
)


def _fold_vi(s: str) -> str:
    src = "àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ"
    dst = "aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyyd"
    out = s.lower()
    for a, b in zip(src, dst):
        out = out.replace(a, b)
    out = re.sub(r"[^a-z0-9 ]+", " ", out)
    return re.sub(r"\s+", " ", out).strip()


def normalize_authority_name(raw_province: str) -> str:
    cleaned = re.sub(r"[|*_`]+", " ", str(raw_province or "")).strip()
    cleaned = STOP_PROVINCE_TOKENS.sub("", cleaned).strip(" .,:;-–")
    cleaned = re.sub(r"\s+", " ", cleaned)
    if len(cleaned) < 2:
        return ""
    folded = _fold_vi(cleaned)
    if folded in PROVINCE_ALIASES:
        return f"Sở GD&ĐT {PROVINCE_ALIASES[folded]}"
    folded_no_pref = re.sub(r"^(?:tinh|tp|thanh pho)\s+", "", folded)
    if folded_no_pref in PROVINCE_ALIASES:
        return f"Sở GD&ĐT {PROVINCE_ALIASES[folded_no_pref]}"
    titled = " ".join(w[0].upper() + w[1:].lower() if len(w) > 1 else w.upper() for w in cleaned.split())
    return f"Sở GD&ĐT {titled}"


def parse_official_exam_header(header_block: str) -> dict[str, Any] | None:
    """Strictly detect ONLY genuine official So GD&DT exam headers; return None for anything unofficial."""
    if not header_block:
        return None
    flat = re.sub(r"\|+", "\n", str(header_block))
    flat = re.sub(r"[*_`]+", "", flat)
    flat = re.sub(r"[ \t]+", " ", flat)

    if UNOFFICIAL_DISQUALIFIER_RX.search(flat):
        return None
    m_so = SO_GD_HEADER_RX.search(flat)
    if not m_so:
        return None
    prov_raw = m_so.group(1).split("\n")[0].strip()
    if not normalize_authority_name(prov_raw):
        m_ub = re.search(r"(?:ubnd|ủy\s*ban\s*nhân\s*dân)\s*(?:tỉnh|tp\.?|thành\s*phố)?\s*([A-ZÀ-Ỹa-zà-ỹ.\- ]{2,36})", flat[: m_so.start() + 10], re.IGNORECASE)
        if m_ub and normalize_authority_name(m_ub.group(1)):
            prov_raw = m_ub.group(1)
        else:
            tail_lines = [ln.strip() for ln in flat[m_so.end() : m_so.end() + 140].splitlines() if ln.strip()]
            for cand_ln in tail_lines[:3]:
                if normalize_authority_name(cand_ln):
                    prov_raw = cand_ln
                    break
    authority = normalize_authority_name(prov_raw)
    if not authority:
        return None

    has_chinh_thuc = bool(re.search(r"đề\s*(?:thi\s*)?chính\s*thức", flat, re.IGNORECASE))
    has_ts10 = bool(OFFICIAL_PROOF_RX.search(flat))
    m_year = SCHOOL_YEAR_RX.search(flat)
    m_date = EXAM_DATE_RX.search(flat)
    m_code = EXAM_CODE_RX.search(flat)

    if not has_chinh_thuc and not (has_ts10 and (m_year or m_code)):
        return None

    school_year = f"{m_year.group(1)}–{m_year.group(2)}" if m_year else ""
    exam_date = re.sub(r"\s+", "", m_date.group(1)) if m_date else ""
    exam_code = m_code.group(1).upper() if m_code else ""
    return {
        "is_official": True,
        "authority": authority,
        "school_year": school_year,
        "exam_date": exam_date,
        "exam_code": exam_code,
        "confidence": "VERIFIED_HEADER",
    }


def extract_footer_exam_code(text: str) -> str:
    if not text:
        return ""
    m_ft = FOOTER_CODE_RX.search(text)
    if m_ft:
        return m_ft.group(3).upper()
    tail = text[-280:]
    m_c = EXAM_CODE_RX.search(tail)
    return m_c.group(1).upper() if m_c else ""


def format_official_citation(meta: dict[str, Any] | None, question_no: str = "") -> str:
    """Format official So GD&DT citation badge. Returns '' for ALL non-official or unverified sources!"""
    if not meta or not isinstance(meta, dict):
        return ""
    conf = str(meta.get("confidence") or "").upper()
    if conf not in ("VERIFIED_HEADER", "VERIFIED_FOOTER_LINK", "MANUAL"):
        return ""
    auth = str(meta.get("authority") or "").strip()
    if not auth:
        return ""
    details: list[str] = []
    if meta.get("school_year"):
        details.append(str(meta["school_year"]))
    if meta.get("exam_code"):
        details.append(f"Mã {meta['exam_code']}")
    qno = re.sub(r"[^\dA-Za-z]+", "", str(question_no or "").strip())
    if qno:
        details.append(f"Câu {qno}")
    return f"{auth} ({' · '.join(details)})" if details else auth


def analyze_markdown_sections(full_md: str) -> dict[str, Any]:
    """State-machine scan over a whole document: tracks official So GD headers, resets on unofficial headers, flags Listening."""
    lines = (full_md or "").splitlines()
    current_meta: dict[str, Any] | None = None
    in_listening = False
    q_meta_by_key: dict[tuple[int, str], dict[str, Any] | None] = {}
    q_listening_by_key: dict[tuple[int, str], bool] = {}
    found_official_metas: list[dict[str, Any]] = []
    footer_codes: set[str] = set()
    cur_page = 1

    q_head_rx = re.compile(r"^\s*(?:#{1,4}\s*)?(?:\*\*)?(?:Question|C[aâ]u)?\s*(\d{1,3})\s*[:\.\)\/\-–]", re.IGNORECASE)
    page_rx = re.compile(r"<!--\s*PAGE\s+(\d+)\s*-->")

    i = 0
    n = len(lines)
    while i < n:
        ln = lines[i]
        mp = page_rx.search(ln)
        if mp:
            cur_page = int(mp.group(1))
            i += 1
            continue

        fc = extract_footer_exam_code(ln)
        if fc:
            footer_codes.add(fc)

        if re.search(r"sở\s*(?:giáo\s*dục|gd)", ln, re.IGNORECASE):
            w_lines = [ln]
            for k_w in range(i + 1, min(n, i + 12)):
                nxt = lines[k_w]
                if page_rx.search(nxt) or q_head_rx.match(nxt) or SECTION_RESET_RX.search(nxt):
                    break
                w_lines.append(nxt)
            window = "\n".join(w_lines)
            parsed = parse_official_exam_header(window)
            if parsed:
                current_meta = parsed
                in_listening = False
                found_official_metas.append(parsed)
                i += 1
                continue
            elif UNOFFICIAL_DISQUALIFIER_RX.search(window):
                current_meta = None
                in_listening = False
                i += 1
                continue

        if SECTION_RESET_RX.search(ln) and not re.search(r"đề\s*(?:thi\s*)?chính\s*thức", ln, re.IGNORECASE):
            current_meta = None
            in_listening = False

        if LISTENING_START_RX.search(ln):
            in_listening = True
        elif NON_LISTENING_START_RX.search(ln):
            in_listening = False

        mq = q_head_rx.match(ln)
        if mq:
            qno = mq.group(1)
            q_meta_by_key[(cur_page, qno)] = dict(current_meta) if current_meta else None
            q_listening_by_key[(cur_page, qno)] = in_listening
        i += 1

    if not found_official_metas and full_md:
        top_parsed = parse_official_exam_header(full_md[:1200])
        if top_parsed:
            found_official_metas.append(top_parsed)
            for k in list(q_meta_by_key.keys()):
                if q_meta_by_key[k] is None:
                    q_meta_by_key[k] = dict(top_parsed)

    top_footer = extract_footer_exam_code(full_md)
    if top_footer:
        footer_codes.add(top_footer)

    return {
        "q_meta": q_meta_by_key,
        "q_listening": q_listening_by_key,
        "official_metas": found_official_metas,
        "footer_codes": sorted(footer_codes),
    }


def is_occluded_question(q) -> bool:
    blob = " ".join([
        str(getattr(q, "stem", "") or ""),
        " ".join(str(v) for v in (getattr(q, "options", {}) or {}).values()),
    ])
    return bool(OCCLUDED_MARKER_RX.search(blob))


def link_batch_citations_and_apply(file_records: list[dict[str, Any]]) -> dict[str, int]:
    """Pass 2 across a whole folder batch: links continuation pages via unambiguous exam_code & applies official-only citations."""
    code_to_metas: dict[str, list[dict[str, Any]]] = {}
    for rec in file_records:
        sec = rec.get("sections") or {}
        for meta in sec.get("official_metas") or []:
            code = str(meta.get("exam_code") or "").strip().upper()
            if not code:
                continue
            existing = code_to_metas.setdefault(code, [])
            sig = (meta.get("authority"), meta.get("school_year"), code)
            if not any((x.get("authority"), x.get("school_year"), x.get("exam_code")) == sig for x in existing):
                existing.append(meta)

    stats = {"official_cited": 0, "unofficial_blank": 0, "footer_linked": 0, "listening_flagged": 0, "occluded_flagged": 0}
    for rec in file_records:
        sec = rec.get("sections") or {}
        q_meta_map = sec.get("q_meta") or {}
        q_list_map = sec.get("q_listening") or {}
        official_list = sec.get("official_metas") or []
        f_codes = sec.get("footer_codes") or []

        linked_meta: dict[str, Any] | None = None
        if not official_list and len(f_codes) == 1:
            cands = code_to_metas.get(f_codes[0]) or []
            if len(cands) == 1:
                linked_meta = dict(cands[0])
                linked_meta["confidence"] = "VERIFIED_FOOTER_LINK"

        for q in rec.get("questions") or []:
            pno = int(getattr(q, "page", 1) or 1)
            qno = str(getattr(q, "question_no", "") or "").strip()
            if q_list_map.get((pno, qno)) or q_list_map.get((1, qno)):
                q.requires_audio = True
                stats["listening_flagged"] += 1
            if is_occluded_question(q):
                q.is_occluded = True
                stats["occluded_flagged"] += 1

            if getattr(q, "source_citation", "") and getattr(q, "source_confidence", "") in ("VERIFIED_HEADER", "VERIFIED_FOOTER_LINK", "MANUAL"):
                stats["official_cited"] += 1
                continue

            meta = q_meta_map.get((pno, qno))
            if meta is None and (pno, qno) not in q_meta_map:
                if linked_meta is not None:
                    meta = linked_meta
                elif len(official_list) == 1 and not any(v is None for v in q_meta_map.values()):
                    meta = official_list[0]
            elif meta is None and linked_meta is not None:
                meta = linked_meta

            cite = format_official_citation(meta, question_no=qno)
            if cite:
                q.source_citation = cite
                q.source_confidence = str(meta.get("confidence") or "VERIFIED_HEADER")
                stats["official_cited"] += 1
                if q.source_confidence == "VERIFIED_FOOTER_LINK":
                    stats["footer_linked"] += 1
            else:
                q.source_citation = ""
                q.source_confidence = ""
                stats["unofficial_blank"] += 1
    return stats


def split_markdown_by_exam_sections(full_md: str) -> list[dict[str, Any]]:
    """Split a multi-exam compilation (.docx/.pdf) at EVERY official So GD header or unofficial reset.
    Guarantees ZERO (page=1, qno='1') citation collisions & isolated trailing Answer Key matching!"""
    lines = (full_md or "").splitlines()
    if not lines:
        return []
    sections: list[dict[str, Any]] = []
    cur_lines: list[str] = []
    cur_meta: dict[str, Any] | None = None
    cur_page = 1
    page_rx = re.compile(r"<!--\s*PAGE\s+(\d+)\s*-->")
    q_rx = re.compile(r"^\s*(?:#{1,4}\s*)?(?:\*\*)?(?:Question|C[aâ]u)?\s*(\d{1,3})\s*[:\.\)\/\-–]", re.IGNORECASE)

    def _flush() -> None:
        nonlocal cur_lines
        txt = "\n".join(cur_lines).strip()
        if txt:
            sections.append({"meta": dict(cur_meta) if cur_meta else None, "start_page": cur_page, "markdown": txt})
        cur_lines = []

    i, n = 0, len(lines)
    while i < n:
        ln = lines[i]
        mp = page_rx.search(ln)
        if mp:
            cur_page = int(mp.group(1))
            cur_lines.append(ln); i += 1; continue

        is_so = bool(re.search(r"sở\s*(?:giáo\s*dục|gd)", ln, re.IGNORECASE))
        is_reset = bool(SECTION_RESET_RX.search(ln) and not re.search(r"đề\s*(?:thi\s*)?chính\s*thức", ln, re.IGNORECASE))
        if is_so:
            w_lines = lines[max(0, i - 2) : i] + [ln]
            for k_w in range(i + 1, min(n, i + 12)):
                nxt = lines[k_w]
                if page_rx.search(nxt) or q_rx.match(nxt) or SECTION_RESET_RX.search(nxt):
                    break
                w_lines.append(nxt)
            parsed = parse_official_exam_header("\n".join(w_lines))
            if parsed:
                if any(q_rx.match(x) for x in cur_lines):
                    _flush()
                cur_meta = parsed
            elif UNOFFICIAL_DISQUALIFIER_RX.search("\n".join(w_lines)):
                if any(q_rx.match(x) for x in cur_lines):
                    _flush()
                cur_meta = None
        elif is_reset and any(q_rx.match(x) for x in cur_lines):
            _flush()
            cur_meta = None

        cur_lines.append(ln)
        i += 1
    _flush()
    return sections
