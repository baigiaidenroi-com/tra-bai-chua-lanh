#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Local Studio API Extension (v3.52): /api/web/* (YourHomework + TVNT) & /api/radar/* (Google Radar 10-Page + 5-Tier Audit)."""
from __future__ import annotations
from pathlib import Path
from typing import Any
import json
import os
import subprocess
import sys
import threading

try:
    from config import BASE_DIR, CHECKPOINT_DIR, S16_ROOT
    from modules.google_radar_engine import (
        download_direct_file_to_input,
        get_public_radar_config,
        list_radar_links,
        save_radar_config,
        upsert_radar_links,
    )
    from modules.graceful_stop import clear_stop_flag
    from modules.web_exam_crawler import discover_tvnt_links, discover_yhw_links
except ImportError:
    from ocr_studio.config import BASE_DIR, CHECKPOINT_DIR, S16_ROOT
    from ocr_studio.modules.google_radar_engine import (
        download_direct_file_to_input,
        get_public_radar_config,
        list_radar_links,
        save_radar_config,
        upsert_radar_links,
    )
    from ocr_studio.modules.graceful_stop import clear_stop_flag
    from ocr_studio.modules.web_exam_crawler import discover_tvnt_links, discover_yhw_links


def _spawn_cmd_chain_bg(cmds: list[list[str]], title: str, mode_name: str, ocr_lock: threading.Lock, ocr_state: dict[str, Any]) -> None:
    env = dict(os.environ, PYTHONUTF8="1", PYTHONIOENCODING="utf-8")
    clear_stop_flag(CHECKPOINT_DIR)
    logs: list[str] = [f"=== {title} ==="]
    try:
        for cmd in cmds:
            logs.append(f"\n>>> {Path(cmd[1]).name} {' '.join(cmd[2:])[:110]}")
            with ocr_lock: ocr_state["log"] = "\n".join(logs)[-12000:]
            proc = subprocess.Popen(cmd, cwd=str(S16_ROOT), env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8", errors="replace", bufsize=1)
            assert proc.stdout is not None
            for raw_ln in proc.stdout:
                logs.append(raw_ln.rstrip())
                if len(logs) > 400: logs = logs[-320:]
                with ocr_lock: ocr_state["log"] = "\n".join(logs)[-12000:]
            rc = proc.wait()
            if rc != 0:
                logs.append(f"[DỪNG] Mã thoát {rc}"); break
        logs.append(f"\n=== HOÀN TẤT {title} ===")
    except Exception as exc:
        logs.append(f"\n[LỖI] {exc}")
    finally:
        with ocr_lock:
            ocr_state["log"] = "\n".join(logs)[-12000:]
            ocr_state["running"] = False


def handle_extra_get(path: str, query_dict: dict[str, list[str]]) -> tuple[bool, dict[str, Any], int]:
    if path == "/api/radar/state":
        tier = (query_dict.get("tier") or ["ALL"])[0]
        q_s = (query_dict.get("q") or [""])[0]
        return True, {"status": "ok", "config": get_public_radar_config(), **list_radar_links(tier_filter=tier, search=q_s, limit=180)}, 200
    if path == "/api/ocr/deploy_staging":
        drop_d = S16_ROOT / "_00_DROP_ZIP_HERE"
        if drop_d.is_dir() and any(drop_d.glob("*.zip")):
            return True, {"status": "error", "message": "Thư mục _00_DROP_ZIP_HERE đang có file .zip code — hãy dọn trống trước khi đẩy kho đề TS10!"}, 409
        with ocr_lock:
            if ocr_state["running"]:
                return True, {"status": "error", "message": "Một tiến trình OCR/Cào đang chạy, hãy chờ xong!"}, 409
            ocr_state["running"] = True; ocr_state["mode"] = "deploy_staging"
            ocr_state["log"] = "Đang đồng bộ kho TS10 mới (data/ts10 + HTML) lên GitHub Staging & Vercel..."
        cmds = [[py_exe, str(S16_ROOT / "scripts" / "auto_deployer.py"), "deploy"]]
        threading.Thread(target=_spawn_cmd_chain_bg, args=(cmds, "ĐẨY KHO ĐỀ TS10 LÊN STAGING", "deploy_staging", ocr_lock, ocr_state), daemon=True).start()
        return True, {"status": "ok", "message": "☁️ Đang đẩy kho đề TS10 lên GitHub Staging & Vercel (~40s)!"}, 200

    return False, {}, 404


def handle_extra_post(path: str, body: dict[str, Any], ocr_lock: threading.Lock, ocr_state: dict[str, Any]) -> tuple[bool, dict[str, Any], int]:
    py_exe = sys.executable

    if path == "/api/web/discover":
        mode = str(body.get("mode") or "yhw").lower()
        url = str(body.get("url") or "").strip()
        max_p = max(1, min(15, int(body.get("max_pages") or 6)))
        en_only = bool(body.get("english_only", True))
        if not url.startswith("http"):
            return True, {"status": "error", "message": "Hãy nhập URL trang đề hợp lệ (https://...)!"}, 400
        items = discover_yhw_links(url, max_pages=max_p) if mode == "yhw" else discover_tvnt_links(url, max_pages=max_p, english_only=en_only)
        return True, {"status": "ok", "count": len(items), "items": items}, 200

    if path == "/api/web/crawl":
        urls = [str(u).strip() for u in (body.get("urls") or []) if str(u).strip().startswith("http")]
        if not urls:
            return True, {"status": "error", "message": "Hãy chọn ít nhất 1 đề hoặc dán link để cào!"}, 400
        mode = str(body.get("mode") or "auto").lower()
        auto_ocr = bool(body.get("auto_ocr", True))
        force = bool(body.get("force", False))
        with ocr_lock:
            if ocr_state["running"]:
                return True, {"status": "error", "message": "Một tiến trình OCR/Cào đang chạy! Hãy chờ hoặc bấm Dừng An Toàn."}, 409
            ocr_state["running"] = True; ocr_state["mode"] = "web_crawl"
            ocr_state["log"] = f"Đang khởi động cào {len(urls)} đề ({mode.upper()})..."
        c_cmd = [py_exe, str(BASE_DIR / "modules" / "web_exam_crawler.py"), "--mode", mode, "--urls-json", json.dumps(urls, ensure_ascii=False)]
        if force: c_cmd.append("--force")
        cmds = [c_cmd]
        if auto_ocr:
            cmds += [
                [py_exe, str(BASE_DIR / "main.py"), "--sync-gas", "--open-log-folder"],
                [py_exe, str(S16_ROOT / "scripts" / "ts10_ocr_pipeline.py")],
                [py_exe, str(S16_ROOT / "scripts" / "build_s16_html.py")],
            ]
        threading.Thread(target=_spawn_cmd_chain_bg, args=(cmds, f"CÀO WEB ({len(urls)} ĐỀ)", "web_crawl", ocr_lock, ocr_state), daemon=True).start()
        return True, {"status": "ok", "message": f"🚀 Đang cào {len(urls)} đề vào benchmark_input/!"}, 200

    if path == "/api/radar/config":
        raw_keys = body.get("serper_keys_text")
        keys_list = [ln.strip() for ln in str(raw_keys).splitlines() if ln.strip()] if raw_keys is not None and str(raw_keys).strip() else None
        raw_kws = body.get("keywords_text")
        kws_list = [ln.strip() for ln in str(raw_kws).splitlines() if ln.strip()] if raw_kws is not None else None
        mp = body.get("max_pages")
        save_radar_config(serper_keys=keys_list, keywords=kws_list, max_pages=(int(mp) if mp is not None else None))
        return True, {"status": "ok", "config": get_public_radar_config(), "message": "💾 Đã lưu cấu hình Google Radar (Serper Key được che an toàn)!"}, 200

    if path == "/api/radar/import_manual":
        raw = str(body.get("raw_text") or "")
        rows = []
        for ln in raw.splitlines():
            s = ln.strip()
            if not s or "http" not in s: continue
            parts = s.split("|", 1)
            u = parts[0].strip() if parts[0].strip().startswith("http") else (parts[-1].strip() if len(parts) > 1 else s)
            t = parts[1].strip() if (len(parts) > 1 and parts[0].strip().startswith("http")) else parts[0].strip()
            if u.startswith("http"):
                rows.append({"url": u, "title": t[:150], "snippet": "Manual 0đ import", "query": "MANUAL_IMPORT"})
        ins, dup = upsert_radar_links(rows)
        return True, {"status": "ok", "added": ins, "duplicates": dup, "message": f"📥 Đã nhập +{ins} link mới (lọc trùng {dup})!"}, 200

    if path == "/api/radar/run":
        action = str(body.get("action") or "full").lower()
        if action not in ("harvest", "audit", "full"):
            action = "full"
        max_p = max(1, min(10, int(body.get("max_pages") or 10)))
        with ocr_lock:
            if ocr_state["running"]:
                return True, {"status": "error", "message": "Tiến trình khác đang chạy!"}, 409
            ocr_state["running"] = True; ocr_state["mode"] = "radar"
            ocr_state["log"] = f"Đang khởi chạy Google Radar ({action.upper()})..."
        cmds = [[py_exe, str(BASE_DIR / "modules" / "google_radar_engine.py"), "--action", action, "--max-pages", str(max_p)]]
        threading.Thread(target=_spawn_cmd_chain_bg, args=(cmds, f"GOOGLE RADAR ({action.upper()})", "radar", ocr_lock, ocr_state), daemon=True).start()
        return True, {"status": "ok", "message": f"🔍 Đã bắt đầu Google Radar ({action.upper()})!"}, 200

    if path == "/api/radar/download_direct":
        url = str(body.get("url") or "").strip()
        if not url.startswith("http"):
            return True, {"status": "error", "message": "URL tải thẳng không hợp lệ!"}, 400
        try:
            out_p = download_direct_file_to_input(url)
            return True, {"status": "ok", "path": str(out_p), "message": f"✅ Đã tải thẳng vào benchmark_input/radar_direct/{out_p.name}!"}, 200
        except Exception as exc:
            return True, {"status": "error", "message": str(exc)[:180]}, 400

    return False, {}, 404
