// =========================================================================
// FILE: js_admin_ts10_keyhub.js | S16 v3.28 — CLOUD AI KEY HUB PRO (TAB 7.5)
// MO TA: Quan ly dan Key (AQ. / AIza / GROQ gsk_) 100% tren Cloud GAS 24/7
//        ngay trong Admin T11 (khong can .bat), giao dien tieng Viet de hieu
//        cho giao vien khong chuyen IT, soi LIVE song song tung cot & Soi sau.
// =========================================================================

var AdmKeyHubState = {
  pcUrl: 'http://127.0.0.1:8765',
  pcOnline: false,
  pcOcr: null,
  cloudReady: false,
  busy: false,
  showGuide: false,
  probeProg: null,
  view: 'matrix',
  vault: null,
  diagMsg: '',
  lastErr: ''
};

async function khFetchPc_(path, method, bodyObj) {
  var ctrl = new AbortController(), tid = setTimeout(function () { ctrl.abort(); }, method === 'POST' ? 20000 : 1800);
  try {
    var opt = { method: method || 'GET', headers: { 'Accept': 'application/json' }, cache: 'no-store', signal: ctrl.signal };
    if (bodyObj !== undefined) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(bodyObj); }
    var r = await fetch(AdmKeyHubState.pcUrl + path, opt);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(tid); }
}

async function checkPcBridgeQuiet_() {
  try {
    var d = await khFetchPc_('/api/state', 'GET');
    if (d && d.status === 'ok') { AdmKeyHubState.pcOnline = true; AdmKeyHubState.pcOcr = d.ocr || null; return; }
  } catch (e) {}
  AdmKeyHubState.pcOnline = false;
}

async function loadAdminKeyHub_(force) {
  if (!force && AdmKeyHubState.cloudReady && AdmKeyHubState.vault) return;
  try {
    var res = await ApiClient.get('ts10Action', { cmd: 'getKeyHubState' }, 20000);
    if (res && res.status === 'ok' && res.vault) {
      AdmKeyHubState.vault = res.vault;
      AdmKeyHubState.cloudReady = true;
      AdmKeyHubState.lastErr = '';
      if (!res.vault.models_synced && (res.vault.gemini_enabled || 0) > 0 && !AdmKeyHubState._autoSyncedOnce) {
        AdmKeyHubState._autoSyncedOnce = true;
        try {
          var rsM = await ApiClient.post({ mode: 'ts10Action', cmd: 'khSyncModels' }, 20000);
          if (rsM && rsM.status === 'ok' && rsM.vault) AdmKeyHubState.vault = rsM.vault;
        } catch (eAutoM) {}
      }
    } else {
      AdmKeyHubState.lastErr = String((res && res.message) || 'Chưa đồng bộ GAS v3.28 (chạy 2_CAP_NHAT_1_CLICK.bat đẩy backend 10C/10D).');
    }
  } catch (e) {
    AdmKeyHubState.lastErr = 'Lỗi tải Cloud Key Hub từ GAS: ' + String((e && e.message) || e);
  }
  await checkPcBridgeQuiet_();
  if (AppState.screen === 'admin' && AdminState.tab === 'ts10') renderCurrentScreen();
}

function renderAdmTs10KeyHubHtml_() {
  var v = AdmKeyHubState.vault || { models: [], keys: [], tasks: [] };
  var dis = AdmKeyHubState.busy ? ' disabled' : '';
  var cloudTag = AdmKeyHubState.cloudReady
    ? '<span class="pill" style="background:#16a34a;color:#fff;">☁️ CLOUD GAS 24/7 (NHẬP 1 LẦN NHỚ MÃI · 0 CẦN .BAT)</span>'
    : '<span class="pill" style="background:#dc2626;color:#fff;">⚠️ CHƯA NỐI CLOUD GAS</span>';
  var pcTag = AdmKeyHubState.pcOnline
    ? '<span class="pill" style="background:#2563eb;color:#fff;">💻 PC OCR: ĐÃ NỐI</span>'
    : '<span class="pill" style="background:#334155;color:#cbd5e1;">💻 PC OCR: TÙY CHỌN (PDF &gt;50tr)</span>';

  var headCard = '<div class="neo-card" style="background:#0f172a;color:#fff;border-color:#000;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '<div><b style="font-size:14px;color:#facc15;">🔑 TRUNG TÂM QUẢN LÝ KEY AI (CHẠY THẲNG TRONG T11 — KHÔNG CẦN .BAT)</b>' +
      '<div style="margin-top:5px;display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' + cloudTag + pcTag +
      '<span style="font-size:11.5px;color:#e2e8f0;">Đang lưu: <b>' + (v.total_keys || 0) + '</b> key (Gemini: <b>' + (v.gemini_enabled || 0) + '</b> · Groq: <b>' + (v.groq_enabled || 0) + '</b>)</span></div></div>' +
      '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
        '<button class="btn btn-sm" style="background:#6d28d9;color:#fff;" data-act="admKhProbe"' + dis + '>⚡ KIỂM TRA TẤT CẢ KEY</button>' +
        '<button class="btn btn-sm btn-blue" data-act="admKhSyncModels"' + dis + '>🔄 CẬP NHẬT DS MODEL</button>' +
        '<button class="btn btn-sm btn-green" data-act="admKhTestRot"' + dis + '>🧪 CHẠY THỬ 1 LỆNH AI</button>' +
        '<button class="btn btn-sm btn-yellow" data-act="admKhClearCd"' + dis + '>🧹 XÓA TRẠNG THÁI CHỜ</button>' +
        '<button class="btn btn-sm" style="background:#fff;color:#0f172a;" data-act="admKhReload"' + dis + '>🔄 LÀM MỚI</button>' +
      '</div></div></div>';

  var errBox = AdmKeyHubState.lastErr
    ? '<div class="neo-card" style="background:#fef2f2;border-color:#dc2626;color:#991b1b;font-size:12px;font-weight:800;">⚠️ ' + escapeHtml(AdmKeyHubState.lastErr) + '</div>' : '';

  var progBox = '';
  if (AdmKeyHubState.probeProg) {
    var pp = AdmKeyHubState.probeProg, pct = Math.min(100, Math.round((pp.cur * 100) / Math.max(1, pp.total)));
    progBox = '<div class="neo-card" style="background:#eff6ff;border-color:#2563eb;">' +
      '<div style="font-size:12px;font-weight:900;color:#1e3a8a;">⏳ Đang kiểm tra cột ' + pp.cur + '/' + pp.total + ': <b>' + escapeHtml(pp.label) + '</b> (chạy song song từng cột, mỗi cột vài giây)...</div>' +
      '<div style="height:10px;background:#dbeafe;border:1.5px solid #1e3a8a;border-radius:6px;overflow:hidden;margin-top:5px;"><div style="height:100%;width:' + pct + '%;background:#2563eb;"></div></div></div>';
  }

  var verdictCard = typeof renderKhHealthVerdictHtml_ === 'function' ? renderKhHealthVerdictHtml_(v) : '';
  var guideCard = typeof renderKhNonTechGuideHtml_ === 'function' ? renderKhNonTechGuideHtml_(AdmKeyHubState.showGuide) : '';

  var subBar = '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">' +
    '<button class="btn btn-sm ' + (AdmKeyHubState.view === 'matrix' ? 'btn-yellow' : 'btn-dark') + '" data-act="admKhView" data-val="matrix">📊 1. BẢNG SỨC KHỎE KEY</button>' +
    '<button class="btn btn-sm ' + (AdmKeyHubState.view === 'manage' ? 'btn-yellow' : 'btn-dark') + '" data-act="admKhView" data-val="manage">⚙️ 2. THÊM / XÓA KEY (' + (v.total_keys || 0) + ')</button>' +
    '<button class="btn btn-sm ' + (AdmKeyHubState.view === 'tasks' ? 'btn-yellow' : 'btn-dark') + '" data-act="admKhView" data-val="tasks">🧭 3. CHIA VIỆC CHO AI &amp; OCR PC</button></div>';

  if (AdmKeyHubState.view === 'manage') {
    var mRows = (v.keys || []).map(function (k) {
      var pillBg = k.kind === 'GROQ' ? '#d1fae5;color:#065f46;' : (k.kind === 'AQ_VERTEX' ? '#ede9fe;color:#5b21b6;' : '#dbeafe;color:#1e40af;');
      return '<tr><td style="text-align:left;"><b>#' + k.index + ' ' + escapeHtml(k.email) + '</b>' + (k.note ? ('<br><small style="color:#64748b;">' + escapeHtml(k.note) + '</small>') : '') + '</td>' +
        '<td><span class="pill" style="background:' + pillBg + '">' + khKindLabel_(k.kind) + '</span> <code>' + escapeHtml(k.masked_key) + '</code></td>' +
        '<td><b>' + (k.uses || 0) + '</b></td>' +
        '<td><button class="btn btn-sm ' + (k.enabled ? 'btn-green' : '') + '" data-act="admKhToggle" data-id="' + escapeHtml(k.id || '') + '" data-en="' + (k.enabled ? '0' : '1') + '"' + dis + '>' + (k.enabled ? 'ĐANG BẬT' : 'ĐÃ TẮT') + '</button></td>' +
        '<td><button class="btn btn-sm btn-red" data-act="admKhDel" data-id="' + escapeHtml(k.id || '') + '"' + dis + '>XÓA</button></td></tr>';
    }).join('') || '<tr><td colspan="5">Chưa có key nào — dán dàn Gmail + Key ở ô trên để lưu vĩnh viễn!</td></tr>';

    var formHtml = '<div class="grid-2">' +
      '<div class="neo-card" style="background:#f8fafc;margin-bottom:8px;">' +
        '<div style="font-weight:900;font-size:13px;margin-bottom:6px;">➕ THÊM 1 KEY KÈM GMAIL (LƯU VĨNH VIỄN CLOUD)</div>' +
        '<input id="admKhOneEmail" class="inp" style="padding:6px;font-size:12px;margin-bottom:5px;" placeholder="Gmail quản lý: vd nguyenbinhtam001@gmail.com">' +
        '<input id="admKhOneKey" class="inp" style="padding:6px;font-size:12px;font-family:monospace;margin-bottom:5px;" placeholder="Key AQ.Ab8... hoặc AIza... hoặc Groq gsk_...">' +
        '<input id="admKhOneNote" class="inp" style="padding:6px;font-size:12px;margin-bottom:7px;" placeholder="Ghi chú (tùy chọn)...">' +
        '<button class="btn btn-sm btn-dark" data-act="admKhAddOne"' + dis + '>💾 LƯU 1 KEY LÊN CLOUD</button></div>' +
      '<div class="neo-card" style="background:#f8fafc;margin-bottom:8px;">' +
        '<div style="font-weight:900;font-size:13px;margin-bottom:6px;">📋 DÁN HÀNG LOẠT (GMAIL | KEY HOẶC JSON VAM PRO)</div>' +
        '<textarea id="admKhBulkTxt" class="inp" style="height:86px;font-family:monospace;font-size:11.5px;margin-bottom:7px;" placeholder="nguyenbinhtam001@gmail.com | AQ.Ab8...&#10;vucogsang57@gmail.com | gsk_..."></textarea>' +
        '<button class="btn btn-sm btn-blue" data-act="admKhImport"' + dis + '>📥 NHẬP HÀNG LOẠT LÊN CLOUD (NHỚ MÃI)</button></div></div>' +
      '<div class="neo-card"><div class="tbl-wrap"><table class="s16-tbl"><thead><tr><th># &amp; Tài khoản Gmail</th><th>Loại &amp; Key (Che)</th><th>Lượt dùng</th><th>Trạng thái</th><th>Xóa</th></tr></thead><tbody>' + mRows + '</tbody></table></div></div>';
    return headCard + errBox + progBox + subBar + formHtml;
  }

  if (AdmKeyHubState.view === 'tasks') {
    var mode = v.routing_mode || 'SAVE_GEMINI_GROQ_FIRST';
    var tRows = (v.tasks || []).map(function (t) {
      var pBg = t.primary === 'GROQ' ? '#d1fae5;color:#065f46;' : '#ede9fe;color:#5b21b6;';
      return '<tr><td style="text-align:left;"><b>' + escapeHtml(t.name) + '</b><br><small style="color:#475569;">' + escapeHtml(t.note) + '</small></td>' +
        '<td><span class="pill" style="background:' + pBg + 'font-weight:900;">' + escapeHtml(t.primary) + '</span></td>' +
        '<td style="text-align:left;font-size:11.5px;"><code>' + escapeHtml((t.primaryModels || []).join(' → ')) + '</code></td>' +
        '<td style="text-align:left;font-size:11.5px;">' + escapeHtml(t.fallback || '') + '</td></tr>';
    }).join('');

    var modeBar = '<div class="neo-card" style="background:#f0fdf4;border-color:#16a34a;">' +
      '<div style="font-weight:900;font-size:13px;color:#14532d;margin-bottom:6px;">🧭 CÁCH CHIA VIỆC TỰ ĐỘNG GIỮA GROQ VÀ GEMINI (TIẾT KIỆM HẠN MỨC)</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">' +
        '<button class="btn btn-sm ' + (mode === 'SAVE_GEMINI_GROQ_FIRST' ? 'btn-green' : '') + '" data-act="admKhSetMode" data-mode="SAVE_GEMINI_GROQ_FIRST"' + dis + '>⚡ TIẾT KIỆM GEMINI TỐI ĐA (GROQ GÁNH CHỮ/JSON)</button>' +
        '<button class="btn btn-sm ' + (mode === 'BALANCED' ? 'btn-blue' : '') + '" data-act="admKhSetMode" data-mode="BALANCED"' + dis + '>⚖️ CÂN BẰNG</button>' +
        '<button class="btn btn-sm ' + (mode === 'GEMINI_PRIORITY' ? 'btn-yellow' : '') + '" data-act="admKhSetMode" data-mode="GEMINI_PRIORITY"' + dis + '>🎯 ƯU TIÊN GEMINI</button>' +
      '</div>' +
      '<div style="font-size:11.5px;color:#334155;">Groq Model tự dò sống: <code>' + escapeHtml((v.groq_live_models || []).slice(0, 4).join(', ') || 'Bấm [⚡ KIỂM TRA TẤT CẢ KEY] để tự dò') + '</code> · Dàn key Cloud tự động cấp thẳng cho <b>Chấm Viết Phạt AI Vision</b>.</div></div>';

    var oc = AdmKeyHubState.pcOcr || {}, pcDis = (!AdmKeyHubState.pcOnline || oc.running) ? ' disabled' : '';
    var pcCard = '<div class="neo-card" style="background:#f8fafc;">' +
      '<div style="font-weight:900;font-size:13px;margin-bottom:5px;">💻 CẦU NỐI OCR PC (TÙY CHỌN — CHỈ DÙNG KHI QUÉT SÁCH PDF &gt;50 TRANG / XUẤT WORD)</div>' +
      '<div style="font-size:12px;color:#475569;margin-bottom:7px;">Trạng thái PC: <b>' + (AdmKeyHubState.pcOnline ? ('🟢 Đã nối 127.0.0.1:8765 · ' + (oc.input_count || 0) + ' tệp chờ') : '⚪ Chưa bật (không ảnh hưởng việc quản lý key trên Cloud)') + '</b></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">' +
        '<button class="btn btn-sm btn-blue" data-act="admKhRunOcr" data-mode="hybrid"' + pcDis + '>⚡ CHẠY OCR HYBRID PC</button>' +
        '<button class="btn btn-sm btn-dark" data-act="admKhRunOcr" data-mode="offline"' + pcDis + '>💻 OFFLINE CPU</button>' +
        '<button class="btn btn-sm btn-yellow" data-act="admKhRunOcr" data-mode="benchmark"' + pcDis + '>🧪 TEST 5 MẪU KHÓ</button>' +
        '<button class="btn btn-sm" data-act="admKhOpenDir" data-which="input"' + (AdmKeyHubState.pcOnline ? '' : ' disabled') + '>📂 MỞ THƯ MỤC ĐỀ VÀO</button>' +
        '<button class="btn btn-sm" data-act="admKhOpenDir" data-which="output"' + (AdmKeyHubState.pcOnline ? '' : ' disabled') + '>📂 MỞ THƯ MỤC KẾT QUẢ</button>' +
      '</div>' +
      (oc.log ? ('<pre style="background:#0f172a;color:#e2e8f0;padding:8px;border-radius:8px;max-height:160px;overflow:auto;font-size:11px;white-space:pre-wrap;margin:0;">' + escapeHtml(oc.log) + '</pre>') : '') + '</div>';

    return headCard + errBox + progBox + subBar + modeBar +
      '<div class="neo-card"><div class="tbl-wrap"><table class="s16-tbl"><thead><tr><th>Công Đoạn Trong App S16</th><th>AI Chạy Chính</th><th>Thứ Tự Model</th><th>Dự Phòng Tự Động</th></tr></thead><tbody>' + tRows + '</tbody></table></div></div>' + pcCard;
  }

  // Default: Matrix Live View
  var gPill = '<span class="pill" style="background:' + ((v.groq_alive || 0) > 0 ? '#dcfce7;color:#14532d;' : '#fee2e2;color:#991b1b;') + '">' + ((v.groq_alive || 0) > 0 ? '🟢 ' : '🔴 ') + '⚡ GROQ (' + (v.groq_alive || 0) + '/' + (v.groq_enabled || 0) + ' sống)</span>';
  var mPills = (v.models || []).map(function (m) {
    return '<span class="pill" style="background:' + ((m.alive || 0) > 0 ? '#dcfce7;color:#14532d;' : '#fee2e2;color:#991b1b;') + '">' + ((m.alive || 0) > 0 ? '🟢 ' : '🔴 ') + escapeHtml(m.label) + ' (' + (m.alive || 0) + '/' + (m.total || 0) + ')</span>';
  }).join(' ');

  var autoReason = '';
  if (!AdmKeyHubState.diagMsg && (v.keys || []).length) {
    var r429 = null, r403 = null;
    (v.keys || []).forEach(function (k) {
      var pr = k.probe || {};
      Object.keys(pr).forEach(function (mid) {
        var c = pr[mid];
        if (!c || !c.message) return;
        if (!r429 && /^(RPM|RPD|LIMIT0|QUOTA_429)$/.test(String(c.status || ''))) r429 = khExplainStatusVi_(c.status, c.code, c.message) + ' || ' + k.email + ' [' + c.badge + ' · ' + mid + ']: ' + c.message;
        if (!r403 && c.status === 'INVALID') r403 = khExplainStatusVi_(c.status, c.code, c.message) + ' || ' + k.email + ' [' + c.badge + ' · ' + mid + ']: ' + c.message;
      });
    });
    autoReason = r429 || r403 || '';
  }
  var shownDiag = AdmKeyHubState.diagMsg || autoReason;
  var diagBox = shownDiag
    ? '<div class="neo-card" style="background:#fffbeb;border-color:#d97706;font-size:12px;font-weight:800;color:#92400e;">🔍 Chẩn đoán thật từ Google/Groq: ' + escapeHtml(shownDiag) + '</div>' : '';

  var cols = (v.models || []).map(function (m) {
    return '<th>' + escapeHtml(m.label) + '<br><small style="opacity:.85;">' + escapeHtml(m.tier || '') + '</small><br><button type="button" class="btn btn-sm" style="padding:1px 6px;font-size:10px;margin-top:2px;" data-act="admKhProbeOne" data-model="' + escapeHtml(m.id) + '" data-label="' + escapeHtml(m.label) + '"' + dis + '>↻ Soi</button></th>';
  }).join('');

  var rows = (v.keys || []).map(function (k) {
    var isG = k.kind === 'GROQ';
    var cells = isG
      ? (v.models || []).map(function (m, i) { return i === 0 ? ('<td>' + khBadgeHtml_((k.probe || {}).GROQ) + '</td>') : '<td style="color:#94a3b8;font-size:11px;">—</td>'; }).join('')
      : (v.models || []).map(function (m) { return '<td>' + khBadgeHtml_((k.probe || {})[m.id]) + '</td>'; }).join('');
    var op = k.enabled ? '' : ' style="opacity:.48;"';
    var rowErr = '';
    if ((k.alive_count || 0) === 0 && k.probe) {
      var pKeys = Object.keys(k.probe);
      for (var pk = 0; pk < pKeys.length; pk++) {
        var pc = k.probe[pKeys[pk]];
        if (pc && pc.message && pc.status !== 'OK') {
          var shortVi = pc.status === 'RPD' ? 'Hết lượt ngày (mai tự hồi)' : (pc.status === 'RPM' ? 'Nghỉ 1 phút tự hồi' : (pc.status === 'LIMIT0' ? 'Free Tier bị khóa = 0' : (pc.status === 'QUOTA_429' ? 'Bị chặn 429' : 'Cần kiểm tra')));
          rowErr = shortVi + ' · [' + (pc.gateway || '') + ' HTTP ' + (pc.code || 0) + '] ' + pc.message;
          break;
        }
      }
    }
    var errSub = rowErr ? ('<div style="font-size:10.5px;color:#b45309;font-weight:700;max-width:340px;white-space:normal;line-height:1.25;margin-top:2px;">↳ ' + escapeHtml(rowErr.slice(0, 165)) + '</div>') : '';
    var inspBtn = '<button type="button" class="btn btn-sm" style="padding:1px 6px;font-size:10px;margin-left:5px;" data-act="admKhInspectKey" data-id="' + escapeHtml(k.id || '') + '" data-email="' + escapeHtml(k.email || '') + '"' + dis + '>🔍 Soi</button>';
    return '<tr' + op + '><td style="text-align:left;"><b>#' + k.index + ' ' + escapeHtml(k.email) + '</b>' + inspBtn + '<br><small style="font-family:monospace;color:#475569;">' + khKindLabel_(k.kind) + ' · ' + escapeHtml(k.masked_key) + ' · ' + (k.uses || 0) + ' lượt</small>' + errSub + '</td>' + cells +
      '<td><span class="pill" style="background:' + ((k.alive_count || 0) > 0 ? '#dcfce7;color:#14532d;' : '#fee2e2;color:#991b1b;') + '">' + (k.alive_count || 0) + '/' + (k.total_models || 1) + '</span></td></tr>';
  }).join('') || '<tr><td colspan="9">Chưa có key nào — bấm sang mục [⚙️ 2. THÊM / XÓA KEY] để dán 1 lần nhớ mãi!</td></tr>';

  var pickerCard = typeof renderKhModelPickerHtml_ === 'function' ? renderKhModelPickerHtml_(v, dis) : '';
  return headCard + errBox + progBox + verdictCard + guideCard + subBar + pickerCard + diagBox +
    '<div class="neo-card"><div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:8px;">' + gPill + ' ' + mPills + '</div>' +
    '<div style="font-size:11.5px;color:#475569;margin-bottom:6px;">Bấm vào bất kỳ ô màu nào để đọc giải thích tiếng Việt + lý do gốc từ Google · Lần kiểm tra gần nhất: <b>' + escapeHtml(v.last_probe_at || 'Chưa kiểm tra') + '</b></div>' +
    '<div class="tbl-wrap"><table class="s16-tbl"><thead><tr><th>Tài khoản Gmail &amp; Key</th>' + cols + '<th>Sống</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
}

async function runProgressiveCloudProbe_() {
  var v = AdmKeyHubState.vault || { models: [], keys: [] };
  if (!(v.keys || []).length) { AppUI.toast('Chưa có key nào! Hãy dán dàn key ở mục [2. THÊM / XÓA KEY] trước.'); return; }
  var queue = [];
  if ((v.groq_enabled || 0) > 0) queue.push({ id: 'GROQ', label: '⚡ GROQ (chạy chữ/JSON)' });
  if ((v.gemini_enabled || 0) > 0) {
    (v.models || []).forEach(function (m) { queue.push({ id: m.id, label: m.label + ' (' + (m.tier || m.id) + ')' }); });
  }
  if (!queue.length) { AppUI.toast('Tất cả các key đang bị tắt!'); return; }
  AdmKeyHubState.busy = true; AdmKeyHubState.diagMsg = ''; AdmKeyHubState.lastErr = '';
  var okCols = 0, errs = [];
  try {
    for (var i = 0; i < queue.length; i++) {
      AdmKeyHubState.probeProg = { cur: i + 1, total: queue.length, label: queue[i].label };
      renderCurrentScreen();
      try {
        var r = await ApiClient.post({ mode: 'ts10Action', cmd: 'khProbeColumn', modelId: queue[i].id }, 60000);
        if (r && r.status === 'ok' && r.vault) { AdmKeyHubState.vault = r.vault; AdmKeyHubState.cloudReady = true; okCols++; }
        else { errs.push(queue[i].label + ': ' + ((r && r.message) || 'Phản hồi lỗi')); }
      } catch (eCol) { errs.push(queue[i].label + ': ' + String((eCol && eCol.message) || eCol)); }
      if (errs.length) AdmKeyHubState.diagMsg = errs.slice(-2).join(' | ');
      renderCurrentScreen();
      if (i + 1 < queue.length) await new Promise(function (rs) { setTimeout(rs, 350); });
    }
    if (okCols === queue.length) AppUI.toast('✅ Đã kiểm tra xong toàn bộ ' + okCols + '/' + queue.length + ' cột!');
    else if (okCols > 0) AppUI.toast('⚠️ Kiểm tra được ' + okCols + '/' + queue.length + ' cột (xem hộp vàng phía trên).');
    else { AdmKeyHubState.lastErr = 'Không kiểm tra được cột nào: ' + errs.slice(0, 2).join(' | '); AppUI.toast('❌ Lỗi kiểm tra key! Xem hộp đỏ phía trên.'); }
  } finally { AdmKeyHubState.busy = false; AdmKeyHubState.probeProg = null; renderCurrentScreen(); }
}

async function handleAdminKeyHubClick_(act, el) {
  if (act === 'admKhToggleGuide') { AdmKeyHubState.showGuide = !AdmKeyHubState.showGuide; renderCurrentScreen(); return true; }
  if (act === 'admKhReload') { await loadAdminKeyHub_(true); AppUI.toast('🔄 Đã làm mới danh sách Key!'); return true; }
  if (act === 'admKhView') { AdmKeyHubState.view = el.getAttribute('data-val') || 'matrix'; renderCurrentScreen(); return true; }
  if (act === 'admKhShowDiag') { AdmKeyHubState.diagMsg = el.getAttribute('data-msg') || ''; renderCurrentScreen(); return true; }
  if (act === 'admKhProbe') { await runProgressiveCloudProbe_(); return true; }
  if (act === 'admKhProbeOne') {
    var mId = el.getAttribute('data-model') || 'GROQ', mLb = el.getAttribute('data-label') || mId;
    AdmKeyHubState.busy = true; AdmKeyHubState.probeProg = { cur: 1, total: 1, label: mLb }; renderCurrentScreen();
    try {
      var r1 = await ApiClient.post({ mode: 'ts10Action', cmd: 'khProbeColumn', modelId: mId }, 60000);
      if (r1 && r1.status === 'ok' && r1.vault) { AdmKeyHubState.vault = r1.vault; AppUI.toast('✅ Kiểm tra xong cột ' + mLb + ' (' + (r1.elapsedMs || 0) + 'ms)!'); }
      else { AdmKeyHubState.diagMsg = mLb + ': ' + ((r1 && r1.message) || 'Lỗi'); AppUI.toast('⚠️ Lỗi cột ' + mLb); }
    } catch (e1) { AdmKeyHubState.diagMsg = mLb + ': ' + e1.message; AppUI.toast('❌ Quá hạn cột ' + mLb); }
    finally { AdmKeyHubState.busy = false; AdmKeyHubState.probeProg = null; renderCurrentScreen(); }
    return true;
  }
  if (act === 'admKhInspectKey') {
    var kId = el.getAttribute('data-id') || '', kEm = el.getAttribute('data-email') || '';
    AdmKeyHubState.busy = true; AdmKeyHubState.diagMsg = '⏳ Đang kiểm tra nguyên văn từ Google cho ' + kEm + '...'; renderCurrentScreen();
    try {
      var ri0 = await ApiClient.post({ mode: 'ts10Action', cmd: 'khInspectKey', id: kId }, 35000);
      if (ri0 && ri0.status === 'ok') {
        var cStr = (ri0.checks || []).map(function (c) { return '[' + c.gateway + ' HTTP ' + c.code + ' ' + c.badge + '] ' + khExplainStatusVi_(c.status, c.code, c.detail) + ' (Gốc: ' + c.detail + ')'; }).join('  ||  ');
        var mStr = ri0.kind === 'GROQ' ? ('Groq sống (' + (ri0.modelsCount || 0) + ' model): ' + (ri0.modelsSample || []).join(', '))
          : ('Danh sách model Google: ' + (ri0.aiStudioModelsOk ? ('Hợp lệ (' + ri0.aiStudioModelsCount + ' model: ' + (ri0.modelsSample || []).slice(0, 6).join(', ') + ')') : ('LỖI: ' + ri0.modelsErr)));
        AdmKeyHubState.diagMsg = kEm + ' -> ' + mStr + '  ||  ' + cStr;
        AppUI.toast('🔍 Đã lấy phản hồi nguyên văn từ Google cho ' + kEm + '!');
      } else { AdmKeyHubState.diagMsg = 'Lỗi soi sâu ' + kEm + ': ' + ((ri0 && ri0.message) || 'Không rõ'); }
    } catch (e0) { AdmKeyHubState.diagMsg = 'Lỗi soi sâu ' + kEm + ': ' + e0.message; }
    finally { AdmKeyHubState.busy = false; renderCurrentScreen(); }
    return true;
  }
  if (act === 'admKhAddOne' || act === 'admKhImport') {
    var pay = { mode: 'ts10Action', cmd: 'khImportKeys' };
    if (act === 'admKhAddOne') {
      pay.email = String((document.getElementById('admKhOneEmail') || {}).value || '').trim();
      pay.singleKey = String((document.getElementById('admKhOneKey') || {}).value || '').trim();
      pay.note = String((document.getElementById('admKhOneNote') || {}).value || '').trim();
      if (!pay.singleKey) { AppUI.toast('Vui lòng dán API Key (AQ. / AIza / gsk_)!'); return true; }
    } else {
      pay.rawText = String((document.getElementById('admKhBulkTxt') || {}).value || '').trim();
      if (!pay.rawText) { AppUI.toast('Vui lòng dán danh sách Gmail + Key!'); return true; }
    }
    AdmKeyHubState.busy = true; renderCurrentScreen();
    try {
      var ri = await ApiClient.post(pay, 25000);
      if (ri && ri.status === 'ok') {
        AdmKeyHubState.vault = ri.vault; AdmKeyHubState.cloudReady = true; AdmKeyHubState.view = 'matrix';
        AppUI.toast('✅ Đã lưu vĩnh viễn lên Cloud Drive: +' + ri.added + ' mới, cập nhật ' + ri.updated + ' (Tổng ' + ri.total + ')!');
      } else { AppUI.toast('Lỗi lưu key: ' + ((ri && ri.message) || 'Không rõ')); }
    } catch (e) { AppUI.toast('Lỗi kết nối GAS: ' + e.message); }
    finally { AdmKeyHubState.busy = false; renderCurrentScreen(); }
    return true;
  }
  if (act === 'admKhToggle' || act === 'admKhDel' || act === 'admKhSetMode' || act === 'admKhToggleModel' || act === 'admKhSyncModels' || act === 'admKhTestRot' || act === 'admKhClearCd') {
    AdmKeyHubState.busy = true; renderCurrentScreen();
    try {
      var body = { mode: 'ts10Action' };
      if (act === 'admKhToggle') { body.cmd = 'khUpdateKey'; body.id = el.getAttribute('data-id'); body.enabled = el.getAttribute('data-en') === '1'; }
      else if (act === 'admKhDel') { body.cmd = 'khDeleteKey'; body.id = el.getAttribute('data-id'); }
      else if (act === 'admKhSetMode') { body.cmd = 'khSaveTaskPolicy'; body.routingMode = el.getAttribute('data-mode'); }
      else if (act === 'admKhToggleModel') { body.cmd = 'khToggleModel'; body.modelId = el.getAttribute('data-model'); body.label = el.getAttribute('data-label'); body.tier = el.getAttribute('data-tier'); }
      else if (act === 'admKhSyncModels') { body.cmd = 'khSyncModels'; }
      else if (act === 'admKhTestRot') { body.cmd = 'khTestRotation'; }
      else { body.cmd = 'khClearCooldown'; }
      var r2 = await ApiClient.post(body, 28000);
      if (r2 && r2.vault) AdmKeyHubState.vault = r2.vault;
      if (r2 && r2.status === 'ok') {
        if (act === 'admKhTestRot') AppUI.toast('✅ AI CHẠY THỬ THÀNH CÔNG: ' + r2.email + ' (' + r2.gateway + ' · ' + r2.model + ' · ' + r2.ms + 'ms)');
        else if (act === 'admKhSyncModels') { var gList = (r2.discoveredGeminiModels || []); AdmKeyHubState.diagMsg = 'Danh sách model thật từ Google (' + gList.length + '): ' + (gList.join(', ') || 'Giữ mặc định') + ' | Groq: ' + ((r2.groqModels || []).slice(0, 3).join(', ') || '—'); AppUI.toast('🔄 Đã cập nhật ' + gList.length + ' model miễn phí đang mở từ Google!'); }
        else if (act === 'admKhClearCd') AppUI.toast('🧹 Đã xóa trạng thái chờ cho ' + r2.cleared + ' ô!');
        else AppUI.toast('✅ Đã lưu thay đổi!');
      } else { AppUI.toast('❌ ' + ((r2 && r2.message) || 'Thao tác thất bại')); }
    } catch (e) { AppUI.toast('Lỗi GAS: ' + e.message); }
    finally { AdmKeyHubState.busy = false; renderCurrentScreen(); }
    return true;
  }
  if (act === 'admKhOpenDir') { try { await khFetchPc_('/api/open_folder', 'POST', { which: el.getAttribute('data-which') || 'input' }); } catch (e) {} return true; }
  if (act === 'admKhRunOcr') { try { var ro = await khFetchPc_('/api/ocr/run', 'POST', { mode: el.getAttribute('data-mode') || 'hybrid' }); AppUI.toast(ro.message || 'Đã chạy OCR PC!'); await checkPcBridgeQuiet_(); renderCurrentScreen(); } catch (e) { AppUI.toast('Chưa bật Cầu Nối PC!'); } return true; }
  return false;
}
