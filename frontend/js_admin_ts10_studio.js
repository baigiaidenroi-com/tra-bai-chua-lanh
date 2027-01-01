// =========================================================================
// FILE: js_admin_ts10_studio.js | S16 v3.56 — 4 ISOLATED CHANNEL LOGS + SELECTIVE FILE OCR
// =========================================================================

var AdmPcStudio = {
  pcUrl: 'http://127.0.0.1:8765', online: false, wrongApp: false, running: false, mode: '', activeChannel: '',
  inputCount: 0, inputFiles: [], selectedRels: {}, lastDroppedRels: [], cpMap: {}, rapidLabel: '',
  channels: {
    ocr: { log: 'Sẵn sàng chạy OCR 5×.', progress: { pct: 0, step: 'Sẵn sàng' } },
    drive: { log: 'Sẵn sàng thu Folder Google Drive.', progress: { pct: 0, step: 'Sẵn sàng' } },
    web: { log: 'Sẵn sàng cào Web Đề.', progress: { pct: 0, step: 'Sẵn sàng' } },
    radar: { log: 'Sẵn sàng quét Google Radar.', progress: { pct: 0, step: 'Sẵn sàng' } }
  },
  srcTab: 'drop', driveUrl: '', driveAutoOcr: true, driveMaxFiles: 200, driveMaxPages: 80,
  webMode: 'yhw', webUrl: 'https://yourhomework.net/news/vi/de-thi-tieng-anh-vao-lop-10',
  webItems: [], webFilter: '', webMaxPages: 6, webEnOnly: true, webForce: false, webAutoOcr: true,
  radarTier: 'ALL', radarQ: '', radarCfg: null, radarItems: [], radarTotal: 0, _pollTmr: null, _dndBound: false
};

function logPcClientEvent_(level, message, ch) {
  if (!AdmPcStudio.online || !message) return;
  try { fetch(AdmPcStudio.pcUrl + '/api/logs/client_event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ level: level || 'UI', message: String(message).slice(0, 400), channel: ch || 'ocr' }) }).catch(function () {}); } catch (e) {}
}

async function pcStudioApi_(path, method, bodyObj) {
  var ctrl = new AbortController(), tid = setTimeout(function () { ctrl.abort(); }, (method === 'POST') ? 24000 : 2800);
  try {
    var opt = { method: method || 'GET', headers: { 'Accept': 'application/json' }, cache: 'no-store', signal: ctrl.signal };
    if (bodyObj !== undefined) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(bodyObj); }
    var r = await fetch(AdmPcStudio.pcUrl + path, opt), d = await r.json().catch(function () { return {}; });
    if (!r.ok) throw new Error(d.message || ('HTTP ' + r.status));
    return d;
  } catch (err) {
    if (path !== '/api/state') logPcClientEvent_('UI_ERR', path + ' -> ' + (err && err.message ? err.message : String(err)));
    throw err;
  } finally { clearTimeout(tid); }
}

function stopPcStudioPoll_() { if (AdmPcStudio._pollTmr) { clearInterval(AdmPcStudio._pollTmr); AdmPcStudio._pollTmr = null; } }

function patchPcStudioDomLive_() {
  var chs = AdmPcStudio.channels || {};
  ['ocr', 'drive', 'web', 'radar'].forEach(function (ch) {
    var info = chs[ch] || { log: 'Sẵn sàng.', progress: { pct: 0, step: 'Sẵn sàng' } };
    var pr = info.progress || { pct: 0, step: 'Sẵn sàng' }, pct = Math.max(0, Math.min(100, parseInt(pr.pct, 10) || 0));
    var logEl = document.getElementById(ch === 'ocr' ? 's16PcStudioLog' : ('s16ChLog_' + ch));
    if (logEl) { logEl.textContent = info.log || 'Sẵn sàng.'; logEl.scrollTop = logEl.scrollHeight; }
    var bar = document.getElementById(ch === 'ocr' ? 's16PcProgBar' : ('s16ChProgBar_' + ch));
    if (bar) bar.style.width = pct + '%';
    var pt = document.getElementById(ch === 'ocr' ? 's16PcProgTxt' : ('s16ChProgTxt_' + ch));
    if (pt) pt.textContent = (ch === 'ocr' ? 'Tiến độ OCR: ' : ('Tiến độ ' + ch.toUpperCase() + ': ')) + pct + '% — ' + (pr.step || 'Sẵn sàng');
  });
  var actCh = AdmPcStudio.activeChannel || 'ocr';
  var actPct = ((chs[actCh] && chs[actCh].progress && chs[actCh].progress.pct) || 0);
  var bEl = document.getElementById('s16PcRunBadge');
  if (bEl) {
    bEl.textContent = AdmPcStudio.running ? ('⏳ Đang chạy [' + actCh.toUpperCase() + ']: ' + actPct + '%') : ('🟢 PC Sẵn sàng · ' + AdmPcStudio.inputCount + ' tệp đầu vào');
    bEl.style.background = AdmPcStudio.running ? '#fef08a' : '#dcfce7'; bEl.style.color = AdmPcStudio.running ? '#9a3412' : '#14532d';
  }
}

function ensurePcStudioPoll_() {
  if (AdmPcStudio._pollTmr) return;
  AdmPcStudio._pollTmr = setInterval(async function () {
    if (AppState.screen !== 'admin' || AdminState.tab !== 'ts10' || AdmTs10State.subTab !== 'ingest') { stopPcStudioPoll_(); return; }
    await pingPcStudio_(true);
    if (!AdmPcStudio.running) {
      stopPcStudioPoll_();
      if (AdmPcStudio.srcTab === 'radar') await loadPcRadarState_();
      if (typeof loadAdminTs10Ingest_ === 'function') loadAdminTs10Ingest_(true);
      renderCurrentScreen();
    }
  }, 1500);
}

async function pingPcStudio_(silentPatch) {
  try {
    var d = await pcStudioApi_('/api/state', 'GET');
    if (d && d.status === 'ok' && d.app === 'S16_STUDIO') {
      var prevOn = AdmPcStudio.online;
      AdmPcStudio.online = true; AdmPcStudio.wrongApp = false;
      var oc = d.ocr || {};
      AdmPcStudio.running = !!oc.running; AdmPcStudio.mode = oc.mode || ''; AdmPcStudio.activeChannel = oc.active_channel || '';
      AdmPcStudio.inputCount = parseInt(oc.input_count, 10) || 0;
      AdmPcStudio.inputFiles = Array.isArray(oc.input_files) ? oc.input_files : [];
      if (oc.channels && typeof oc.channels === 'object') AdmPcStudio.channels = oc.channels;
      AdmPcStudio.rapidLabel = oc.rapidocr_status || '';
      if (AdmPcStudio.running) ensurePcStudioPoll_();
      if (silentPatch && prevOn) { patchPcStudioDomLive_(); return true; }
    } else { AdmPcStudio.online = false; AdmPcStudio.wrongApp = true; }
  } catch (e) { AdmPcStudio.online = false; AdmPcStudio.wrongApp = false; }
  if (!silentPatch && AppState.screen === 'admin' && AdminState.tab === 'ts10' && AdmTs10State.subTab === 'ingest') renderCurrentScreen();
  return AdmPcStudio.online;
}

async function uploadFilesToPcInput_(fileList) {
  if (!fileList || !fileList.length) return;
  if (!AdmPcStudio.online) { AppUI.toast('Động cơ PC chưa bật — hãy bật BAT_DONG_CO_NGAM_WINDOWS.bat trước!'); return; }
  var okNames = [], errs = [];
  for (var i = 0; i < fileList.length; i++) {
    var f = fileList[i];
    try {
      var r = await fetch(AdmPcStudio.pcUrl + '/api/ocr/upload_input?filename=' + encodeURIComponent(f.name), { method: 'POST', body: f });
      var d = await r.json().catch(function () { return {}; });
      if (!r.ok || d.status !== 'ok') throw new Error(d.message || ('HTTP ' + r.status));
      okNames.push(d.name || f.name);
    } catch (e) {
      errs.push(f.name + ': ' + (e && e.message ? e.message : String(e)));
      logPcClientEvent_('UPLOAD_ERR', f.name + ' -> ' + (e && e.message ? e.message : e), 'ocr');
    }
  }
  if (okNames.length) {
    AdmPcStudio.selectedRels = {}; AdmPcStudio.lastDroppedRels = okNames.slice();
    okNames.forEach(function (nm) { AdmPcStudio.selectedRels[nm] = true; });
    AdmPcStudio.srcTab = 'drop';
  }
  await pingPcStudio_(false);
  if (okNames.length) AppUI.toast('📥 Đã nạp & tự tích sẵn ' + okNames.length + ' tệp vừa thả! Bấm "🎯 CHẠY OCR CHỈ ' + okNames.length + ' FILE ĐÃ CHỌN".');
  if (errs.length) AppUI.toast('⚠️ Lỗi thả file: ' + errs.slice(0, 2).join(' | '));
}

function bindFullBoxDragDropOnce_() {
  if (AdmPcStudio._dndBound) return;
  AdmPcStudio._dndBound = true;
  var depth = 0;
  document.addEventListener('dragenter', function (ev) {
    var box = document.getElementById('s16PcStudioBox');
    if (!box || !ev.dataTransfer || !ev.dataTransfer.types || Array.prototype.indexOf.call(ev.dataTransfer.types, 'Files') < 0) return;
    ev.preventDefault(); depth++; box.classList.add('s16-drop-active');
  });
  document.addEventListener('dragover', function (ev) {
    var box = document.getElementById('s16PcStudioBox');
    if (!box || !ev.dataTransfer) return;
    if (box.contains(ev.target) || box.classList.contains('s16-drop-active')) { ev.preventDefault(); ev.dataTransfer.dropEffect = 'copy'; }
  });
  document.addEventListener('dragleave', function () {
    var box = document.getElementById('s16PcStudioBox'); if (!box) return;
    depth = Math.max(0, depth - 1); if (depth === 0) box.classList.remove('s16-drop-active');
  });
  document.addEventListener('drop', function (ev) {
    var box = document.getElementById('s16PcStudioBox'); if (!box) return;
    depth = 0; box.classList.remove('s16-drop-active');
    if (!ev.dataTransfer || !ev.dataTransfer.files || !ev.dataTransfer.files.length) return;
    if (AppState.screen === 'admin' && AdminState.tab === 'ts10' && AdmTs10State.subTab === 'ingest') { ev.preventDefault(); uploadFilesToPcInput_(ev.dataTransfer.files); }
  });
  document.addEventListener('change', function (ev) {
    if (ev.target && ev.target.id === 's16PcFilePick' && ev.target.files && ev.target.files.length) { uploadFilesToPcInput_(ev.target.files); ev.target.value = ''; }
    if (ev.target && ev.target.classList && ev.target.classList.contains('pcst-in-chk')) {
      var rel = ev.target.getAttribute('data-rel') || '';
      if (rel) { if (ev.target.checked) AdmPcStudio.selectedRels[rel] = true; else delete AdmPcStudio.selectedRels[rel]; renderCurrentScreen(); }
    }
  });
}

function getSelectedInputRels_() {
  var validSet = {};
  (AdmPcStudio.inputFiles || []).forEach(function (f) { validSet[f.rel] = true; });
  return Object.keys(AdmPcStudio.selectedRels || {}).filter(function (k) { return AdmPcStudio.selectedRels[k] && validSet[k]; });
}

async function loadPcRadarState_() {
  if (!AdmPcStudio.online) return;
  try {
    var d = await pcStudioApi_('/api/radar/state?tier=' + encodeURIComponent(AdmPcStudio.radarTier) + '&q=' + encodeURIComponent(AdmPcStudio.radarQ), 'GET');
    if (d && d.status === 'ok') { AdmPcStudio.radarCfg = d.config || null; AdmPcStudio.radarItems = d.items || []; AdmPcStudio.radarTotal = parseInt(d.total, 10) || 0; if (AppState.screen === 'admin' && AdminState.tab === 'ts10' && AdmTs10State.subTab === 'ingest') renderCurrentScreen(); }
  } catch (e) {}
}

function renderPcStudioCockpitHtml_() {
  bindFullBoxDragDropOnce_();
  var ocrCh = (AdmPcStudio.channels && AdmPcStudio.channels.ocr) || { log: 'Sẵn sàng.', progress: { pct: 0, step: 'Sẵn sàng' } };
  var pr = ocrCh.progress || { pct: 0, step: 'Sẵn sàng' }, pct = Math.max(0, Math.min(100, parseInt(pr.pct, 10) || 0));
  var selRels = getSelectedInputRels_();
  var stBadge = AdmPcStudio.online
    ? ('<span id="s16PcRunBadge" class="pill" style="background:' + (AdmPcStudio.running ? '#fef08a;color:#9a3412;' : '#dcfce7;color:#14532d;') + '">' + (AdmPcStudio.running ? ('⏳ Đang chạy [' + escapeHtml((AdmPcStudio.activeChannel || 'ocr').toUpperCase()) + ']') : ('🟢 PC Sẵn sàng · ' + AdmPcStudio.inputCount + ' tệp đầu vào')) + '</span>')
    : (AdmPcStudio.wrongApp ? '<span class="pill" style="background:#fee2e2;color:#b91c1c;">⚠️ Cổng 8765 đang bị ExamRadar cũ chiếm</span>' : '<span class="pill" style="background:#f1f5f9;color:#475569;">🔴 Động cơ PC chưa bật</span>');

  if (!AdmPcStudio.online) {
    return '<div id="s16PcStudioBox" class="s16-step-card"><div class="s16-step-head"><div><div class="s16-step-title">🎮 TRẠM XỬ LÝ ĐỀ S16 (100% TRONG CHROME)</div><div class="s16-step-sub">' + stBadge + '</div></div><button class="btn btn-sm btn-yellow" data-act="pcStPing">🔄 KẾT NỐI PC</button></div><div style="background:#fffbeb;border:1px solid #f59e0b;border-radius:8px;padding:10px 12px;color:#78350f;">Chạy 1 lần tệp <code>ocr_studio\\BAT_DONG_CO_NGAM_WINDOWS.bat</code> → chọn <b>[1]</b> rồi bấm <b>🔄 KẾT NỐI PC</b>.</div></div>';
  }

  var st = AdmPcStudio.srcTab || 'drop';
  var cardsDef = [
    ['drop', 'is-drop', '📁 1A. Kéo Thả & Chọn File', AdmPcStudio.inputCount + ' tệp trong kho (' + selRels.length + ' đang chọn)'],
    ['drive', 'is-drive', '🌐 1B. Folder Google Drive', 'Quét đệ quy thư mục con · Log riêng'],
    ['web', 'is-web', '🚀 1C. Cào Web Đề Tự Động', 'YourHomework + TVNT · Log riêng'],
    ['radar', 'is-radar', '🔍 1D. Google Radar (10 Trang)', 'Lọc link 0đ + Serper · Log riêng']
  ];
  var cardsHtml = '<div class="s16-src-grid">' + cardsDef.map(function (c) {
    var act = (st === c[0]);
    return '<button type="button" class="s16-src-card ' + c[1] + (act ? ' active' : '') + '" data-act="pcStTab" data-val="' + c[0] + '"><div class="s16-src-top"><span class="s16-src-title">' + c[2] + '</span>' + (act ? '<span class="s16-src-open">ĐANG MỞ</span>' : '') + '</div><div class="s16-src-desc">' + c[3] + '</div></button>';
  }).join('') + '</div>';

  var step1Body = '';
  if (st === 'drop') {
    var cpIconMap = { FULL_VERIFIED: '✅ Xong', PARTIAL_DEGRADED: '🟡 CPU', PARTIAL_RESUME: '🔄 Resume', FRESH_RUN: '🆕 Mới' };
    var origLbl = { local: '📁 Máy tính', drive: '🌐 Drive', web: '🚀 Web', radar: '🔍 Radar' };
    var chips = (AdmPcStudio.inputFiles || []).map(function (f) {
      var chk = !!AdmPcStudio.selectedRels[f.rel], cpRec = (AdmPcStudio.cpMap || {})[f.name];
      var cpTag = cpRec ? (' <span class="pill" style="padding:1px 6px;font-size:11px;background:#e0f2fe;color:#0369a1;">' + (cpIconMap[cpRec.status] || cpRec.status) + '</span>') : '';
      return '<label class="s16-file-chip" style="cursor:pointer;' + (chk ? 'border-color:#2563eb;background:#eff6ff;' : '') + '">' +
        '<input type="checkbox" class="pcst-in-chk" data-rel="' + escapeHtml(f.rel) + '"' + (chk ? ' checked' : '') + '> ' +
        '<span style="font-size:11.5px;color:#64748b;">' + (origLbl[f.origin] || '📁') + '</span> ' + escapeHtml(f.name) + ' <small style="color:#64748b;">(' + f.size_kb + ' KB)</small>' + cpTag +
        ' <button type="button" class="btn btn-sm" style="padding:1px 6px;font-size:11px;" data-act="pcStDelInput" data-rel="' + escapeHtml(f.rel) + '" title="Xóa">✕</button></label>';
    }).join('');
    step1Body = '<div class="s16-sub-panel"><div style="border:2px dashed #60a5fa;border-radius:10px;padding:12px;background:#fff;text-align:center;">' +
      '<div style="font-size:15px;color:#1e3a8a;margin-bottom:6px;">Kéo thả file (<b>.pdf, .docx, ảnh, .zip</b>) vào bất kỳ đâu trên khung này — tự tích chọn file vừa thả để chạy OCR riêng ngay!</div>' +
      '<label class="btn btn-sm btn-yellow" style="display:inline-block;cursor:pointer;">+ Hoặc chọn file từ máy tính<input id="s16PcFilePick" type="file" multiple style="display:none;" accept=".pdf,.docx,.doc,.jpg,.jpeg,.png,.webp,.zip,.json,.txt,.md"></label>' +
      '</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:9px 0 6px 0;">' +
        '<button class="btn btn-sm" data-act="pcStInSelAll">☑ Chọn tất cả (' + AdmPcStudio.inputCount + ')</button>' +
        '<button class="btn btn-sm" data-act="pcStInSelNone">☐ Bỏ chọn</button>' +
        (AdmPcStudio.lastDroppedRels.length ? '<button class="btn btn-sm btn-blue" data-act="pcStInSelNew">🆕 Chỉ chọn ' + AdmPcStudio.lastDroppedRels.length + ' file vừa thả</button>' : '') +
        (selRels.length ? '<button class="btn btn-sm btn-red" data-act="pcStDelSelected">🗑 Xóa ' + selRels.length + ' file đã chọn</button>' : '') +
        '<span style="font-size:13px;color:#475569;">(Bao gồm file máy tính + file đã thu từ Drive/Web)</span>' +
      '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:6px;max-height:190px;overflow:auto;">' + (chips || '<span style="color:#64748b;">Chưa có tệp nào.</span>') + '</div></div>';
  } else if (st === 'drive') {
    step1Body = '<div class="s16-sub-panel"><div class="s16-step-sub" style="margin-bottom:6px;">Dán 1 link Folder Tổng Google Drive (quét đệ quy mọi thư mục con + file khóa tải):</div>' +
      '<input id="pcStDriveUrl" class="inp" style="margin-bottom:8px;font-family:monospace;" placeholder="https://drive.google.com/drive/folders/..." value="' + escapeHtml(AdmPcStudio.driveUrl) + '">' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:6px;">' +
        '<button class="btn btn-sm btn-green" data-act="pcStDriveGo">🚀 BẮT ĐẦU THU DRIVE A → Z</button>' +
        '<button class="btn btn-sm btn-yellow" data-act="pcStEdgeLoginOk">✔ Đã đăng nhập Edge → Chạy tiếp</button>' +
        '<label style="font-size:13px;">Tối đa tệp: <input id="pcStDrvMaxF" type="number" min="1" max="300" value="' + (AdmPcStudio.driveMaxFiles || 200) + '" class="inp" style="width:68px;padding:4px 6px;"></label>' +
        '<label style="font-size:13px;">Trang/file: <input id="pcStDrvMaxP" type="number" min="1" max="200" value="' + (AdmPcStudio.driveMaxPages || 80) + '" class="inp" style="width:64px;padding:4px 6px;"></label>' +
        '<label style="cursor:pointer;font-size:13px;"><input id="pcStDriveAutoOcr" type="checkbox"' + (AdmPcStudio.driveAutoOcr ? ' checked' : '') + '> Tự chạy OCR sau khi thu</label>' +
      '</div>' +
      '<details><summary style="cursor:pointer;color:#475569;font-size:13px;">🛠 Cách dự phòng F12 Console (file khóa đặc biệt)</summary><div style="margin-top:5px;"><button class="btn btn-sm" data-act="pcStCopyDriveF12">📋 Copy Script F12</button></div></details>' +
      (typeof renderChannelProgressAndLog_ === 'function' ? renderChannelProgressAndLog_('drive', 'Nhật ký riêng — Folder Google Drive') : '') + '</div>';
  } else if (st === 'web' && typeof renderPcStudioWebPanel_ === 'function') {
    step1Body = renderPcStudioWebPanel_();
  } else if (typeof renderPcStudioRadarPanel_ === 'function') {
    step1Body = renderPcStudioRadarPanel_();
  }

  return '<div id="s16PcStudioBox" class="s16-step-card">' +
    '<div class="s16-drop-ov">📥 THẢ FILE VÀO ĐÂY — TỰ TÍCH CHỌN ĐỂ CHẠY OCR RIÊNG NGAY<div style="font-size:14px;font-weight:400;margin-top:6px;">Hỗ trợ .pdf, .docx, ảnh chụp, .zip, .json, .txt</div></div>' +
    '<div class="s16-step-head">' +
      '<div><div class="s16-step-title">BƯỚC 1 — CHỌN NGUỒN NẠP ĐỀ (4 CÔNG CỤ · MỖI CÔNG CỤ 1 LOG RIÊNG)</div><div class="s16-step-sub" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:3px;">' + stBadge + (AdmPcStudio.rapidLabel ? ('<span class="pill" style="background:#e0f2fe;color:#0369a1;">CPU: ' + escapeHtml(AdmPcStudio.rapidLabel) + '</span>') : '') + '</div></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;"><button class="btn btn-sm" data-act="pcStPing">🔄 Làm mới PC</button><button class="btn btn-sm btn-red" data-act="pcStSoftStop">🛑 Phanh mềm &amp; Lưu Drive</button></div>' +
    '</div>' + cardsHtml + step1Body +
    '<div style="margin-top:14px;padding-top:12px;border-top:2px solid #e2e8f0;">' +
      '<div class="s16-step-head" style="border-bottom:none;padding-bottom:0;margin-bottom:6px;">' +
        '<div><div class="s16-step-title">BƯỚC 2 — CHẠY OCR 5× (NHẬT KÝ RIÊNG OCR)</div><div id="s16PcProgTxt" class="s16-step-sub">Tiến độ OCR: ' + pct + '% — ' + escapeHtml(pr.step || 'Sẵn sàng') + '</div></div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
          (selRels.length ? '<button class="btn btn-sm btn-blue" data-act="pcStRunOcrSel" data-val="hybrid">🎯 CHẠY OCR CHỈ ' + selRels.length + ' FILE ĐÃ CHỌN</button>' : '') +
          '<button class="btn btn-sm btn-green" data-act="pcStRunOcr" data-val="hybrid">⚡ CHẠY TẤT CẢ (' + AdmPcStudio.inputCount + ' FILE) + LƯU DRIVE</button>' +
          '<button class="btn btn-sm" data-act="pcStRunOcr" data-val="offline">💻 Offline CPU</button>' +
          '<button class="btn btn-sm" data-act="pcStIngestJson">📥 Nạp JSON sẵn</button>' +
        '</div>' +
      '</div>' +
      '<div class="s16-util-row">' +
        '<button class="btn btn-sm" data-act="pcStInspectCp">🔍 Soi Checkpoint</button>' +
        '<button class="btn btn-sm" data-act="pcStSyncCpOnly">☁️ Xả Outbox CP</button>' +
        '<button class="btn btn-sm" data-act="pcStOpenOutput">📂 Mở Word Output</button>' +
        '<button class="btn btn-sm" data-act="pcStRunOcr" data-val="benchmark">🧪 Benchmark</button>' +
        '<button class="btn btn-sm" data-act="pcStClearCp">🗑 Xóa Checkpoint</button>' +
        '<button class="btn btn-sm" data-act="pcStLatestLog">📋 Xem Log Lỗi</button>' +
        '<a class="btn btn-sm btn-yellow" href="' + escapeHtml(AdmPcStudio.pcUrl + '/api/logs/download?channel=ocr') + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">⬇ Tải Log OCR (.txt)</a>' +
      '</div>' +
      '<div class="s16-prog-wrap"><div id="s16PcProgBar" class="s16-prog-fill" style="width:' + pct + '%;"></div></div>' +
      '<pre id="s16PcStudioLog" class="s16-log-pre">' + escapeHtml(ocrCh.log || 'Sẵn sàng.') + '</pre>' +
    '</div></div>';
}

async function handleAdminTs10StudioClick_(act, el) {
  if (typeof handleAdminTs10StudioPanelsClick_ === 'function' && (await handleAdminTs10StudioPanelsClick_(act, el))) return true;
  if (act === 'pcStPing') { var ok = await pingPcStudio_(false); AppUI.toast(ok ? '🟢 Đã kết nối Động cơ PC S16 Studio!' : '🔴 Chưa kết nối được 127.0.0.1:8765.'); return true; }
  if (act === 'pcStTab') { AdmPcStudio.srcTab = String(el.getAttribute('data-val') || 'drop'); renderCurrentScreen(); if (AdmPcStudio.srcTab === 'radar') await loadPcRadarState_(); return true; }
  if (act === 'pcStInSelAll') { AdmPcStudio.selectedRels = {}; (AdmPcStudio.inputFiles || []).forEach(function (f) { AdmPcStudio.selectedRels[f.rel] = true; }); renderCurrentScreen(); return true; }
  if (act === 'pcStInSelNone') { AdmPcStudio.selectedRels = {}; renderCurrentScreen(); return true; }
  if (act === 'pcStInSelNew') { AdmPcStudio.selectedRels = {}; (AdmPcStudio.lastDroppedRels || []).forEach(function (r) { AdmPcStudio.selectedRels[r] = true; }); renderCurrentScreen(); return true; }
  if (act === 'pcStDelInput') { try { var dr = await pcStudioApi_('/api/ocr/delete_input', 'POST', { rel: el.getAttribute('data-rel') || '' }); delete AdmPcStudio.selectedRels[el.getAttribute('data-rel') || '']; AppUI.toast(dr.message || 'Đã xóa.'); await pingPcStudio_(false); } catch (e) { AppUI.toast('Lỗi xóa tệp: ' + e.message); } return true; }
  if (act === 'pcStDelSelected') {
    var rels = getSelectedInputRels_(); if (!rels.length) return true;
    var okD = (typeof AppUI.confirm === 'function') ? await AppUI.confirm('XÓA ' + rels.length + ' TỆP ĐÃ CHỌN?', 'Xóa ' + rels.length + ' tệp đang tích chọn khỏi hàng chờ OCR?') : window.confirm('Xóa ' + rels.length + ' tệp đã chọn?');
    if (!okD) return true;
    try { var ds = await pcStudioApi_('/api/ocr/delete_input', 'POST', { rels: rels }); AdmPcStudio.selectedRels = {}; AppUI.toast(ds.message || 'Đã xóa.'); await pingPcStudio_(false); } catch (e) { AppUI.toast('Lỗi xóa: ' + e.message); }
    return true;
  }
  if (act === 'pcStSoftStop') { try { var rs = await pcStudioApi_('/api/ocr/stop', 'POST', {}); logPcClientEvent_('STOP', 'User clicked Phanh Mem', 'ocr'); AppUI.toast(rs.message || '🛑 Đã gửi Phanh Mềm!'); } catch (e) { AppUI.toast('Lỗi Phanh Mềm: ' + e.message); } return true; }
  if (act === 'pcStEdgeLoginOk') { try { var rl = await pcStudioApi_('/api/drive/login_done', 'POST', {}); AppUI.toast(rl.message || '✅ Đã xác nhận Edge!'); } catch (e) { AppUI.toast('Lỗi: ' + e.message); } return true; }
  if (act === 'pcStOpenOutput') { try { await pcStudioApi_('/api/open_folder', 'POST', { which: 'output' }); AppUI.toast('📂 Đã mở thư mục Word Output!'); } catch (e) { AppUI.toast('Lỗi: ' + e.message); } return true; }
  if (act === 'pcStCopyDriveF12') { try { var sc = await pcStudioApi_('/api/drive/f12_script', 'GET'); await navigator.clipboard.writeText(sc.drive_js || ''); AppUI.toast('📋 Đã copy Script F12 chụp Drive!'); } catch (e) { AppUI.toast('Lỗi: ' + e.message); } return true; }
  if (act === 'pcStLatestLog') {
    try { var lg = await pcStudioApi_('/api/logs/latest', 'GET'); AdmPcStudio.channels.ocr.log = lg.text || 'Chưa có log.'; patchPcStudioDomLive_(); AppUI.toast(lg.has_error ? '⚠️ Đang hiện FULL báo cáo lỗi OCR mới nhất!' : '📋 Đang hiện log OCR mới nhất.'); }
    catch (e) { AppUI.toast('Lỗi đọc log: ' + e.message); }
    return true;
  }
  if (act === 'pcStInspectCp') {
    AppUI.toast('🔍 Đang Double-Check toàn bộ Checkpoint...');
    try {
      var cp = await pcStudioApi_('/api/ocr/checkpoints', 'GET'), map = {}, lines = ['=== SOI NHANH KHO CHECKPOINT (' + (cp.count || 0) + ' TỆP) ==='];
      (cp.items || []).forEach(function (it, i) { map[it.name] = it; lines.push((i + 1) + '. [' + it.status + '] ' + it.name + ' -> ' + it.reason); });
      AdmPcStudio.cpMap = map; AdmPcStudio.channels.ocr.log = lines.join('\n'); renderCurrentScreen();
      AppUI.toast('✅ Đã soi xong ' + (cp.count || 0) + ' tệp!');
    } catch (e) { AppUI.toast('Lỗi soi Checkpoint: ' + e.message); }
    return true;
  }
  if (act === 'pcStClearCp') {
    var okC = (typeof AppUI.confirm === 'function') ? await AppUI.confirm('XÓA KHO CHECKPOINT?', 'Xóa sạch checkpoints_vault để lần chạy tới quét mới 100% từ đầu?') : window.confirm('Xóa sạch Checkpoint?');
    if (!okC) return true;
    try { var cr = await pcStudioApi_('/api/ocr/clear_checkpoints', 'POST', {}); AdmPcStudio.cpMap = {}; AppUI.toast(cr.message || '🧹 Đã xóa!'); renderCurrentScreen(); } catch (e) { AppUI.toast('Lỗi: ' + e.message); }
    return true;
  }
  if (act === 'pcStSyncCpOnly') { try { var sy = await pcStudioApi_('/api/ocr/sync_cp_only', 'POST', {}); AdmPcStudio.running = true; AdmPcStudio.activeChannel = 'ocr'; AppUI.toast(sy.message || '☁️ Đang xả Outbox!'); await pingPcStudio_(true); ensurePcStudioPoll_(); } catch (e) { AppUI.toast('Lỗi: ' + e.message); } return true; }
  if (act === 'pcStIngestJson') { try { var ij = await pcStudioApi_('/api/ocr/ingest_json_only', 'POST', {}); AdmPcStudio.running = true; AdmPcStudio.activeChannel = 'ocr'; AppUI.toast(ij.message || '📥 Đang nạp JSON!'); await pingPcStudio_(true); ensurePcStudioPoll_(); } catch (e) { AppUI.toast('Lỗi: ' + e.message); } return true; }
  if (act === 'pcStDriveGo') {
    var u = String((document.getElementById('pcStDriveUrl') || {}).value || AdmPcStudio.driveUrl || '').trim(), ao = !!(document.getElementById('pcStDriveAutoOcr') || {}).checked;
    var mf = parseInt((document.getElementById('pcStDrvMaxF') || {}).value || '200', 10) || 200, mp = parseInt((document.getElementById('pcStDrvMaxP') || {}).value || '80', 10) || 80;
    AdmPcStudio.driveUrl = u; AdmPcStudio.driveAutoOcr = ao; AdmPcStudio.driveMaxFiles = mf; AdmPcStudio.driveMaxPages = mp;
    if (!u) { AppUI.toast('Hãy dán 1 Link Folder Tổng Google Drive!'); return true; }
    try { var rd = await pcStudioApi_('/api/drive/auto_intake', 'POST', { drive_url: u, auto_ocr: ao, max_files: mf, max_pages: mp }); AdmPcStudio.running = true; AdmPcStudio.activeChannel = 'drive'; AppUI.toast(rd.message || '🚀 Đang mở Edge thu Drive!'); await pingPcStudio_(true); ensurePcStudioPoll_(); }
    catch (e) { AppUI.toast('Lỗi Drive Intake: ' + e.message); }
    return true;
  }
  if (act === 'pcStRunOcr' || act === 'pcStRunOcrSel') {
    var md = String(el.getAttribute('data-val') || 'hybrid'), sel = (act === 'pcStRunOcrSel') ? getSelectedInputRels_() : null;
    if (act === 'pcStRunOcrSel' && (!sel || !sel.length)) { AppUI.toast('Hãy tích chọn ít nhất 1 tệp ở mục 1A!'); return true; }
    try { var ro = await pcStudioApi_('/api/ocr/run', 'POST', { mode: md, selected_files: sel }); AdmPcStudio.running = true; AdmPcStudio.activeChannel = 'ocr'; AppUI.toast(ro.message || '⚡ Đã khởi chạy OCR!'); await pingPcStudio_(true); ensurePcStudioPoll_(); }
    catch (e) { AppUI.toast('Lỗi chạy OCR: ' + e.message); }
    return true;
  }
  if (act === 'pcStDeployStaging') { try { var rd2 = await pcStudioApi_('/api/ocr/deploy_staging', 'POST', {}); AdmPcStudio.running = true; AdmPcStudio.activeChannel = 'ocr'; AppUI.toast(rd2.message || '☁️ Đang đẩy Staging!'); await pingPcStudio_(true); ensurePcStudioPoll_(); } catch (e) { AppUI.toast('Lỗi đẩy Staging: ' + e.message); } return true; }
  return false;
}
