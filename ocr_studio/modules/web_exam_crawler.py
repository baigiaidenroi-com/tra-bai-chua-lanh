#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Stage 0C (v3.52): Unified Web Exam Crawler (YourHomework.net + Thư Viện Nhà Trường & Web Tài Liệu) -> S16 benchmark_input/."""
from __future__ import annotations
from pathlib import Path
from typing import Any
import argparse
import datetime
import hashlib
import html as html_lib
import json
import re
import sys
import time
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

EDGE_WEB_PROFILE = BASE_DIR / ".edge_profiles" / "web_crawl"
WEB_CP_FILE = CHECKPOINT_DIR / "web_crawl_cp.json"
LOGIN_OK_FLAG = CHECKPOINT_DIR / "DRIVE_LOGIN_OK.flag"
UA_HEADER = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 Edg/126.0.0.0"

AD_DOMAIN_BLOCKLIST = (
    "googlesyndication.com", "doubleclick.net", "googleadservices.com", "adservice.google.",
    "pagead2.", "adnxs.com", "taboola.com", "mgid.com", "outbrain.com", "criteo.com",
    "pubmatic.com", "facebook.net", "connect.facebook.net", "analytics.tiktok.com",
)
FORBIDDEN_CLICK_WORDS = (
    "giao diện mới", "giao diện cũ", "tải xuống", "download", "quảng cáo", "chia sẻ",
    "share", "đăng ký", "nạp tiền", "mua ngay", "báo lỗi", "zalo", "facebook", "nâng cấp",
)
NON_ENGLISH_SIGNALS = (
    "tiếng pháp", "tieng phap", "tieng-phap", "français", "tiếng nga", "tieng nga", "tieng-nga",
    "tiếng trung", "tieng trung", "tieng-trung", "tiếng nhật", "tieng nhat", "tieng-nhat",
    "tiếng hàn", "tieng han", "tieng-han", "tiếng đức", "tieng duc", "tieng-duc",
)
RE_NON_LATIN = re.compile(r"[\u0400-\u04FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]")
RE_YHW_LINK = re.compile(r'<a[^>]+href=["\']([^"\']*(?:/quiz/test/|/quiz/series/|/quiz/exam/|/series/|/test/)[^"\']*)["\'][^>]*>(.*?)</a>', re.I | re.S)
RE_A_TAG = re.compile(r'<a[^>]+href=["\']([^"\']+)["\'][^>]*>(.*?)</a>', re.I | re.S)
RE_FILE_URL = re.compile(r'https?://[^\s"\'<>]+\.(?:pdf|docx)(?:\?[^\s"\'<>]*)?', re.I)

JS_EXTRACT_CLEAN_DOM = r"""() => {
  const stamped = [];
  const mark = (el, k, v) => { el.setAttribute(k, v); stamped.push([el, k]); };
  const isGreen = (rgb) => {
    const m = (rgb || '').match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
    return !!(m && +m[2] >= 100 && (+m[2] - +m[1]) >= 25 && (+m[2] - +m[3]) >= 18);
  };
  try {
    document.querySelectorAll('span, font, b, strong, em, i, label').forEach(el => {
      if (el.closest('u') || el.querySelector('u')) return;
      const t = (el.innerText || '').trim();
      if (!t || t.length > 22) return;
      const st = getComputedStyle(el);
      if ((st.textDecorationLine || '').includes('underline')) mark(el, 'data-s16-u', '1');
    });
    document.querySelectorAll('.correct,.is-correct,.answer-correct,.dap-an-dung,.text-success,.bg-success,[data-correct="true"],li,label,.option').forEach(el => {
      if (el.closest('nav,header,footer,button')) return;
      const t = (el.innerText || '').trim();
      if (!t || t.length > 240) return;
      const cls = String(el.className || '').toLowerCase();
      const st = getComputedStyle(el);
      if (/correct|dap-an-dung|text-success|bg-success/.test(cls) || isGreen(st.color) || isGreen(st.backgroundColor)) {
        if (!/wrong|incorrect|danger|error|red/.test(cls)) mark(el, 'data-s16-key', '1');
      }
    });
  } catch (e) {}
  const root = document.querySelector('main, article, .quiz-content, .exam-content, .test-content, #content') || document.body;
  const clone = root.cloneNode(true);
  clone.querySelectorAll('script,style,noscript,nav,header,footer,iframe,ins,.ads,.advertisement,.google-auto-placed').forEach(n => n.remove());
  clone.querySelectorAll('[data-s16-u="1"]').forEach(el => {
    const u = document.createElement('u'); u.textContent = el.textContent; el.replaceWith(u);
  });
  clone.querySelectorAll('[data-s16-key="1"]').forEach(el => {
    el.insertAdjacentText('beforeend', ' [ĐÁP ÁN ĐÚNG]');
  });
  const files = [];
  document.querySelectorAll('a[href], iframe[src], embed[src], object[data]').forEach(el => {
    const u = el.href || el.src || el.getAttribute('data') || '';
    if (/\.pdf|\.docx|_pdfjs|viewer\.html/i.test(u)) files.push(u);
  });
  stamped.forEach(([el, k]) => { try { el.removeAttribute(k); } catch (e) {} });
  return { title: (document.querySelector('h1')?.innerText || document.title || '').trim(), html: clone.innerHTML || '', files: Array.from(new Set(files)) };
}"""


def _http_get_text(url: str, timeout: int = 14) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": UA_HEADER, "Accept-Language": "vi-VN,vi;q=0.9,en;q=0.8"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="replace")


def is_english_exam(title: str, url: str = "") -> bool:
    comb = f"{title or ''} {url or ''}".lower()
    if RE_NON_LATIN.search(title or ""):
        return False
    return not any(sig in comb for sig in NON_ENGLISH_SIGNALS)


def unwrap_pdfjs_viewer_url(file_url: str) -> str:
    """Unwrap real .pdf URL from PDF.js viewer (e.g. viewer.html?file=%2Ftailieu%2F...pdf -> full absolute URL)."""
    try:
        p = urllib.parse.urlsplit(file_url)
        qs = urllib.parse.parse_qs(p.query)
        if "file" in qs and qs["file"][0]:
            inner = urllib.parse.unquote(qs["file"][0]).strip()
            return urllib.parse.urljoin(file_url, inner)
    except Exception:
        pass
    return file_url


def html_to_clean_exam_markdown(raw_html: str) -> str:
    """Convert cleaned DOM HTML into structured plain Markdown while preserving <u>...</u> underlines!"""
    if not raw_html:
        return ""
    s = re.sub(r"<br\s*/?>", "\n", raw_html, flags=re.I)
    s = re.sub(r"</(?:p|div|li|tr|h[1-6]|section|article)>", "\n", s, flags=re.I)
    s = re.sub(r"<td[^>]*>", " | ", s, flags=re.I)
    # Preserve ONLY <u>...</u> tags; strip everything else cleanly
    s = re.sub(r"<(?!/?u\b)[^>]+>", "", s, flags=re.I)
    s = html_lib.unescape(s)
    lines = [re.sub(r"[ \t]+", " ", ln).strip() for ln in s.splitlines()]
    lines = [ln for ln in lines if ln]
    return "\n".join(lines).strip()


def _load_web_cp(cp_path: Path = WEB_CP_FILE) -> dict[str, Any]:
    if cp_path.is_file():
        try:
            obj = json.loads(cp_path.read_text(encoding="utf-8"))
            if isinstance(obj, dict) and isinstance(obj.get("urls"), dict):
                return obj
        except Exception:
            pass
    return {"schema": "S16_WEB_CRAWL_CP_V1", "urls": {}}


def _save_web_cp(cp: dict[str, Any], cp_path: Path = WEB_CP_FILE) -> None:
    cp["updated_at"] = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    atomic_write_json(cp_path, cp)


def discover_yhw_links(hub_url: str, max_pages: int = 6) -> list[dict[str, str]]:
    """Discover YourHomework.net Series & Test links cleanly (0 extra pip dependencies)."""
    items: list[dict[str, str]] = []
    seen: set[str] = set()
    cur = (hub_url or "").strip()
    if not cur:
        return []
    # Direct single test or series URL
    if any(k in cur.lower() for k in ("/quiz/test/", "/test/")):
        return [{"url": cur, "title": "YourHomework Test", "kind": "test"}]
    for _ in range(max_pages):
        try:
            page_html = _http_get_text(cur, timeout=14)
        except Exception:
            break
        for m in RE_YHW_LINK.finditer(page_html):
            u = urllib.parse.urljoin(cur, html_lib.unescape(m.group(1)).strip()).split("#")[0]
            if u in seen:
                continue
            t = re.sub(r"<[^>]+>", " ", m.group(2))
            t = re.sub(r"\s+", " ", html_lib.unescape(t)).strip() or Path(urllib.parse.urlsplit(u).path).name
            if len(t) < 3:
                continue
            seen.add(u)
            kind = "series" if "/series/" in u.lower() else "test"
            items.append({"url": u, "title": t[:110], "kind": kind})
        m_next = re.search(r'<a[^>]+href=["\']([^"\']+)["\'][^>]*>\s*(?:&raquo;|»|›|Trang sau|Next)\s*</a>', page_html, re.I)
        if not m_next:
            break
        nxt = urllib.parse.urljoin(cur, html_lib.unescape(m_next.group(1)).strip())
        if nxt == cur:
            break
        cur = nxt
    return items


def discover_tvnt_links(cat_url: str, max_pages: int = 6, english_only: bool = True) -> list[dict[str, str]]:
    """Discover English exam links from Thư Viện Nhà Trường / Vietnamese exam catalog pages."""
    items: list[dict[str, str]] = []
    seen: set[str] = set()
    base_host = urllib.parse.urlsplit(cat_url).netloc.lower()
    skip_parts = ("/dang-nhap", "/login", "/register", "/lien-he", "javascript:", "mailto:", "facebook.com", "zalo.me")
    for pno in range(1, max(1, max_pages) + 1):
        cur = cat_url if pno == 1 else (f"{cat_url}{'&' if '?' in cat_url else '?'}page={pno}")
        try:
            page_html = _http_get_text(cur, timeout=14)
        except Exception:
            break
        added_this_page = 0
        for m in RE_A_TAG.finditer(page_html):
            href = html_lib.unescape(m.group(1)).strip()
            if not href or any(sp in href.lower() for sp in skip_parts):
                continue
            u = urllib.parse.urljoin(cur, href).split("#")[0]
            sp = urllib.parse.urlsplit(u)
            if sp.netloc.lower() != base_host or u == cat_url or u in seen:
                continue
            t = re.sub(r"\s+", " ", html_lib.unescape(re.sub(r"<[^>]+>", " ", m.group(2)))).strip()
            if len(t) < 12 or not any(k in (t + " " + u).lower() for k in ("đề", "de-", "test", "exam", "tiếng anh", "tieng-anh", "sach-")):
                continue
            if english_only and not is_english_exam(t, u):
                continue
            seen.add(u)
            items.append({"url": u, "title": t[:120], "kind": "web_exam"})
            added_this_page += 1
        if added_this_page == 0:
            break
    return items


def _wait_web_human_action(page, ckpt_dir: Path = CHECKPOINT_DIR) -> bool:
    u = (page.url or "").lower()
    needs = any(k in u for k in ("/dang-nhap", "/login", "/signin", "sorry/index"))
    if not needs:
        try:
            needs = page.locator("iframe[src*='recaptcha'], iframe[src*='turnstile'], #cf-challenge-running").count() > 0
        except Exception:
            needs = False
    if not needs:
        return True
    LOGIN_OK_FLAG.unlink(missing_ok=True)
    print(
        "\n🔐 [WEB CẦN ĐĂNG NHẬP / CAPTCHA 1 LẦN TRÊN EDGE] Thao tác trên cửa sổ Edge vừa mở,\n"
        "   rồi bấm nút vàng [✔ Đã Đăng Nhập / Xong CAPTCHA Trên Edge -> Chạy Tiếp] trên Web App!",
        flush=True,
    )
    deadline = time.monotonic() + 240.0
    while time.monotonic() < deadline:
        if stop_flag_path(ckpt_dir).is_file():
            return False
        if LOGIN_OK_FLAG.is_file():
            LOGIN_OK_FLAG.unlink(missing_ok=True)
            return True
        time.sleep(1.0)
    return False


def _install_adblock(ctx) -> None:
    def _route_handler(route):
        u = (route.request.url or "").lower()
        if any(ad in u for ad in AD_DOMAIN_BLOCKLIST):
            route.abort()
        else:
            route.continue_()
    try:
        ctx.route("**/*", _route_handler)
    except Exception:
        pass


def crawl_web_urls_to_input(
    urls: list[str],
    site_mode: str = "auto",
    dest_root: Path = INPUT_DIR,
    force_recrawl: bool = False,
    cp_path: Path = WEB_CP_FILE,
) -> dict[str, Any]:
    """Crawl YourHomework / TVNT / Generic exam URLs via Edge -> save clean .pdf/.docx/.md straight into benchmark_input/."""
    clean_urls = [u.strip() for u in (urls or []) if u and u.strip().startswith("http")]
    if not clean_urls:
        return {"status": "empty", "saved_count": 0, "skipped_cp": 0, "saved_files": [], "failed": []}
    try:
        from playwright.sync_api import sync_playwright
    except ImportError as exc:
        raise RuntimeError("Chưa cài 'playwright' trong .venv! Hãy chạy 6_NAP_DE_OCR_TS10.bat mục [4].") from exc

    cp = _load_web_cp(cp_path)
    saved: list[str] = []
    skipped_cp = 0
    failed: list[str] = []
    EDGE_WEB_PROFILE.mkdir(parents=True, exist_ok=True)

    # Expand any YourHomework Series URLs first
    expanded: list[str] = []
    for u in clean_urls:
        if "yourhomework.net" in u.lower() and "/series/" in u.lower():
            subs = [x["url"] for x in discover_yhw_links(u, max_pages=6) if x.get("kind") == "test"]
            expanded.extend(subs or [u])
        else:
            expanded.append(u)

    print(f"=== S16 WEB EXAM CRAWLER ({site_mode.upper()}) — {len(expanded)} ĐỀ ===", flush=True)
    with sync_playwright() as pw:
        ctx = pw.chromium.launch_persistent_context(
            str(EDGE_WEB_PROFILE), channel="msedge", headless=False,
            locale="vi-VN", viewport={"width": 1366, "height": 860}, args=["--start-maximized"],
        )
        _install_adblock(ctx)
        page = ctx.pages[0] if ctx.pages else ctx.new_page()
        try: page.bring_to_front()
        except Exception: pass
        try:
            for idx, u in enumerate(expanded, 1):
                if stop_flag_path(CHECKPOINT_DIR).is_file():
                    print("🛑 [PHANH MỀM] Dừng cào Web an toàn — tiến độ đã lưu!", flush=True)
                    break
                prev = cp["urls"].get(u)
                if (not force_recrawl) and prev and prev.get("path") and Path(prev["path"]).is_file():
                    skipped_cp += 1; saved.append(prev["path"])
                    print(f"  [CP SKIP {idx}/{len(expanded)}] Đã cào: {Path(prev['path']).name}", flush=True)
                    continue

                is_yhw = "yourhomework.net" in u.lower() or site_mode == "yhw"
                sub_dir = dest_root / ("web_yhw" if is_yhw else "web_tvnt")
                sub_dir.mkdir(parents=True, exist_ok=True)
                print(f"  [{idx}/{len(expanded)}] Đang mở: {u}", flush=True)
                try:
                    page.goto(u, wait_until="domcontentloaded", timeout=32000)
                    time.sleep(2.4)
                    if not _wait_web_human_action(page):
                        break
                    snap = page.evaluate(JS_EXTRACT_CLEAN_DOM) or {}
                    title = str(snap.get("title") or f"web_exam_{idx}").strip()
                    slug = safe_drive_slug(title, max_len=52)
                    uh = hashlib.md5(u.encode("utf-8")).hexdigest()[:8]

                    # 1. Check direct/PDF.js attached .pdf/.docx FIRST (fixes TVNT _pdfjs bug!)
                    attached_saved: Path | None = None
                    for raw_f in (snap.get("files") or []):
                        real_f = unwrap_pdfjs_viewer_url(raw_f)
                        if not re.search(r"\.(?:pdf|docx)(?:\?|$)", real_f, re.I):
                            continue
                        try:
                            resp = ctx.request.get(real_f, headers={"Referer": page.url}, timeout=24000)
                            if resp.status == 200:
                                raw_b = resp.body()
                                ext = detect_magic_ext(raw_b, orig_name=real_f)
                                if len(raw_b) >= 1200 and ext in (".pdf", ".docx"):
                                    out_f = sub_dir / f"{slug}_{uh}{ext}"
                                    out_f.write_bytes(raw_b)
                                    attached_saved = out_f
                                    break
                        except Exception:
                            continue

                    if attached_saved:
                        saved.append(str(attached_saved))
                        cp["urls"][u] = {"path": str(attached_saved), "title": title, "mode": "attachment"}
                        _save_web_cp(cp, cp_path)
                        print(f"    ✅ Tải thẳng file gốc đính kèm: {attached_saved.name}", flush=True)
                        continue

                    # 2. DOM Markdown extraction (preserving <u> & [ĐÁP ÁN ĐÚNG]) + YHW safe submit for Answer Key!
                    md_pre = html_to_clean_exam_markdown(snap.get("html") or "")
                    md_post = ""
                    if is_yhw:
                        try:
                            btns = page.locator("button, a.btn, input[type='submit']")
                            for bi in range(min(btns.count(), 25)):
                                bt = (btns.nth(bi).inner_text(timeout=400) or "").strip().lower()
                                if any(fw in bt for fw in FORBIDDEN_CLICK_WORDS): continue
                                if any(okw in bt for okw in ("nộp bài", "submit", "xem đáp án", "kết quả")):
                                    btns.nth(bi).click(timeout=2000)
                                    time.sleep(2.4)
                                    snap2 = page.evaluate(JS_EXTRACT_CLEAN_DOM) or {}
                                    md_post = html_to_clean_exam_markdown(snap2.get("html") or "")
                                    break
                        except Exception:
                            pass

                    final_md = f"# {title}\n<!-- SOURCE_URL: {u} -->\n\n{md_pre}"
                    if md_post and len(md_post) > 120 and md_post != md_pre:
                        final_md += f"\n\n--- ANSWER KEY / KẾT QUẢ ---\n{md_post}"
                    if len(md_pre) < 120:
                        failed.append(u)
                        print(f"    ⚠️ Nội dung quá ngắn ({len(md_pre)} ký tự) -> bỏ qua.", flush=True)
                        continue
                    out_md = sub_dir / f"{slug}_{uh}.md"
                    out_md.write_text(final_md + "\n", encoding="utf-8")
                    saved.append(str(out_md))
                    cp["urls"][u] = {"path": str(out_md), "title": title, "mode": "dom_markdown"}
                    _save_web_cp(cp, cp_path)
                    print(f"    ✅ Đã lưu đề sạch ({len(final_md)} ký tự): {out_md.name}", flush=True)
                except Exception as exc:
                    failed.append(u)
                    print(f"    ⚠️ Lỗi cào {u}: {str(exc)[:110]}", flush=True)
        finally:
            ctx.close()

    print(f"\n=== HOÀN TẤT CÀO WEB: {len(saved)} đề (CP skip: {skipped_cp} | lỗi: {len(failed)}) ===", flush=True)
    return {"status": "ok", "saved_count": len(saved), "skipped_cp": skipped_cp, "saved_files": saved, "failed": failed}


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="S16 Unified Web Exam Crawler CLI (v3.52)")
    ap.add_argument("--mode", choices=("yhw", "tvnt", "auto"), default="auto")
    ap.add_argument("--urls-json", required=True, help="JSON array of URLs to crawl")
    ap.add_argument("--force", action="store_true")
    a = ap.parse_args()
    u_list = json.loads(a.urls_json)
    res = crawl_web_urls_to_input(u_list, site_mode=a.mode, force_recrawl=a.force)
    print(json.dumps({"saved_count": res["saved_count"], "failed_count": len(res["failed"])}, ensure_ascii=False))
