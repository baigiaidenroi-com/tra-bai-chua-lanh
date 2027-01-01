// =========================================================================
// FILE: js_admin_ts10_studio.js | S16 v3.54 — 4-STEP CHROME ADMIN PC STUDIO
// MO TA: Quy trinh 4 Buoc mach lac, keo tha file vao NGUYEN BOX (bo nut Mo Input),
//        Cao Web co Chon tat ca / Bo chon tat ca, Progress Bar % live & tai Full Log .txt.
// =========================================================================

var AdmPcStudio = {
  pcUrl: 'http://127.0.0.1:8765', online: false, wrongApp: false, running: false, mode: '',
  inputCount: 0, inputFiles: [], progress: { pct: 0, step: 'Sẵn sàng', done: 0, total: 0 }, rapidLabel: '',
  log: 'Chưa kết nối Động cơ PC. Bấm [🔄 Kết nối PC] sau khi bật BAT_DONG_CO_NGAM_WINDOWS.bat.',
  srcTab: 'drop', driveUrl: '', driveAutoOcr: true, webMode: 'yhw',
  webUrl: 'https://yourhomework.net/news/vi/de-thi-tieng-anh-vao-lop-10', webItems: [],
  radarTier: 'ALL', radarQ: '', radarCfg: null, radarItems: [], radarTotal: 0, _pollTmr: null, _dndBound: false
};

function logPcClientEvent_(level, message) {
  if (!AdmPcStudio.online || !message) return;
  try {
    fetch(AdmPcStudio.pcUrl + '/api/logs/client_event', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ level: level || 'UI', message: String(message).slice(0, 400) })
    }).catch(function () {});
  } catch (e) {}
}

async function pcStudioApi_(path, method, bodyObj) {
  var ctrl = new AbortController();
  var tid = setTimeout(function () { ctrl.abort(); }, (method === 'POST') ? 24000 : 2600);
  try {
    var opt = { method: method || 'GET', headers: { 'Accept': 'application/json' }, cache: 'no-store', signal: ctrl.signal };
    if (bodyObj !== undefined) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(bodyObj); }
    var r = await fetch(AdmPcStudio.pcUrl + path, opt);
    var d = await r.json().catch(function () { return {}; });
    if (!r.ok) throw new Error(d.message || ('HTTP ' + r.status));
    return d;
  } catch (err) {
    if (path !== '/api/state') logPcClientEvent_('UI_ERR', path + ' -> ' + (err && err.message ? err.message : String(err)));
    throw err;
  } finally { clearTimeout(tid); }
}

function stopPcStudioPoll_() {
  if (AdmPcStudio._pollTmr) { clearInterval(AdmPcStudio._pollTmr); AdmPcStudio._pollTmr = null; }
}

function patchPcStudioDomLive_() {
  var logEl = document.getElementById('s16PcStudioLog');
  if (logEl) { logEl.textContent = AdmPcStudio.log || 'Sẵn sàng.'; logEl.scrollTop = logEl.scrollHeight; }
  var pr = AdmPcStudio.progress || { pct: 0, step: 'Sẵn sàng' };
  var pct = Math.max(0, Math.min(100, parseInt(pr.pct, 10) || 0));
  var bar = document.getElementById('s16PcProgBar');
  if (bar) bar.style.width = pct + '%';
  var pt = document.getElementById('s16PcProgTxt');
  if (pt) pt.textContent = 'Tiến độ: ' + pct + '% — ' + (pr.step || (AdmPcStudio.running ? 'Đang xử lý...' : 'Sẵn sàng'));
  var bEl = document.getElementById('s16PcRunBadge');
  if (bEl) {
    bEl.textContent = AdmPcStudio.running ? ('⏳ Đang chạy: ' + (AdmPcStudio.mode || 'OCR').toUpperCase() + ' (' + pct + '%)') : ('🟢 PC Sẵn sàng · ' + AdmPcStudio.inputCount + ' tệp đầu vào');
    bEl.style.background = AdmPcStudio.running ? '#fef08a' : '#dcfce7';
    bEl.style.color = AdmPcStudio.running ? '#9a3412' : '#14532d';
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
      AdmPcStudio.running = !!oc.running; AdmPcStudio.mode = oc.mode || '';
      AdmPcStudio.inputCount = parseInt(oc.input_count, 10) || 0;
      AdmPcStudio.inputFiles = Array.isArray(oc.input_files) ? oc.input_files : [];
      AdmPcStudio.progress = oc.progress || { pct: 0, step: 'Sẵn sàng' };
      AdmPcStudio.rapidLabel = oc.rapidocr_status || '';
      AdmPcStudio.log = oc.log || 'Động cơ PC S16 Studio đang sẵn sàng.';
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
  var okCnt = 0, errs = [];
  for (var i = 0; i < fileList.length; i++) {
    var f = fileList[i];
    try {
      var r = await fetch(AdmPcStudio.pcUrl + '/api/ocr/upload_input?filename=' + encodeURIComponent(f.name), { method: 'POST', body: f });
      var d = await r.json().catch(function () { return {}; });
      if (!r.ok || d.status !== 'ok') throw new Error(d.message || ('HTTP ' + r.status));
      okCnt++;
    } catch (e) {
      errs.push(f.name + ': ' + (e && e.message ? e.message : String(e)));
      logPcClientEvent_('UPLOAD_ERR', f.name + ' -> ' + (e && e.message ? e.message : e));
    }
  }
  await pingPcStudio_(false);
  if (okCnt) AppUI.toast('📥 Đã nạp +' + okCnt + ' tệp vào Xưởng OCR! Sẵn sàng bấm Bước 2 để chạy.');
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
    var box = document.getElementById('s16PcStudioBox');
    if (!box) return;
    depth = Math.max(0, depth - 1);
    if (depth === 0) box.classList.remove('s16-drop-active');
  });
  document.addEventListener('drop', function (ev) {
    var box = document.getElementById('s16PcStudioBox');
    if (!box) return;
    depth = 0; box.classList.remove('s16-drop-active');
    if (!ev.dataTransfer || !ev.dataTransfer.files || !ev.dataTransfer.files.length) return;
    if (AppState.screen === 'admin' && AdminState.tab === 'ts10' && AdmTs10State.subTab === 'ingest') {
      ev.preventDefault(); uploadFilesToPcInput_(ev.dataTransfer.files);
    }
  });
  document.addEventListener('change', function (ev) {
    if (ev.target && ev.target.id === 's16PcFilePick' && ev.target.files && ev.target.files.length) {
      uploadFilesToPcInput_(ev.target.files); ev.target.value = '';
    }
  });
}

async function loadPcRadarState_() {
  if (!AdmPcStudio.online) return;
  try {
    var d = await pcStudioApi_('/api/radar/state?tier=' + encodeURIComponent(AdmPcStudio.radarTier) + '&q=' + encodeURIComponent(AdmPcStudio.radarQ), 'GET');
    if (d && d.status === 'ok') {
      AdmPcStudio.radarCfg = d.config || null; AdmPcStudio.radarItems = d.items || []; AdmPcStudio.radarTotal = parseInt(d.total, 10) || 0;
      if (AppState.screen === 'admin' && AdminState.tab === 'ts10' && AdmTs10State.subTab === 'ingest') renderCurrentScreen();
    }
  } catch (e) {}
}

function renderPcStudioCockpitHtml_() {
  bindFullBoxDragDropOnce_();
  var pr = AdmPcStudio.progress || { pct: 0, step: 'Sẵn sàng' };
  var pct = Math.max(0, Math.min(100, parseInt(pr.pct, 10) || 0));
  var stBadge = AdmPcStudio.online
    ? ('<span id="s16PcRunBadge" class="pill" style="background:' + (AdmPcStudio.running ? '#fef08a;color:#9a3412;' : '#dcfce7;color:#14532d;') + '">' + (AdmPcStudio.running ? ('⏳ Đang chạy: ' + escapeHtml(AdmPcStudio.mode.toUpperCase()) + ' (' + pct + '%)') : ('🟢 PC Sẵn sàng · ' + AdmPcStudio.inputCount + ' tệp đầu vào')) + '</span>')
    : (AdmPcStudio.wrongApp
      ? '<span class="pill" style="background:#fee2e2;color:#b91c1c;">⚠️ Cổng 8765 đang bị ExamRadar cũ chiếm — hãy tắt ExamRadar cũ</span>'
      : '<span class="pill" style="background:#f1f5f9;color:#475569;">🔴 Động cơ PC chưa bật</span>');

  if (!AdmPcStudio.online) {
    return '<div id="s16PcStudioBox" class="s16-step-card">' +
      '<div class="s16-step-head"><div><div class="s16-step-title">🎮 TRẠM XỬ LÝ ĐỀ S16 (ĐIỀU KHIỂN 100% TRONG CHROME)</div><div class="s16-step-sub">' + stBadge + '</div></div>' +
      '<button class="btn btn-sm btn-yellow" data-act="pcStPing">🔄 KẾT NỐI PC</button></div>' +
      '<div style="background:#fffbeb;border:1px solid #f59e0b;border-radius:8px;padding:12px 14px;color:#78350f;">' +
      'Chạy 1 lần duy nhất tệp <code>ocr_studio\\BAT_DONG_CO_NGAM_WINDOWS.bat</code> → chọn <b>[1]</b> để tự chạy ngầm cùng Windows (0 cửa sổ đen). Sau đó quay lại đây bấm <b>🔄 KẾT NỐI PC</b> (bấm <i>Allow</i> nếu Chrome hỏi quyền Local Network).</div></div>';
  }

  var st = AdmPcStudio.srcTab || 'drop';
  var srcTabs = [
    ['drop', '📁 Kéo thả file (' + AdmPcStudio.inputCount + ')'],
    ['drive', '🌐 Folder Google Drive'],
    ['web', '🚀 Cào Web (YHW / TVNT)'],
    ['radar', '🔍 Google Radar (10 trang)']
  ].map(function (t) {
    return '<button class="btn btn-sm ' + (st === t[0] ? 'btn-blue' : '') + '" data-act="pcStTab" data-val="' + t[0] + '">' + t[1] + '</button>';
  }).join('');

  var step1Body = '';
  if (st === 'drop') {
    var chips = (AdmPcStudio.inputFiles || []).map(function (f) {
      return '<span class="s16-file-chip">' + escapeHtml(f.name) + ' <small style="color:#64748b;">(' + f.size_kb + ' KB)</small> <button class="btn btn-sm" style="padding:1px 6px;font-size:11px;" data-act="pcStDelInput" data-rel="' + escapeHtml(f.rel) + '" title="Xóa tệp này">✕</button></span>';
    }).join('');
    step1Body = '<div style="border:2px dashed #60a5fa;border-radius:10px;padding:14px;background:#f8fafc;text-align:center;">' +
      '<div style="font-size:15.5px;color:#1e3a8a;margin-bottom:6px;">Kéo thả trực tiếp file đề (<b>.pdf, .docx, ảnh, .zip</b>) vào bất kỳ đâu trên khung này — thả là dính ngay</div>' +
      '<label class="btn btn-sm btn-yellow" style="display:inline-block;cursor:pointer;">+ Hoặc chọn file từ máy tính<input id="s16PcFilePick" type="file" multiple style="display:none;" accept=".pdf,.docx,.doc,.jpg,.jpeg,.png,.webp,.zip,.json,.txt,.md"></label>' +
      '</div><div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:6px;">' + (chips || '<span style="color:#64748b;">Chưa có tệp nào trong hàng chờ xử lý.</span>') + '</div>';
  } else if (st === 'drive') {
    step1Body = '<div class="s16-step-sub" style="margin-bottom:6px;">Dán 1 đường link Folder Tổng Google Drive (chứa mọi thư mục con &amp; file khóa tải). Cửa sổ Edge sẽ mở trực quan trước mắt để thu đề tự động:</div>' +
      '<input id="pcStDriveUrl" class="inp" style="margin-bottom:8px;font-family:monospace;" placeholder="https://drive.google.com/drive/folders/..." value="' + escapeHtml(AdmPcStudio.driveUrl) + '">' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
        '<button class="btn btn-sm btn-green" data-act="pcStDriveGo">🚀 BẮT ĐẦU THU DRIVE A → Z</button>' +
        '<button class="btn btn-sm btn-yellow" data-act="pcStEdgeLoginOk">✔ Đã đăng nhập Google trên Edge → Chạy tiếp</button>' +
        '<label style="cursor:pointer;"><input id="pcStDriveAutoOcr" type="checkbox"' + (AdmPcStudio.driveAutoOcr ? ' checked' : '') + '> Tự chạy OCR 5× + Lưu Drive + Nạp TS10 ngay sau khi thu xong</label>' +
      '</div>';
  } else if (st === 'web') {
    var wRows = (AdmPcStudio.webItems || []).map(function (it, i) {
      return '<tr><td><input type="checkbox" class="pcst-web-chk" data-idx="' + i + '" checked></td><td style="text-align:left;">' + escapeHtml(it.title) + '<br><small style="color:#64748b;font-family:monospace;">' + escapeHtml(it.url) + '</small></td><td><span class="pill" style="background:#dbeafe;color:#1e40af;">' + escapeHtml(it.kind) + '</span></td></tr>';
    }).join('') || '<tr><td colspan="3" style="color:#64748b;">Bấm "Quét danh sách" hoặc dán thẳng link 1 bộ Series/Đề rồi bấm "Cào mục đã chọn".</td></tr>';
    step1Body = '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">' +
        '<button class="btn btn-sm ' + (AdmPcStudio.webMode === 'yhw' ? 'btn-yellow' : '') + '" data-act="pcStWebMode" data-val="yhw">🎯 YourHomework.net</button>' +
        '<button class="btn btn-sm ' + (AdmPcStudio.webMode === 'tvnt' ? 'btn-yellow' : '') + '" data-act="pcStWebMode" data-val="tvnt">🏫 Thư Viện Nhà Trường</button>' +
      '</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">' +
        '<input id="pcStWebUrl" class="inp" style="flex:1;min-width:240px;font-family:monospace;" value="' + escapeHtml(AdmPcStudio.webUrl) + '">' +
        '<button class="btn btn-sm btn-blue" data-act="pcStWebDisc">🔍 Quét danh sách</button>' +
        '<button class="btn btn-sm btn-green" data-act="pcStWebCrawl">🚀 Cào mục đã chọn → S16</button>' +
      '</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">' +
        '<button class="btn btn-sm" data-act="pcStWebSelAll">☑ Chọn tất cả</button>' +
        '<button class="btn btn-sm" data-act="pcStWebSelNone">☐ Bỏ chọn tất cả</button>' +
        '<button class="btn btn-sm btn-yellow" data-act="pcStEdgeLoginOk">✔ Xong đăng nhập / CAPTCHA Edge</button>' +
        '<span style="color:#475569;font-size:13.5px;">Tìm thấy: ' + AdmPcStudio.webItems.length + ' đề</span>' +
      '</div>' +
      '<div class="tbl-wrap" style="max-height:190px;overflow:auto;"><table class="s16-tbl"><thead><tr><th style="width:40px;">Chọn</th><th style="text-align:left;">Tiêu đề đề</th><th>Loại</th></tr></thead><tbody>' + wRows + '</tbody></table></div>';
  } else {
    var rCfg = AdmPcStudio.radarCfg || { serper_count: 0, keywords: [] };
    var rRows = (AdmPcStudio.radarItems || []).slice(0, 50).map(function (it) {
      var u = it.final_url || it.norm_url, hids = it.hidden_files || [];
      var drv = hids.find(function (x) { return /drive\.google\.com|docs\.google\.com/i.test(x); }) || (/drive\.google\.com|docs\.google\.com/i.test(u) ? u : '');
      var dir = hids.find(function (x) { return /\.(pdf|docx|zip)(\?|$)/i.test(x); }) || (/\.(pdf|docx|zip)(\?|$)/i.test(u) ? u : '');
      var actB = (drv ? '<button class="btn btn-sm btn-blue" data-act="pcStRadarToDrive" data-url="' + escapeHtml(drv) + '">🌐 Thu Drive</button> ' : '') +
        (dir ? '<button class="btn btn-sm btn-green" data-act="pcStRadarDl" data-url="' + escapeHtml(dir) + '">📥 Tải về</button>' : '') +
        (!drv && !dir ? '<a class="btn btn-sm" href="' + escapeHtml(u) + '" target="_blank" rel="noopener noreferrer">🔗 Mở</a>' : '');
      return '<tr><td style="text-align:left;">' + escapeHtml(it.tier) + '<br><small>' + escapeHtml(it.domain) + '</small></td><td style="text-align:left;">' + escapeHtml((it.title || '').slice(0, 75)) + '<br><small style="color:#15803d;">' + escapeHtml(it.can_download) + '</small></td><td>' + actB + '</td></tr>';
    }).join('') || '<tr><td colspan="3" style="color:#64748b;">Chưa có link Radar. Dán Serper Key hoặc nhập link tay bên trên.</td></tr>';
    step1Body = '<div class="grid-2" style="margin-bottom:8px;">' +
        '<div><div class="s16-step-sub">Serper Keys (' + rCfg.serper_count + ' đang lưu) &amp; Từ khóa TP.HCM 2027:</div>' +
          '<input id="pcStSerperIn" class="inp" style="margin:4px 0;" placeholder="Dán Serper API Key mới (để trống nếu giữ nguyên)...">' +
          '<textarea id="pcStKwsIn" class="inp" style="height:60px;font-family:monospace;">' + escapeHtml((rCfg.keywords || []).join('\n')) + '</textarea>' +
          '<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap;"><button class="btn btn-sm" data-act="pcStRadarSave">💾 Lưu</button><button class="btn btn-sm btn-green" data-act="pcStRadarRun" data-val="full">▶ Quét 10 trang</button><button class="btn btn-sm btn-blue" data-act="pcStRadarRun" data-val="audit">🧪 Kiểm định</button></div></div>' +
        '<div><div class="s16-step-sub">Nhập link tay (0đ — dán từ Google / Facebook / Zalo):</div>' +
          '<textarea id="pcStManualLinks" class="inp" style="height:98px;margin-top:4px;font-family:monospace;" placeholder="Mỗi dòng 1 link Drive / PDF / Web..."></textarea>' +
          '<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap;"><button class="btn btn-sm btn-blue" data-act="pcStRadarImp" data-val="1">⚡ Nhập &amp; Kiểm định</button><button class="btn btn-sm" data-act="pcStRadarLoad">🔄 Tải bảng (' + AdmPcStudio.radarTotal + ')</button></div></div>' +
      '</div><div class="tbl-wrap" style="max-height:175px;overflow:auto;"><table class="s16-tbl"><thead><tr><th style="text-align:left;">Tầng</th><th style="text-align:left;">Tiêu đề</th><th>1-Click</th></tr></thead><tbody>' + rRows + '</tbody></table></div>';
  }

  return '<div id="s16PcStudioBox" class="s16-step-card">' +
    '<div class="s16-drop-ov">📥 THẢ FILE VÀO ĐÂY — NẠP THẲNG VÀO XƯỞNG OCR<div style="font-size:14px;font-weight:400;margin-top:6px;">Hỗ trợ .pdf, .docx, ảnh chụp, .zip, .json, .txt</div></div>' +
    '<div class="s16-step-head">' +
      '<div><div class="s16-step-title">BƯỚC 1 — NẠP NGUỒN ĐỀ (KÉO THẢ VÀO TOÀN BỘ KHUNG HOẶC CHỌN NGUỒN)</div><div class="s16-step-sub" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:4px;">' + stBadge + (AdmPcStudio.rapidLabel ? ('<span class="pill" style="background:#e0f2fe;color:#0369a1;">CPU: ' + escapeHtml(AdmPcStudio.rapidLabel) + '</span>') : '') + '</div></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;"><button class="btn btn-sm" data-act="pcStPing">🔄 Làm mới PC</button><button class="btn btn-sm btn-red" data-act="pcStSoftStop">🛑 Phanh mềm &amp; Lưu Drive</button></div>' +
    '</div>' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">' + srcTabs + '</div>' + step1Body +
    '<div style="margin-top:16px;padding-top:14px;border-top:2px solid #e2e8f0;">' +
      '<div class="s16-step-head" style="border-bottom:none;padding-bottom:0;margin-bottom:8px;">' +
        '<div><div class="s16-step-title">BƯỚC 2 — CHẠY OCR 5× &amp; THEO DÕI TIẾN ĐỘ TRỰC QUAN</div><div id="s16PcProgTxt" class="s16-step-sub">Tiến độ: ' + pct + '% — ' + escapeHtml(pr.step || 'Sẵn sàng') + '</div></div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
          '<button class="btn btn-sm btn-green" data-act="pcStRunOcr" data-val="hybrid">⚡ CHẠY OCR HYBRID 5× + LƯU FILE DRIVE</button>' +
          '<button class="btn btn-sm" data-act="pcStRunOcr" data-val="offline">💻 Chạy Offline CPU</button>' +
          '<a class="btn btn-sm btn-yellow" href="' + escapeHtml(AdmPcStudio.pcUrl + '/api/logs/download') + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">⬇ Tải Full Log (.txt)</a>' +
        '</div>' +
      '</div>' +
      '<div class="s16-prog-wrap"><div id="s16PcProgBar" class="s16-prog-fill" style="width:' + pct + '%;"></div></div>' +
      '<pre id="s16PcStudioLog" class="s16-log-pre">' + escapeHtml(AdmPcStudio.log || 'Sẵn sàng.') + '</pre>' +
    '</div></div>';
}

async function handleAdminTs10StudioClick_(act, el) {
  if (act === 'pcStPing') { var ok = await pingPcStudio_(false); AppUI.toast(ok ? '🟢 Đã kết nối Động cơ PC S16 Studio!' : '🔴 Chưa kết nối được 127.0.0.1:8765.'); return true; }
  if (act === 'pcStTab') { AdmPcStudio.srcTab = String(el.getAttribute('data-val') || 'drop'); renderCurrentScreen(); if (AdmPcStudio.srcTab === 'radar') await loadPcRadarState_(); return true; }
  if (act === 'pcStDelInput') { try { var dr = await pcStudioApi_('/api/ocr/delete_input', 'POST', { rel: el.getAttribute('data-rel') || '' }); AppUI.toast(dr.message || 'Đã xóa.'); await pingPcStudio_(false); } catch (e) { AppUI.toast('Lỗi xóa tệp: ' + e.message); } return true; }
  if (act === 'pcStSoftStop') { try { var rs = await pcStudioApi_('/api/ocr/stop', 'POST', {}); logPcClientEvent_('STOP', 'User clicked Phanh Mem'); AppUI.toast(rs.message || '🛑 Đã gửi lệnh Phanh Mềm!'); } catch (e) { AppUI.toast('Lỗi Phanh Mềm: ' + e.message); } return true; }
  if (act === 'pcStEdgeLoginOk') { try { var rl = await pcStudioApi_('/api/drive/login_done', 'POST', {}); AppUI.toast(rl.message || '✅ Đã xác nhận đăng nhập Edge!'); } catch (e) { AppUI.toast('Lỗi xác nhận Edge: ' + e.message); } return true; }
  if (act === 'pcStDriveGo') {
    var u = String((document.getElementById('pcStDriveUrl') || {}).value || AdmPcStudio.driveUrl || '').trim();
    var ao = !!(document.getElementById('pcStDriveAutoOcr') || {}).checked;
    AdmPcStudio.driveUrl = u; AdmPcStudio.driveAutoOcr = ao;
    if (!u) { AppUI.toast('Hãy dán 1 Link Folder Tổng Google Drive!'); return true; }
    try {
      var rd = await pcStudioApi_('/api/drive/auto_intake', 'POST', { drive_url: u, auto_ocr: ao, max_files: 200, max_pages: 80 });
      AdmPcStudio.running = true; AdmPcStudio.mode = 'drive_auto'; AppUI.toast(rd.message || '🚀 Đang mở Edge thu Drive!');
      await pingPcStudio_(true); ensurePcStudioPoll_();
    } catch (e) { AppUI.toast('Lỗi Drive Intake: ' + e.message); }
    return true;
  }
  if (act === 'pcStWebMode') {
    AdmPcStudio.webMode = String(el.getAttribute('data-val') || 'yhw');
    AdmPcStudio.webUrl = AdmPcStudio.webMode === 'yhw' ? 'https://yourhomework.net/news/vi/de-thi-tieng-anh-vao-lop-10' : 'https://thuviennhatruong.edu.vn/de-online/lop-9/tieng-anh-phap-nga-trung-nhat';
    AdmPcStudio.webItems = []; renderCurrentScreen(); return true;
  }
  if (act === 'pcStWebSelAll' || act === 'pcStWebSelNone') {
    var flag = act === 'pcStWebSelAll';
    document.querySelectorAll('.pcst-web-chk').forEach(function (c) { c.checked = flag; });
    AppUI.toast(flag ? '☑ Đã chọn tất cả ' + AdmPcStudio.webItems.length + ' đề.' : '☐ Đã bỏ chọn tất cả.');
    return true;
  }
  if (act === 'pcStWebDisc') {
    var wu = String((document.getElementById('pcStWebUrl') || {}).value || AdmPcStudio.webUrl || '').trim();
    AdmPcStudio.webUrl = wu; AppUI.toast('🔍 Đang quét danh sách đề...');
    try { var wd = await pcStudioApi_('/api/web/discover', 'POST', { mode: AdmPcStudio.webMode, url: wu, max_pages: 6, english_only: true }); AdmPcStudio.webItems = wd.items || []; renderCurrentScreen(); AppUI.toast('✅ Tìm thấy ' + AdmPcStudio.webItems.length + ' đề Tiếng Anh!'); }
    catch (e) { AppUI.toast('Lỗi quét web: ' + e.message); }
    return true;
  }
  if (act === 'pcStWebCrawl') {
    var urls = [];
    document.querySelectorAll('.pcst-web-chk:checked').forEach(function (c) { var it = AdmPcStudio.webItems[parseInt(c.getAttribute('data-idx'), 10)]; if (it && it.url) urls.push(it.url); });
    if (!urls.length) { var rawU = String((document.getElementById('pcStWebUrl') || {}).value || '').trim(); if (rawU.indexOf('http') === 0) urls = [rawU]; }
    if (!urls.length) { AppUI.toast('Hãy chọn ít nhất 1 đề!'); return true; }
    try { var wc = await pcStudioApi_('/api/web/crawl', 'POST', { mode: AdmPcStudio.webMode, urls: urls, auto_ocr: true }); AdmPcStudio.running = true; AdmPcStudio.mode = 'web_crawl'; AppUI.toast(wc.message || '🚀 Đang mở Edge cào đề!'); await pingPcStudio_(true); ensurePcStudioPoll_(); }
    catch (e) { AppUI.toast('Lỗi cào web: ' + e.message); }
    return true;
  }
  if (act === 'pcStRadarSave') {
    var sk = String((document.getElementById('pcStSerperIn') || {}).value || '').trim(), kw = String((document.getElementById('pcStKwsIn') || {}).value || '');
    try { var rs2 = await pcStudioApi_('/api/radar/config', 'POST', { serper_keys_text: sk || null, keywords_text: kw, max_pages: 10 }); AppUI.toast(rs2.message || '💾 Đã lưu!'); await loadPcRadarState_(); }
    catch (e) { AppUI.toast('Lỗi lưu Radar: ' + e.message); }
    return true;
  }
  if (act === 'pcStRadarImp') {
    var mt = String((document.getElementById('pcStManualLinks') || {}).value || '').trim();
    if (!mt) { AppUI.toast('Hãy dán ít nhất 1 link!'); return true; }
    try {
      var ri = await pcStudioApi_('/api/radar/import_manual', 'POST', { raw_text: mt }); AppUI.toast(ri.message || '📥 Đã nhập!');
      if (el.getAttribute('data-val') === '1') { await pcStudioApi_('/api/radar/run', 'POST', { action: 'audit', max_pages: 10 }); AdmPcStudio.running = true; AdmPcStudio.mode = 'radar'; ensurePcStudioPoll_(); }
      else { await loadPcRadarState_(); }
    } catch (e) { AppUI.toast('Lỗi nhập link: ' + e.message); }
    return true;
  }
  if (act === 'pcStRadarRun') {
    try { var rr = await pcStudioApi_('/api/radar/run', 'POST', { action: el.getAttribute('data-val') || 'full', max_pages: 10 }); AdmPcStudio.running = true; AdmPcStudio.mode = 'radar'; AppUI.toast(rr.message || '🔍 Đang chạy Google Radar!'); await pingPcStudio_(true); ensurePcStudioPoll_(); }
    catch (e) { AppUI.toast('Lỗi chạy Radar: ' + e.message); }
    return true;
  }
  if (act === 'pcStRadarLoad') { await loadPcRadarState_(); return true; }
  if (act === 'pcStRadarToDrive') { AdmPcStudio.driveUrl = String(el.getAttribute('data-url') || ''); AdmPcStudio.srcTab = 'drive'; renderCurrentScreen(); AppUI.toast('🌐 Đã chuyển link Drive sang mục Folder Google Drive!'); return true; }
  if (act === 'pcStRadarDl') { try { var dl = await pcStudioApi_('/api/radar/download_direct', 'POST', { url: el.getAttribute('data-url') || '' }); AppUI.toast(dl.message || '✅ Đã tải!'); await pingPcStudio_(false); } catch (e) { AppUI.toast('Lỗi tải thẳng: ' + e.message); } return true; }
  if (act === 'pcStRunOcr') {
    var md = String(el.getAttribute('data-val') || 'hybrid');
    try { var ro = await pcStudioApi_('/api/ocr/run', 'POST', { mode: md }); AdmPcStudio.running = true; AdmPcStudio.mode = md; AppUI.toast(ro.message || '⚡ Đã khởi chạy OCR!'); await pingPcStudio_(true); ensurePcStudioPoll_(); }
    catch (e) { AppUI.toast('Lỗi chạy OCR: ' + e.message); }
    return true;
  }
  if (act === 'pcStDeployStaging') {
    try { var rd2 = await pcStudioApi_('/api/ocr/deploy_staging', 'POST', {}); AdmPcStudio.running = true; AdmPcStudio.mode = 'deploy_staging'; AppUI.toast(rd2.message || '☁️ Đang đẩy kho đề lên Staging!'); await pingPcStudio_(true); ensurePcStudioPoll_(); }
    catch (e) { AppUI.toast('Lỗi đẩy Staging: ' + e.message); }
    return true;
  }
  return false;
}
