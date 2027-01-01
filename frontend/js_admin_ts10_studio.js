// =========================================================================
// FILE: js_admin_ts10_studio.js | S16 v3.53 — CHROME ADMIN PC STUDIO COCKPIT
// MO TA: Dieu khien 100% Drive De Quy, Cao Web (YHW/TVNT), Google Radar & OCR 5x
//        ngay trong Chrome Admin Tab 7.4 (0 lag: khong repaint toan man khi poll).
// =========================================================================

var AdmPcStudio = {
  pcUrl: 'http://127.0.0.1:8765',
  online: false,
  wrongApp: false,
  running: false,
  mode: '',
  inputCount: 0,
  rapidLabel: '',
  log: 'Chưa kết nối Động cơ PC. Bấm [🔄 KẾT NỐI PC] sau khi chạy BAT_DONG_CO_NGAM_WINDOWS.bat.',
  sub: 'drive',
  driveUrl: '',
  driveAutoOcr: true,
  webMode: 'yhw',
  webUrl: 'https://yourhomework.net/news/vi/de-thi-tieng-anh-vao-lop-10',
  webItems: [],
  radarTier: 'ALL',
  radarQ: '',
  radarCfg: null,
  radarItems: [],
  radarTotal: 0,
  _pollTmr: null
};

async function pcStudioApi_(path, method, bodyObj) {
  var ctrl = new AbortController();
  var ms = (method === 'POST') ? 22000 : 2500;
  var tid = setTimeout(function () { ctrl.abort(); }, ms);
  try {
    var opt = { method: method || 'GET', headers: { 'Accept': 'application/json' }, cache: 'no-store', signal: ctrl.signal };
    if (bodyObj !== undefined) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(bodyObj); }
    var r = await fetch(AdmPcStudio.pcUrl + path, opt);
    var d = await r.json().catch(function () { return {}; });
    if (!r.ok) throw new Error(d.message || ('HTTP ' + r.status));
    return d;
  } finally { clearTimeout(tid); }
}

function stopPcStudioPoll_() {
  if (AdmPcStudio._pollTmr) { clearInterval(AdmPcStudio._pollTmr); AdmPcStudio._pollTmr = null; }
}

function patchPcStudioDomLive_() {
  var logEl = document.getElementById('s16PcStudioLog');
  if (logEl) {
    logEl.textContent = AdmPcStudio.log || 'Sẵn sàng.';
    logEl.scrollTop = logEl.scrollHeight;
  }
  var bEl = document.getElementById('s16PcRunBadge');
  if (bEl) {
    bEl.textContent = AdmPcStudio.running ? ('⏳ ĐANG CHẠY: ' + (AdmPcStudio.mode || 'OCR').toUpperCase()) : ('🟢 ĐỘNG CƠ PC SẴN SÀNG · ' + AdmPcStudio.inputCount + ' tệp đầu vào');
    bEl.style.background = AdmPcStudio.running ? '#fef08a' : '#dcfce7';
    bEl.style.color = AdmPcStudio.running ? '#9a3412' : '#14532d';
  }
}

function ensurePcStudioPoll_() {
  if (AdmPcStudio._pollTmr) return;
  AdmPcStudio._pollTmr = setInterval(async function () {
    if (AppState.screen !== 'admin' || AdminState.tab !== 'ts10' || AdmTs10State.subTab !== 'ingest') {
      stopPcStudioPoll_();
      return;
    }
    await pingPcStudio_(true);
    if (!AdmPcStudio.running) {
      stopPcStudioPoll_();
      if (AdmPcStudio.sub === 'radar') await loadPcRadarState_();
    }
  }, 2000);
}

async function pingPcStudio_(silentPatch) {
  try {
    var d = await pcStudioApi_('/api/state', 'GET');
    if (d && d.status === 'ok' && d.app === 'S16_STUDIO') {
      var prevOn = AdmPcStudio.online;
      AdmPcStudio.online = true; AdmPcStudio.wrongApp = false;
      var oc = d.ocr || {};
      AdmPcStudio.running = !!oc.running;
      AdmPcStudio.mode = oc.mode || '';
      AdmPcStudio.inputCount = parseInt(oc.input_count, 10) || 0;
      AdmPcStudio.rapidLabel = oc.rapidocr_status || '';
      AdmPcStudio.log = oc.log || 'Động cơ PC S16 Studio đang sẵn sàng.';
      if (AdmPcStudio.running) ensurePcStudioPoll_();
      if (silentPatch && prevOn) { patchPcStudioDomLive_(); return true; }
    } else {
      AdmPcStudio.online = false; AdmPcStudio.wrongApp = true;
    }
  } catch (e) {
    AdmPcStudio.online = false; AdmPcStudio.wrongApp = false;
  }
  if (!silentPatch && AppState.screen === 'admin' && AdminState.tab === 'ts10' && AdmTs10State.subTab === 'ingest') renderCurrentScreen();
  return AdmPcStudio.online;
}

async function loadPcRadarState_() {
  if (!AdmPcStudio.online) return;
  try {
    var d = await pcStudioApi_('/api/radar/state?tier=' + encodeURIComponent(AdmPcStudio.radarTier) + '&q=' + encodeURIComponent(AdmPcStudio.radarQ), 'GET');
    if (d && d.status === 'ok') {
      AdmPcStudio.radarCfg = d.config || null;
      AdmPcStudio.radarItems = d.items || [];
      AdmPcStudio.radarTotal = parseInt(d.total, 10) || 0;
      if (AppState.screen === 'admin' && AdminState.tab === 'ts10' && AdmTs10State.subTab === 'ingest') renderCurrentScreen();
    }
  } catch (e) {}
}

function renderPcStudioCockpitHtml_() {
  var stBadge = AdmPcStudio.online
    ? ('<span id="s16PcRunBadge" class="pill" style="background:' + (AdmPcStudio.running ? '#fef08a;color:#9a3412;' : '#dcfce7;color:#14532d;') + '">' + (AdmPcStudio.running ? ('⏳ ĐANG CHẠY: ' + escapeHtml(AdmPcStudio.mode.toUpperCase())) : ('🟢 ĐỘNG CƠ PC SẴN SÀNG · ' + AdmPcStudio.inputCount + ' tệp đầu vào')) + '</span>')
    : (AdmPcStudio.wrongApp
      ? '<span class="pill" style="background:#fee2e2;color:#b91c1c;">⚠️ Cổng 8765 đang bị ExamRadar cũ chiếm — hãy tắt ExamRadar cũ!</span>'
      : '<span class="pill" style="background:#f1f5f9;color:#475569;">🔴 Động cơ PC chưa bật (hoặc bấm Allow nếu Chrome hỏi quyền Local Network)</span>');

  var hdr = '<div class="neo-card" style="background:#f8fafc;border-color:#0f172a;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
      '<div><b style="font-size:14px;color:#0f172a;">🎮 TRẠM ĐIỀU KHIỂN PC TỪ XA (100% TRONG CHROME · 0 LAG · 0 MỞ .BAT)</b>' +
      '<div style="margin-top:4px;display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' + stBadge +
      (AdmPcStudio.rapidLabel ? ('<span class="pill" style="background:#e0f2fe;color:#0369a1;font-size:10.5px;">CPU: ' + escapeHtml(AdmPcStudio.rapidLabel) + '</span>') : '') + '</div></div>' +
      '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
        '<button class="btn btn-sm btn-yellow" data-act="pcStPing">🔄 KẾT NỐI PC</button>' +
        '<button class="btn btn-sm btn-green" data-act="pcStDeployStaging">☁️ ĐẨY ĐỀ LÊN STAGING</button>' +
        '<button class="btn btn-sm btn-red" data-act="pcStSoftStop">🛑 PHANH MỀM &amp; LƯU DRIVE</button>' +
      '</div></div>';

  if (!AdmPcStudio.online) {
    return hdr + '<div style="background:#fffbeb;border:1.5px solid #d97706;border-radius:8px;padding:9px 11px;font-size:12px;font-weight:700;color:#78350f;line-height:1.55;">' +
      '<b>Cách bật 1 lần dùng mãi mãi (không bao giờ phải mở lại .BAT):</b><br>' +
      '1. Chạy 1 lần duy nhất file <code>ocr_studio\\BAT_DONG_CO_NGAM_WINDOWS.bat</code> → chọn <b>[1]</b> để máy tự bật Động cơ ngầm mỗi khi mở Windows (~30MB RAM, 0 cửa sổ đen).<br>' +
      '2. Quay lại Chrome này bấm <b>[🔄 KẾT NỐI PC]</b> (nếu Chrome hiện hộp thoại hỏi quyền <i>Local network</i> thì bấm <b>Allow</b>).' +
      '</div></div>';
  }

  var s = AdmPcStudio.sub || 'drive';
  var tabs = [
    ['drive', '🌐 1. Drive Tổng → S16'],
    ['web', '🚀 2. Cào Web (YHW/TVNT)'],
    ['radar', '🔍 3. Google Radar (10tr)'],
    ['ocr', '🏭 4. Chạy OCR 5× & Log']
  ].map(function (t) {
    return '<button class="btn btn-sm ' + (s === t[0] ? 'btn-blue' : '') + '" data-act="pcStTab" data-val="' + t[0] + '">' + t[1] + '</button>';
  }).join('');

  var pane = '';
  if (s === 'drive') {
    pane = '<div style="font-size:12px;font-weight:800;color:#1e3a8a;margin-bottom:5px;">Bước 1: Dán duy nhất 1 Link Folder Tổng Google Drive (chứa mọi thư mục con / file khóa tải) → Bấm chạy tự động A→Z:</div>' +
      '<input id="pcStDriveUrl" class="inp" style="font-size:12px;margin-bottom:7px;font-family:monospace;" placeholder="https://drive.google.com/drive/folders/..." value="' + escapeHtml(AdmPcStudio.driveUrl) + '">' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
        '<button class="btn btn-sm btn-green" data-act="pcStDriveGo">🚀 BẮT ĐẦU TỰ ĐỘNG A → Z</button>' +
        '<button class="btn btn-sm btn-yellow" data-act="pcStEdgeLoginOk">✔ Đã Đăng Nhập Google Trên Edge → Chạy Tiếp</button>' +
        '<button class="btn btn-sm" data-act="pcStOpenDir" data-val="input">📂 Mở Input</button>' +
        '<label style="font-size:11.5px;font-weight:800;cursor:pointer;"><input id="pcStDriveAutoOcr" type="checkbox"' + (AdmPcStudio.driveAutoOcr ? ' checked' : '') + '> Tự chạy OCR 5× + Nạp TS10 ngay sau khi thu Drive</label>' +
      '</div>';
  } else if (s === 'web') {
    var wRows = (AdmPcStudio.webItems || []).map(function (it, i) {
      return '<tr><td><input type="checkbox" class="pcst-web-chk" data-idx="' + i + '" checked></td><td style="text-align:left;"><b>' + escapeHtml(it.title) + '</b><br><small style="color:#64748b;font-family:monospace;">' + escapeHtml(it.url) + '</small></td><td><span class="pill" style="background:#dbeafe;color:#1e40af;">' + escapeHtml(it.kind) + '</span></td></tr>';
    }).join('') || '<tr><td colspan="3" style="color:var(--muted);">Bấm [🔍 B1: Quét Danh Sách] hoặc dán thẳng link Series/Đề rồi bấm [🚀 B2].</td></tr>';
    pane = '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">' +
        '<button class="btn btn-sm ' + (AdmPcStudio.webMode === 'yhw' ? 'btn-yellow' : '') + '" data-act="pcStWebMode" data-val="yhw">🎯 YourHomework.net</button>' +
        '<button class="btn btn-sm ' + (AdmPcStudio.webMode === 'tvnt' ? 'btn-yellow' : '') + '" data-act="pcStWebMode" data-val="tvnt">🏫 Thư Viện Nhà Trường</button>' +
      '</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:7px;">' +
        '<input id="pcStWebUrl" class="inp" style="flex:1;min-width:220px;font-size:12px;font-family:monospace;" value="' + escapeHtml(AdmPcStudio.webUrl) + '">' +
        '<button class="btn btn-sm btn-blue" data-act="pcStWebDisc">🔍 B1: Quét Danh Sách</button>' +
        '<button class="btn btn-sm btn-green" data-act="pcStWebCrawl">🚀 B2: Cào Chọn → S16</button>' +
        '<button class="btn btn-sm btn-yellow" data-act="pcStEdgeLoginOk">✔ Xong CAPTCHA Edge</button>' +
      '</div>' +
      '<div class="tbl-wrap" style="max-height:175px;overflow:auto;"><table class="s16-tbl"><thead><tr><th style="width:34px;">✓</th><th style="text-align:left;">Đề phát hiện (' + AdmPcStudio.webItems.length + ')</th><th>Loại</th></tr></thead><tbody>' + wRows + '</tbody></table></div>';
  } else if (s === 'radar') {
    var rCfg = AdmPcStudio.radarCfg || { serper_count: 0, serper_masked: [], keywords: [] };
    var rRows = (AdmPcStudio.radarItems || []).slice(0, 60).map(function (it) {
      var u = it.final_url || it.norm_url, hids = it.hidden_files || [];
      var drv = hids.find(function (x) { return /drive\.google\.com|docs\.google\.com/i.test(x); }) || (/drive\.google\.com|docs\.google\.com/i.test(u) ? u : '');
      var dir = hids.find(function (x) { return /\.(pdf|docx|zip)(\?|$)/i.test(x); }) || (/\.(pdf|docx|zip)(\?|$)/i.test(u) ? u : '');
      var actBtns = (drv ? '<button class="btn btn-sm btn-blue" data-act="pcStRadarToDrive" data-url="' + escapeHtml(drv) + '">🌐 Thu Drive</button> ' : '') +
        (dir ? '<button class="btn btn-sm btn-green" data-act="pcStRadarDl" data-url="' + escapeHtml(dir) + '">📥 Tải Input</button>' : '') +
        (!drv && !dir ? '<a class="btn btn-sm" href="' + escapeHtml(u) + '" target="_blank" rel="noopener noreferrer">🔗 Mở</a>' : '');
      return '<tr><td style="text-align:left;"><b>' + escapeHtml(it.tier) + '</b><br><small>' + escapeHtml(it.domain) + '</small></td><td style="text-align:left;"><b>' + escapeHtml((it.title || '').slice(0, 75)) + '</b><br><small style="color:#15803d;">' + escapeHtml(it.can_download) + '</small></td><td>' + actBtns + '</td></tr>';
    }).join('') || '<tr><td colspan="3" style="color:var(--muted);">Chưa có link Radar. Dán Serper Key hoặc dán link tay bên trên!</td></tr>';
    pane = '<div class="grid-2" style="margin-bottom:7px;">' +
        '<div><label style="font-size:11px;font-weight:900;">Serper Keys (' + rCfg.serper_count + ' đang lưu) &amp; Từ khóa TP.HCM 2027:</label>' +
          '<input id="pcStSerperIn" class="inp" style="font-size:11.5px;margin-bottom:4px;" placeholder="Dán Serper API Key mới (để trống nếu giữ nguyên)...">' +
          '<textarea id="pcStKwsIn" class="inp" style="height:54px;font-size:11px;font-family:monospace;">' + escapeHtml((rCfg.keywords || []).join('\n')) + '</textarea>' +
          '<div style="display:flex;gap:5px;margin-top:4px;flex-wrap:wrap;"><button class="btn btn-sm btn-dark" data-act="pcStRadarSave">💾 Lưu</button><button class="btn btn-sm btn-green" data-act="pcStRadarRun" data-val="full">▶ Quét 10 Trang</button><button class="btn btn-sm btn-blue" data-act="pcStRadarRun" data-val="audit">🧪 Kiểm Định</button></div></div>' +
        '<div><label style="font-size:11px;font-weight:900;">📥 Nhập Link Tay (0đ — dán từ Google/FB/Zalo):</label>' +
          '<textarea id="pcStManualLinks" class="inp" style="height:82px;font-size:11px;font-family:monospace;" placeholder="Mỗi dòng 1 link Drive/PDF/Web..."></textarea>' +
          '<div style="display:flex;gap:5px;margin-top:4px;flex-wrap:wrap;"><button class="btn btn-sm btn-blue" data-act="pcStRadarImp" data-val="1">⚡ Nhập &amp; Kiểm Định Ngay</button><button class="btn btn-sm" data-act="pcStRadarLoad">🔄 Tải Bảng (' + AdmPcStudio.radarTotal + ')</button></div></div>' +
      '</div>' +
      '<div class="tbl-wrap" style="max-height:175px;overflow:auto;"><table class="s16-tbl"><thead><tr><th style="text-align:left;">Tầng</th><th style="text-align:left;">Tiêu đề &amp; Kết quả</th><th>1-Click → S16</th></tr></thead><tbody>' + rRows + '</tbody></table></div>';
  } else {
    pane = '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">' +
        '<button class="btn btn-sm btn-green" data-act="pcStRunOcr" data-val="hybrid">⚡ Chạy OCR Hybrid 5× + Nạp TS10</button>' +
        '<button class="btn btn-sm btn-dark" data-act="pcStRunOcr" data-val="offline">💻 Chạy 100% Offline CPU</button>' +
        '<button class="btn btn-sm btn-blue" data-act="pcStRunOcr" data-val="benchmark">🧪 Benchmark 5 Mẫu</button>' +
        '<button class="btn btn-sm" data-act="pcStOpenDir" data-val="input">📂 Mở Input</button>' +
        '<button class="btn btn-sm" data-act="pcStOpenDir" data-val="output">📂 Mở Output</button>' +
        '<button class="btn btn-sm btn-yellow" data-act="pcStLatestLog">📋 Xem Full Log Lỗi</button>' +
      '</div>';
  }

  var logBox = '<pre id="s16PcStudioLog" style="background:#0f172a;color:#e2e8f0;border:2px solid #0f172a;border-radius:8px;padding:8px 10px;font-family:ui-monospace,Consolas,monospace;font-size:11px;max-height:185px;overflow:auto;white-space:pre-wrap;margin:8px 0 0 0;">' + escapeHtml(AdmPcStudio.log || 'Sẵn sàng.') + '</pre>';
  return hdr + '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:8px;">' + tabs + '</div>' + pane + logBox + '</div>';
}

async function handleAdminTs10StudioClick_(act, el) {
  if (act === 'pcStPing') {
    var ok = await pingPcStudio_(false);
    AppUI.toast(ok ? '🟢 Đã kết nối Động cơ PC S16 Studio!' : '🔴 Chưa kết nối được 127.0.0.1:8765 — hãy chạy BAT_DONG_CO_NGAM_WINDOWS.bat!');
    return true;
  }
  if (act === 'pcStTab') {
    AdmPcStudio.sub = String(el.getAttribute('data-val') || 'drive');
    renderCurrentScreen();
    if (AdmPcStudio.sub === 'radar') await loadPcRadarState_();
    return true;
  }
  if (act === 'pcStSoftStop') {
    try { var rs = await pcStudioApi_('/api/ocr/stop', 'POST', {}); AppUI.toast(rs.message || '🛑 Đã gửi lệnh Phanh Mềm!'); }
    catch (e) { AppUI.toast('Lỗi gửi Phanh Mềm: ' + e.message); }
    return true;
  }
  if (act === 'pcStEdgeLoginOk') {
    try { var rl = await pcStudioApi_('/api/drive/login_done', 'POST', {}); AppUI.toast(rl.message || '✅ Đã xác nhận đăng nhập Edge!'); }
    catch (e) { AppUI.toast('Lỗi xác nhận Edge: ' + e.message); }
    return true;
  }
  if (act === 'pcStOpenDir') {
    try { await pcStudioApi_('/api/open_folder', 'POST', { which: el.getAttribute('data-val') || 'input' }); } catch (e) {}
    return true;
  }
  if (act === 'pcStLatestLog') {
    try {
      var lg = await pcStudioApi_('/api/logs/latest', 'GET');
      AdmPcStudio.log = lg.text || 'Chưa có log.';
      patchPcStudioDomLive_();
      AppUI.toast(lg.has_error ? '⚠️ Đang hiện FULL báo cáo lỗi OCR mới nhất!' : '📋 Đang hiện nhật ký chạy OCR mới nhất.');
    } catch (e) { AppUI.toast('Lỗi đọc log: ' + e.message); }
    return true;
  }
  if (act === 'pcStDriveGo') {
    var u = String((document.getElementById('pcStDriveUrl') || {}).value || AdmPcStudio.driveUrl || '').trim();
    var ao = !!(document.getElementById('pcStDriveAutoOcr') || {}).checked;
    AdmPcStudio.driveUrl = u; AdmPcStudio.driveAutoOcr = ao;
    if (!u) { AppUI.toast('Hãy dán 1 Link Folder Tổng Google Drive!'); return true; }
    try {
      var rd = await pcStudioApi_('/api/drive/auto_intake', 'POST', { drive_url: u, auto_ocr: ao, max_files: 200, max_pages: 80 });
      AdmPcStudio.running = true; AdmPcStudio.mode = 'drive_auto';
      AppUI.toast(rd.message || '🚀 Đang chạy 1-Click Drive Tổng!');
      await pingPcStudio_(true); ensurePcStudioPoll_();
    } catch (e) { AppUI.toast('Lỗi Drive Intake: ' + e.message); }
    return true;
  }
  if (act === 'pcStWebMode') {
    AdmPcStudio.webMode = String(el.getAttribute('data-val') || 'yhw');
    AdmPcStudio.webUrl = AdmPcStudio.webMode === 'yhw' ? 'https://yourhomework.net/news/vi/de-thi-tieng-anh-vao-lop-10' : 'https://thuviennhatruong.edu.vn/de-online/lop-9/tieng-anh-phap-nga-trung-nhat';
    AdmPcStudio.webItems = []; renderCurrentScreen(); return true;
  }
  if (act === 'pcStWebDisc') {
    var wu = String((document.getElementById('pcStWebUrl') || {}).value || AdmPcStudio.webUrl || '').trim();
    AdmPcStudio.webUrl = wu; AppUI.toast('🔍 Đang quét danh sách đề...');
    try {
      var wd = await pcStudioApi_('/api/web/discover', 'POST', { mode: AdmPcStudio.webMode, url: wu, max_pages: 6, english_only: true });
      AdmPcStudio.webItems = wd.items || []; renderCurrentScreen();
      AppUI.toast('✅ Tìm thấy ' + AdmPcStudio.webItems.length + ' đề Tiếng Anh!');
    } catch (e) { AppUI.toast('Lỗi quét web: ' + e.message); }
    return true;
  }
  if (act === 'pcStWebCrawl') {
    var urls = [];
    document.querySelectorAll('.pcst-web-chk:checked').forEach(function (c) { var it = AdmPcStudio.webItems[parseInt(c.getAttribute('data-idx'), 10)]; if (it && it.url) urls.push(it.url); });
    if (!urls.length) { var rawU = String((document.getElementById('pcStWebUrl') || {}).value || '').trim(); if (rawU.indexOf('http') === 0) urls = [rawU]; }
    if (!urls.length) { AppUI.toast('Hãy quét danh sách hoặc dán link đề!'); return true; }
    try {
      var wc = await pcStudioApi_('/api/web/crawl', 'POST', { mode: AdmPcStudio.webMode, urls: urls, auto_ocr: true });
      AdmPcStudio.running = true; AdmPcStudio.mode = 'web_crawl';
      AppUI.toast(wc.message || '🚀 Đang cào đề Web!');
      await pingPcStudio_(true); ensurePcStudioPoll_();
    } catch (e) { AppUI.toast('Lỗi cào web: ' + e.message); }
    return true;
  }
  if (act === 'pcStRadarSave') {
    var sk = String((document.getElementById('pcStSerperIn') || {}).value || '').trim();
    var kw = String((document.getElementById('pcStKwsIn') || {}).value || '');
    try { var rs2 = await pcStudioApi_('/api/radar/config', 'POST', { serper_keys_text: sk || null, keywords_text: kw, max_pages: 10 }); AppUI.toast(rs2.message || '💾 Đã lưu!'); await loadPcRadarState_(); }
    catch (e) { AppUI.toast('Lỗi lưu Radar: ' + e.message); }
    return true;
  }
  if (act === 'pcStRadarImp') {
    var mt = String((document.getElementById('pcStManualLinks') || {}).value || '').trim();
    if (!mt) { AppUI.toast('Hãy dán ít nhất 1 link!'); return true; }
    try {
      var ri = await pcStudioApi_('/api/radar/import_manual', 'POST', { raw_text: mt });
      AppUI.toast(ri.message || '📥 Đã nhập!');
      if (el.getAttribute('data-val') === '1') {
        await pcStudioApi_('/api/radar/run', 'POST', { action: 'audit', max_pages: 10 });
        AdmPcStudio.running = true; AdmPcStudio.mode = 'radar'; ensurePcStudioPoll_();
      } else { await loadPcRadarState_(); }
    } catch (e) { AppUI.toast('Lỗi nhập link: ' + e.message); }
    return true;
  }
  if (act === 'pcStRadarRun') {
    try {
      var rr = await pcStudioApi_('/api/radar/run', 'POST', { action: el.getAttribute('data-val') || 'full', max_pages: 10 });
      AdmPcStudio.running = true; AdmPcStudio.mode = 'radar';
      AppUI.toast(rr.message || '🔍 Đang chạy Google Radar!');
      await pingPcStudio_(true); ensurePcStudioPoll_();
    } catch (e) { AppUI.toast('Lỗi chạy Radar: ' + e.message); }
    return true;
  }
  if (act === 'pcStRadarLoad') { await loadPcRadarState_(); return true; }
  if (act === 'pcStRadarToDrive') {
    AdmPcStudio.driveUrl = String(el.getAttribute('data-url') || ''); AdmPcStudio.sub = 'drive';
    renderCurrentScreen(); AppUI.toast('🌐 Đã đưa link Drive sang mục 1 — bấm [🚀 BẮT ĐẦU TỰ ĐỘNG A → Z]!');
    return true;
  }
  if (act === 'pcStRadarDl') {
    try { var dl = await pcStudioApi_('/api/radar/download_direct', 'POST', { url: el.getAttribute('data-url') || '' }); AppUI.toast(dl.message || '✅ Đã tải vào Input!'); await pingPcStudio_(true); }
    catch (e) { AppUI.toast('Lỗi tải thẳng: ' + e.message); }
    return true;
  }
  if (act === 'pcStRunOcr') {
    var md = String(el.getAttribute('data-val') || 'hybrid');
    try {
      var ro = await pcStudioApi_('/api/ocr/run', 'POST', { mode: md });
      AdmPcStudio.running = true; AdmPcStudio.mode = md;
      AppUI.toast(ro.message || '⚡ Đã khởi chạy OCR!');
      await pingPcStudio_(true); ensurePcStudioPoll_();
    } catch (e) { AppUI.toast('Lỗi chạy OCR: ' + e.message); }
    return true;
  }
  if (act === 'pcStDeployStaging') {
    try {
      var rd2 = await pcStudioApi_('/api/ocr/deploy_staging', 'POST', {});
      AdmPcStudio.running = true; AdmPcStudio.mode = 'deploy_staging';
      AppUI.toast(rd2.message || '☁️ Đang đẩy kho đề lên Staging!');
      await pingPcStudio_(true); ensurePcStudioPoll_();
    } catch (e) { AppUI.toast('Lỗi đẩy Staging: ' + e.message); }
    return true;
  }
  return false;
}
