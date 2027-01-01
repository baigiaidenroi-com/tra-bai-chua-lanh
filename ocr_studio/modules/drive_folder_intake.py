#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Stage 0B (v3.51): 1-Click Recursive BFS Google Drive Folder Intake -> benchmark_input/ -> S16 5x OCR."""
from __future__ import annotations
from collections import deque
from pathlib import Path
from typing import Any
import argparse
import base64
import datetime
import hashlib
import json
import re
import sys
import time
import urllib.parse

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
    from modules.drive_pdf_builder import (
        build_pdf_from_jpegs,
        classify_drive_row_entry,
        normalize_drive_url,
        safe_drive_slug,
        try_auth_direct_download,
    )
    from modules.graceful_stop import stop_flag_path
except ImportError:
    from ocr_studio.config import BASE_DIR, CHECKPOINT_DIR, INPUT_DIR
    from ocr_studio.modules.checkpoint_verifier import atomic_write_json
    from ocr_studio.modules.drive_pdf_builder import (
        build_pdf_from_jpegs,
        classify_drive_row_entry,
        normalize_drive_url,
        safe_drive_slug,
        try_auth_direct_download,
    )
    from ocr_studio.modules.graceful_stop import stop_flag_path

EDGE_PROFILE_DIR = BASE_DIR / ".edge_profiles" / "drive"
CP_FILE = CHECKPOINT_DIR / "drive_intake_cp.json"
LOGIN_OK_FLAG = CHECKPOINT_DIR / "DRIVE_LOGIN_OK.flag"


def _load_cp(cp_path: Path = CP_FILE) -> dict[str, Any]:
    if cp_path.is_file():
        try:
            obj = json.loads(cp_path.read_text(encoding="utf-8"))
            if isinstance(obj, dict) and isinstance(obj.get("files"), dict):
                return obj
        except Exception:
            pass
    return {"schema": "S16_DRIVE_INTAKE_CP_V1", "files": {}}


def _save_cp(cp: dict[str, Any], cp_path: Path = CP_FILE) -> None:
    cp["updated_at"] = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    atomic_write_json(cp_path, cp)


def _is_stopping(ckpt_dir: Path = CHECKPOINT_DIR) -> bool:
    return stop_flag_path(ckpt_dir).is_file()


def _wait_if_google_login_required(page, ckpt_dir: Path = CHECKPOINT_DIR) -> bool:
    cur_u = (page.url or "").lower()
    if "accounts.google.com" not in cur_u and "servicelogin" not in cur_u:
        return True
    LOGIN_OK_FLAG.unlink(missing_ok=True)
    print(
        "\n🔐 [CẦN ĐĂNG NHẬP GOOGLE 1 LẦN TRÊN EDGE] Hãy đăng nhập Gmail có quyền xem Drive trên cửa sổ Edge vừa mở,\n"
        "   sau đó bấm nút vàng [✔ Đã Đăng Nhập Google Trên Edge -> Chạy Tiếp] trên Web App (127.0.0.1:8765)!",
        flush=True,
    )
    deadline = time.monotonic() + 300.0
    while time.monotonic() < deadline:
        if _is_stopping(ckpt_dir):
            return False
        if LOGIN_OK_FLAG.is_file():
            LOGIN_OK_FLAG.unlink(missing_ok=True)
            print("  ✅ Đã nhận xác nhận đăng nhập Edge -> tiếp tục quét Drive!", flush=True)
            return True
        if "drive.google.com/drive" in (page.url or "").lower():
            return True
        time.sleep(1.0)
    return False


def _discover_folder_entries_virtual(page, folder_url: str, ckpt_dir: Path = CHECKPOINT_DIR) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Scroll Google Drive's REAL inner virtual list container & collect ALL files + subfolders cleanly."""
    fid_m = re.search(r"/folders/([A-Za-z0-9_-]+)", folder_url)
    folder_id = fid_m.group(1) if fid_m else ""
    page.goto(folder_url, wait_until="domcontentloaded", timeout=35000)
    time.sleep(3.0)
    if not _wait_if_google_login_required(page, ckpt_dir):
        return [], []
    if "drive.google.com" not in (page.url or "").lower():
        page.goto(folder_url, wait_until="domcontentloaded", timeout=35000)
        time.sleep(2.8)

    collected: dict[str, dict[str, Any]] = {}
    stagnant = 0
    for _step in range(36):
        if _is_stopping(ckpt_dir):
            break
        rows = page.evaluate("""(folderId) => {
            const out = [];
            document.querySelectorAll('[data-id]').forEach(el => {
                const id = (el.getAttribute('data-id') || '').trim();
                if (!id || id.length < 18 || id === folderId) return;
                const ariaParts = [el.getAttribute('aria-label') || '', el.getAttribute('data-tooltip') || ''];
                el.querySelectorAll('[aria-label], [data-tooltip]').forEach(ch => {
                    const a = ch.getAttribute('aria-label') || '', t = ch.getAttribute('data-tooltip') || '';
                    if (a) ariaParts.push(a); if (t) ariaParts.push(t);
                });
                const lines = (el.innerText || '').split('\\n').map(x => x.trim()).filter(Boolean);
                const name = lines[0] || ariaParts.find(Boolean) || '';
                if (!name || name.length < 2) return;
                const sizeCell = lines.find(x => /^(—|-|–|\\d+[\\.,]?\\d*\\s*(KB|MB|GB|B))$/i.test(x)) || '';
                const svgHtml = Array.from(el.querySelectorAll('svg path')).map(p => p.getAttribute('d') || '').join(' ');
                const hasFolderSvg = svgHtml.includes('M10 4H4') || svgHtml.includes('M20 6h-8l-2-2H4');
                const explicitFolder = (el.getAttribute('data-target') === 'folder') || (el.getAttribute('data-type') === 'folder');
                out.push({ id, name: name.slice(0, 110), aria: ariaParts.join(' | ').slice(0, 260), size_txt: sizeCell, has_folder_svg: hasFolderSvg, explicit_folder: explicitFolder });
            });
            return out;
        }""", folder_id)
        before_cnt = len(collected)
        for r in (rows or []):
            rid = str(r.get("id") or "").strip()
            if rid and rid not in collected:
                r["is_folder"] = classify_drive_row_entry(r)
                collected[rid] = r

        moved = page.evaluate("""() => {
            const rows = Array.from(document.querySelectorAll('[data-id]'));
            let sc = null;
            for (const row of rows) {
                let el = row.parentElement;
                while (el && el !== document.body) {
                    const st = getComputedStyle(el);
                    if ((st.overflowY === 'auto' || st.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 50) { sc = el; break; }
                    el = el.parentElement;
                }
                if (sc) break;
            }
            sc = sc || document.querySelector('[role="main"]') || document.scrollingElement;
            const before = sc.scrollTop;
            sc.scrollTop += Math.max(520, Math.round((sc.clientHeight || 700) * 0.8));
            return Math.abs(sc.scrollTop - before);
        }""")
        time.sleep(0.7)
        if moved < 5 and len(collected) == before_cnt:
            stagnant += 1
            if stagnant >= 3: break
        else:
            stagnant = 0

    return [x for x in collected.values() if not x.get("is_folder")], [x for x in collected.values() if x.get("is_folder")]


def _capture_view_only_to_pdf(page, file_url: str, out_pdf: Path, max_pages: int = 80, ckpt_dir: Path = CHECKPOINT_DIR) -> tuple[Path | None, str]:
    """Tier 2: Capture view-only PDF/Doc pages with page-key & MD5 dedup + redirect subfolder self-correction."""
    page.goto(file_url, wait_until="domcontentloaded", timeout=35000)
    time.sleep(3.2)
    m_red = re.search(r"/folders/([A-Za-z0-9_-]+)", page.url or "")
    if m_red:
        return None, m_red.group(1)

    captured: dict[int, dict[str, Any]] = {}
    seen_md5: set[str] = set()
    stagnant = 0
    for _ in range(max_pages * 2):
        if _is_stopping(ckpt_dir):
            break
        items = page.evaluate("""() => {
            const out = [];
            document.querySelectorAll('img[src^="blob:"]').forEach((im, idx) => {
                if (!im.complete || im.naturalWidth < 420 || im.naturalHeight < 420) return;
                try {
                    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
                    c.getContext('2d').drawImage(im, 0, 0);
                    out.push({w: im.naturalWidth, h: im.naturalHeight, alt: im.alt || '', idx, b64: c.toDataURL('image/jpeg', 0.90).split(',')[1]});
                } catch (e) {}
            });
            if (!out.length) {
                document.querySelectorAll('canvas').forEach((cv, idx) => {
                    if (cv.width < 420 || cv.height < 420) return;
                    try { out.push({w: cv.width, h: cv.height, alt: 'Page ' + (idx + 1), idx, b64: cv.toDataURL('image/jpeg', 0.90).split(',')[1]}); } catch (e) {}
                });
            }
            return out;
        }""")
        for info in (items or []):
            jpg_b = base64.b64decode(info["b64"])
            md5 = hashlib.md5(jpg_b).hexdigest()
            m_pg = re.search(r"(?:trang|page)\s*(\d+)", info.get("alt") or "", re.I) or re.search(r"(\d+)", info.get("alt") or "")
            key = int(m_pg.group(1)) if m_pg else (len(captured) + 1)
            if md5 in seen_md5 and key not in captured: continue
            prev = captured.get(key)
            if prev and prev["w"] >= info["w"]: continue
            seen_md5.add(md5)
            captured[key] = {"w": info["w"], "h": info["h"], "jpg": jpg_b}

        if len(captured) >= max_pages: break
        moved = page.evaluate("""() => {
            const imgs = Array.from(document.querySelectorAll('img[src^="blob:"], canvas'));
            let sc = null;
            for (const im of imgs) {
                let el = im.parentElement;
                while (el && el !== document.body) {
                    const s = getComputedStyle(el);
                    if ((s.overflowY === 'auto' || s.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 100) { sc = el; break; }
                    el = el.parentElement;
                }
                if (sc) break;
            }
            sc = sc || document.scrollingElement;
            const before = sc.scrollTop;
            sc.scrollTop += Math.max(480, Math.round((sc.clientHeight || 700) * 0.75));
            return Math.abs(sc.scrollTop - before);
        }""")
        time.sleep(0.9)
        if moved < 5:
            stagnant += 1
            if stagnant >= 3: break
        else:
            stagnant = 0

    if not captured: return None, ""
    return build_pdf_from_jpegs([captured[k] for k in sorted(captured.keys())], out_pdf), ""


def capture_drive_root_to_input(
    drive_url: str,
    dest_root: Path = INPUT_DIR,
    max_files: int = 200,
    max_pages: int = 80,
    max_depth: int = 6,
    cp_path: Path = CP_FILE,
) -> dict[str, Any]:
    """1-Click Recursive Google Drive Root Folder -> benchmark_input/drive_<tag>/<subfolders>/."""
    clean_url = normalize_drive_url(drive_url)
    if not clean_url or ("drive.google.com" not in clean_url and "docs.google.com" not in clean_url):
        raise ValueError("Link không hợp lệ — hãy dán đường link Google Drive (Folder Tổng hoặc File)!")
    qs = dict(urllib.parse.parse_qsl(urllib.parse.urlsplit(clean_url).query))
    rk = qs.get("resourcekey", "")
    tag = hashlib.md5(clean_url.encode("utf-8")).hexdigest()[:10]
    out_dir = dest_root / f"drive_{tag}"
    out_dir.mkdir(parents=True, exist_ok=True)
    cp = _load_cp(cp_path)
    saved: list[str] = []
    skipped_cp = 0
    failed: list[str] = []

    try:
        from playwright.sync_api import sync_playwright
    except ImportError as exc:
        raise RuntimeError("Chưa cài 'playwright' trong .venv! Hãy chạy 6_NAP_DE_OCR_TS10.bat mục [4] Cai dat moi truong .venv.") from exc

    EDGE_PROFILE_DIR.mkdir(parents=True, exist_ok=True)
    print(f"=== S16 DRIVE RECURSIVE INTAKE (v3.51) ===\n  Link gốc : {clean_url}\n  Thư mục  : {out_dir}", flush=True)

    with sync_playwright() as pw:
        ctx = pw.chromium.launch_persistent_context(
            str(EDGE_PROFILE_DIR), channel="msedge", headless=False,
            locale="vi-VN", viewport={"width": 1366, "height": 860}, args=["--start-maximized"],
        )
        page = ctx.pages[0] if ctx.pages else ctx.new_page()
        try: page.bring_to_front()
        except Exception: pass
        try:
            m_single = re.search(r"/(?:file|document)/d/([A-Za-z0-9_-]+)", clean_url)
            if m_single and "/folders/" not in clean_url:
                fid = m_single.group(1)
                queue_files = [{"id": fid, "name": f"drive_{fid[:10]}", "rel_dir": ""}]
                queue_folders: deque[tuple[str, str, int]] = deque()
            else:
                m_f = re.search(r"/folders/([A-Za-z0-9_-]+)", clean_url)
                root_fid = m_f.group(1) if m_f else ""
                queue_folders = deque([(root_fid, "", 0)]) if root_fid else deque()
                queue_files = []

            visited_folders: set[str] = set()
            seen_file_ids: set[str] = set()

            while queue_folders and not _is_stopping():
                fid, rel_dir, depth = queue_folders.popleft()
                if not fid or fid in visited_folders or depth > max_depth: continue
                visited_folders.add(fid)
                f_url = f"https://drive.google.com/drive/folders/{fid}" + (f"?resourcekey={urllib.parse.quote(rk)}" if rk else "")
                print(f"  [QUÉT TẦNG {depth}] {rel_dir or '(Thư mục gốc)'} -> {f_url}", flush=True)
                flist, sflist = _discover_folder_entries_virtual(page, f_url)
                print(f"    -> Tìm thấy {len(flist)} tệp & {len(sflist)} thư mục con.", flush=True)
                for sf in sflist:
                    if sf["id"] not in visited_folders:
                        sub_rel = f"{rel_dir}/{safe_drive_slug(sf['name'])}" if rel_dir else safe_drive_slug(sf["name"])
                        queue_folders.append((sf["id"], sub_rel, depth + 1))
                for f_it in flist:
                    if f_it["id"] not in seen_file_ids:
                        seen_file_ids.add(f_it["id"])
                        queue_files.append({"id": f_it["id"], "name": f_it["name"], "rel_dir": rel_dir})

            print(f"\n[BẮT ĐẦU THU TỆP] Tổng phát hiện: {len(queue_files)} tệp (giới hạn {max_files} tệp)...", flush=True)
            idx = 0
            while idx < len(queue_files) and len(saved) + skipped_cp < max_files:
                if _is_stopping():
                    print("🛑 [PHANH MỀM] Dừng quét Drive an toàn — tiến độ đã lưu vào Checkpoint!", flush=True); break
                item = queue_files[idx]; idx += 1
                fid, fname, rdir = item["id"], item["name"], item["rel_dir"]
                prev_rec = cp["files"].get(fid)
                if prev_rec and prev_rec.get("path") and Path(prev_rec["path"]).is_file() and Path(prev_rec["path"]).stat().st_size > 1200:
                    skipped_cp += 1; saved.append(prev_rec["path"])
                    print(f"  [CP SKIP {idx}/{len(queue_files)}] Đã thu trước đó: {Path(prev_rec['path']).name}", flush=True); continue

                sub_out = (out_dir / rdir) if rdir else out_dir
                base_stem = safe_drive_slug(Path(fname).stem if "." in fname else fname, max_len=48)
                base_no_ext = sub_out / f"{idx:03d}_{base_stem}"

                dl_p = try_auth_direct_download(ctx, fid, base_no_ext, orig_name=fname, rk=rk)
                if dl_p:
                    saved.append(str(dl_p)); cp["files"][fid] = {"path": str(dl_p), "mode": "tier1_direct", "name": fname}
                    _save_cp(cp, cp_path)
                    print(f"  [TẢI GỐC OK {idx}/{len(queue_files)}] {dl_p.relative_to(out_dir)}", flush=True); continue

                out_pdf = Path(str(base_no_ext) + ".pdf")
                v_url = f"https://drive.google.com/file/d/{fid}/view" + (f"?resourcekey={urllib.parse.quote(rk)}" if rk else "")
                cap_p, redir_fid = _capture_view_only_to_pdf(page, v_url, out_pdf, max_pages=max_pages)
                if redir_fid and redir_fid not in visited_folders:
                    print(f"  [TỰ CHỮA THƯ MỤC CON] '{fname}' là thư mục lồng -> tự mở quét sâu bên trong!", flush=True)
                    visited_folders.add(redir_fid)
                    sub_rel = f"{rdir}/{safe_drive_slug(fname)}" if rdir else safe_drive_slug(fname)
                    f_sub, sf_sub = _discover_folder_entries_virtual(page, f"https://drive.google.com/drive/folders/{redir_fid}")
                    for sf_x in sf_sub:
                        if sf_x["id"] not in visited_folders:
                            queue_files.append({"id": sf_x["id"], "name": sf_x["name"], "rel_dir": f"{sub_rel}/{safe_drive_slug(sf_x['name'])}"})
                    for fx in f_sub:
                        if fx["id"] not in seen_file_ids:
                            seen_file_ids.add(fx["id"])
                            queue_files.append({"id": fx["id"], "name": fx["name"], "rel_dir": sub_rel})
                    continue
                if cap_p:
                    saved.append(str(cap_p)); cp["files"][fid] = {"path": str(cap_p), "mode": "tier2_view_capture", "name": fname}
                    _save_cp(cp, cp_path)
                    print(f"  [CHỤP VIEW-ONLY OK {idx}/{len(queue_files)}] {cap_p.relative_to(out_dir)}", flush=True)
                else:
                    failed.append(fname)
                    print(f"  [BỎ QUA {idx}/{len(queue_files)}] Không thu được (trống / khóa quyền): {fname}", flush=True)
        finally:
            ctx.close()

    print(f"\n=== HOÀN TẤT THU DRIVE: {len(saved)} tệp (CP skip: {skipped_cp} | bỏ qua: {len(failed)}) -> {out_dir} ===", flush=True)
    return {"status": "ok", "out_dir": str(out_dir), "saved_count": len(saved), "skipped_cp": skipped_cp, "failed": failed, "saved_files": saved}


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="S16 Recursive Google Drive Folder Intake CLI (v3.51)")
    ap.add_argument("--url", required=True, help="Link Google Drive Folder Tong hoac File")
    ap.add_argument("--max-files", type=int, default=200)
    ap.add_argument("--max-pages", type=int, default=80)
    a = ap.parse_args()
    res = capture_drive_root_to_input(a.url, max_files=a.max_files, max_pages=a.max_pages)
    print(json.dumps({"saved_count": res["saved_count"], "out_dir": res["out_dir"], "failed_count": len(res["failed"])}, ensure_ascii=False))
