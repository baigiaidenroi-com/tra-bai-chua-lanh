#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Remote deploy helpers for S16 1-Click Auto-Deployer V3.1 (GitHub Staging + GAS clasp + HTTP 200)."""
import base64
import hashlib
import json
import os
import re
import shutil
import subprocess
import concurrent.futures
import urllib.error
import urllib.request
from pathlib import Path

FORBIDDEN_BRANCHES = {"main", "master", "production", "prod"}
TOKEN_STORE = Path.home() / ".gh_universal_token.json"
SECRET_RX = re.compile(
    r"(?:AIza[0-9A-Za-z_\-]{30,}|github_pat_[0-9A-Za-z_]{30,}|gh[pousr]_[0-9A-Za-z]{20,}|gsk_[0-9A-Za-z]{25,}|-{5}BEGIN [A-Z ]+PRIVATE KEY-{5})"
)


def load_gh_token(root=None):
    cands = [
        TOKEN_STORE,
        Path.home() / ".s16_gh_config.json",
        Path.home() / ".s16_github_token.json",
    ]
    if root:
        cands.append(Path(root) / ".s16_gh_config.json")
    for cand in cands:
        if cand.exists():
            try:
                tk = str(json.loads(cand.read_text(encoding="utf-8-sig")).get("token") or "").replace("oauth2:", "").strip()
                if tk:
                    return tk
            except Exception:
                pass
    return os.environ.get("GITHUB_TOKEN", "").strip()


def gh_api(method, url, token, body=None):
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(url, data=data, method=method, headers={
        "Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json",
        "User-Agent": "S16-AutoDeployer/3.1", "Content-Type": "application/json",
    })
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def push_github_rest_api(root, cfg, zip_names, ts_str, log_fn):
    repo, branch = cfg["github_repo"], cfg["github_branch"]
    if branch.lower() in FORBIDDEN_BRANCHES:
        log_fn(f"[KHOA AN TOAN] Cam day tu dong vao nhanh [{branch}]!")
        return False
    token = load_gh_token(root)
    dep_path = root / "DEPLOY_FILES.json"
    if not token or not dep_path.exists():
        return False
    deploy_files = sorted(set(json.loads(dep_path.read_text(encoding="utf-8"))))
    base_url = f"https://api.github.com/repos/{repo}"
    try:
        repo_info = gh_api("GET", base_url, token)
        def_br = repo_info.get("default_branch", "main")
        if branch == def_br:
            log_fn(f"[KHOA AN TOAN] Nhanh [{branch}] trung nhanh chinh [{def_br}] -> Huy day!")
            return False
        try:
            head_sha = gh_api("GET", f"{base_url}/git/ref/heads/{branch}", token)["object"]["sha"]
        except urllib.error.HTTPError:
            head_sha = gh_api("GET", f"{base_url}/git/ref/heads/{def_br}", token)["object"]["sha"]
            gh_api("POST", f"{base_url}/git/refs", token, {"ref": f"refs/heads/{branch}", "sha": head_sha})

        base_tree = gh_api("GET", f"{base_url}/git/commits/{head_sha}", token)["tree"]["sha"]
        remote_tree = gh_api("GET", f"{base_url}/git/trees/{base_tree}?recursive=1", token).get("tree", [])
        remote_blobs = {t["path"]: t["sha"] for t in remote_tree if t.get("type") == "blob"}

        full_tree = []
        to_upload = []
        deploy_set = set(deploy_files)
        removed_paths = sorted(p for p in remote_blobs if p not in deploy_set)
        for rel in deploy_files:
            fp = root / rel
            if not fp.is_file():
                log_fn(f"[GIT API] Thieu tep trong DEPLOY_FILES.json: {rel}")
                return False
            raw = fp.read_bytes()
            if fp.suffix.lower() not in (".webp", ".png", ".jpg", ".ico"):
                if SECRET_RX.search(raw.decode("utf-8", errors="ignore")):
                    log_fn(f"[CHAN BAO MAT] Phat hien chuoi bi mat trong {rel}!")
                    return False
            git_sha = hashlib.sha1(f"blob {len(raw)}\0".encode() + raw).hexdigest()
            if remote_blobs.get(rel) == git_sha:
                full_tree.append({"path": rel, "mode": "100644", "type": "blob", "sha": git_sha})
            else:
                to_upload.append((rel, raw))
        uploaded_cnt = len(to_upload)
        if uploaded_cnt:
            log_fn(f"[6A/7 GITHUB] Dang tai len {uploaded_cnt} tep moi/thay doi (6 luong song song)...")
            def _up_one(item):
                rel_i, raw_i = item
                b = gh_api("POST", f"{base_url}/git/blobs", token, {
                    "content": base64.b64encode(raw_i).decode("ascii"), "encoding": "base64"
                })
                return {"path": rel_i, "mode": "100644", "type": "blob", "sha": b["sha"]}
            done_u = 0
            with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
                for res_b in ex.map(_up_one, to_upload):
                    full_tree.append(res_b)
                    done_u += 1
                    if done_u % 25 == 0 or done_u == uploaded_cnt:
                        log_fn(f"  [6A/7] Tien do tai GitHub: {done_u}/{uploaded_cnt} tep ({int(done_u * 100 / uploaded_cnt)}%)...")

        if uploaded_cnt == 0 and not removed_paths:
            log_fn(f"[6A/7 GITHUB] Nhanh [{branch}] da sach va khop 100% ({len(deploy_files)} tep), khong co thay doi moi.")
            return True
        # Tao cay thu muc SACH (khong dung base_tree) -> tu dong xoa sach tep thua/cu tren nhanh staging!
        new_tree = gh_api("POST", f"{base_url}/git/trees", token, {"tree": full_tree})
        msg = f"1-click S16 clean-sync (+{uploaded_cnt}/-{len(removed_paths)} | {', '.join(zip_names[:2]) or 'master'}) [{ts_str}]"
        new_cm = gh_api("POST", f"{base_url}/git/commits", token, {"message": msg, "tree": new_tree["sha"], "parents": [head_sha]})
        gh_api("PATCH", f"{base_url}/git/refs/heads/{branch}", token, {"sha": new_cm["sha"], "force": False})
        log_fn(f"[6A/7 GITHUB] Da dong bo SACH {repo} [{branch}]: cap nhat {uploaded_cnt} tep, don sach {len(removed_paths)} tep thua! Vercel dang tu build (~30-60s).")
        return True
    except Exception as e:
        log_fn(f"[6A/7 GITHUB API LOI] {str(e)[:220]}")
        return False


def auto_push_github(root, cfg, zip_names, ts_str, log_fn):
    branch = cfg["github_branch"]
    if (root / ".git").exists() and shutil.which("git"):
        cur = subprocess.run(["git", "branch", "--show-current"], cwd=str(root), capture_output=True, text=True).stdout.strip()
        if cur and cur.lower() not in FORBIDDEN_BRANCHES and cur == branch:
            subprocess.run(["git", "add", "-A"], cwd=str(root))
            st = subprocess.run(["git", "status", "--porcelain"], cwd=str(root), capture_output=True, text=True).stdout.strip()
            if not st:
                log_fn(f"[6A/7 GIT] Nhanh [{cur}] khong co thay doi moi.")
                return True
            msg = f"1-click S16 ({', '.join(zip_names[:2]) or 'full-sync'}) [{ts_str}]"
            subprocess.run(["git", "commit", "-m", msg], cwd=str(root), capture_output=True, text=True)
            rp = subprocess.run(["git", "push", "origin", cur], cwd=str(root), capture_output=True, text=True)
            if rp.returncode == 0:
                log_fn(f"[6A/7 GIT] Da day thanh cong len GitHub [{cur}]!")
                return True
            log_fn("[6A/7 GIT] git push loi -> Chuyen sang GitHub REST API...")

    if push_github_rest_api(root, cfg, zip_names, ts_str, log_fn):
        return True
    # Direct GitHub REST API / Git only (legacy .bat removed in Pha D)
    log_fn("[6A/7 GITHUB] THAT BAI: Hay chay 1_CAI_DAT_LAN_DAU.bat de luu GitHub Token.")
    return False


def find_clasp_cmd():
    if os.name == "nt":
        for cand in (
            Path(os.environ.get("APPDATA", "")) / "npm" / "clasp.cmd",
            Path(os.environ.get("PROGRAMFILES", "")) / "nodejs" / "clasp.cmd",
        ):
            if cand.exists():
                return ["cmd", "/c", str(cand)]
        c_cmd = shutil.which("clasp.cmd") or shutil.which("clasp.exe") or shutil.which("clasp")
        if c_cmd:
            return ["cmd", "/c", c_cmd] if c_cmd.lower().endswith((".cmd", ".bat")) else [c_cmd]
        npx = shutil.which("npx.cmd") or shutil.which("npx")
        if npx:
            return ["cmd", "/c", npx, "--yes", "@google/clasp"]
        return None
    c = shutil.which("clasp")
    if c:
        return [c]
    npx = shutil.which("npx")
    return [npx, "--yes", "@google/clasp"] if npx else None


def find_live_deployment_id(clasp_cmd, stage_dir):
    rl = subprocess.run(clasp_cmd + ["deployments"], cwd=str(stage_dir), capture_output=True, text=True, encoding="utf-8", errors="replace")
    if rl.returncode != 0:
        return ""
    cands = [
        m.group(1)
        for ln in (rl.stdout or "").splitlines()
        if "@HEAD" not in ln
        for m in [re.search(r"(AKfycb[A-Za-z0-9_\-]+)", ln)]
        if m
    ]
    return cands[-1] if cands else ""



def backend_gas_fingerprint(root, script_id, deploy_id):
    h = hashlib.sha256()
    h.update(f"{script_id}|{deploy_id}\n".encode("utf-8"))
    be_dir = Path(root) / "backend"
    if be_dir.is_dir():
        for f in sorted(be_dir.glob("*.gs")):
            h.update(f.name.encode("utf-8"))
            h.update(b":")
            h.update(hashlib.sha256(f.read_bytes()).hexdigest().encode("ascii"))
            h.update(b"\n")
    return h.hexdigest()

def auto_deploy_gas(root, cfg, ts_str, log_fn, force_gas=False):
    script_id = cfg.get("gas_script_id", "").strip()
    dep_cfg = cfg.get("gas_deploy_id", "").strip()
    sha_file = Path(root) / ".s16_last_gas_sha.txt"
    cur_sha = backend_gas_fingerprint(root, script_id, dep_cfg)
    if not force_gas and sha_file.is_file() and sha_file.read_text(encoding="utf-8", errors="ignore").strip() == cur_sha:
        gs_n = len(list((Path(root) / "backend").glob("*.gs")))
        log_line_msg = f"[6B/7 GAS] {gs_n} tep .gs khop 100% ban da day gan nhat -> Bo qua clasp push (tiet kiem ~20s)!"
        log_fn(log_line_msg)
        return True
    clasp_cmd = find_clasp_cmd()
    clasprc = Path.home() / ".clasprc.json"
    if clasp_cmd and clasprc.exists() and len(script_id) >= 20:
        stage = root / ".s16_clasp_stage"
        if stage.exists():
            shutil.rmtree(stage, ignore_errors=True)
        stage.mkdir(parents=True, exist_ok=True)
        try:
            gs_cnt = 0
            for f in sorted((root / "backend").glob("*.gs")):
                shutil.copy2(f, stage / f.name)
                gs_cnt += 1
            (stage / "appsscript.json").write_text(json.dumps({
                "timeZone": "Asia/Ho_Chi_Minh", "dependencies": {},
                "exceptionLogging": "STACKDRIVER", "runtimeVersion": "V8",
                "webapp": {"executeAs": "USER_DEPLOYING", "access": "ANYONE_ANONYMOUS"}
            }, indent=2), encoding="utf-8")
            (stage / ".clasp.json").write_text(json.dumps({"scriptId": script_id, "rootDir": "."}, indent=2), encoding="utf-8")
            log_fn(f"[6B/7 GAS] Dang day tron bo {gs_cnt} tep .gs len Apps Script ({script_id[:12]}...)...")
            rp = subprocess.run(clasp_cmd + ["push", "--force"], cwd=str(stage), capture_output=True, text=True, encoding="utf-8", errors="replace")
            if rp.returncode != 0:
                log_fn(f"[6B/7 GAS LOI PUSH] {(rp.stderr or rp.stdout).strip()[:240]}")
                return False

            dep_id = cfg.get("gas_deploy_id", "").strip() or find_live_deployment_id(clasp_cmd, stage)
            desc = f"S16 1-Click {ts_str}"
            if dep_id:
                rd = subprocess.run(clasp_cmd + ["deploy", "-i", dep_id, "-d", desc], cwd=str(stage), capture_output=True, text=True, encoding="utf-8", errors="replace")
                if rd.returncode != 0:
                    alt_id = find_live_deployment_id(clasp_cmd, stage)
                    if alt_id and alt_id != dep_id:
                        dep_id = alt_id
                        rd = subprocess.run(clasp_cmd + ["deploy", "-i", dep_id, "-d", desc], cwd=str(stage), capture_output=True, text=True, encoding="utf-8", errors="replace")
                if rd.returncode != 0:
                    log_fn(f"[6B/7 GAS LOI DEPLOY] {(rd.stderr or rd.stdout).strip()[:240]}")
                    return False
                (root / ".s16_gas_deploy_id").write_text(dep_id + "\n", encoding="utf-8")
                sha_file.write_text(backend_gas_fingerprint(root, script_id, dep_id) + "\n", encoding="utf-8")
                log_fn(f"[6B/7 GAS] THANH CONG 100%! Da day {gs_cnt} tep .gs & cap nhat Deployment ID ({dep_id[:14]}...) GIU NGUYEN link /exec!")
                return True

            rd_new = subprocess.run(clasp_cmd + ["deploy", "-d", desc], cwd=str(stage), capture_output=True, text=True, encoding="utf-8", errors="replace")
            if rd_new.returncode == 0:
                m_new = re.search(r"(AKfycb[A-Za-z0-9_\-]+)", rd_new.stdout or "")
                if m_new:
                    (root / ".s16_gas_deploy_id").write_text(m_new.group(1) + "\n", encoding="utf-8")
                sha_file.write_text(cur_sha + "\n", encoding="utf-8")
                log_fn(f"[6B/7 GAS] Da day {gs_cnt} tep .gs va tao ban trien khai Web App thanh cong!")
                return True
            log_fn(f"[6B/7 GAS] Da day {gs_cnt} tep .gs (can bat Web App 1 lan tren GAS).")
            return True
        finally:
            shutil.rmtree(stage, ignore_errors=True)

    # Direct Google clasp push + deploy only (legacy .bat removed in Pha D)
    log_fn("[6B/7 GAS] THAT BAI: Hay bam 1_CAI_DAT_LAN_DAU.bat de dang nhap clasp 1 lan.")
    return False


def run_health_checks(root, cfg, log_fn):
    urls = [("Vercel Staging", cfg.get("vercel_staging_url", ""))]
    bc_p = root / "build-config.json"
    if bc_p.exists():
        try:
            sb = json.loads(bc_p.read_text(encoding="utf-8")).get("sandbox_api_url", "")
            if sb:
                urls.append(("GAS Sandbox /exec", sb + "?mode=ping"))
        except Exception:
            pass
    for lbl, url in urls:
        if not url:
            continue
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "S16-Health/3.1"})
            with urllib.request.urlopen(req, timeout=12) as resp:
                log_fn(f"[7/7 HEALTH] {lbl}: HTTP {resp.getcode()}")
        except Exception as e:
            log_fn(f"[7/7 HEALTH] {lbl}: Chua ket noi duoc ({str(e)[:80]})")
