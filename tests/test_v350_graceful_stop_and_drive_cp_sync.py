#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Test Suite for S16 v3.50 (Nhịp 2): 3-Channel Graceful Soft Brake & Drive Checkpoint Vault Delta Gzip 2-Way Sync."""
import json
import sys
import tempfile
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

ROOT = Path(__file__).resolve().parents[1]
for p in (ROOT, ROOT / "ocr_studio"):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))


def run_tests() -> int:
    passed = 0

    def check(name: str, cond: bool, detail: str = "") -> None:
        nonlocal passed
        assert cond, f"FAIL [{name}]: {detail}"
        passed += 1
        print(f"  [PASS] {name}")

    print("=== S16 v3.50 (NHỊP 2) GRACEFUL STOP & DRIVE DELTA GZIP CP VAULT SUITE ===")

    from ocr_studio.modules import drive_cp_sync as dcs
    from ocr_studio.modules import graceful_stop as gs
    from ocr_studio.modules.key_lease_rotator import TIER_A_GEMINI_VISION, TIER_C_RAPIDOCR_CPU

    with tempfile.TemporaryDirectory() as tmp:
        td = Path(tmp)
        vault_a = td / "pc_a_vault"; vault_a.mkdir()
        vault_b = td / "pc_b_vault"; vault_b.mkdir()

        # 1. Soft Brake via Web UI flag file + position tracking + 1st Ctrl+C graceful vs 2nd Ctrl+C force!
        ctrl = gs.GracefulStopController(vault_a, enable_console_q=False)
        ctrl.start()
        ctrl.update_position(file_name="co_giang.pdf", file_idx=8, files_total=8, stage="EXTRACT_T4", page=120, chunk=25)
        check("V350-01: Soft brake tracks exact stop position & detects Web UI STOP_AN_TOAN.flag cleanly",
              ctrl.is_stopping() is False
              and (gs.request_web_stop(vault_a) is not None)
              and ctrl.is_stopping() is True
              and "co_giang.pdf" in ctrl.format_position_line() and "Trang: 120" in ctrl.format_position_line(),
              ctrl.format_position_line())
        ctrl.stop_watchers()

        # Test 1st Ctrl+C graceful, 2nd Ctrl+C raises KeyboardInterrupt
        ctrl2 = gs.GracefulStopController(vault_a, enable_console_q=False)
        ctrl2._handle_sigint(2, None)
        raised_2nd = False
        try:
            ctrl2._handle_sigint(2, None)
        except KeyboardInterrupt:
            raised_2nd = True
        check("V350-02: 1st Ctrl+C sets graceful stop flag; 2nd Ctrl+C forces immediate KeyboardInterrupt",
              ctrl2.is_stopping() is True and ctrl2.reason == "CTRL_C_PHANH_MEM" and raised_2nd is True)

        # 2. Enqueue Delta Gzip slices -> Offline resilience (keeps in _sync_outbox) -> Flush to Mock GAS Drive Vault!
        fsha = "abcdef0123456789abcdef0123456789"
        (vault_a / "book1.ocr.jsonl").write_text(
            json.dumps({"page": 1, "engine": "gemini:VERTEX:3.5", "ocr_tier": TIER_A_GEMINI_VISION, "quality_score": 96, "markdown": "Question 1. Crisp Gemini Page 1 text.", "file_sha256": fsha}) + "\n"
            + json.dumps({"page": 2, "engine": "rapidocr:cpu_onnx", "ocr_tier": TIER_C_RAPIDOCR_CPU, "quality_score": 80, "markdown": "Question 2. CPU Page 2 text.", "file_sha256": fsha}) + "\n"
            + '{"page": 3, "torn_line',  # torn EOF ignored!
            encoding="utf-8",
        )
        enq = dcs.enqueue_deltas_for_file(vault_a, "book1", "book1.pdf", fsha)
        # Simulate offline flush -> items MUST stay safely in _sync_outbox!
        off_res = dcs.flush_outbox_to_drive(vault_a, api_url="https://mock.gas/exec", admin_token="ADM", deadline_sec=5.0, post_fn=lambda *a, **kw: (_ for _ in ()).throw(ConnectionError("offline")))
        check("V350-03: Enqueues gzip delta ignoring torn EOF line & retains outbox safely when offline",
              enq == 1 and off_res["remaining"] == 1 and off_res["pushed"] == 0, f"enq={enq}, off={off_res}")

        # Mock in-memory GAS Drive Vault supporting pushCpDelta / getCpManifest / pullCpDelta
        mock_drive: dict[str, dict] = {}
        def mock_gas_post(url, body, timeout_sec=12):
            cmd = body.get("cmd")
            fk = body.get("fileKey")
            if cmd == "pushCpDelta":
                store = mock_drive.setdefault(fk, {"deltas": [], "files": {}})
                dn = body["deltaName"]
                store["files"][dn] = {"gzipB64": body["gzipB64"], "sha256": body["sha256"]}
                store["deltas"].append({"deltaName": dn, "kind": body["meta"]["kind"], "sha256": body["sha256"]})
                return {"status": "ok", "fileKey": fk, "deltaName": dn, "totalDeltas": len(store["deltas"])}
            if cmd == "getCpManifest":
                st = mock_drive.get(fk)
                if not st: return {"status": "ok", "exists": False, "manifest": {"deltas": []}}
                return {"status": "ok", "exists": True, "manifest": {"fileKey": fk, "deltas": st["deltas"]}}
            if cmd == "pullCpDelta":
                f_rec = mock_drive[fk]["files"][body["deltaName"]]
                return {"status": "ok", "fileKey": fk, "deltaName": body["deltaName"], **f_rec}
            return {"status": "error"}

        fl_ok = dcs.flush_outbox_to_drive(vault_a, api_url="https://mock.gas/exec", admin_token="ADM", deadline_sec=10.0, post_fn=mock_gas_post)
        check("V350-04: Online flush drains _sync_outbox to Drive Vault cleanly (remaining=0)",
              fl_ok["status"] == "ok" and fl_ok["pushed"] == 1 and fl_ok["remaining"] == 0, str(fl_ok))

        # 3. 2-Way Union Merge on PC B: PC B already has TIER_C page 1 & TIER_A page 2!
        # Pulling from Drive MUST upgrade PC B page 1 (TIER_C -> TIER_A) AND keep PC B page 2 (TIER_A > Drive TIER_C)!
        (vault_b / "book1.ocr.jsonl").write_text(
            json.dumps({"page": 1, "engine": "rapidocr:cpu_onnx", "ocr_tier": TIER_C_RAPIDOCR_CPU, "quality_score": 78, "markdown": "Old weak CPU page 1", "file_sha256": fsha}) + "\n"
            + json.dumps({"page": 2, "engine": "gemini:VERTEX:3.5", "ocr_tier": TIER_A_GEMINI_VISION, "quality_score": 99, "markdown": "Question 2. Superior PC-B Gemini Page 2!", "file_sha256": fsha}) + "\n",
            encoding="utf-8",
        )
        pull_res = dcs.pull_and_merge_from_drive(vault_b, "book1", fsha, api_url="https://mock.gas/exec", admin_token="ADM", post_fn=mock_gas_post)
        merged_lines = [json.loads(l) for l in (vault_b / "book1.ocr.jsonl").read_text(encoding="utf-8").splitlines() if l.strip()]
        by_p = {r["page"]: r for r in merged_lines}
        check("V350-05: 2-Way Union Merge upgrades Page 1 (TIER_C->TIER_A) while NEVER downgrading Page 2 (keeps TIER_A over Drive TIER_C!)",
              pull_res["pulled"] == 1 and pull_res["merged_ocr"] == 1
              and by_p[1]["ocr_tier"] == TIER_A_GEMINI_VISION and "Crisp Gemini Page 1" in by_p[1]["markdown"]
              and by_p[2]["ocr_tier"] == TIER_A_GEMINI_VISION and "Superior PC-B Gemini" in by_p[2]["markdown"],
              f"pull={pull_res}, by_p={by_p}")

        # 4. Red-X dirty_unsynced sub-200ms local marker
        dcs.mark_local_dirty_unsynced(vault_b, reason="TAT_NGANG_CUA_SO_CMD_X")
        st_b = json.loads((vault_b / "_sync_state.json").read_text(encoding="utf-8"))
        check("V350-06: Red-X local-only dirty_unsynced flag persists safely without network call",
              st_b.get("dirty_unsynced") is True and st_b.get("last_dirty_reason") == "TAT_NGANG_CUA_SO_CMD_X")

    print(f"\nALL {passed}/{passed} S16 v3.50 (NHỊP 2) GRACEFUL STOP & DRIVE CP VAULT TESTS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(run_tests())
