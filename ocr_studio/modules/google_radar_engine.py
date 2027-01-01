#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Stage 0D (v3.52): Google Radar Engine — 10-Page Serper Harvester, 5-Tier HTTP Auditor & Direct S16 Bridge (Pure Stdlib)."""
from __future__ import annotations
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Any
import argparse
import datetime
import hashlib
import json
import re
import sqlite3
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

for _sp in (str(Path(__file__).resolve().parents[1]), str(Path(__file__).resolve().parents[2])):
    if _sp not in sys.path:
        sys.path.insert(0, _sp)

try:
    from config import BASE_DIR, CHECKPOINT_DIR, INPUT_DIR
    from modules.checkpoint_verifier import atomic_write_json
    from modules.drive_pdf_builder import detect_magic_ext, safe_drive_slug
    from modules.graceful_stop import stop_flag_path
except ImportError:
    from ocr_studio.config import BASE_DIR, CHECKPOINT_DIR, INPUT_DIR
    from ocr_studio.modules.checkpoint_verifier import atomic_write_json
    from ocr_studio.modules.drive_pdf_builder import detect_magic_ext, safe_drive_slug
    from ocr_studio.modules.graceful_stop import stop_flag_path

RADAR_DIR = BASE_DIR / "radar_vault"
RADAR_DB = RADAR_DIR / "radar.db"
RADAR_CFG = RADAR_DIR / "radar_config.json"
_DB_LOCK = threading.RLock()
UA_STR = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 Edg/126.0.0.0"

DEFAULT_KEYWORDS = [
    '"drive.google.com" tiếng anh vào 10 (tphcm OR hcm) (2025 OR 2026 OR 2027)',
    '"Look at the entry of the word" (tphcm OR hcm OR "vào 10" OR "lớp 9")',
    '"Look at the entry of the word" (filetype:pdf OR filetype:docx)',
    'site:edu.vn đề thi thử tiếng anh vào 10 tphcm (2025 OR 2026 OR 2027)',
    'tiếng anh vào 10 tphcm đề thi thử (2025 OR 2026 OR 2027) (filetype:pdf OR filetype:docx)',
    '("Bình Thạnh" OR "Quận 1" OR "Quận 3" OR "Tân Bình" OR "Thủ Đức" OR "Gò Vấp") đề thi thử tiếng anh vào 10 (2025 OR 2026 OR 2027)',
    '("Quận 5" OR "Quận 7" OR "Quận 10" OR "Phú Nhuận" OR "Tân Phú") đề thi thử tiếng anh vào 10 (2025 OR 2026 OR 2027)',
]

HARD_PAYWALL_DOMAINS = {
    "scribd.com", "studocu.com", "123docz.net", "123doc.net", "tailieu.vn", "coursehero.com",
    "violet.vn", "kenhgiaovien.com", "tailieugiangday.vn", "tailieuchuan.vn", "giaoanxanh.com",
    "tailieugiaovien.com.vn", "daykemquynhon.com", "xemtailieu.net",
}
DOC_VIEWER_DOMAINS = {"pdfcoffee.com", "dokumen.pub", "slideshare.net", "issuu.com", "anyflip.com", "fliphtml5.com", "azota.vn"}
DEMO_KEYWORDS = ("zalo", "xem thử", "bản demo", "đặt mua", "mua ngay", "tài liệu có phí", "nạp xu", "thanh toán", "giá bán")
TRACKING_PARAMS = {"fbclid", "gclid", "yclid", "srsltid", "ref", "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "si", "ved", "usg"}
RE_DIRECT_EXT = re.compile(r"\.(?:pdf|docx?|zip|rar)(?:\?|$)", re.I)
RE_HIDDEN_LINKS = re.compile(
    r'https?://(?:drive\.google\.com/(?:file/d/[A-Za-z0-9_-]+|drive/folders/[A-Za-z0-9_-]+|open\?id=[A-Za-z0-9_-]+|uc\?[^\s"\'<>]+)'
    r'|docs\.google\.com/(?:document|spreadsheets|presentation|file)/d/[A-Za-z0-9_-]+'
    r'|[^\s"\'<>]+\.(?:pdf|docx)(?:\?[^\s"\'<>]*)?)',
    re.I,
)


def normalize_radar_url(url: str) -> str:
    u = (url or "").strip()
    if not u.startswith(("http://", "https://")):
        return ""
    p = urllib.parse.urlsplit(u)
    qs = [(k, v) for k, v in urllib.parse.parse_qsl(p.query) if k.lower() not in TRACKING_PARAMS]
    return urllib.parse.urlunsplit((p.scheme, p.netloc.lower(), p.path, urllib.parse.urlencode(qs), ""))


def base_domain(url: str) -> str:
    host = urllib.parse.urlsplit(url).netloc.lower().split(":")[0]
    return host[4:] if host.startswith("www.") else host


def _conn(db_path: Path = RADAR_DB) -> sqlite3.Connection:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(str(db_path), timeout=20.0)
    con.row_factory = sqlite3.Row
    return con


def init_radar_db(db_path: Path = RADAR_DB) -> None:
    with _DB_LOCK, _conn(db_path) as con:
        con.execute("""
            CREATE TABLE IF NOT EXISTS radar_links (
                norm_url TEXT PRIMARY KEY,
                raw_url TEXT,
                final_url TEXT,
                domain TEXT,
                title TEXT,
                snippet TEXT,
                query TEXT,
                tier TEXT DEFAULT 'PENDING',
                can_download TEXT DEFAULT '',
                http_status TEXT DEFAULT '',
                demo_warning TEXT DEFAULT '',
                hidden_files_json TEXT DEFAULT '[]',
                found_at TEXT,
                audited_at TEXT DEFAULT ''
            )
        """)
        con.execute("CREATE TABLE IF NOT EXISTS radar_queries (query TEXT PRIMARY KEY, pages INT, links_added INT, done_at TEXT)")


def load_radar_config(cfg_path: Path = RADAR_CFG) -> dict[str, Any]:
    if cfg_path.is_file():
        try:
            obj = json.loads(cfg_path.read_text(encoding="utf-8"))
            if isinstance(obj, dict):
                obj.setdefault("serper_keys", [])
                obj.setdefault("keywords", list(DEFAULT_KEYWORDS))
                obj.setdefault("max_pages", 10)
                return obj
        except Exception:
            pass
    return {"serper_keys": [], "keywords": list(DEFAULT_KEYWORDS), "max_pages": 10}


def save_radar_config(serper_keys: list[str] | None = None, keywords: list[str] | None = None, max_pages: int | None = None, cfg_path: Path = RADAR_CFG) -> dict[str, Any]:
    cfg = load_radar_config(cfg_path)
    if serper_keys is not None:
        clean_k = [k.strip() for k in serper_keys if k and k.strip() and "..." not in k]
        if clean_k or len(serper_keys) == 0:
            cfg["serper_keys"] = list(dict.fromkeys(clean_k))
    if keywords is not None:
        cfg["keywords"] = [k.strip() for k in keywords if k and k.strip() and not k.strip().startswith("#")]
    if max_pages is not None:
        cfg["max_pages"] = max(1, min(10, int(max_pages)))
    atomic_write_json(cfg_path, cfg)
    return cfg


def get_public_radar_config(cfg_path: Path = RADAR_CFG) -> dict[str, Any]:
    cfg = load_radar_config(cfg_path)
    masked = [f"{k[:4]}...{k[-4:]}" if len(k) >= 10 else "***" for k in (cfg.get("serper_keys") or [])]
    return {"serper_count": len(masked), "serper_masked": masked, "keywords": cfg.get("keywords") or [], "max_pages": int(cfg.get("max_pages") or 10)}


def upsert_radar_links(rows: list[dict[str, Any]], db_path: Path = RADAR_DB) -> tuple[int, int]:
    init_radar_db(db_path)
    now = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    ins = dup = 0
    with _DB_LOCK, _conn(db_path) as con:
        for r in rows:
            nu = normalize_radar_url(r.get("url") or "")
            if not nu:
                continue
            cur = con.execute("SELECT 1 FROM radar_links WHERE norm_url=?", (nu,)).fetchone()
            if cur:
                dup += 1; continue
            con.execute(
                "INSERT INTO radar_links (norm_url,raw_url,final_url,domain,title,snippet,query,found_at) VALUES (?,?,?,?,?,?,?,?)",
                (nu, r.get("url", nu), nu, base_domain(nu), str(r.get("title") or "")[:180], str(r.get("snippet") or "")[:300], str(r.get("query") or "")[:180], now),
            )
            ins += 1
    return ins, dup


def audit_one_radar_link(item: dict[str, Any], timeout: int = 8) -> dict[str, Any]:
    """Pure-stdlib 5-Tier HTTP Auditor detecting Direct PDF/DOCX, Public Drive, Hidden Links, Paywalls & Demo Traps."""
    nu = item["norm_url"]
    dom = item.get("domain") or base_domain(nu)
    blob = f"{item.get('title', '')} {item.get('snippet', '')}".lower()
    demo_hits = [kw for kw in DEMO_KEYWORDS if kw in blob]
    demo_flag = ", ".join(demo_hits[:3])
    out = {"norm_url": nu, "final_url": nu, "domain": dom, "tier": "", "can_download": "", "http_status": "", "demo_warning": demo_flag, "hidden_files": []}

    if dom in HARD_PAYWALL_DOMAINS:
        out.update({"tier": "TIER_3_PAYWALL_KHOA_SERVER", "can_download": "KHÔNG (Khóa Server)", "http_status": "KNOWN"}); return out
    if dom in DOC_VIEWER_DOMAINS:
        out.update({"tier": "TIER_2B_DOC_VIEWER_BAN_MO", "can_download": "BÁN MỞ (Flipbook/Viewer)", "http_status": "KNOWN"}); return out
    if "facebook.com" in dom or "fb.com" in dom:
        out.update({"tier": "TIER_4_MANG_XA_HOI_FB", "can_download": "THỦ CÔNG (Mở xem link Drive)", "http_status": "FB"}); return out
    if "zalo.me" in dom or "shopee." in dom:
        out.update({"tier": "TIER_4_BAY_DEMO_ZALO", "can_download": "BÁN HÀNG (Zalo/Shop)", "http_status": "SHOP"}); return out

    try:
        req = urllib.request.Request(nu, headers={"User-Agent": UA_STR, "Accept-Language": "vi-VN,vi;q=0.9,en;q=0.8"})
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            code = int(getattr(resp, "status", 200) or 200)
            final_u = resp.geturl() or nu
            ctype = (resp.headers.get("Content-Type") or "").split(";")[0].strip().lower()
            raw_b = resp.read(140_000)
    except urllib.error.HTTPError as he:
        code = int(he.code or 500)
        tier = "TIER_5_CHAN_BOT_CLOUDFLARE" if code in (401, 403, 429, 503) else "TIER_5_LINK_CHET"
        out.update({"tier": tier, "http_status": str(code), "can_download": f"HTTP {code}"}); return out
    except Exception as exc:
        out.update({"tier": "TIER_5_LINK_CHET", "http_status": "ERR", "can_download": str(exc)[:60]}); return out

    fdom = base_domain(final_u)
    out.update({"final_url": final_u, "domain": fdom, "http_status": str(code)})
    if any(k in ctype for k in ("pdf", "msword", "officedocument", "zip")) or RE_DIRECT_EXT.search(final_u):
        out["tier"] = "TIER_4_NGHI_NGO_DEMO" if demo_flag else "TIER_1_FILE_TAI_THANG"
        out["can_download"] = "CÓ NGAY (File tải thẳng)" if not demo_flag else "KIỂM TRA (Nghi Demo)"
        out["hidden_files"] = [final_u]
        return out

    html_txt = raw_b.decode("utf-8", errors="ignore")
    low_h = html_txt.lower()
    if "drive.google.com" in final_u or "docs.google.com" in final_u:
        if any(k in low_h for k in ("access denied", "request access", "quyền truy cập", "servicelogin")):
            out.update({"tier": "TIER_5_DRIVE_KHOA_QUYEN", "can_download": "KHÓA QUYỀN (Cần xin quyền / đăng nhập Edge)"})
        else:
            out.update({"tier": "TIER_1_DRIVE_CONG_KHAI", "can_download": "CÓ NGAY (Google Drive — bấm Thu Drive 1-Click!)", "hidden_files": [final_u]})
        return out

    hidden = list(dict.fromkeys(m.group(0) for m in RE_HIDDEN_LINKS.finditer(html_txt)))[:15]
    if hidden:
        out.update({"tier": "TIER_2_WEB_CO_FILE_AN", "can_download": f"CÓ {len(hidden)} LINK ẨN (Drive/PDF/DOCX)", "hidden_files": hidden})
    else:
        out.update({"tier": "TIER_2B_WEB_DOC_ONLINE", "can_download": "ĐỌC ONLINE (Có thể cào DOM)"})
    return out


def run_radar_harvest_serper(max_pages: int = 10, db_path: Path = RADAR_DB, cfg_path: Path = RADAR_CFG) -> dict[str, Any]:
    """Query Google Serper up to 10 pages per keyword with automatic multi-key rotation & SQLite checkpoint."""
    init_radar_db(db_path)
    cfg = load_radar_config(cfg_path)
    keys = [k.strip() for k in (cfg.get("serper_keys") or []) if k.strip()]
    kws = cfg.get("keywords") or list(DEFAULT_KEYWORDS)
    if not keys:
        raise RuntimeError("Chưa nhập Serper API Key! Dán key miễn phí (serper.dev, 2500 lượt) hoặc dùng ô 'Nhập Link Tay (0đ)'.")

    with _DB_LOCK, _conn(db_path) as con:
        done_q = {r["query"] for r in con.execute("SELECT query FROM radar_queries").fetchall()}
    pending = [k for k in kws if k not in done_q]
    if not pending:
        print("[RADAR] Tất cả từ khóa đã quét xong. Bấm 'Reset Checkpoint' nếu muốn quét lại.", flush=True)
        return {"status": "done", "added": 0, "queries_done": len(done_q)}

    k_idx = 0
    tot_added = 0
    for q_i, q in enumerate(pending, 1):
        if stop_flag_path(CHECKPOINT_DIR).is_file():
            print("🛑 [PHANH MỀM] Dừng quét Google Radar an toàn!", flush=True); break
        print(f"[RADAR {q_i}/{len(pending)}] Quét tối đa {max_pages} trang: {q}", flush=True)
        q_added = 0
        pages_ok = 0
        for pg in range(1, max(1, min(10, max_pages)) + 1):
            if stop_flag_path(CHECKPOINT_DIR).is_file(): break
            data = None
            while k_idx < len(keys):
                req = urllib.request.Request(
                    "https://google.serper.dev/search",
                    data=json.dumps({"q": q, "gl": "vn", "hl": "vi", "num": 10, "page": pg}).encode("utf-8"),
                    headers={"X-API-KEY": keys[k_idx], "Content-Type": "application/json"},
                    method="POST",
                )
                try:
                    with urllib.request.urlopen(req, timeout=15) as resp:
                        data = json.loads(resp.read().decode("utf-8", errors="replace")); break
                except urllib.error.HTTPError as he:
                    if he.code in (401, 403, 429):
                        print(f"  ⚠️ Serper Key #{k_idx + 1} lỗi {he.code} -> xoay key kế!", flush=True)
                        k_idx += 1; continue
                    break
                except Exception:
                    break
            if k_idx >= len(keys) or not data:
                break
            organic = data.get("organic") or []
            if not organic:
                break
            pages_ok = pg
            batch = [{"url": it.get("link", ""), "title": it.get("title", ""), "snippet": it.get("snippet", ""), "query": q} for it in organic]
            ins, dup = upsert_radar_links(batch, db_path)
            q_added += ins; tot_added += ins
            print(f"  -> Trang {pg}/{max_pages}: +{ins} link mới ({dup} trùng)", flush=True)
            time.sleep(0.3)
        with _DB_LOCK, _conn(db_path) as con:
            con.execute("INSERT OR REPLACE INTO radar_queries VALUES (?,?,?,?)", (q, pages_ok, q_added, datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")))
    print(f"=== HOÀN TẤT QUÉT GOOGLE RADAR: +{tot_added} link mới ===", flush=True)
    return {"status": "ok", "added": tot_added}


def run_radar_audit_all(max_workers: int = 8, reaudit_errors: bool = False, db_path: Path = RADAR_DB) -> dict[str, Any]:
    """Audit all pending links across 8 parallel HTTP threads & classify into 5 Tiers."""
    init_radar_db(db_path)
    with _DB_LOCK, _conn(db_path) as con:
        w = "WHERE tier='PENDING' OR tier LIKE 'TIER_5%'" if reaudit_errors else "WHERE tier='PENDING'"
        rows = [dict(r) for r in con.execute(f"SELECT norm_url,domain,title,snippet FROM radar_links {w} LIMIT 500").fetchall()]
    if not rows:
        print("[RADAR AUDIT] Không có link nào chờ kiểm định.", flush=True)
        return {"audited": 0}
    print(f"[RADAR AUDIT] Kiểm định song song ×{max_workers} cho {len(rows)} link...", flush=True)
    done = 0
    now = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with ThreadPoolExecutor(max_workers=max(1, min(12, max_workers))) as ex:
        futs = [ex.submit(audit_one_radar_link, r) for r in rows]
        for fut in as_completed(futs):
            if stop_flag_path(CHECKPOINT_DIR).is_file(): break
            res = fut.result()
            with _DB_LOCK, _conn(db_path) as con:
                con.execute(
                    "UPDATE radar_links SET final_url=?,domain=?,tier=?,can_download=?,http_status=?,demo_warning=?,hidden_files_json=?,audited_at=? WHERE norm_url=?",
                    (res["final_url"], res["domain"], res["tier"], res["can_download"], res["http_status"], res["demo_warning"], json.dumps(res["hidden_files"], ensure_ascii=False), now, res["norm_url"]),
                )
            done += 1
            if done % 15 == 0 or done == len(rows):
                print(f"  -> Đã kiểm định {done}/{len(rows)} link...", flush=True)
    print(f"=== HOÀN TẤT KIỂM ĐỊNH RADAR: {done} link ===", flush=True)
    return {"audited": done}


def list_radar_links(tier_filter: str = "ALL", search: str = "", limit: int = 200, db_path: Path = RADAR_DB) -> dict[str, Any]:
    init_radar_db(db_path)
    with _DB_LOCK, _conn(db_path) as con:
        counts = {r["tier"]: r["c"] for r in con.execute("SELECT tier, COUNT(*) c FROM radar_links GROUP BY tier").fetchall()}
        clauses, args = [], []
        if tier_filter and tier_filter != "ALL":
            clauses.append("tier LIKE ?"); args.append(f"{tier_filter}%")
        if search:
            clauses.append("(lower(title) LIKE ? OR lower(norm_url) LIKE ?)"); args.extend([f"%{search.lower()}%"] * 2)
        w = ("WHERE " + " AND ".join(clauses)) if clauses else ""
        items = [dict(r) for r in con.execute(f"SELECT * FROM radar_links {w} ORDER BY tier ASC, found_at DESC LIMIT ?", args + [limit]).fetchall()]
    for it in items:
        try: it["hidden_files"] = json.loads(it.pop("hidden_files_json", "[]") or "[]")
        except Exception: it["hidden_files"] = []
    return {"counts": counts, "total": sum(counts.values()), "items": items}


def download_direct_file_to_input(url: str, dest_root: Path = INPUT_DIR) -> Path:
    """Download a verified TIER_1 direct .pdf/.docx/.zip URL straight into benchmark_input/radar_direct/."""
    req = urllib.request.Request(url, headers={"User-Agent": UA_STR})
    with urllib.request.urlopen(req, timeout=25) as resp:
        raw = resp.read()
    ext = detect_magic_ext(raw, orig_name=url)
    if not ext or len(raw) < 900:
        raise RuntimeError("Link không trả về tệp PDF/DOCX/ZIP hợp lệ (có thể bị chặn tải hoặc trả HTML).")
    sub = dest_root / "radar_direct"
    sub.mkdir(parents=True, exist_ok=True)
    stem = safe_drive_slug(Path(urllib.parse.urlsplit(url).path).stem or "radar_file", max_len=46)
    h = hashlib.md5(url.encode("utf-8")).hexdigest()[:8]
    out_p = sub / f"{stem}_{h}{ext}"
    out_p.write_bytes(raw)
    return out_p


def reset_radar_queries(db_path: Path = RADAR_DB) -> int:
    init_radar_db(db_path)
    with _DB_LOCK, _conn(db_path) as con:
        cnt = con.execute("SELECT COUNT(*) FROM radar_queries").fetchone()[0]
        con.execute("DELETE FROM radar_queries")
    return int(cnt or 0)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="S16 Google Radar CLI (v3.55)")
    ap.add_argument("--action", choices=("harvest", "audit", "full"), default="full")
    ap.add_argument("--max-pages", type=int, default=10)
    ap.add_argument("--reaudit", action="store_true", help="Kiem dinh lai cac link TIER_5 loi")
    a = ap.parse_args()
    if a.action in ("harvest", "full"):
        run_radar_harvest_serper(max_pages=a.max_pages)
    if a.action in ("audit", "full"):
        run_radar_audit_all(reaudit_errors=bool(a.reaudit))
