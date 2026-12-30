// =========================================================================
// FILE: js_admin_ts10_keyhub.js | S16 v3.22 — ADMIN TAB 7.5: CLOUD AI KEY HUB
// MO TA: Quan ly dan key AQ. · AIza · GROQ (gsk_) kem Gmail TRUC TIEP TREN
//        CLOUD GAS (KHONG CAN CHAY .BAT!), Soi LIVE song song qua fetchAll,
//        hien thi Bang Phan Cong Viec & tuy chon noi Cau Noi PC khi OCR sach day.
// =========================================================================

var AdmKeyHubState = {
  pcUrl: 'http://127.0.0.1:8765',
  pcConnected: false,
  busy: false,
  view: 'matrix',
  vault: null,
  pcOcr: null,
  diagMsg: '',
  lastErr: ''
};

async function khFetchPc_(path, method, bodyObj) {
  var ctrl = new AbortController(), tid = setTimeout(function () { ctrl.abort(); }, method === 'POST' ? 90000 : 2500);
  try {
    var opt = { method: method || 'GET', headers: { 'Accept': 'application/json' }, cache: 'no-store', signal: ctrl.signal };
    if (bodyObj !== undefined) {
      opt.headers['Content-Type'] = 'application/json';
      opt.body = JSON.stringify(bodyObj);
    }
    var r = await fetch(AdmKeyHubState.pcUrl + path, opt);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(tid); }
}

async function loadAdminKeyHub_(force) {
  if (!force && AdmKeyHubState.vault) return;
  try {
    var rCloud = await ApiClient.get('ts10Action', { cmd: 'khGetState' }, 25000);
    if (rCloud && rCloud.status === 'ok' && rCloud.vault) {
      AdmKeyHubState.vault = rCloud.vault;
      AdmKeyHubState.lastErr = '';
    } else if (rCloud && rCloud.message) {
      AdmKeyHubState.lastErr = String(rCloud.message);
    }
  } catch (e) {
    AdmKeyHubState.lastErr = String((e && e.message) || 'Chưa tải được Cloud Key Hub từ GAS.');
  }
  try {
    var rPc = await khFetchPc_('/api/state', 'GET');
    if (rPc && rPc.status === 'ok') {
      AdmKeyHubState.pcConnected = true;
      AdmKeyHubState.pcOcr = rPc.ocr || null;
    } else { AdmKeyHubState.pcConnected = false; }
  } catch (ePc) { AdmKeyHubState.pcConnected = false; }
  if (AppState.screen === 'admin' && AdminState.tab === 'ts10') renderCurrentScreen();
}

function khBadgeHtml_(c) {
  if (!c || !c.status) return '<span class="pill" style="background:#f1f5f9;color:#64748b;">—</span>';
  var st = c.status;
  var tip = (c.gateway ? c.gateway + ' · ' : '') + (c.model ? c.model + ' · ' : '') + (c.ms ? c.ms + 'ms · ' : '') + (c.message || 'OK');
  var style = 'background:#f1f5f9;color:#475569;', lbl = '❌ ' + (c.badge || st);
  if (st === 'OK') { style = 'background:#dcfce7;color:#15803d;'; lbl = '🟢 200'; }
  else if (st === 'RPM') { style = 'background:#fef9c3;color:#a16207;'; lbl = '🟡 RPM'; }
  else if (st === 'RPD') { style = 'background:#fee2e2;color:#b91c1c;'; lbl = '🔴 RPD'; }
  else if (st === 'OVERLOAD') { style = 'background:#ffedd5;color:#c2410c;'; lbl = '🟠 ' + (c.badge || '503'); }
  return '<button type="button" class="pill" style="' + style + 'border:1px solid #cbd5e1;cursor:pointer;" data-act="admKhShowDiag" data-msg="' + escapeHtml(tip) + '" title="' + escapeHtml(tip) + '">' + escapeHtml(lbl) + '</button>';
}

function renderAdmKhRoutingPlanHtml_(v) {
  var gCnt = v.groq_enabled || 0, mCnt = v.gemini_enabled || 0;
  return '<div class="neo-card" style="background:#f0fdf4;border-color:#16a34a;">' +
    '<div style="font-weight:900;font-size:13px;color:#14532d;margin-bottom:6px;">🧠 BẢNG PHÂN CÔNG VIỆC TỐI ƯU THEO TỪNG BỂ KEY (TIẾT KIỆM 70–100% TOKEN GEMINI)</div>' +
    '<div class="tbl-wrap"><table class="s16-tbl"><thead><tr><th>Khâu / Nghiệp Vụ S16</th><th>Bể Key Gánh Chính</th><th>Dự Phòng</th><th>Lý Do Tối Ưu</th></tr></thead><tbody>' +
    '<tr><td style="text-align:left;"><b>1. Bóc .docx (giữ &lt;u&gt;), PDF text 2 cột, OpenCV ảnh, Xuất Word, Nạp TS10</b></td><td><span class="pill" style="background:#e2e8f0;color:#0f172a;">💻 Cục Bộ (0 Token)</span></td><td>—</td><td style="text-align:left;">Chính xác 100%, không tốn 1 xu quota AI nào.</td></tr>' +
    '<tr><td style="text-align:left;"><b>2. Ép khuôn JSON Ngân hàng Đề (Tầng 4) &amp; Vá 5 Cổng IPA/Quote (Tầng 4C)</b></td><td><span class="pill" style="background:#dcfce7;color:#14532d;">⚡ GROQ gsk_ (' + gCnt + ' key)</span></td><td>Gemini Lite → Regex</td><td style="text-align:left;">Groq sống khỏe 200, siêu nhanh (~500 tok/s) → tiết kiệm 100% token Gemini cho xử lý chữ!</td></tr>' +
    '<tr><td style="text-align:left;"><b>3. Vision OCR ảnh scan mờ, 2 cột, bảng, gạch chân (Tầng 3) &amp; Chấm viết phạt HS</b></td><td><span class="pill" style="background:#ede9fe;color:#5b21b6;">👁️ GEMINI AQ. (' + mCnt + ' key)</span></td><td>Groq Vision → RapidOCR</td><td style="text-align:left;">Dành trọn hạn mức Gemini cho thị giác khó; tự cấp thẳng cho module Chấm Viết Phạt 09_Penalty.</td></tr>' +
    '</tbody></table></div></div>';
}

function renderAdmTs10KeyHubHtml_() {
  var v = AdmKeyHubState.vault || { models: [], keys: [] };
  var dis = AdmKeyHubState.busy ? ' disabled' : '';
  var pcDis = (!AdmKeyHubState.pcConnected || AdmKeyHubState.busy) ? ' disabled' : '';

  var headCard = '<div class="neo-card" style="background:#0f172a;color:#fff;border-color:#000;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '<div><b style="font-size:14px;color:#facc15;">🔑 S16 CLOUD AI KEY HUB PRO — CHẠY THẲNG TRONG T11 (KHÔNG CẦN .BAT!)</b>' +
      '<div style="margin-top:4px;display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
        '<span class="pill" style="background:#16a34a;color:#fff;">☁️ CLOUD GAS 24/7 (NHẬP 1 LẦN NHỚ MÃI)</span>' +
        '<span class="pill" style="background:' + (AdmKeyHubState.pcConnected ? '#2563eb;color:#fff;' : '#334155;color:#cbd5e1;') + '">' + (AdmKeyHubState.pcConnected ? '💻 PC OCR: ĐÃ NỐI' : '💻 PC OCR: CHƯA BẬT (TÙY CHỌN)') + '</span>' +
        '<span style="font-size:11.5px;color:#cbd5e1;">Tổng: <b>' + (v.total_keys || 0) + '</b> key (Gemini: <b>' + (v.gemini_enabled || 0) + '</b> · Groq: <b>' + (v.groq_enabled || 0) + '</b>)</span>' +
      '</div></div>' +
      '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
        '<button class="btn btn-sm" style="background:#6d28d9;color:#fff;" data-act="admKhProbe"' + dis + '>⚡ SOI THẬT LIVE</button>' +
        '<button class="btn btn-sm btn-blue" data-act="admKhSyncModels"' + dis + '>🔄 ĐỒNG BỘ MODEL</button>' +
        '<button class="btn btn-sm btn-green" data-act="admKhTestRot"' + dis + '>🧪 TEST XOAY VÒNG</button>' +
        '<button class="btn btn-sm btn-yellow" data-act="admKhClearCd"' + dis + '>🧹 XẢ COOLDOWN</button>' +
        '<button class="btn btn-sm" style="background:#fff;color:#0f172a;" data-act="admKhReload">🔄 LÀM MỚI</button>' +
      '</div></div></div>';

  var errBar = AdmKeyHubState.lastErr
    ? '<div class="neo-card" style="background:#fef2f2;border-color:#dc2626;color:#991b1b;font-size:12px;font-weight:800;">⚠️ ' + escapeHtml(AdmKeyHubState.lastErr) + '</div>'
    : '';

  var subBar = '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">' +
    '<button class="btn btn-sm ' + (AdmKeyHubState.view === 'matrix' ? 'btn-yellow' : 'btn-dark') + '" data-act="admKhView" data-val="matrix">📊 1. Ma Trận LIVE (Key × Model)</button>' +
    '<button class="btn btn-sm ' + (AdmKeyHubState.view === 'manage' ? 'btn-yellow' : 'btn-dark') + '" data-act="admKhView" data-val="manage">⚙️ 2. Quản Lý &amp; Dán Key (' + (v.total_keys || 0) + ')</button>' +
    '<button class="btn btn-sm ' + (AdmKeyHubState.view === 'plan' ? 'btn-yellow' : 'btn-dark') + '" data-act="admKhView" data-val="plan">🧠 3. Phân Công Việc &amp; OCR PC</button></div>';

  if (AdmKeyHubState.view === 'manage') {
    var mRows = (v.keys || []).map(function (k) {
      var kTag = k.kind === 'GROQ' ? '⚡ GROQ' : (k.kind === 'AQ_VERTEX' ? 'AQ (' + escapeHtml(k.gateway || 'AUTO') + ')' : 'AIza');
      return '<tr><td style="text-align:left;"><b>#' + k.index + ' ' + escapeHtml(k.email) + '</b></td>' +
        '<td><span class="pill" style="background:' + (k.kind === 'GROQ' ? '#dcfce7;color:#14532d;' : '#ede9fe;color:#5b21b6;') + '">' + kTag + '</span> <code>' + escapeHtml(k.masked_key) + '</code></td>' +
        '<td>' + (k.uses || 0) + '</td>' +
        '<td><button class="btn btn-sm ' + (k.enabled ? 'btn-green' : '') + '" data-act="admKhToggle" data-id="' + escapeHtml(k.id || '') + '" data-en="' + (k.enabled ? '0' : '1') + '"' + dis + '>' + (k.enabled ? 'ĐANG BẬT' : 'ĐÃ TẮT') + '</button></td>' +
        '<td><button class="btn btn-sm btn-red" data-act="admKhDel" data-id="' + escapeHtml(k.id || '') + '"' + dis + '>XÓA</button></td></tr>';
    }).join('') || '<tr><td colspan="5">Chưa có key nào trên Cloud Drive — dán dàn Gmail + Key ở ô trên 1 lần để nhớ mãi!</td></tr>';

    return headCard + errBar + subBar +
      '<div class="neo-card" style="background:#f8fafc;">' +
        '<div style="font-weight:900;font-size:13px;margin-bottom:6px;">📋 DÁN HÀNG LOẠT GMAIL + KEY (AQ. · AIza · GROQ gsk_ · JSON VAM PRO) — LƯU VĨNH VIỄN TRÊN CLOUD DRIVE!</div>' +
        '<textarea id="admKhBulkTxt" class="inp" style="height:96px;font-family:monospace;font-size:12px;" placeholder="nguyenbinhtam001@gmail.com | AQ.Ab8...&#10;vucogsang57@gmail.com | gsk_..."></textarea>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:7px;">' +
          '<button class="btn btn-sm btn-blue" data-act="admKhImport"' + dis + '>☁️ NHẬP &amp; LƯU VĨNH VIỄN LÊN CLOUD</button>' +
        '</div></div>' +
      '<div class="neo-card"><div class="tbl-wrap"><table class="s16-tbl"><thead><tr><th># &amp; Gmail</th><th>Loại / Cổng &amp; Key (Che)</th><th>Lượt</th><th>Trạng Thái</th><th>Xóa</th></tr></thead><tbody>' + mRows + '</tbody></table></div></div>';
  }

  if (AdmKeyHubState.view === 'plan') {
    var oc = AdmKeyHubState.pcOcr || {};
    var pcBox = '<div class="neo-card" style="background:#eff6ff;border-color:#2563eb;">' +
      '<div style="font-weight:900;font-size:13px;color:#1e3a8a;margin-bottom:6px;">💻 CẦU NỐI PC CỤC BỘ (CHỈ CẦN KHI QUÉT SÁCH SCAN DÀY >50 TRANG BẰNG OPENCV + RAPIDOCR)</div>' +
      '<div style="font-size:12px;margin-bottom:8px;">Trạng thái PC: <b>' + (AdmKeyHubState.pcConnected ? '🟢 Đã nối 127.0.0.1:8765' : '⚪ Chưa bật (không ảnh hưởng quản lý key Cloud)') + '</b>' +
      (AdmKeyHubState.pcConnected ? (' · Đề trong benchmark_input/: <b>' + (oc.input_count || 0) + '</b> · RapidOCR: <b>' + escapeHtml(oc.rapidocr_status || '—') + '</b>') : '') + '</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">' +
        '<button class="btn btn-sm btn-blue" data-act="admKhRunOcr" data-mode="hybrid"' + (pcDis || (oc.running ? ' disabled' : '')) + '>⚡ CHẠY OCR HYBRID TRÊN PC</button>' +
        '<button class="btn btn-sm btn-dark" data-act="admKhRunOcr" data-mode="offline"' + (pcDis || (oc.running ? ' disabled' : '')) + '>💻 OFFLINE CPU</button>' +
        '<button class="btn btn-sm btn-yellow" data-act="admKhRunOcr" data-mode="benchmark"' + (pcDis || (oc.running ? ' disabled' : '')) + '>🧪 BENCHMARK 5 MẪU</button>' +
        '<button class="btn btn-sm btn-green" data-act="admKhOpenDir" data-which="input"' + pcDis + '>📂 MỞ BENCHMARK_INPUT</button>' +
        '<button class="btn btn-sm" data-act="admKhOpenDir" data-which="output"' + pcDis + '>📂 MỞ OUTPUT</button>' +
      '</div>' +
      (oc.log ? ('<pre style="background:#0f172a;color:#e2e8f0;padding:10px;border-radius:8px;max-height:200px;overflow:auto;font-size:11.5px;white-space:pre-wrap;margin:0;">' + escapeHtml(oc.log) + '</pre>') : '') + '</div>';
    return headCard + errBar + subBar + renderAdmKhRoutingPlanHtml_(v) + pcBox;
  }

  var gPill = (v.groq_enabled || 0) > 0
    ? '<span class="pill" style="background:' + ((v.groq_alive || 0) > 0 ? '#dcfce7;color:#14532d;' : '#fee2e2;color:#991b1b;') + '">' + ((v.groq_alive || 0) > 0 ? '🟢 ' : '🔴 ') + '⚡ GROQ (' + (v.groq_alive || 0) + '/' + (v.groq_enabled || 0) + ')</span>'
    : '';
  var mPills = (v.models || []).map(function (m) {
    return '<span class="pill" style="background:' + ((m.alive || 0) > 0 ? '#dcfce7;color:#14532d;' : '#fee2e2;color:#991b1b;') + '">' + ((m.alive || 0) > 0 ? '🟢 ' : '🔴 ') + escapeHtml(m.label) + ' (' + (m.alive || 0) + '/' + (m.total || 0) + ')</span>';
  }).join(' ');
  var diagBox = AdmKeyHubState.diagMsg
    ? '<div class="neo-card" style="background:#fffbeb;border-color:#d97706;font-size:12px;font-weight:800;color:#92400e;">🔍 Chi tiết ô vừa bấm: ' + escapeHtml(AdmKeyHubState.diagMsg) + '</div>'
    : '';
  var cols = (v.models || []).map(function (m) { return '<th>' + escapeHtml(m.label) + '<br><small>' + escapeHtml(m.tier || '') + '</small></th>'; }).join('');
  var rows = (v.keys || []).map(function (k) {
    var isG = k.kind === 'GROQ';
    var kLbl = isG ? 'GROQ' : (k.kind === 'AQ_VERTEX' ? ('AQ · ' + (k.gateway || 'AI_STUDIO')) : 'AI STUDIO');
    var cells = isG
      ? (v.models || []).map(function (m, i) { return i === 0 ? ('<td>' + khBadgeHtml_((k.probe || {}).GROQ) + '</td>') : '<td style="color:#94a3b8;font-size:11px;">N/A</td>'; }).join('')
      : (v.models || []).map(function (m) { return '<td>' + khBadgeHtml_((k.probe || {})[m.id]) + '</td>'; }).join('');
    return '<tr><td style="text-align:left;"><b>#' + k.index + ' ' + escapeHtml(k.email) + '</b><br><small style="font-family:monospace;">' + escapeHtml(kLbl) + ' · ' + escapeHtml(k.masked_key) + ' · ' + (k.uses || 0) + ' lượt</small></td>' + cells +
      '<td><span class="pill" style="background:' + ((k.alive_count || 0) > 0 ? '#dcfce7;color:#14532d;' : '#fee2e2;color:#991b1b;') + '">' + (k.alive_count || 0) + '/' + (k.total_models || 1) + '</span></td></tr>';
  }).join('') || '<tr><td colspan="9">Chưa có key nào trên Cloud — bấm tab [⚙️ 2. Quản Lý &amp; Dán Key] để dán 1 lần dùng mãi không cần .bat!</td></tr>';

  return headCard + errBar + subBar + diagBox +
    '<div class="neo-card"><div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:8px;">' + gPill + ' ' + mPills + '</div>' +
    '<div style="font-size:11px;color:#475569;margin-bottom:6px;">Bấm vào bất kỳ ô trạng thái nào để xem lý do thật · Lần soi gần nhất: <b>' + escapeHtml(v.last_probe_at || 'Chưa soi') + '</b></div>' +
    '<div class="tbl-wrap"><table class="s16-tbl"><thead><tr><th>Key &amp; Gmail</th>' + cols + '<th>Sống</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
}

async function handleAdminKeyHubClick_(act, el) {
  if (act === 'admKhReload') { await loadAdminKeyHub_(true); AppUI.toast('☁️ Đã đồng bộ mới nhất từ Cloud AI Key Hub!'); return true; }
  if (act === 'admKhView') { AdmKeyHubState.view = el.getAttribute('data-val') || 'matrix'; renderCurrentScreen(); return true; }
  if (act === 'admKhShowDiag') { AdmKeyHubState.diagMsg = el.getAttribute('data-msg') || ''; renderCurrentScreen(); return true; }
  if (act === 'admKhImport') {
    var raw = String((document.getElementById('admKhBulkTxt') || {}).value || '').trim();
    if (!raw) { AppUI.toast('Hãy dán danh sách Gmail + Key AQ./AIza/GROQ trước!'); return true; }
    AdmKeyHubState.busy = true; renderCurrentScreen();
    try {
      var r = await ApiClient.post({ mode: 'ts10Action', cmd: 'khImport', raw_text: raw }, 30000);
      if (r && r.status === 'ok') {
        AdmKeyHubState.vault = r.vault; AdmKeyHubState.view = 'matrix';
        if (AdmKeyHubState.pcConnected) { khFetchPc_('/api/keys/import', 'POST', { raw_text: raw }).catch(function () {}); }
        AppUI.toast('☁️ Đã lưu vĩnh viễn trên Cloud: +' + r.added + ' mới, cập nhật ' + r.updated + ' (Tổng ' + r.total + ')!');
      } else { AppUI.toast('Lỗi lưu key: ' + ((r && r.message) || 'Không rõ')); }
    } catch (e) { AppUI.toast('Lỗi kết nối GAS: ' + e.message); }
    finally { AdmKeyHubState.busy = false; renderCurrentScreen(); }
    return true;
  }
  if (act === 'admKhToggle' || act === 'admKhDel') {
    AdmKeyHubState.busy = true; renderCurrentScreen();
    try {
      var p = act === 'admKhDel'
        ? { mode: 'ts10Action', cmd: 'khDelete', id: el.getAttribute('data-id') }
        : { mode: 'ts10Action', cmd: 'khUpdate', id: el.getAttribute('data-id'), enabled: el.getAttribute('data-en') === '1' };
      var rU = await ApiClient.post(p, 25000);
      if (rU && rU.status === 'ok' && rU.vault) AdmKeyHubState.vault = rU.vault;
      AppUI.toast(act === 'admKhDel' ? 'Đã xóa key khỏi Cloud!' : 'Đã cập nhật trạng thái key!');
    } catch (e) { AppUI.toast('Lỗi cập nhật: ' + e.message); }
    finally { AdmKeyHubState.busy = false; renderCurrentScreen(); }
    return true;
  }
  if (act === 'admKhProbe' || act === 'admKhSyncModels' || act === 'admKhTestRot' || act === 'admKhClearCd') {
    AdmKeyHubState.busy = true; renderCurrentScreen();
    try {
      var cMap = { admKhProbe: 'khProbeLive', admKhSyncModels: 'khSyncModels', admKhTestRot: 'khTestRotation', admKhClearCd: 'khClearCooldown' };
      var r2 = await ApiClient.get('ts10Action', { cmd: cMap[act] }, 95000);
      if (r2 && r2.vault) AdmKeyHubState.vault = r2.vault;
      if (act === 'admKhTestRot') AppUI.toast(r2 && r2.ok ? ('✅ LIVE: ' + r2.email + ' (' + r2.gateway + ' · ' + r2.model + ' · ' + r2.ms + 'ms)') : ('❌ ' + ((r2 && r2.message) || 'Thất bại')));
      else if (act === 'admKhProbe') AppUI.toast('✅ Soi LIVE Cloud xong ' + ((r2 && r2.probed_keys) || 0) + ' key (' + ((r2 && r2.probed_cells) || 0) + ' ô) — 0 cần .bat!');
      else if (act === 'admKhSyncModels') AppUI.toast('🔄 Đồng bộ xong: phát hiện ' + ((r2 && r2.discovered) || 0) + ' model Gemini & ' + ((r2 && r2.groqDiscovered) || 0) + ' model Groq!');
      else AppUI.toast('🧹 Đã xả cooldown ' + ((r2 && r2.cleared) || 0) + ' ô!');
    } catch (e) { AppUI.toast('Lỗi Cloud Key Hub: ' + e.message); }
    finally { AdmKeyHubState.busy = false; renderCurrentScreen(); }
    return true;
  }
  if (act === 'admKhOpenDir') { await khFetchPc_('/api/open_folder', 'POST', { which: el.getAttribute('data-which') || 'input' }); return true; }
  if (act === 'admKhRunOcr') {
    var r4 = await khFetchPc_('/api/ocr/run', 'POST', { mode: el.getAttribute('data-mode') || 'hybrid' });
    AppUI.toast(r4.message || 'Đã bắt đầu chạy OCR trên PC!'); await loadAdminKeyHub_(true); return true;
  }
  return false;
}
