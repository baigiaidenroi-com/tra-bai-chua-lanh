#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Local Studio API Extension (v3.55): Full Drive/Web/Radar/Checkpoint/JSON-Ingest/Progress/Log Endpoints."""
from __future__ import annotations
from pathlib import Path
from typing import Any
import datetime
import json
import os
import re
import shutil
import subprocess
import sys
import threading

try:
    from config import BASE_DIR, CHECKPOINT_DIR, INPUT_DIR, S16_ROOT
    from modules.checkpoint_verifier import verify_file_checkpoint_full
    from modules.drive_pdf_builder import safe_drive_slug
    from modules.google_radar_engine import (
        download_direct_file_to_input,
        get_public_radar_config,
        list_radar_links,
        reset_radar_queries,
        save_radar_config,
        upsert_radar_links,
    )
    from modules.graceful_stop import clear_stop_flag
    from modules.stage1_smart_intake import discover_and_classify_inputs
    from modules.web_exam_crawler import discover_tvnt_links, discover_yhw_links
except ImportError:
    from ocr_studio.config import BASE_DIR, CHECKPOINT_DIR, INPUT_DIR, S16_ROOT
    from ocr_studio.modules.checkpoint_verifier import verify_file_checkpoint_full
    from ocr_studio.modules.drive_pdf_builder import safe_drive_slug
    from ocr_studio.modules.google_radar_engine import (
        download_direct_file_to_input,
        get_public_radar_config,
        list_radar_links,
        reset_radar_queries,
        save_radar_config,
        upsert_radar_links,
    )
    from ocr_studio.modules.graceful_stop import clear_stop_flag
    from ocr_studio.modules.stage1_smart_intake import discover_and_classify_inputs
    from ocr_studio.modules.web_exam_crawler import discover_tvnt_links, discover_yhw_links

LOG_DIR = S16_ROOT / "_LOGS_HE_THONG"
_LOG_FILE_LOCK = threading.Lock()
ALLOWED_DROP_EXTS = {".pdf", ".docx", ".doc", ".jpg", ".jpeg", ".png", ".webp", ".zip", ".json", ".txt", ".md"}

DRIVE_F12_FALLBACK_JS = r"""(async()=>{const sl=ms=>new Promise(r=>setTimeout(r,ms)),pgs=new Map();const ims=()=>Array.from(document.querySelectorAll('img[src^="blob:"]'));if(!ims().length){alert('Hãy mở sẵn 1 file Drive xem trước rồi chạy lại!');return;}let sc=document.scrollingElement;for(const im of ims()){let e=im.parentElement;while(e&&e!==document.body){const s=getComputedStyle(e);if((s.overflowY==='auto'||s.overflowY==='scroll')&&e.scrollHeight>e.clientHeight+100){sc=e;break;}e=e.parentElement;}}const grab=()=>ims().forEach(im=>{if(!im.complete||im.naturalWidth<420)return;const m=(im.alt||'').match(/(\d+)/),k=m?+m[1]:Math.round((im.getBoundingClientRect().top+sc.scrollTop)/380);if(pgs.has(k)&&pgs.get(k).w>=im.naturalWidth)return;try{const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext('2d').drawImage(im,0,0);pgs.set(k,{k,w:im.naturalWidth,h:im.naturalHeight,b64:c.toDataURL('image/jpeg',0.9).split(',')[1]});}catch(e){}});sc.scrollTop=0;await sl(900);grab();for(let i=0,st=0;i<260;i++){const b=sc.scrollTop;sc.scrollTop+=Math.max(460,Math.round(sc.clientHeight*0.75));await sl(850);grab();if(Math.abs(sc.scrollTop-b)<5){if(++st>=3)break;}else st=0;}alert('Đã chụp xong '+pgs.size+' trang! Copy/lưu hoặc dùng Tab Drive S16 để gom tự động.');})();"""

GOOGLE_F12_HARVEST_JS = r"""(()=>{const out=new Set();document.querySelectorAll('a[href]').forEach(a=>{const h=a.href||'';if(!h.startsWith('http')||/google\.(com|com\.vn)\/(search|preferences|url|imgres)|accounts\.google|support\.google/i.test(h))return;const t=(a.innerText||'').replace(/\s+/g,' ').trim().slice(0,110);out.add(t?(h+' | '+t):h);});const txt=Array.from(out).join('\n');copy(txt);alert('Đã copy '+out.size+' link! Dán vào ô Nhập Link Tay (0đ) trong S16.');})();"""


def get_session_log_path() -> Path:
    LOG_DIR.mkdir(parents=True, exist_ok=True)
    return LOG_DIR / f"STUDIO_SESSION_{datetime.datetime.now().strftime('%Y%m%d')}.log"


def append_session_log(line: str, level: str = "INFO") -> None:
    ts = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with _LOG_FILE_LOCK:
        try:
            with get_session_log_path().open("a", encoding="utf-8") as f:
                f.write(f"[{ts}] [{level}] {line}\n")
        except Exception:
            pass


def build_studio_env() -> dict[str, str]:
    env = dict(os.environ, PYTHONUTF8="1", PYTHONIOENCODING="utf-8")
    old_pp = env.get("PYTHONPATH", "")
    env["PYTHONPATH"] = os.pathsep.join([str(S16_ROOT), str(BASE_DIR)] + ([old_pp] if old_pp else []))
    return env


def parse_progress_from_line(line: str, cur: dict[str, Any]) -> dict[str, Any]:
    s = (line or "").strip()
    out = dict(cur or {"pct": 0, "step": "Đang xử lý...", "done": 0, "total": 0})
    m_pct = re.search(r"\[Tệp\s+(\d+)/(\d+)\s*\|\s*(\d+)%", s)
    if m_pct:
        out.update({"done": int(m_pct.group(1)), "total": int(m_pct.group(2)), "pct": max(1, min(99, int(m_pct.group(3)))), "step": s[:96]}); return out
    m_t4 = re.search(r"\[Tầng 4[^\]]*\]\s*(?:Mẻ\s+)?(\d+)/(\d+).*?\((\d+)%", s)
    if m_t4:
        out.update({"done": int(m_t4.group(1)), "total": int(m_t4.group(2)), "pct": max(1, min(99, int(m_t4.group(3)))), "step": s[:96]}); return out
    m_frac = re.search(r"(?:OK|SKIP|BỎ QUA|Mẻ|kiểm định|\[)(\s*\d+)\s*/\s*(\d+)", s)
    if m_frac:
        d, t = int(m_frac.group(1).strip()), max(1, int(m_frac.group(2)))
        if 0 < d <= t:
            out.update({"done": d, "total": t, "pct": max(1, min(99, round(d * 100 / t))), "step": s[:96]}); return out
    if any(k in s for k in ("HOÀN TẤT", "HOAN TAT", "THANH CONG 100%")):
        out["pct"] = 100; out["step"] = s[:96]
    elif s.startswith((">>>", "===", "[QUÉT", "[BẮT ĐẦU", "[BUOC")):
        out["step"] = s[:96]
    return out


def list_input_files_detail(limit: int = 80) -> list[dict[str, Any]]:
    if not INPUT_DIR.is_dir(): return []
    rows = []
    for p in sorted(INPUT_DIR.rglob("*")):
        if not p.is_file() or p.name.startswith("_") or p.suffix.lower() not in ALLOWED_DROP_EXTS: continue
        rows.append({"rel": p.relative_to(INPUT_DIR).as_posix(), "name": p.name, "size_kb": max(1, round(p.stat().st_size / 1024, 1))})
        if len(rows) >= limit: break
    return rows


def inspect_checkpoints_summary() -> list[dict[str, Any]]:
    CHECKPOINT_DIR.mkdir(parents=True, exist_ok=True)
    intake = discover_and_classify_inputs(INPUT_DIR, temp_root=None)
    rows: list[dict[str, Any]] = []
    for it in intake["items"]:
        fp: Path = it["path"]
        h = __import__("hashlib").md5(str(fp.resolve()).encode("utf-8")).hexdigest()[:6]
        stem = f"{re.sub(r'[^A-Za-z0-9._-]+', '_', fp.name)[:64]}_{h}"
        res = verify_file_checkpoint_full(fp, stem, CHECKPOINT_DIR, force_rebuild=False)
        rows.append({"name": fp.name, "route": it["route"], "status": res["status"], "reason": res["reason"]})
    return rows


def save_dropped_input_file(filename: str, raw_bytes: bytes) -> Path:
    ext = Path(filename or "").suffix.lower()
    if ext not in ALLOWED_DROP_EXTS:
        raise ValueError(f"Định dạng '{ext}' không hỗ trợ! Hãy thả .pdf, .docx, .jpg, .png, .zip, .json, .txt, .md.")
    if len(raw_bytes) < 10 or len(raw_bytes) > 65_000_000:
        raise ValueError("Kích thước tệp không hợp lệ (rỗng hoặc >65MB).")
    INPUT_DIR.mkdir(parents=True, exist_ok=True)
    out_p = INPUT_DIR / f"{safe_drive_slug(Path(filename).stem, max_len=64)}{ext}"
    out_p.write_bytes(raw_bytes)
    append_session_log(f"DRAG-DROP UPLOAD OK: {out_p.name} ({round(len(raw_bytes)/1024,1)} KB)", "UPLOAD")
    return out_p


def _spawn_cmd_chain_bg(cmds: list[list[str]], title: str, mode_name: str, ocr_lock: threading.Lock, ocr_state: dict[str, Any]) -> None:
    env = build_studio_env()
    clear_stop_flag(CHECKPOINT_DIR)
    logs: list[str] = [f"=== {title} ==="]
    append_session_log(f"START {title} ({mode_name})", "RUN")
    prog = {"pct": 3, "step": f"Đang khởi động {title}...", "done": 0, "total": len(cmds)}
    had_err = False
    try:
        for c_i, cmd in enumerate(cmds, 1):
            hdr = f"\n>>> [{c_i}/{len(cmds)}] {Path(cmd[1]).name} {' '.join(cmd[2:])[:110]}"
            logs.append(hdr); append_session_log(hdr.strip(), "CMD")
            prog["step"] = f"[{c_i}/{len(cmds)}] {Path(cmd[1]).name}..."
            with ocr_lock: ocr_state["log"] = "\n".join(logs)[-14000:]; ocr_state["progress"] = dict(prog)
            proc = subprocess.Popen(cmd, cwd=str(S16_ROOT), env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8", errors="replace", bufsize=1)
            assert proc.stdout is not None
            for raw_ln in proc.stdout:
                ln = raw_ln.rstrip()
                logs.append(ln); append_session_log(ln, "OUT")
                prog = parse_progress_from_line(ln, prog)
                if len(logs) > 450: logs = logs[-360:]
                with ocr_lock: ocr_state["log"] = "\n".join(logs)[-14000:]; ocr_state["progress"] = dict(prog)
            rc = proc.wait()
            if rc != 0:
                had_err = True; err_ln = f"[LỖI DỪNG] {Path(cmd[1]).name} thoát mã {rc}"
                logs.append(err_ln); append_session_log(err_ln, "ERROR")
                prog["step"] = err_ln; prog["pct"] = min(99, prog["pct"]); break
        if not had_err:
            prog["pct"] = 100; prog["step"] = f"Hoàn tất 100% — {title}"
            logs.append(f"\n=== HOÀN TẤT 100% {title} ==="); append_session_log(f"DONE 100%: {title}", "OK")
    except Exception as exc:
        had_err = True; logs.append(f"\n[LỖI HỆ THỐNG] {exc}"); append_session_log(f"EXCEPTION: {exc}", "ERROR")
        prog["step"] = f"Lỗi: {str(exc)[:80]}"
    finally:
        with ocr_lock:
            ocr_state["log"] = "\n".join(logs)[-14000:]; ocr_state["progress"] = dict(prog); ocr_state["running"] = False


def handle_extra_get(path: str, query_dict: dict[str, list[str]]) -> tuple[bool, dict[str, Any], int]:
    if path == "/api/radar/state":
        tier = (query_dict.get("tier") or ["ALL"])[0]
        q_s = (query_dict.get("q") or [""])[0]
        return True, {"status": "ok", "config": get_public_radar_config(), **list_radar_links(tier_filter=tier, search=q_s, limit=180)}, 200
    if path == "/api/ocr/inputs":
        items = list_input_files_detail()
        return True, {"status": "ok", "count": len(items), "files": items}, 200
    if path == "/api/ocr/checkpoints":
        rows = inspect_checkpoints_summary()
        return True, {"status": "ok", "count": len(rows), "items": rows}, 200
    if path == "/api/drive/f12_script":
        return True, {"status": "ok", "drive_js": DRIVE_F12_FALLBACK_JS, "google_js": GOOGLE_F12_HARVEST_JS}, 200
    return False, {}, 404


def handle_extra_post(path: str, body: dict[str, Any], ocr_lock: threading.Lock, ocr_state: dict[str, Any]) -> tuple[bool, dict[str, Any], int]:
    py_exe = sys.executable
    if path == "/api/logs/client_event":
        msg = str(body.get("message") or "").strip()[:500]
        if msg: append_session_log(f"[CHROME_UI] {msg}", str(body.get("level") or "UI").upper()[:12])
        return True, {"status": "ok"}, 200

    if path == "/api/ocr/delete_input":
        rel = str(body.get("rel") or "").strip().replace("\\", "/")
        if not rel or ".." in rel: return True, {"status": "error", "message": "Đường dẫn không hợp lệ!"}, 400
        tgt = (INPUT_DIR / rel).resolve()
        if not str(tgt).startswith(str(INPUT_DIR.resolve())) or not tgt.is_file():
            return True, {"status": "error", "message": "Không tìm thấy tệp để xóa."}, 404
        tgt.unlink(missing_ok=True); append_session_log(f"DELETE INPUT: {rel}", "UI")
        return True, {"status": "ok", "message": f"Đã xóa {tgt.name}."}, 200

    if path == "/api/ocr/clear_checkpoints":
        with ocr_lock:
            if ocr_state["running"]: return True, {"status": "error", "message": "Đang chạy OCR, không thể xóa Checkpoint lúc này!"}, 409
        if CHECKPOINT_DIR.is_dir():
            shutil.rmtree(CHECKPOINT_DIR, ignore_errors=True)
        CHECKPOINT_DIR.mkdir(parents=True, exist_ok=True)
        append_session_log("CLEARED checkpoints_vault by Admin UI", "WARN")
        return True, {"status": "ok", "message": "🧹 Đã xóa sạch kho Checkpoint — lần chạy tới sẽ quét mới 100% từ đầu!"}, 200

    if path == "/api/ocr/sync_cp_only":
        with ocr_lock:
            if ocr_state["running"]: return True, {"status": "error", "message": "Tiến trình khác đang chạy!"}, 409
            ocr_state["running"] = True; ocr_state["mode"] = "sync_cp"
            ocr_state["progress"] = {"pct": 10, "step": "Đang xả hàng đợi Checkpoint lên Drive Vault...", "done": 0, "total": 1}
        threading.Thread(target=_spawn_cmd_chain_bg, args=([[py_exe, str(BASE_DIR / "main.py"), "--sync-cp-only"]], "XẢ OUTBOX CHECKPOINT LÊN DRIVE", "sync_cp", ocr_lock, ocr_state), daemon=True).start()
        return True, {"status": "ok", "message": "☁️ Đang xả hàng đợi Checkpoint lên Google Drive Vault!"}, 200

    if path == "/api/ocr/ingest_json_only":
        with ocr_lock:
            if ocr_state["running"]: return True, {"status": "error", "message": "Tiến trình khác đang chạy!"}, 409
            ocr_state["running"] = True; ocr_state["mode"] = "ingest_json"
            ocr_state["progress"] = {"pct": 10, "step": "Đang nạp JSON trong RAW_OCR_TS10 & build HTML...", "done": 0, "total": 2}
        cmds = [[py_exe, str(S16_ROOT / "scripts" / "ts10_ocr_pipeline.py")], [py_exe, str(S16_ROOT / "scripts" / "build_s16_html.py")]]
        threading.Thread(target=_spawn_cmd_chain_bg, args=(cmds, "NẠP JSON SẴN CÓ VÀO APP TS10", "ingest_json", ocr_lock, ocr_state), daemon=True).start()
        return True, {"status": "ok", "message": "📥 Đang nạp JSON sẵn có vào App + Rebuild HTML!"}, 200

    if path == "/api/web/discover":
        mode = str(body.get("mode") or "yhw").lower(); url = str(body.get("url") or "").strip()
        if not url.startswith("http"): return True, {"status": "error", "message": "URL không hợp lệ!"}, 400
        append_session_log(f"WEB DISCOVER ({mode}): {url}", "UI")
        mp = max(1, min(15, int(body.get("max_pages") or 6)))
        items = discover_yhw_links(url, max_pages=mp) if mode == "yhw" else discover_tvnt_links(url, max_pages=mp, english_only=bool(body.get("english_only", True)))
        return True, {"status": "ok", "count": len(items), "items": items}, 200

    if path == "/api/web/crawl":
        urls = [str(u).strip() for u in (body.get("urls") or []) if str(u).strip().startswith("http")]
        if not urls: return True, {"status": "error", "message": "Hãy chọn ít nhất 1 đề!"}, 400
        mode, auto_ocr = str(body.get("mode") or "auto").lower(), bool(body.get("auto_ocr", True))
        with ocr_lock:
            if ocr_state["running"]: return True, {"status": "error", "message": "Một tiến trình đang chạy!"}, 409
            ocr_state["running"] = True; ocr_state["mode"] = "web_crawl"
            ocr_state["progress"] = {"pct": 2, "step": f"Mở Edge cào {len(urls)} đề...", "done": 0, "total": len(urls)}
            ocr_state["log"] = f"Đang khởi động cào {len(urls)} đề ({mode.upper()})..."
        c_cmd = [py_exe, str(BASE_DIR / "modules" / "web_exam_crawler.py"), "--mode", mode, "--urls-json", json.dumps(urls, ensure_ascii=False)]
        if body.get("force"): c_cmd.append("--force")
        cmds = [c_cmd] + ([[py_exe, str(BASE_DIR / "main.py"), "--sync-gas", "--open-log-folder"], [py_exe, str(S16_ROOT / "scripts" / "ts10_ocr_pipeline.py")], [py_exe, str(S16_ROOT / "scripts" / "build_s16_html.py")]] if auto_ocr else [])
        threading.Thread(target=_spawn_cmd_chain_bg, args=(cmds, f"CÀO WEB ({len(urls)} ĐỀ)", "web_crawl", ocr_lock, ocr_state), daemon=True).start()
        return True, {"status": "ok", "message": f"🚀 Đang mở Edge cào {len(urls)} đề!"}, 200

    if path == "/api/radar/config":
        rk, rkw, mp = body.get("serper_keys_text"), body.get("keywords_text"), body.get("max_pages")
        save_radar_config(serper_keys=([ln.strip() for ln in str(rk).splitlines() if ln.strip()] if rk is not None and str(rk).strip() else None), keywords=([ln.strip() for ln in str(rkw).splitlines() if ln.strip()] if rkw is not None else None), max_pages=(int(mp) if mp is not None else None))
        return True, {"status": "ok", "config": get_public_radar_config(), "message": "💾 Đã lưu cấu hình Google Radar!"}, 200

    if path == "/api/radar/reset_checkpoint":
        n_clr = reset_radar_queries()
        append_session_log(f"RESET RADAR QUERIES: {n_clr}", "UI")
        return True, {"status": "ok", "cleared": n_clr, "message": f"↺ Đã reset {n_clr} từ khóa đã quét — bấm Quét 10 trang để quét lại!"}, 200

    if path == "/api/radar/import_manual":
        rows = []
        for ln in str(body.get("raw_text") or "").splitlines():
            s = ln.strip()
            if not s or "http" not in s: continue
            parts = s.split("|", 1)
            u = parts[0].strip() if parts[0].strip().startswith("http") else (parts[-1].strip() if len(parts) > 1 else s)
            t = parts[1].strip() if (len(parts) > 1 and parts[0].strip().startswith("http")) else parts[0].strip()
            if u.startswith("http"): rows.append({"url": u, "title": t[:150], "snippet": "Manual 0đ", "query": "MANUAL_IMPORT"})
        ins, dup = upsert_radar_links(rows)
        return True, {"status": "ok", "added": ins, "duplicates": dup, "message": f"📥 Đã nhập +{ins} link mới (lọc trùng {dup})!"}, 200

    if path == "/api/radar/run":
        act = str(body.get("action") or "full").lower()
        if act not in ("harvest", "audit", "full"): act = "full"
        mp = max(1, min(10, int(body.get("max_pages") or 10)))
        reaud = bool(body.get("reaudit", False))
        with ocr_lock:
            if ocr_state["running"]: return True, {"status": "error", "message": "Tiến trình khác đang chạy!"}, 409
            ocr_state["running"] = True; ocr_state["mode"] = "radar"
            ocr_state["progress"] = {"pct": 3, "step": f"Chạy Google Radar ({act.upper()})...", "done": 0, "total": mp}
            ocr_state["log"] = f"Đang khởi chạy Google Radar ({act.upper()})..."
        r_cmd = [py_exe, str(BASE_DIR / "modules" / "google_radar_engine.py"), "--action", act, "--max-pages", str(mp)]
        if reaud: r_cmd.append("--reaudit")
        threading.Thread(target=_spawn_cmd_chain_bg, args=([r_cmd], f"GOOGLE RADAR ({act.upper()})", "radar", ocr_lock, ocr_state), daemon=True).start()
        return True, {"status": "ok", "message": f"🔍 Đang chạy Google Radar ({act.upper()})!"}, 200

    if path == "/api/radar/download_direct":
        u = str(body.get("url") or "").strip()
        if not u.startswith("http"): return True, {"status": "error", "message": "URL không hợp lệ!"}, 400
        try:
            out_p = download_direct_file_to_input(u); append_session_log(f"RADAR DIRECT DL OK: {out_p.name}", "OK")
            return True, {"status": "ok", "path": str(out_p), "message": f"✅ Đã tải thẳng {out_p.name}!"}, 200
        except Exception as exc:
            append_session_log(f"RADAR DIRECT DL ERR: {exc}", "ERROR"); return True, {"status": "error", "message": str(exc)[:180]}, 400

    if path == "/api/ocr/deploy_staging":
        drop_d = S16_ROOT / "_00_DROP_ZIP_HERE"
        if drop_d.is_dir() and any(drop_d.glob("*.zip")):
            return True, {"status": "error", "message": "Thư mục _00_DROP_ZIP_HERE đang có file .zip code — hãy dọn trống trước!"}, 409
        with ocr_lock:
            if ocr_state["running"]: return True, {"status": "error", "message": "Một tiến trình đang chạy!"}, 409
            ocr_state["running"] = True; ocr_state["mode"] = "deploy_staging"
            ocr_state["progress"] = {"pct": 5, "step": "Đang đẩy kho đề TS10 lên GitHub Staging & Vercel...", "done": 0, "total": 7}
            ocr_state["log"] = "Đang đồng bộ kho TS10 mới (data/ts10 + HTML) lên GitHub Staging & Vercel..."
        threading.Thread(target=_spawn_cmd_chain_bg, args=([[py_exe, str(S16_ROOT / "scripts" / "auto_deployer.py"), "deploy"]], "ĐẨY KHO ĐỀ TS10 LÊN STAGING", "deploy_staging", ocr_lock, ocr_state), daemon=True).start()
        return True, {"status": "ok", "message": "☁️ Đang đẩy kho đề TS10 lên Staging (~40s)!"}, 200

    return False, {}, 404
