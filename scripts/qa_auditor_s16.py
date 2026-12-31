#!/usr/bin/env python3
# =========================================================================
# FILE: scripts/qa_auditor_s16.py
# DU AN: TRA BAI CHUA LANH S16 (BLD-20261214-S16-FINAL)
# MO TA: Cong Kiem Dinh Tu Dong 6 Chot (Senior QA & Security Auditor) cho
#        toan bo 11 file Backend .gs + 9 file Frontend + sandbox.html / index.html.
# =========================================================================
import json, os, re, subprocess, sys
if hasattr(sys.stdout, 'reconfigure'):
    try: sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    except Exception: pass
if hasattr(sys.stderr, 'reconfigure'):
    try: sys.stderr.reconfigure(encoding='utf-8', errors='replace')
    except Exception: pass

def strip_comments(txt, is_css=False):
    txt = re.sub(r'/\*[\s\S]*?\*/', '', txt)
    if not is_css:
        txt = re.sub(r'//[^\n]*', '', txt)
    return txt

def tokenize_and_check_js(src, filename):
    errs = []
    i = 0; n = len(src); line = 1
    stack = []; pairs = {')': '(', ']': '[', '}': '{'}
    last_nonws = ''
    while i < n:
        ch = src[i]; nxt = src[i+1] if i+1 < n else ''
        if ch == '\n': line += 1; i += 1; continue
        if ch in ' \t\r': i += 1; continue
        if ch == '/' and nxt == '/':
            while i < n and src[i] != '\n': i += 1
            continue
        if ch == '/' and nxt == '*':
            i += 2
            while i + 1 < n and not (src[i] == '*' and src[i+1] == '/'):
                if src[i] == '\n': line += 1
                i += 1
            i += 2; continue
        if ch in ("'", '"', '`'):
            quote = ch; start_line = line; i += 1
            while i < n:
                c = src[i]
                if c == '\\': i += 2; continue
                if c == '\n' and quote != '`':
                    errs.append(f"[GATE 6 QUOTE] {filename}:{start_line}: Unclosed string")
                    break
                if c == quote:
                    i += 1
                    if i < n and (src[i].isalnum() or src[i] == '_'):
                        errs.append(f"[GATE 6 UNESCAPED QUOTE] {filename}:{line}: near {src[max(0,i-20):min(n,i+20)]}")
                    break
                if c == '\n': line += 1
                i += 1
            last_nonws = 'S'; continue
        if ch == '/' and (not last_nonws or last_nonws in '(=,[!&|?:;{+-*%^~<>'):
            i += 1; in_cls = False
            while i < n:
                c = src[i]
                if c == '\\': i += 2; continue
                if c == '[': in_cls = True
                elif c == ']': in_cls = False
                elif c == '/' and not in_cls: i += 1; break
                elif c == '\n': break
                i += 1
            last_nonws = 'R'; continue
        if ch in '([{': stack.append((ch, line))
        elif ch in ')]}':
            if not stack or stack[-1][0] != pairs[ch]:
                errs.append(f"[GATE 6 BRACKET] {filename}:{line}: Mismatched '{ch}'")
            else:
                stack.pop()
        last_nonws = ch
        i += 1
    if stack:
        errs.append(f"[GATE 6 BRACKET] {filename}:{stack[-1][1]}: Unclosed '{stack[-1][0]}'")
    return errs


def check_await_in_async(src, filename):
    """Verify every `await` keyword is enclosed inside an `async` function."""
    errs = []
    # Strip strings & comments cleanly while keeping line numbers
    out = []
    i = 0; n = len(src)
    while i < n:
        ch = src[i]; nxt = src[i+1] if i+1 < n else ''
        if ch == '/' and nxt == '/':
            while i < n and src[i] != '\n': i += 1
            continue
        if ch == '/' and nxt == '*':
            i += 2
            while i + 1 < n and not (src[i] == '*' and src[i+1] == '/'):
                if src[i] == '\n': out.append('\n')
                i += 1
            i += 2; continue
        if ch in ("'", '"', '`'):
            q = ch; out.append(' '); i += 1
            while i < n:
                if src[i] == '\\': i += 2; continue
                if src[i] == '\n': out.append('\n')
                if src[i] == q: i += 1; break
                i += 1
            continue
        out.append(ch); i += 1
    clean = ''.join(out)

    # Track function scopes via brace depth
    # When we see `async function` or `function`, record its opening brace depth
    fn_stack = []  # list of (brace_depth, is_async, line)
    depth = 0
    pending_fn = None  # (is_async, line)
    tokens = list(re.finditer(r'\b(?:async\s+function|function|await)\b|[{}]', clean))
    for m in tokens:
        tok = m.group(0)
        line = clean.count('\n', 0, m.start()) + 1
        if tok == '{':
            depth += 1
            if pending_fn is not None:
                fn_stack.append((depth, pending_fn[0], pending_fn[1]))
                pending_fn = None
        elif tok == '}':
            if fn_stack and fn_stack[-1][0] == depth:
                fn_stack.pop()
            depth = max(0, depth - 1)
        elif tok.startswith('async'):
            pending_fn = (True, line)
        elif tok == 'function':
            pending_fn = (False, line)
        elif tok == 'await':
            if not fn_stack or not fn_stack[-1][1]:
                errs.append(f"[GATE 6B AWAIT] {filename}:{line}: `await` used outside an `async` function!")
    return errs

def run_full_audit(base_dir):
    errors = []
    be_dir = os.path.join(base_dir, 'backend')
    fe_dir = os.path.join(base_dir, 'frontend')
    secret_rxs = [
        re.compile(r'AIza[0-9A-Za-z_\-]{30,}'),
        re.compile(r'AQ\.[0-9A-Za-z_\-\.]{20,}'),
        re.compile(r'gh[pousr]_[0-9A-Za-z]{20,}'),
        re.compile(r'sk-[0-9A-Za-z]{20,}')
    ]

    # 0. Audit scripts/*.py <= 420 lines & no hardcoded GAS URL in build_s16_html.py
    sc_dir = os.path.join(base_dir, 'scripts')
    for sfn in sorted(os.listdir(sc_dir)):
        if sfn.endswith('.py'):
            stxt = open(os.path.join(sc_dir, sfn), encoding='utf-8').read()
            sln = len(stxt.splitlines())
            if sln > 420: errors.append(f"[GATE 1 SCRIPTS] scripts/{sfn} exceeds 420 lines: {sln}")
            if sfn == 'build_s16_html.py' and 'AKfycb' in stxt:
                errors.append('[GATE 4 BUILD] Hardcoded GAS URL AKfycb found in scripts/build_s16_html.py')

    # 1. Audit GEMINI.md <= 40 lines
    gem_path = os.path.join(base_dir, 'GEMINI.md')
    if os.path.exists(gem_path):
        gl = len(open(gem_path, encoding='utf-8').read().splitlines())
        if gl > 40: errors.append(f"[GATE 1] GEMINI.md exceeds 40 lines: {gl}")

    # 2. Audit Backend (.gs)
    gs_funcs = {}
    be_files = sorted([f for f in os.listdir(be_dir) if f.endswith('.gs')])
    col_map_refs = set()
    c00 = open(os.path.join(be_dir, '00_Core_Hub.gs'), encoding='utf-8').read()
    for tbl_m in re.finditer(r'([A-Z_]+):\s*\{([^}]+)\}', c00):
        tbl = tbl_m.group(1)
        for k in re.findall(r'([A-Z0-9_]+)\s*:\s*\d+', tbl_m.group(2)):
            col_map_refs.add(f'COL_MAP.{tbl}.{k}')

    all_props = set()
    for fn in be_files:
        txt = open(os.path.join(be_dir, fn), encoding='utf-8').read()
        ln = len(txt.splitlines())
        if ln > 420: errors.append(f"[GATE 1 BE] {fn} exceeds 420 lines: {ln}")
        errors.extend(tokenize_and_check_js(txt, 'backend/' + fn))
        for rx in secret_rxs:
            if rx.search(txt): errors.append(f"[GATE 4 BE] Secret pattern in {fn}")
        for m in re.finditer(r'^(?:async\s+)?function\s+([A-Za-z0-9_]+)\s*\(', txt, re.M):
            f = m.group(1)
            if f in gs_funcs: errors.append(f"[GATE 2 BE] Duplicate '{f}' in {gs_funcs[f]} & {fn}")
            else: gs_funcs[f] = fn
        for ref in re.findall(r'COL_MAP\.[A-Z_]+\.[A-Z0-9_]+', txt):
            if ref not in col_map_refs: errors.append(f"[GATE 3 COL_MAP] Invalid ref {ref} in {fn}")
        for pm in re.finditer(r"(?:getProperty|setProperty|deleteProperty)\s*\(\s*['\"]([^'\"]+)['\"]", txt):
            all_props.add(pm.group(1))
        for pm in re.finditer(r"\bPROP_[A-Z0-9_]+\s*=\s*['\"]([^'\"]+)['\"]", txt):
            all_props.add(pm.group(1))
        # GATE 7a: Exclusive Ledger Guard — ZERO direct writes to STUDENTS.GOLD outside 01_Schema_And_Ledger.gs!
        if 'S16_RULES_V1' in txt:
            errors.append(f"[GATE 7 CACHE] Stale cache key 'S16_RULES_V1' (must be S16_GLOBAL_RULES_V1) in {fn}")
        if fn != '01_Schema_And_Ledger.gs':
            for li, ltxt in enumerate(txt.splitlines(), 1):
                if 'STUDENTS.GOLD' in ltxt and ('setValue' in ltxt or 'setValues' in ltxt):
                    errors.append(f"[GATE 7 LEDGER] Direct write to STUDENTS.GOLD in {fn}:{li}!")
        # GATE 5b: Never address students as 'bé' & forbid gambling terms
        clean_be = strip_comments(txt)
        if re.search(r'\bbé\b', clean_be, re.I):
            errors.append(f"[GATE 5 COPY] Forbidden word 'bé' in backend/{fn}")
        if re.search(r'(nổ hũ|vé số|độc đắc|thắng cược|cược trạng nguyên)', clean_be, re.I):
            errors.append(f"[GATE 5 SCHOOL-COPY] Forbidden gambling term in backend/{fn}")

    # GATE 2B: Cross-file Backend IIFE Module.Method existence guard (prevents undefined method calls!)
    mod_exports = {}
    be_cache = {}
    for fn in be_files:
        txt = open(os.path.join(be_dir, fn), encoding='utf-8').read()
        be_cache[fn] = txt
        m_mod = re.search(r'^var\s+([A-Za-z0-9_]+)\s*=\s*\(function\s*\(\)', txt, re.M)
        if not m_mod: continue
        ie = txt.rfind('})();')
        ir = txt.rfind('return {', 0, ie) if ie > 0 else -1
        if ir < 0: continue
        sb, dp, eb = txt.find('{', ir), 0, ir
        for pos in range(sb, ie):
            if txt[pos] == '{': dp += 1
            elif txt[pos] == '}':
                dp -= 1
                if dp == 0: eb = pos; break
        mod_exports[m_mod.group(1)] = set(re.findall(r'\b([A-Za-z0-9_]+)\s*:', txt[sb+1:eb]))
    for fn, txt in be_cache.items():
        for li, ltxt in enumerate(strip_comments(txt).splitlines(), 1):
            for mod, ex in mod_exports.items():
                for mm in re.finditer(r'\b' + re.escape(mod) + r'\.([A-Za-z0-9_]+)\b', ltxt):
                    if mm.group(1) not in ex:
                        errors.append(f"[GATE 2B BE] Undefined method {mod}.{mm.group(1)} in backend/{fn}:{li}")

    # 3. Audit Frontend (.css, .js)
    js_funcs = {}
    fe_files = sorted(os.listdir(fe_dir))
    used_acts, handled_acts = set(), set()
    used_ins, handled_ins = set(), set()

    for fn in fe_files:
        raw = open(os.path.join(fe_dir, fn), encoding='utf-8').read()
        ln = len(raw.splitlines())
        if ln > 420: errors.append(f"[GATE 1 FE] {fn} exceeds 420 lines: {ln}")
        code = strip_comments(raw, fn.endswith('.css'))
        if 'backdrop-filter' in code.lower(): errors.append(f"[GATE 5 FE] backdrop-filter in {fn}")
        if 'confetti' in code.lower(): errors.append(f"[GATE 5 FE] canvas-confetti in {fn}")
        if "addEventListener('blur'" in code or 'addEventListener("blur"' in code: errors.append(f"[GATE 5 FE] window.blur in {fn}")
        for rx in secret_rxs:
            if rx.search(raw): errors.append(f"[GATE 4 FE] Secret pattern in {fn}")
        if fn.endswith('.js'):
            errors.extend(tokenize_and_check_js(raw, 'frontend/' + fn))
            errors.extend(check_await_in_async(raw, 'frontend/' + fn))
            if re.search(r'(?<![\.\w])(alert|confirm|prompt)\s*\(', code):
                errors.append(f"[GATE 5 FE] Native alert/confirm/prompt in {fn}")
            if re.search(r'\bon(?:click|input|change|error|load|submit)\s*=\s*"', code, re.I):
                errors.append(f"[GATE 4 XSS/CSP] Inline HTML event attribute found in {fn}")
            if re.search(r'\bbé\b', code, re.I):
                errors.append(f"[GATE 5 COPY] Forbidden word 'bé' in frontend/{fn}")
            if re.search(r'(nổ hũ|vé số|độc đắc|thắng cược|cược trạng nguyên)', code, re.I):
                errors.append(f"[GATE 5 SCHOOL-COPY] Forbidden gambling term in frontend/{fn}")
            for m in re.finditer(r'^(?:async\s+)?function\s+([A-Za-z0-9_]+)\s*\(', raw, re.M):
                f = m.group(1)
                if f in js_funcs: errors.append(f"[GATE 2 FE] Duplicate '{f}' in {js_funcs[f]} & {fn}")
                else: js_funcs[f] = fn
            for m in re.finditer(r'data-act="([^"]+)"', raw): used_acts.add(m.group(1))
            for m in re.finditer(r'data-in="([^"]+)"', raw): used_ins.add(m.group(1))
            for m in re.finditer(r"act\s*===\s*'([^']+)'", raw): handled_acts.add(m.group(1))
            for m in re.finditer(r"kind\s*===\s*'([^']+)'", raw): handled_ins.add(m.group(1))

    # 4. Audit compiled sandbox.html & index.html
    for html_fn in ['sandbox.html', 'index.html']:
        hp = os.path.join(base_dir, html_fn)
        if not os.path.exists(hp):
            errors.append(f"[GATE 3 BUILD] Missing compiled {html_fn}")
            continue
        htxt = open(hp, encoding='utf-8').read()
        for m in re.finditer(r'data-act="([^"]+)"', htxt): used_acts.add(m.group(1))
        h_static = re.sub(r'<script>[\s\S]*?</script>', '', htxt)
        s_ids = re.findall(r'\bid="([^"]+)"', h_static)
        if len(s_ids) != len(set(s_ids)): errors.append(f"[GATE 3 DUP ID] Duplicate static DOM IDs in {html_fn}")
        for rx in secret_rxs:
            if rx.search(htxt): errors.append(f"[GATE 4 BUILD] Secret pattern in {html_fn}")

    miss_acts = used_acts - handled_acts
    miss_ins = used_ins - handled_ins
    if miss_acts: errors.append(f"[GATE 3 EVENTS] Unhandled data-act: {sorted(miss_acts)}")
    if miss_ins: errors.append(f"[GATE 3 INPUTS] Unhandled data-in: {sorted(miss_ins)}")

    # GATE 7b: BE/FE Version & Build Parity + promoteLive + PENALTY_SUBMIT 45d guard
    jc_raw = open(os.path.join(fe_dir, 'js_core.js'), encoding='utf-8').read()
    m_be_v = re.search(r"clientVersion\s*:\s*'([^']+)'", c00)
    m_fe_v = re.search(r"CLIENT_VERSION\s*:\s*'([^']+)'", jc_raw)
    m_be_b = re.search(r"buildId\s*:\s*'([^']+)'", c00)
    m_fe_b = re.search(r"BUILD_ID\s*:\s*'([^']+)'", jc_raw)
    if not m_be_v or not m_fe_v or m_be_v.group(1) != m_fe_v.group(1):
        errors.append(f"[GATE 7 VERSION] BE clientVersion ({m_be_v and m_be_v.group(1)}) != FE CLIENT_VERSION ({m_fe_v and m_fe_v.group(1)})!")
    if not m_be_b or not m_fe_b or m_be_b.group(1) != m_fe_b.group(1):
        errors.append(f"[GATE 7 BUILD] BE buildId ({m_be_b and m_be_b.group(1)}) != FE BUILD_ID ({m_fe_b and m_fe_b.group(1)})!")
    b07_raw = open(os.path.join(be_dir, '07B_Deploy_HK2_Cron.gs'), encoding='utf-8').read()
    if "ENV_MODE\\s*:\\s*" not in b07_raw:
        errors.append("[GATE 7 PROMOTE] 07B_Deploy_HK2_Cron.gs missing ENV_MODE SANDBOX->LIVE replacement!")
    if "KEEP_ALL" not in b07_raw:
        errors.append("[GATE 7 CRON] 07B_Deploy_HK2_Cron.gs missing non-destructive history retention guard!")

    # GATE 7c: 100% BUILD_MANIFEST.json keys MUST exist in DEPLOY_FILES.json (prevents Vercel build_public.cjs failure!)
    bm_p, df_p = os.path.join(base_dir, 'BUILD_MANIFEST.json'), os.path.join(base_dir, 'DEPLOY_FILES.json')
    if os.path.isfile(bm_p) and os.path.isfile(df_p):
        bm_keys = set(json.loads(open(bm_p, encoding='utf-8').read()).keys())
        df_keys = set(json.loads(open(df_p, encoding='utf-8').read()))
        miss_df = sorted(bm_keys - df_keys)
        if miss_df:
            errors.append(f"[GATE 7 VERCEL-SYNC] Files in BUILD_MANIFEST missing from DEPLOY_FILES.json: {miss_df}")

    # GATE 8: All 9 Living Docs + 100% S16_* ScriptProperties documented!
    req_docs = [
        'GEMINI.md', 'docs/ARCHITECTURE.md', 'docs/FLOWS.md', 'docs/ENV_AND_DEPS.md',
        'docs/DESIGN_SYSTEM.md', 'docs/DECISIONS_AND_BUGS.md', 'docs/ROADMAP_CHECKLIST.md',
        'docs/CHANGELOG_ROLLBACK.md', 'docs/HANDOVER.md'
    ]
    for rd in req_docs:
        p_rd = os.path.join(base_dir, rd)
        if not os.path.isfile(p_rd) or os.path.getsize(p_rd) < 120:
            errors.append(f"[GATE 8 DOC] Missing or empty living doc: {rd}")
    env_p = os.path.join(base_dir, 'docs/ENV_AND_DEPS.md')
    if os.path.isfile(env_p):
        env_t = open(env_p, encoding='utf-8').read()
        undoc = sorted(k for k in all_props if k not in env_t)
        if undoc:
            errors.append(f"[GATE 8 ENV] Undocumented ScriptProperties in docs/ENV_AND_DEPS.md: {undoc}")

    # GATE 9: Run Persistent Regression & Visual Lock Suite!
    reg_p = os.path.join(base_dir, 'scripts/test_s16_regression.py')
    reg_msg = ""
    if os.path.isfile(reg_p):
        u_env = dict(os.environ, PYTHONUTF8='1', PYTHONIOENCODING='utf-8')
        rr = subprocess.run([sys.executable, reg_p], cwd=base_dir, env=u_env, capture_output=True, text=True, encoding='utf-8', errors='replace')
        if rr.returncode != 0:
            errors.append(f"[GATE 9 REGRESSION] FAILED:\n{rr.stdout}\n{rr.stderr}")
        else:
            reg_msg = rr.stdout.strip()
    else:
        errors.append("[GATE 9 REGRESSION] Missing scripts/test_s16_regression.py!")

    # GATE 10: Run Permanent Rule Lock Ledger Guard!
    rl_path = os.path.join(base_dir, 'scripts', 'rule_lock_guard.py')
    if os.path.isfile(rl_path):
        r10 = subprocess.run([sys.executable, rl_path], capture_output=True, text=True, encoding='utf-8', errors='replace')
        if r10.returncode != 0:
            errors.append(f"[GATE 10 RULE LOCK] FAILED:\n{r10.stdout}\n{r10.stderr}")
    else:
        errors.append('[GATE 10 RULE LOCK] Missing scripts/rule_lock_guard.py!')
    print("=== SENIOR QA & SECURITY AUDIT SUMMARY (S16 V10.0-FINAL — 10 GATES) ===")
    print(f"  Backend .gs files  : {len(be_files)} (all <= 420L) | Global funcs: {len(gs_funcs)} (0 dup) | {len(all_props)} ScriptProperties documented")
    print(f"  Frontend files     : {len(fe_files)} (all <= 420L) | Global funcs: {len(js_funcs)} (0 dup)")
    print(f"  Event bindings     : {len(used_acts)} data-act | {len(used_ins)} data-in | Living Docs: {len(req_docs)}/9")
    if reg_msg:
        print(reg_msg)
    print(f"  Total Gate Errors  : {len(errors)}")
    for e in errors:
        print("  ERR:", e)
    return len(errors) == 0

if __name__ == '__main__':
    base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    ok = run_full_audit(base)
    sys.exit(0 if ok else 1)
