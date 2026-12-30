// =========================================================================
// FILE: js_admin_ts10_keyhub.js | S16 v3.21 — ADMIN TAB 7.5: AI KEY HUB PRO
// MO TA: Quan ly dan API Key (AQ. Vertex + AIza + GROQ gsk_) kem Gmail,
//        Ma tran Soi LIVE, Test Xoay Vong & Chay OCR truc tiep trong Admin S16.
//        Ket noi cau noi PC cuc bo (http://127.0.0.1:8765) -> 0% lo key!
//        Khi mo tren dien thoai, hien ban chup suc khoe (che key) tu Drive.
// =========================================================================

var AdmKeyHubState = {
  baseUrl: 'http://127.0.0.1:8765',
  connected: false,
  busy: false,
  view: 'matrix',
  vault: null,
  ocr: null,
  diagMsg: '',
  lastErr: ''
};

async function khFetchLocal_(path, method, bodyObj) {
  var ctrl = new AbortController(), tid = setTimeout(function () { ctrl.abort(); }, method === 'POST' ? 90000 : 4500);
  try {
    var opt = { method: method || 'GET', headers: { 'Accept': 'application/json' }, cache: 'no-store', signal: ctrl.signal };
    if (bodyObj !== undefined) {
      opt.headers['Content-Type'] = 'application/json';
      opt.body = JSON.stringify(bodyObj);
    }
    var r = await fetch(AdmKeyHubState.baseUrl + path, opt);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally {
    clearTimeout(tid);
  }
}

async function loadAdminKeyHub_(force) {
  if (!force && AdmKeyHubState.connected && AdmKeyHubState.vault) return;
  try {
    var d = await khFetchLocal_('/api/state', 'GET');
    if (d && d.status === 'ok') {
      AdmKeyHubState.connected = true;
      AdmKeyHubState.vault = d.vault || null;
      AdmKeyHubState.ocr = d.ocr || null;
      AdmKeyHubState.lastErr = '';
    }
  } catch (e) {
    AdmKeyHubState.connected = false;
    AdmKeyHubState.lastErr = 'Chưa mở Cầu Nối PC (chạy 6_NAP_DE_OCR_TS10.bat chọn [0] trên máy Windows để quản lý & soi LIVE ngay tại đây).';
  }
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

function renderAdmTs10KeyHubHtml_() {
  var online = AdmKeyHubState.connected;
  var cloudSnap = (typeof AdmTs10IngestState !== 'undefined' && AdmTs10IngestState.data && AdmTs10IngestState.data.keyHubSummary) || null;
  var v = online ? (AdmKeyHubState.vault || { models: [], keys: [] }) : (cloudSnap || { models: [], keys: [] });
  var dis = (AdmKeyHubState.busy || !online) ? ' disabled' : '';

  var connBadge = online
    ? '<span class="pill" style="background:#16a34a;color:#fff;">🟢 ĐÃ NỐI PC CỤC BỘ (127.0.0.1:8765 · 0% LỘ KEY)</span>'
    : '<span class="pill" style="background:#d97706;color:#fff;">📱 CHẾ ĐỘ XEM CLOUD (CHƯA BẬT CẦU NỐI PC)</span>';

  var headCard = '<div class="neo-card" style="background:#0f172a;color:#fff;border-color:#000;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '<div><b style="font-size:14px;color:#facc15;">🔑 S16 AI KEY HUB PRO — QUẢN LÝ KEY AQ. · AIza · GROQ (gsk_) THEO GMAIL</b>' +
      '<div style="margin-top:4px;">' + connBadge + ' <span style="font-size:11.5px;color:#cbd5e1;">Tổng: <b>' + (v.total_keys || 0) + '</b> key (Gemini: <b>' + (v.gemini_enabled || 0) + '</b> · Groq: <b>' + (v.groq_enabled || 0) + '</b>)</span></div></div>' +
      '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
        '<button class="btn btn-sm" style="background:#6d28d9;color:#fff;" data-act="admKhProbe"' + dis + '>⚡ SOI THẬT LIVE</button>' +
        '<button class="btn btn-sm btn-blue" data-act="admKhSyncModels"' + dis + '>🔄 ĐỒNG BỘ MODEL</button>' +
        '<button class="btn btn-sm btn-green" data-act="admKhTestRot"' + dis + '>🧪 TEST XOAY VÒNG</button>' +
        '<button class="btn btn-sm btn-yellow" data-act="admKhClearCd"' + dis + '>🧹 XẢ COOLDOWN</button>' +
        '<button class="btn btn-sm" style="background:#fff;color:#0f172a;" data-act="admKhCloudSync"' + dis + '>☁️ LƯU BẢN CHỤP DRIVE</button>' +
        '<button class="btn btn-sm" style="background:#fff;color:#0f172a;" data-act="admKhReload">🔄 KẾT NỐI LẠI</button>' +
      '</div></div></div>';

  var notice = !online
    ? '<div class="neo-card" style="background:#fffbeb;border-color:#d97706;font-size:12px;font-weight:800;color:#92400e;">💡 ' + escapeHtml(AdmKeyHubState.lastErr || 'Mở 6_NAP_DE_OCR_TS10.bat chọn [0] trên máy Windows rồi bấm [🔄 KẾT NỐI LẠI] để thêm/sửa/soi LIVE ngay trong Admin Dashboard này.') + '</div>'
    : '';

  var subBar = '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">' +
    '<button class="btn btn-sm ' + (AdmKeyHubState.view === 'matrix' ? 'btn-yellow' : 'btn-dark') + '" data-act="admKhView" data-val="matrix">📊 Ma Trận LIVE (Key × Model)</button>' +
    '<button class="btn btn-sm ' + (AdmKeyHubState.view === 'manage' ? 'btn-yellow' : 'btn-dark') + '" data-act="admKhView" data-val="manage">⚙️ Quản Lý &amp; Dán Key (' + (v.total_keys || 0) + ')</button>' +
    '<button class="btn btn-sm ' + (AdmKeyHubState.view === 'run' ? 'btn-yellow' : 'btn-dark') + '" data-act="admKhView" data-val="run">🚀 Chạy OCR 1-Click</button></div>';

  if (AdmKeyHubState.view === 'manage') {
    var mRows = (v.keys || []).map(function (k) {
      var kTag = k.kind === 'GROQ' ? '⚡ GROQ' : (k.kind === 'AQ_VERTEX' ? 'AQ·Vertex' : 'AIza·Studio');
      return '<tr><td style="text-align:left;"><b>#' + k.index + ' ' + escapeHtml(k.email) + '</b></td>' +
        '<td><span class="pill" style="background:#e0f2fe;color:#0369a1;">' + kTag + '</span> <code>' + escapeHtml(k.masked_key) + '</code></td>' +
        '<td>' + (k.uses || 0) + '</td>' +
        '<td><button class="btn btn-sm ' + (k.enabled ? 'btn-green' : '') + '" data-act="admKhToggle" data-id="' + escapeHtml(k.id || '') + '" data-en="' + (k.enabled ? '0' : '1') + '"' + dis + '>' + (k.enabled ? 'ĐANG BẬT' : 'ĐÃ TẮT') + '</button></td>' +
        '<td><button class="btn btn-sm btn-red" data-act="admKhDel" data-id="' + escapeHtml(k.id || '') + '"' + dis + '>XÓA</button></td></tr>';
    }).join('') || '<tr><td colspan="5">Chưa có key nào — dán ở ô trên để lưu vĩnh viễn vào máy!</td></tr>';

    var formBox = '<div class="neo-card" style="background:#f8fafc;">' +
      '<div style="font-weight:900;font-size:13px;margin-bottom:6px;">📋 DÁN HÀNG LOẠT GMAIL + KEY (AQ. · AIza · GROQ gsk_ · JSON VAM PRO) — NHẬP 1 LẦN NHỚ MÃI!</div>' +
      '<textarea id="admKhBulkTxt" class="inp" style="height:92px;font-family:monospace;font-size:12px;" placeholder="nguyenbinhtam001@gmail.com | AQ.Ab8...&#10;vucogsang57@gmail.com | gsk_..."></textarea>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:7px;">' +
        '<button class="btn btn-sm btn-blue" data-act="admKhImport"' + dis + '>📥 NHẬP &amp; LƯU VĨNH VIỄN</button>' +
        (online ? '<a class="btn btn-sm" href="' + AdmKeyHubState.baseUrl + '/api/keys/export" target="_blank" rel="noopener noreferrer">💾 TẢI SAO LƯU .JSON</a>' : '') +
      '</div></div>' +
      '<div class="neo-card"><div class="tbl-wrap"><table class="s16-tbl"><thead><tr><th># &amp; Gmail</th><th>Loại &amp; Key (Che)</th><th>Lượt</th><th>Trạng Thái</th><th>Xóa</th></tr></thead><tbody>' + mRows + '</tbody></table></div></div>';
    return headCard + notice + subBar + formBox;
  }

  if (AdmKeyHubState.view === 'run') {
    var oc = AdmKeyHubState.ocr || {};
    var runCard = '<div class="neo-card" style="background:#f0fdf4;border-color:#16a34a;">' +
      '<div style="font-weight:900;font-size:13px;color:#14532d;margin-bottom:6px;">🚀 CHẠY XƯỞNG OCR HYBRID 5 TẦNG NGAY TỪ ADMIN S16 (TIẾT KIỆM 70–100% TOKEN GEMINI NHỜ GROQ)</div>' +
      '<div style="font-size:12px;margin-bottom:8px;">Tệp trong <b>benchmark_input/</b>: <b>' + (oc.input_count || 0) + '</b> · RapidOCR: <b>' + escapeHtml(oc.rapidocr_status || '—') + '</b>' + (oc.running ? ' · <b style="color:#d97706;">⏳ ĐANG CHẠY...</b>' : '') + '</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">' +
        '<button class="btn btn-sm btn-blue" data-act="admKhRunOcr" data-mode="hybrid"' + (dis || (oc.running ? ' disabled' : '')) + '>⚡ CHẠY OCR HYBRID</button>' +
        '<button class="btn btn-sm btn-dark" data-act="admKhRunOcr" data-mode="offline"' + (dis || (oc.running ? ' disabled' : '')) + '>💻 OFFLINE CPU</button>' +
        '<button class="btn btn-sm btn-yellow" data-act="admKhRunOcr" data-mode="benchmark"' + (dis || (oc.running ? ' disabled' : '')) + '>🧪 BENCHMARK 5 MẪU</button>' +
        '<button class="btn btn-sm btn-green" data-act="admKhOpenDir" data-which="input"' + dis + '>📂 MỞ BENCHMARK_INPUT</button>' +
        '<button class="btn btn-sm" data-act="admKhOpenDir" data-which="output"' + dis + '>📂 MỞ OUTPUT</button>' +
      '</div>' +
      '<pre style="background:#0f172a;color:#e2e8f0;padding:10px;border-radius:8px;max-height:220px;overflow:auto;font-size:11.5px;white-space:pre-wrap;margin:0;">' + escapeHtml(oc.log || 'Sẵn sàng. Thả đề vào benchmark_input/ rồi bấm nút chạy.') + '</pre></div>';
    return headCard + notice + subBar + runCard;
  }

  // Default: Live Matrix View
  var gPill = (v.groq_enabled || 0) > 0
    ? '<span class="pill" style="background:' + ((v.groq_alive || 0) > 0 ? '#dcfce7;color:#14532d;' : '#fee2e2;color:#991b1b;') + '">' + ((v.groq_alive || 0) > 0 ? '🟢 ' : '🔴 ') + '⚡ GROQ (' + (v.groq_alive || 0) + '/' + (v.groq_enabled || 0) + ')</span>'
    : '';
  var mPills = (v.models || []).map(function (m) {
    return '<span class="pill" style="background:' + ((m.alive || 0) > 0 ? '#dcfce7;color:#14532d;' : '#fee2e2;color:#991b1b;') + '">' + ((m.alive || 0) > 0 ? '🟢 ' : '🔴 ') + escapeHtml(m.label) + ' (' + (m.alive || 0) + '/' + (m.total || 0) + ')</span>';
  }).join(' ');

  var diagBox = AdmKeyHubState.diagMsg
    ? '<div class="neo-card" style="background:#fffbeb;border-color:#d97706;font-size:12px;font-weight:800;color:#92400e;">🔍 ' + escapeHtml(AdmKeyHubState.diagMsg) + '</div>'
    : '';

  var cols = (v.models || []).map(function (m) { return '<th>' + escapeHtml(m.label) + '<br><small>' + escapeHtml(m.tier || '') + '</small></th>'; }).join('');
  var rows = (v.keys || []).map(function (k) {
    var isG = k.kind === 'GROQ';
    var kLbl = isG ? 'GROQ' : (k.kind === 'AQ_VERTEX' ? 'VERTEX AQ' : 'AI STUDIO');
    var cells = !online
      ? (v.models || []).map(function () { return '<td style="color:#94a3b8;">—</td>'; }).join('')
      : (isG
        ? (v.models || []).map(function (m, i) { return i === 0 ? ('<td>' + khBadgeHtml_((k.probe || {}).GROQ) + '</td>') : '<td style="color:#94a3b8;font-size:11px;">N/A</td>'; }).join('')
        : (v.models || []).map(function (m) { return '<td>' + khBadgeHtml_((k.probe || {})[m.id]) + '</td>'; }).join(''));
    return '<tr><td style="text-align:left;"><b>#' + k.index + ' ' + escapeHtml(k.email) + '</b><br><small style="font-family:monospace;">' + kLbl + ' · ' + escapeHtml(k.masked_key) + ' · ' + (k.uses || 0) + ' lượt</small></td>' + cells +
      '<td><span class="pill" style="background:' + ((k.alive_count || 0) > 0 ? '#dcfce7;color:#14532d;' : '#fee2e2;color:#991b1b;') + '">' + (k.alive_count || 0) + '/' + (k.total_models || 1) + '</span></td></tr>';
  }).join('') || '<tr><td colspan="9">Chưa có key nào — bấm tab [⚙️ Quản Lý &amp; Dán Key] để nạp dàn Gmail + AQ./GROQ!</td></tr>';

  return headCard + notice + subBar + diagBox +
    '<div class="neo-card"><div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:8px;">' + gPill + ' ' + mPills + '</div>' +
    '<div style="font-size:11px;color:#475569;margin-bottom:6px;">Bấm vào bất kỳ ô trạng thái nào (404 / RPM / 200) để xem chi tiết lỗi thật · Cập nhật soi: <b>' + escapeHtml(v.last_probe_at || 'Chưa soi') + '</b></div>' +
    '<div class="tbl-wrap"><table class="s16-tbl"><thead><tr><th>Key &amp; Gmail</th>' + cols + '<th>Sống</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
}

async function handleAdminKeyHubClick_(act, el) {
  if (act === 'admKhReload') { await loadAdminKeyHub_(true); AppUI.toast(AdmKeyHubState.connected ? '🟢 Đã kết nối Cầu Nối PC (127.0.0.1:8765)!' : '⚠️ Chưa thấy Cầu Nối PC — hãy mở 6_NAP_DE_OCR_TS10.bat chọn [0].'); return true; }
  if (act === 'admKhView') { AdmKeyHubState.view = el.getAttribute('data-val') || 'matrix'; renderCurrentScreen(); return true; }
  if (act === 'admKhShowDiag') { AdmKeyHubState.diagMsg = el.getAttribute('data-msg') || ''; renderCurrentScreen(); return true; }
  if (act === 'admKhImport') {
    var raw = String((document.getElementById('admKhBulkTxt') || {}).value || '').trim();
    if (!raw) { AppUI.toast('Hãy dán danh sách Gmail + Key AQ./AIza/GROQ trước!'); return true; }
    try {
      var r = await khFetchLocal_('/api/keys/import', 'POST', { raw_text: raw });
      AppUI.toast('✅ Đã lưu vĩnh viễn: +' + r.added + ' mới, cập nhật ' + r.updated + ' (Tổng ' + r.total + ')!');
      AdmKeyHubState.view = 'matrix';
      await loadAdminKeyHub_(true);
    } catch (e) { AppUI.toast('Lỗi nhập key: ' + e.message); }
    return true;
  }
  if (act === 'admKhToggle') {
    await khFetchLocal_('/api/keys/update', 'POST', { id: el.getAttribute('data-id'), enabled: el.getAttribute('data-en') === '1' });
    await loadAdminKeyHub_(true); return true;
  }
  if (act === 'admKhDel') {
    await khFetchLocal_('/api/keys/delete', 'POST', { id: el.getAttribute('data-id') });
    AppUI.toast('Đã xóa key khỏi két sắt PC.'); await loadAdminKeyHub_(true); return true;
  }
  if (act === 'admKhProbe' || act === 'admKhSyncModels' || act === 'admKhTestRot' || act === 'admKhClearCd') {
    AdmKeyHubState.busy = true; renderCurrentScreen();
    try {
      var ep = act === 'admKhProbe' ? '/api/probe' : (act === 'admKhSyncModels' ? '/api/models/sync' : (act === 'admKhTestRot' ? '/api/test_rotation' : '/api/cooldown/clear'));
      var r2 = await khFetchLocal_(ep, 'POST', {});
      if (act === 'admKhTestRot') AppUI.toast(r2.ok ? ('✅ LIVE: ' + r2.email + ' (' + r2.gateway + ' · ' + r2.model + ' · ' + r2.ms + 'ms)') : ('❌ ' + r2.message));
      else if (act === 'admKhProbe') AppUI.toast('✅ Đã soi LIVE ' + r2.probed_keys + ' key (' + r2.probed_cells + ' ô) — không tự bắn 429!');
      else if (act === 'admKhSyncModels') AppUI.toast('🔄 Đồng bộ xong: +' + r2.added + ' model mới.');
      else AppUI.toast('🧹 Đã xả cooldown ' + r2.cleared + ' ô!');
      await loadAdminKeyHub_(true);
    } catch (e) { AppUI.toast('Lỗi thao tác Key Hub: ' + e.message); }
    finally { AdmKeyHubState.busy = false; renderCurrentScreen(); }
    return true;
  }
  if (act === 'admKhCloudSync') {
    if (!AdmKeyHubState.vault) return true;
    AdmKeyHubState.busy = true; renderCurrentScreen();
    try {
      var r3 = await ApiClient.post({ mode: 'ts10Action', cmd: 'syncKeyHubSummary', summary: AdmKeyHubState.vault }, 25000);
      AppUI.toast(r3 && r3.status === 'ok' ? '☁️ Đã lưu bản chụp trạng thái (đã che key 100%) lên Google Drive!' : ('Lỗi Drive: ' + ((r3 && r3.message) || 'Không rõ')));
      if (typeof loadAdminTs10Ingest_ === 'function') await loadAdminTs10Ingest_(true);
    } catch (e) { AppUI.toast('Lỗi đồng bộ Drive: ' + e.message); }
    finally { AdmKeyHubState.busy = false; renderCurrentScreen(); }
    return true;
  }
  if (act === 'admKhOpenDir') { await khFetchLocal_('/api/open_folder', 'POST', { which: el.getAttribute('data-which') || 'input' }); return true; }
  if (act === 'admKhRunOcr') {
    var r4 = await khFetchLocal_('/api/ocr/run', 'POST', { mode: el.getAttribute('data-mode') || 'hybrid' });
    AppUI.toast(r4.message || 'Đã bắt đầu chạy OCR!'); await loadAdminKeyHub_(true); return true;
  }
  return false;
}
