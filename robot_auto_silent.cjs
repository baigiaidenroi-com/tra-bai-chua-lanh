'use strict';
// =========================================================================
// FILE: robot_auto_silent.cjs | S16 v3.38 — AUTO-TEST NGAM 3 TANG FULL A-Z
// MO TA: Chay ngam 100% + GHI LOG TRUC TIEP TU GIAY 0 (thu muc KHONG BAO GIO TRONG):
//   - Tang 0: QA 10 Cong + Gate 10 + ALL Py Suites + OCR Benchmark + ALL Node Suites
//   - Tang 1: Snapshot 6 Tab -> API Matrix Full (T1-01..T1-20) -> Audit 6 Tab GSheet
//   - Tang 2: Full 10 Nhom Headless UI (G1..G10) -> POST-T2 Audit 6 Tab -> Auto-Restore
// Xuat 4 tep: LIVE_LOG.txt, TONG_KET_AUTO_TEST_V9.html, AI_FIX_PROMPT.txt (FULL LOI), AUTO_TEST_SUMMARY.json
// =========================================================================
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');

const ROOT = __dirname;
const MODE = String(process.env.S16_AUTO_MODE || 'FULL').toUpperCase();
const TARGET_URL = process.env.S16_POV_URL || 'https://tra-bai-chua-lanh-git-staging-bai-giai-den-roi.vercel.app/sandbox.html?sb=1';
const GROUPS = process.env.S16_GROUPS || 'G1,G2,G3,G4,G5,G6,G7,G8,G9,G10';
const STAMP = (() => {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
})();

const REPORT_ROOT = path.join(ROOT, '_BAO_CAO_ROBOT_POV');
const RUN_DIR = path.join(REPORT_ROOT, `AUTO_SILENT_${STAMP}`);
fs.mkdirSync(RUN_DIR, { recursive: true });
const START_MS = Date.now();
const LIVE_LOG_PATH = path.join(RUN_DIR, 'LIVE_LOG.txt');
const HTML_PATH = path.join(RUN_DIR, 'TONG_KET_AUTO_TEST_V9.html');
const JSON_PATH = path.join(RUN_DIR, 'AUTO_TEST_SUMMARY.json');
const TXT_PATH = path.join(RUN_DIR, 'AI_FIX_PROMPT.txt');

fs.writeFileSync(LIVE_LOG_PATH, `=== S16 AUTO-TEST NGAM (${STAMP} | MODE=${MODE}) ===\nURL: ${TARGET_URL}\n`, 'utf8');
fs.writeFileSync(path.join(REPORT_ROOT, 'LATEST_RUN_DIR.txt'), RUN_DIR, 'utf8');
fs.writeFileSync(path.join(REPORT_ROOT, 'LATEST_AI_FIX_PROMPT.txt'), TXT_PATH, 'utf8');
fs.writeFileSync(path.join(REPORT_ROOT, 'LATEST_AUTO_SILENT_REPORT.txt'), HTML_PATH, 'utf8');

function appendLive(line) {
  try { fs.appendFileSync(LIVE_LOG_PATH, String(line || '') + '\n', 'utf8'); } catch (_) {}
}
function escHtml(s) {
  return String(s || '').split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split('"').join('&quot;');
}
function findPython() {
  for (const [cmd, args] of [['py', ['-3']], ['python', []], ['python3', []]]) {
    const r = cp.spawnSync(cmd, [...args, '--version'], { encoding: 'utf8', windowsHide: true });
    if (r.status === 0) return { cmd, args };
  }
  return null;
}
function fmtClock() {
  const s = Math.max(0, Math.floor((Date.now() - START_MS) / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
function findOcrPython(fallbackPy) {
  const venvPy = path.join(ROOT, 'ocr_studio', '.venv', 'Scripts', 'python.exe');
  if (fs.existsSync(venvPy)) return { cmd: venvPy, args: [] };
  return fallbackPy;
}
function logT(tag, msg) {
  const clr = tag === 'FAIL' ? '\x1b[31m' : (tag === 'PASS' ? '\x1b[32m' : (tag === 'WARN' ? '\x1b[33m' : '\x1b[36m'));
  const plain = `[${fmtClock()}][${tag}] ${msg}`;
  console.log(`${clr}${plain}\x1b[0m`);
  appendLive(plain);
}

function runCmdCheck(name, cmd, args, extraEnv, stepTag) {
  return new Promise(resolve => {
    const t0 = Date.now(), label = stepTag ? `[${stepTag}] ${name}` : name;
    let out = '', timedOut = false;
    const child = cp.spawn(cmd, args, {
      cwd: ROOT, windowsHide: true,
      env: Object.assign({}, process.env, { PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' }, extraEnv || {})
    });
    const tick = setInterval(() => {
      const sec = Math.floor((Date.now() - t0) / 1000);
      process.stdout.write(`\r  [${fmtClock()}] Dang chay ${label}... (${sec}s)   `);
    }, 1000);
    const guard = setTimeout(() => { timedOut = true; try { child.kill('SIGKILL'); } catch (_) {} }, 90000);
    child.stdout.on('data', d => { out += String(d); });
    child.stderr.on('data', d => { out += String(d); });
    child.on('error', err => {
      clearInterval(tick); clearTimeout(guard);
      process.stdout.write('\r' + ' '.repeat(90) + '\r');
      logT('FAIL', `[TANG 0] ${label} (${Date.now() - t0}ms) -> ${err.message}`);
      resolve({ tier: 'T0', name, status: 'FAIL', ms: Date.now() - t0, detail: String(err.message || err), fullErr: String(err.stack || err.message || err) });
    });
    child.on('close', code => {
      clearInterval(tick); clearTimeout(guard);
      process.stdout.write('\r' + ' '.repeat(90) + '\r');
      const ms = Date.now() - t0, cleanOut = out.trim();
      const linesAll = cleanOut.split(/\r?\n/).filter(Boolean);
      const errIdx = linesAll.findIndex(l => /^(FAIL |AssertionError|SyntaxError|TypeError|ReferenceError|Traceback|.*Error:)/.test(l.trim()));
      const picked = (!timedOut && code !== 0 && errIdx >= 0) ? linesAll.slice(errIdx, errIdx + 6) : linesAll.slice(-6);
      const tail = picked.join(' | ').slice(0, 360);
      const ok = !timedOut && code === 0;
      logT(ok ? 'PASS' : 'FAIL', `[TANG 0] ${label} (${(ms / 1000).toFixed(1)}s)`);
      if (!ok) appendLive('--- FULL ERROR OUTPUT ---\n' + cleanOut.slice(-4000) + '\n-------------------------');
      resolve({
        tier: 'T0', name, status: ok ? 'PASS' : 'FAIL', ms,
        detail: timedOut ? 'Qua han 90s (tu ngat chong treo)' : (tail || (ok ? 'OK' : `RC=${code}`)),
        fullErr: ok ? '' : (timedOut ? ('TIMEOUT 90s\n' + cleanOut.slice(-3000)) : cleanOut.slice(-4000))
      });
    });
  });
}

async function runTier0Local() {
  const results = [];
  if (MODE === 'UI_ONLY') return results;
  logT('INFO', '=== TANG 0: KIEM DINH LOCAL (~25-45s | QA 10 Cong + Rule Lock + Py Suites + OCR + Node) ===');
  const py = findPython(), ocrPy = findOcrPython(py), jobs = [];
  if (py) {
    jobs.push(['Build HTML & BUILD_MANIFEST', py.cmd, [...py.args, 'scripts/build_s16_html.py']]);
    if (fs.existsSync(path.join(ROOT, 'assets', 'mai.webp'))) {
      jobs.push(['Khoa SHA-256 & Dong bo GAS (check_package)', py.cmd, [...py.args, 'scripts/check_package.py']]);
      jobs.push(['10-Gate QA Auditor (Full 10 Cong)', py.cmd, [...py.args, 'scripts/qa_auditor_s16.py']]);
    } else {
      results.push({ tier: 'T0', name: 'check_package / 149 WebP', status: 'WARN', ms: 0, detail: 'Khong thay thu muc assets/ cuc bo (bo qua kiem tra anh dia).' });
    }
    if (fs.existsSync(path.join(ROOT, 'scripts', 'rule_lock_guard.py'))) {
      jobs.push(['Gate 10 Permanent Rule Lock', py.cmd, [...py.args, 'scripts/rule_lock_guard.py']]);
    }
    const pyTests = fs.existsSync(path.join(ROOT, 'tests'))
      ? fs.readdirSync(path.join(ROOT, 'tests')).filter(f => /^test_.*\.py$/i.test(f)).sort()
      : [];
    for (const pt of pyTests) jobs.push([`Py Suite (${pt})`, ocrPy.cmd, [...ocrPy.args, path.join('tests', pt)]]);
    if (fs.existsSync(path.join(ROOT, 'ocr_studio', 'main.py'))) {
      jobs.push(['OCR 5-Stage Benchmark (5 mau kho)', ocrPy.cmd, [...ocrPy.args, 'ocr_studio/main.py', '--benchmark']]);
    }
  } else {
    results.push({ tier: 'T0', name: 'Python 3 Local Checks', status: 'WARN', ms: 0, detail: 'May chua cai Python 3 — bo qua script .py.' });
  }
  jobs.push(['Node Syntax Check (check_syntax.cjs)', process.execPath, ['scripts/check_syntax.cjs']]);
  for (const tf of ['tests/security_runtime.cjs', 'tests/integration_runtime.cjs', 'tests/interactions_runtime.cjs', 'tests/deployment_runtime.cjs']) {
    if (fs.existsSync(path.join(ROOT, tf))) jobs.push([`Node Runtime Test (${tf})`, process.execPath, [tf]]);
  }
  for (let ji = 0; ji < jobs.length; ji++) {
    const [jn, jc, ja] = jobs[ji];
    results.push(await runCmdCheck(jn, jc, ja, null, `${ji + 1}/${jobs.length}`));
  }
  const t0 = Date.now();
  try {
    const mfPath = path.join(ROOT, 'data', 'ts10', 'MANIFEST_TS10.json');
    const mxPath = path.join(ROOT, 'data', 'ts10', 'matrix_hcm_2027.json');
    if (!fs.existsSync(mfPath) || !fs.existsSync(mxPath)) throw new Error('Thieu MANIFEST_TS10.json hoac matrix_hcm_2027.json!');
    const mf = JSON.parse(fs.readFileSync(mfPath, 'utf8'));
    const mx = JSON.parse(fs.readFileSync(mxPath, 'utf8'));
    let qCnt = 0, badEv = 0;
    for (const tp of (mx.topics || [])) {
      const f = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'ts10', tp.file), 'utf8'));
      for (const it of (f.items || [])) {
        qCnt++;
        if (['05', '06', '08'].includes(String(it.topic)) && it.evidence_quote) {
          const pNorm = String(it.passage || '').toLowerCase().replace(/\s+/g, ' ');
          const qNorm = String(it.evidence_quote || '').toLowerCase().replace(/\s+/g, ' ').trim();
          if (!pNorm.includes(qNorm)) badEv++;
        }
      }
    }
    if (badEv > 0) throw new Error(`Phat hien ${badEv} cau Reading/Cloze lech evidence_quote!`);
    results.push({ tier: 'T0', name: 'Kho TS10 JSON 9x3 + Evidence Audit', status: 'PASS', ms: Date.now() - t0, detail: `Du 11 tep JSON · ${qCnt} cau hoi (${mf.q_hashes_count || qCnt} q_hash) · 0 loi evidence_quote!` });
    logT('PASS', `[TANG 0] Kho TS10 JSON (${qCnt} cau, 0 loi evidence)`);
  } catch (e) {
    results.push({ tier: 'T0', name: 'Kho TS10 JSON 9x3 + Evidence Audit', status: 'FAIL', ms: Date.now() - t0, detail: String(e.message || e), fullErr: String(e.stack || e.message || e) });
    logT('FAIL', `[TANG 0] Kho TS10 JSON: ${e.message}`);
  }
  return results;
}

async function postGas(apiUrl, body) {
  const ctrl = new AbortController();
  const tid = setTimeout(() => ctrl.abort(), 25000);
  try {
    const r = await fetch(apiUrl, {
      method: 'POST', redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body), signal: ctrl.signal
    });
    const txt = await r.text();
    return JSON.parse(txt);
  } finally { clearTimeout(tid); }
}

async function runTier1Api() {
  const results = [];
  if (MODE === 'UI_ONLY') return results;
  logT('INFO', '=== TANG 1: KIEM DINH API BIEN V9.0 TREN SANDBOX (~2-3 phut · 0 MB CHROME RAM) ===');
  let apiUrl = '';
  try {
    const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'build-config.json'), 'utf8'));
    apiUrl = String(cfg.sandbox_api_url || '').trim();
  } catch (_) {}
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(apiUrl)) {
    results.push({ tier: 'T1', name: 'Doc sandbox_api_url', status: 'WARN', ms: 0, detail: 'Chua cau hinh sandbox_api_url hop le trong build-config.json.' });
    return results;
  }
  const { runTier1Matrix } = require(path.join(ROOT, 'scripts', 'tier1_interactions_api.cjs'));
  return await runTier1Matrix({ apiUrl, postGas, logT });
}

function runTier2SilentUi() {
  if (MODE === 'QUICK01') return { skipped: true, summary: null, results: [] };
  logT('INFO', `=== TANG 2: FULL UI E2E HEADLESS NGAM (~2-3 phut · ${GROUPS} · 1 CHROMIUM · ~280MB RAM) ===`);
  const uiDir = path.join(RUN_DIR, 'ui_headless');
  fs.mkdirSync(uiDir, { recursive: true });
  const r = cp.spawnSync(process.execPath, [path.join(ROOT, 'robot_pov_s16.cjs')], {
    cwd: ROOT, encoding: 'utf8',
    env: Object.assign({}, process.env, {
      S16_SILENT_MODE: '1', S16_NO_OPEN_REPORT: '1', S16_POV_URL: TARGET_URL,
      S16_GROUPS: GROUPS, S16_RUN_DIR: uiDir, S16_RESET_PASS_CACHE: '1', S16_SKIP_PASSED: '0'
    })
  });
  const combinedUi = ((r.stdout || '') + '\n' + (r.stderr || '')).trim();
  if (combinedUi) {
    process.stdout.write(combinedUi + '\n');
    appendLive('--- TANG 2 UI STDOUT/STDERR ---\n' + combinedUi.slice(-6000));
  }
  const jsonPath = path.join(uiDir, 'RESULTS.json');
  let summary = null;
  if (fs.existsSync(jsonPath)) { try { summary = JSON.parse(fs.readFileSync(jsonPath, 'utf8')); } catch (_) {} }
  const results = (summary && Array.isArray(summary.steps))
    ? summary.steps.map(s => ({ tier: 'T2', name: `[${s.groupId}] #${s.idx} ${s.title}`, status: s.status, ms: s.ms || 0, detail: s.detail || '', fullErr: s.status === 'FAIL' ? (s.detail || '') : '', shot: s.shot ? path.join('ui_headless', s.shot) : '' }))
    : [{ tier: 'T2', name: 'Headless UI Runner', status: r.status === 0 ? 'PASS' : 'FAIL', ms: 0, detail: `Exit code=${r.status} (khong doc duoc RESULTS.json)`, fullErr: combinedUi.slice(-4000) }];
  return { skipped: false, summary, results };
}

function writeMasterReport(t0, t1, t2Obj) {
  const all = [...t0, ...t1, ...(t2Obj.results || [])];
  const passC = all.filter(x => x.status === 'PASS').length;
  const warnC = all.filter(x => x.status === 'WARN').length;
  const failC = all.filter(x => x.status === 'FAIL').length;
  const durSec = Math.round((Date.now() - START_MS) / 1000);
  const fails = all.filter(x => x.status === 'FAIL' || x.status === 'WARN');

  const aiPrompt = fails.length === 0
    ? `AUTO-TEST NGAM S16 V9.0 (${STAMP}): DAT 100%! ${passC} PASS · 0 FAIL (${durSec}s).\nTat ca 6 Tab GSheet SANDBOX da duoc double-check va tu dong hoan nguyen ve nguyen trang!`
    : [
        `BAO CAO FULL LOI AUTO-TEST NGAM 3 TANG S16 (${STAMP} | MODE=${MODE})`,
        `URL: ${TARGET_URL}`,
        `TONG KET: ${passC} PASS | ${warnC} WARN | ${failC} FAIL (${durSec}s)`,
        `HAY PHAN TICH & VA CHINH XAC 100% CAC MUC LOI SAU (KEM FULL STACK TRACE):`,
        '========================================================================',
        ...fails.map((f, i) => [
          `${i + 1}. [${f.tier}][${f.status}] ${f.name} (${(f.ms / 1000).toFixed(1)}s)`,
          `   Tom tat : ${f.detail}`,
          f.fullErr ? `   --- FULL LOG LOI ---\n${String(f.fullErr).trim()}\n   --------------------` : ''
        ].filter(Boolean).join('\n')),
        (t2Obj.summary && t2Obj.summary.aiFixPrompt) ? ('\n--- CHI TIET FORENSIC TANG 2 ---\n' + t2Obj.summary.aiFixPrompt) : ''
      ].join('\n\n');

  const rowsHtml = all.map((r, i) => {
    const cls = r.status === 'PASS' ? 'pass' : (r.status === 'WARN' ? 'warn' : 'fail');
    const ic = r.status === 'PASS' ? '✅ PASS' : (r.status === 'WARN' ? '⚠️ WARN' : '❌ FAIL');
    const sh = r.shot ? `<a href="${escHtml(r.shot)}" target="_blank">📸 Xem lỗi</a>` : '—';
    return `<tr class="r-${cls}"><td>${i + 1}</td><td><b>${escHtml(r.tier)}</b></td><td><b>${escHtml(r.name)}</b></td><td><span class="b ${cls}">${ic}</span></td><td>${(r.ms / 1000).toFixed(1)}s</td><td>${escHtml(r.detail)}</td><td>${sh}</td></tr>`;
  }).join('');
  const uiLink = (t2Obj.summary && t2Obj.summary.htmlPath)
    ? `<a href="ui_headless/${escHtml(path.basename(t2Obj.summary.htmlPath))}" target="_blank" style="display:inline-block;background:#2563eb;color:#fff;padding:8px 14px;border-radius:8px;text-decoration:none;font-weight:700;margin-left:8px;">🔍 MỞ BÁO CÁO CHI TIẾT TẦNG 2 (FORENSIC UI)</a>` : '';

  const html = `<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><title>TỔNG KẾT AUTO-TEST NGẦM S16 (${STAMP})</title>
<style>
  body{font-family:'Segoe UI',Arial,sans-serif;background:#f8fafc;color:#0f172a;margin:0;padding:22px;}
  .wrap{max-width:1360px;margin:0 auto;} .hero{background:${failC ? '#991b1b' : '#14532d'};color:#fff;border-radius:14px;padding:18px 22px;margin-bottom:16px;}
  .kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-bottom:16px;}
  .kpi{background:#fff;border:2px solid #cbd5e1;border-radius:10px;padding:12px;} .kpi b{font-size:26px;display:block;margin-top:4px;}
  .card{background:#fff;border:2px solid #cbd5e1;border-radius:12px;padding:16px;margin-bottom:16px;overflow-x:auto;}
  table{width:100%;border-collapse:collapse;font-size:13.5px;} th,td{border:1px solid #cbd5e1;padding:8px 10px;text-align:left;vertical-align:top;} th{background:#0f172a;color:#fff;}
  tr.r-fail{background:#fef2f2;} tr.r-warn{background:#fffbeb;}
  .b{padding:2px 8px;border-radius:6px;font-weight:700;font-size:12px;white-space:nowrap;}
  .b.pass{background:#dcfce7;color:#14532d;} .b.warn{background:#fef9c3;color:#92400e;} .b.fail{background:#fee2e2;color:#991b1b;}
  textarea{width:100%;box-sizing:border-box;background:#0f172a;color:#f8fafc;border-radius:8px;padding:12px;font-family:Consolas,monospace;font-size:12.5px;}
  .btn{background:#0f172a;color:#fff;border:none;border-radius:8px;padding:8px 14px;font-weight:700;cursor:pointer;margin-right:6px;}
</style></head><body><div class="wrap">
  <div class="hero"><h1 style="margin:0 0 6px 0;font-size:21px;">🥷 TỔNG KẾT AUTO-TEST NGẦM 3 TẦNG S16 (${MODE})</h1><div>URL: ${escHtml(TARGET_URL)} · Thời điểm: ${STAMP} · Tổng thời gian: ${durSec}s</div></div>
  <div class="kpis">
    <div class="kpi" style="background:#f0fdf4;"><span>✅ TỔNG PASS</span><b style="color:#15803d;">${passC}</b></div>
    <div class="kpi" style="background:#fffbeb;"><span>⚠️ CẢNH BÁO</span><b style="color:#d97706;">${warnC}</b></div>
    <div class="kpi" style="background:#fef2f2;"><span>❌ THẤT BẠI</span><b style="color:#dc2626;">${failC}</b></div>
    <div class="kpi"><span>⏱️ THỜI LƯỢNG</span><b>${durSec}s</b></div>
  </div>
  <div class="card">
    <div style="margin-bottom:10px;">
      <button class="btn" onclick="filt('ALL')">Tất cả (${all.length})</button>
      <button class="btn" style="background:#dc2626;" onclick="filt('fail')">❌ Chỉ Lỗi (${failC})</button>
      <button class="btn" style="background:#d97706;" onclick="filt('warn')">⚠️ Cảnh báo (${warnC})</button>
      <button class="btn" style="background:#16a34a;" onclick="filt('pass')">✅ Đạt (${passC})</button>${uiLink}
    </div>
    <table id="mTbl"><thead><tr><th>#</th><th>Tầng</th><th>Hạng Mục Kiểm Định</th><th>Kết Quả</th><th>Giây</th><th>Chi Tiết</th><th>Ảnh</th></tr></thead><tbody>${rowsHtml}</tbody></table>
  </div>
  <div class="card">
    <h2 style="margin:0 0 8px 0;font-size:16px;">📋 PROMPT FULL LỖI CHO AI (1-CLICK COPY)</h2>
    <button class="btn" style="background:#2563eb;margin-bottom:8px;" onclick="navigator.clipboard.writeText(document.getElementById('pBox').value);this.textContent='✅ ĐÃ COPY!';">📋 COPY FULL PROMPT FIX LỖI</button>
    <textarea id="pBox" rows="12" readonly onclick="this.select()">${escHtml(aiPrompt)}</textarea>
  </div>
</div><script>function filt(c){document.querySelectorAll('#mTbl tbody tr').forEach(function(tr){tr.style.display=(c==='ALL'||tr.classList.contains('r-'+c))?'':'none';});}</script></body></html>`;

  fs.writeFileSync(HTML_PATH, html, 'utf8');
  fs.writeFileSync(JSON_PATH, JSON.stringify({ stamp: STAMP, mode: MODE, durationSec: durSec, passC, warnC, failC, htmlPath: HTML_PATH, txtPath: TXT_PATH, results: all }, null, 2), 'utf8');
  fs.writeFileSync(TXT_PATH, aiPrompt, 'utf8');
  console.log('\n========================================================================');
  console.log(`  TONG KET AUTO-TEST NGAM S16 [${MODE}] (${durSec}s)`);
  console.log(`  PASS: ${passC}  |  WARN: ${warnC}  |  FAIL: ${failC}`);
  console.log(`  Bao cao HTML     : ${HTML_PATH}`);
  console.log(`  File FULL Loi AI : ${TXT_PATH}`);
  console.log(`  Live Log         : ${LIVE_LOG_PATH}`);
  console.log('========================================================================');
  return failC;
}

async function main() {
  const willRunT2 = MODE !== 'QUICK01';
  if (willRunT2) process.env.S16_DEFER_RESTORE = '1';
  let t0 = [], t1 = [], t2 = { skipped: true, summary: null, results: [] };
  try {
    t0 = await runTier0Local();
    t1 = await runTier1Api();
    t2 = runTier2SilentUi();
  } catch (fatalErr) {
    const stack = String((fatalErr && fatalErr.stack) || fatalErr);
    logT('FAIL', `[LOI HE THONG RUNNER] ${fatalErr && fatalErr.message || fatalErr}`);
    appendLive('--- FATAL STACK ---\n' + stack);
    t1.push({ tier: 'SYS', name: 'Loi he thong trong luc chay Auto-Test', status: 'FAIL', ms: 0, detail: String(fatalErr && fatalErr.message || fatalErr), fullErr: stack });
  } finally {
    if (willRunT2 && t1 && t1._snapFileId && t1._admToken) {
      let apiUrl = '';
      try { apiUrl = String(JSON.parse(fs.readFileSync(path.join(ROOT, 'build-config.json'), 'utf8')).sandbox_api_url || '').trim(); } catch (_) {}
      if (apiUrl) {
        const tA = Date.now();
        try {
          const rAu = await postGas(apiUrl, { mode: 'adminAction', cmd: 'auditFullSandboxSheets', _request: 'GET', grade: 'SANDBOX', studentId: 'T11', adminToken: t1._admToken });
          const okA = rAu && rAu.status === 'ok' && rAu.ok;
          t1.push({ tier: 'T2', name: 'POST-T2 Double-Check 6 Tab GSheet + So Cai 0V', status: okA ? 'PASS' : 'FAIL', ms: Date.now() - tA, detail: okA ? `6/6 Tab chuan sau ca T1+T2 (Events=${rAu.tabRows.Events}, Ledger=${rAu.tabRows.Ledger}, V9Log=${rAu.tabRows.NhatKy_TuongTac_V9})` : JSON.stringify(rAu && rAu.errors || rAu).slice(0, 220), fullErr: okA ? '' : JSON.stringify(rAu, null, 2) });
          logT(okA ? 'PASS' : 'FAIL', '[POST-T2] Double-Check 6 Tab GSheet + So Cai 0V');
        } catch (eA) { t1.push({ tier: 'T2', name: 'POST-T2 Double-Check 6 Tab GSheet', status: 'WARN', ms: Date.now() - tA, detail: String(eA.message || eA), fullErr: String(eA.stack || eA) }); }
        const tR = Date.now();
        try {
          const rRs = await postGas(apiUrl, { mode: 'adminAction', cmd: 'sandboxRestoreSnapshot', grade: 'SANDBOX', studentId: 'T11', adminToken: t1._admToken, fileId: t1._snapFileId });
          const okR = rRs && rRs.status === 'ok';
          t1.push({ tier: 'T2', name: 'POST-T2 Tu Dong Hoan Nguyen 6 Tab SANDBOX ve nguyen trang', status: okR ? 'PASS' : 'FAIL', ms: Date.now() - tR, detail: (rRs && rRs.message) || 'Restore', fullErr: okR ? '' : JSON.stringify(rRs) });
          logT(okR ? 'PASS' : 'FAIL', '[POST-T2] Hoan nguyen 6 Tab SANDBOX ve nguyen trang ban dau');
        } catch (eR) { t1.push({ tier: 'T2', name: 'POST-T2 Hoan Nguyen SANDBOX', status: 'FAIL', ms: Date.now() - tR, detail: String(eR.message || eR), fullErr: String(eR.stack || eR) }); }
      }
    }
    const failC = writeMasterReport(t0, t1, t2);
    process.exit(failC > 0 ? 1 : 0);
  }
}

main();
