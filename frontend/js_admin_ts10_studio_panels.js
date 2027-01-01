// =========================================================================
// FILE: js_admin_ts10_studio_panels.js | S16 v3.56 — ISOLATED LOGS + FULL 1C (WEB) & 1D (RADAR NON-TECH)
// =========================================================================

function renderChannelProgressAndLog_(chKey, titleLbl) {
  var chs = AdmPcStudio.channels || {};
  var info = chs[chKey] || { log: 'Sẵn sàng.', progress: { pct: 0, step: 'Sẵn sàng' } };
  var pr = info.progress || { pct: 0, step: 'Sẵn sàng' };
  var pct = Math.max(0, Math.min(100, parseInt(pr.pct, 10) || 0));
  return '<div class="s16-ch-log-box">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">' +
      '<div id="s16ChProgTxt_' + chKey + '" style="font-size:13.5px;color:#334155;"><b>' + escapeHtml(titleLbl) + ':</b> ' + pct + '% — ' + escapeHtml(pr.step || 'Sẵn sàng') + '</div>' +
      '<a class="btn btn-sm btn-yellow" href="' + escapeHtml(AdmPcStudio.pcUrl + '/api/logs/download?channel=' + chKey) + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none;padding:4px 9px;font-size:12.5px;">⬇ Tải Log ' + escapeHtml(chKey.toUpperCase()) + ' (.txt)</a>' +
    '</div>' +
    '<div class="s16-prog-wrap" style="height:12px;"><div id="s16ChProgBar_' + chKey + '" class="s16-prog-fill" style="width:' + pct + '%;"></div></div>' +
    '<pre id="s16ChLog_' + chKey + '" class="s16-log-pre" style="max-height:175px;">' + escapeHtml(info.log || 'Sẵn sàng.') + '</pre>' +
  '</div>';
}

function renderPcStudioWebPanel_() {
  var qf = String(AdmPcStudio.webFilter || '').trim().toLowerCase(), allW = AdmPcStudio.webItems || [], shownW = [];
  allW.forEach(function (it, idx) {
    if (!qf || String(it.title || '').toLowerCase().indexOf(qf) >= 0 || String(it.url || '').toLowerCase().indexOf(qf) >= 0) shownW.push({ it: it, idx: idx });
  });
  var wRows = shownW.map(function (x) {
    return '<tr><td><input type="checkbox" class="pcst-web-chk" data-idx="' + x.idx + '" checked></td>' +
      '<td style="text-align:left;">' + escapeHtml(x.it.title) + '<br><small style="color:#64748b;font-family:monospace;">' + escapeHtml(x.it.url) + '</small></td>' +
      '<td><span class="pill" style="background:#dbeafe;color:#1e40af;">' + escapeHtml(x.it.kind) + '</span></td></tr>';
  }).join('') || '<tr><td colspan="3" style="color:#64748b;">Bấm "Quét danh sách" (hoặc dán thẳng link 1 Series / 1 đề rồi bấm "Cào mục đã chọn").</td></tr>';

  return '<div class="s16-sub-panel">' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">' +
      '<button class="btn btn-sm ' + (AdmPcStudio.webMode === 'yhw' ? 'btn-yellow' : '') + '" data-act="pcStWebMode" data-val="yhw">🎯 YourHomework.net</button>' +
      '<button class="btn btn-sm ' + (AdmPcStudio.webMode === 'tvnt' ? 'btn-yellow' : '') + '" data-act="pcStWebMode" data-val="tvnt">🏫 Thư Viện Nhà Trường</button>' +
      '<button class="btn btn-sm" data-act="pcStWebPreset" data-url="https://thuvienhoclieu.com/de-thi-vao-lop-10-mon-tieng-anh/">📚 Thư Viện Học Liệu</button>' +
      '<button class="btn btn-sm" data-act="pcStWebPreset" data-url="https://tailieumoi.vn/de-thi-vao-10-tieng-anh">📝 Tài Liệu Mới</button>' +
    '</div>' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;align-items:center;">' +
      '<input id="pcStWebUrl" class="inp" style="flex:1;min-width:240px;font-family:monospace;" value="' + escapeHtml(AdmPcStudio.webUrl) + '">' +
      '<input id="pcStWebPages" type="number" min="1" max="15" value="' + (AdmPcStudio.webMaxPages || 6) + '" class="inp" style="width:70px;" title="Số trang mục lục">' +
      '<button class="btn btn-sm btn-blue" data-act="pcStWebDisc">🔍 B1: Quét danh sách</button>' +
      '<button class="btn btn-sm btn-green" data-act="pcStWebCrawl">🚀 B2: Cào mục đã chọn</button>' +
    '</div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">' +
      '<button class="btn btn-sm" data-act="pcStWebSelAll">☑ Chọn tất cả</button>' +
      '<button class="btn btn-sm" data-act="pcStWebSelNone">☐ Bỏ chọn tất cả</button>' +
      '<input id="pcStWebFilter" class="inp" style="width:200px;padding:5px 9px;" placeholder="Lọc nhanh (HCM, 2025...)" value="' + escapeHtml(AdmPcStudio.webFilter || '') + '">' +
      '<button class="btn btn-sm" data-act="pcStWebApplyFilt">Lọc</button>' +
      '<label style="cursor:pointer;font-size:13px;"><input id="pcStWebEnOnly" type="checkbox"' + (AdmPcStudio.webEnOnly !== false ? ' checked' : '') + '> Chỉ Tiếng Anh</label>' +
      '<label style="cursor:pointer;font-size:13px;"><input id="pcStWebForce" type="checkbox"' + (AdmPcStudio.webForce ? ' checked' : '') + '> Cào lại đề cũ</label>' +
      '<label style="cursor:pointer;font-size:13px;"><input id="pcStWebAutoOcr" type="checkbox"' + (AdmPcStudio.webAutoOcr !== false ? ' checked' : '') + '> Tự chạy OCR 5×</label>' +
      '<button class="btn btn-sm btn-yellow" data-act="pcStEdgeLoginOk">✔ Xong CAPTCHA Edge</button>' +
    '</div>' +
    '<div class="tbl-wrap" style="max-height:190px;overflow:auto;"><table class="s16-tbl"><thead><tr><th style="width:44px;">Chọn</th><th style="text-align:left;">Tiêu đề đề (' + shownW.length + '/' + allW.length + ')</th><th>Loại</th></tr></thead><tbody>' + wRows + '</tbody></table></div>' +
    renderChannelProgressAndLog_('web', 'Nhật ký riêng — Cào Web (YHW / TVNT)') +
  '</div>';
}

function renderPcStudioRadarPanel_() {
  var rCfg = AdmPcStudio.radarCfg || { serper_count: 0, serper_masked: [], keywords: [] };
  var items = AdmPcStudio.radarItems || [];
  var tierOpts = [
    ['ALL', 'Tất cả 5 Tầng (' + (AdmPcStudio.radarTotal || 0) + ')'],
    ['TIER_1', '🟢 TIER 1 — Drive Mở / File Tải Thẳng'],
    ['TIER_2', '🔵 TIER 2 — Web Có File Ẩn / Đọc Online'],
    ['TIER_3', '🟠 TIER 3 — Trang Thu Phí (Bỏ qua)'],
    ['TIER_4', '🟡 TIER 4 — Demo / Zalo / Facebook'],
    ['TIER_5', '🔴 TIER 5 — Chặn Bot / Lỗi'],
    ['PENDING', '⏳ Chờ kiểm định']
  ].map(function (o) { return '<option value="' + o[0] + '"' + (AdmPcStudio.radarTier === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('');

  var rRows = items.slice(0, 80).map(function (it) {
    var u = it.final_url || it.norm_url, hids = it.hidden_files || [];
    var drv = hids.find(function (x) { return /drive\.google\.com|docs\.google\.com/i.test(x); }) || (/drive\.google\.com|docs\.google\.com/i.test(u) ? u : '');
    var dir = hids.find(function (x) { return /\.(pdf|docx|zip)(\?|$)/i.test(x); }) || (/\.(pdf|docx|zip)(\?|$)/i.test(u) ? u : '');
    var actB = (drv ? '<button class="btn btn-sm btn-blue" data-act="pcStRadarToDrive" data-url="' + escapeHtml(drv) + '">🌐 Thu Drive</button> ' : '') +
      (dir ? '<button class="btn btn-sm btn-green" data-act="pcStRadarDl" data-url="' + escapeHtml(dir) + '">📥 Tải về</button> ' : '') +
      '<a class="btn btn-sm" href="' + escapeHtml(u) + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">🔗 Mở</a>';
    return '<tr><td style="text-align:left;">' + escapeHtml(it.tier) + '<br><small>' + escapeHtml(it.domain) + '</small></td>' +
      '<td style="text-align:left;">' + escapeHtml((it.title || '(Không tiêu đề)').slice(0, 82)) + '<br><small style="color:#15803d;">' + escapeHtml(it.can_download) + '</small></td>' +
      '<td>' + actB + '</td></tr>';
  }).join('') || '<tr><td colspan="3" style="color:#64748b;">Chưa có link nào. Hãy dùng Cách 1 (dán link tìm thấy vào ô bên dưới) để lọc nhanh link tải được!</td></tr>';

  return '<div class="s16-sub-panel">' +
    '<div style="background:#fff;border:1.5px solid #93c5fd;border-radius:10px;padding:12px;margin-bottom:10px;">' +
      '<div style="font-weight:700;color:#1e3a8a;margin-bottom:4px;">Cách 1 (Dễ nhất · Miễn phí 0đ · Không cần API Key): Dán link tìm được trên Google / Facebook / Zalo để máy tự lọc link nào tải được thật</div>' +
      '<textarea id="pcStManualLinks" class="inp" style="height:74px;font-family:monospace;" placeholder="Dán mỗi dòng 1 đường link (Google Drive, PDF, Word, trang web đề thi)..."></textarea>' +
      '<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap;">' +
        '<button class="btn btn-sm btn-blue" data-act="pcStRadarImp" data-val="1">⚡ Nhập &amp; Kiểm định lọc link ngay</button>' +
        '<button class="btn btn-sm" data-act="pcStRadarImp" data-val="0">📥 Chỉ lưu kho</button>' +
        '<button class="btn btn-sm btn-yellow" data-act="pcStCopyGoogleF12">📋 Copy mã F12 gom hết link trên trang Google (0đ)</button>' +
      '</div></div>' +
    '<details style="background:#fff;border:1px solid #cbd5e1;border-radius:10px;padding:10px 12px;margin-bottom:10px;">' +
      '<summary style="cursor:pointer;font-weight:700;color:#0f172a;">Cách 2 (Tùy chọn): Tự động quét 10 trang Google bằng Serper — Đang có ' + rCfg.serper_count + ' khóa' + (rCfg.serper_count ? ' ✅' : ' (Chưa cài)') + '</summary>' +
      '<div style="font-size:13.5px;color:#475569;margin:6px 0;"><b>Serper là gì?</b> Là dịch vụ giúp máy tính tự gõ tìm kiếm trên Google thay thầy (tặng miễn phí 2.500 lượt tìm tại <code>serper.dev</code>). Dán khóa vào đây để máy tự săn đề TP.HCM 2027 trên 10 trang Google:</div>' +
      '<input id="pcStSerperIn" class="inp" style="margin-bottom:6px;" placeholder="Dán mã khóa từ serper.dev vào đây (để trống nếu giữ nguyên khóa cũ)...">' +
      '<textarea id="pcStKwsIn" class="inp" style="height:64px;font-family:monospace;">' + escapeHtml((rCfg.keywords || []).join('\n')) + '</textarea>' +
      '<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap;">' +
        '<button class="btn btn-sm" data-act="pcStRadarSave">💾 Lưu khóa &amp; từ khóa</button>' +
        '<button class="btn btn-sm btn-green" data-act="pcStRadarRun" data-val="full">▶ Tự quét 10 trang Google</button>' +
        '<button class="btn btn-sm btn-blue" data-act="pcStRadarRun" data-val="audit">🧪 Kiểm định lại</button>' +
        '<button class="btn btn-sm" data-act="pcStRadarReaudit">🔁 Quét lại link lỗi</button>' +
        '<button class="btn btn-sm" data-act="pcStRadarResetCp">↺ Xóa dấu từ khóa cũ</button>' +
      '</div></details>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">' +
      '<select id="pcStRadarTierSel" class="inp" style="width:270px;">' + tierOpts + '</select>' +
      '<input id="pcStRadarSearch" class="inp" style="width:210px;" placeholder="Tìm tên miền / tiêu đề..." value="' + escapeHtml(AdmPcStudio.radarQ || '') + '">' +
      '<button class="btn btn-sm btn-blue" data-act="pcStRadarLoad">🔍 Lọc bảng</button>' +
      '<button class="btn btn-sm btn-green" data-act="pcStCopyTier1">📋 Copy tất cả TIER 1</button>' +
    '</div>' +
    '<div class="tbl-wrap" style="max-height:190px;overflow:auto;"><table class="s16-tbl"><thead><tr><th style="text-align:left;">Phân loại</th><th style="text-align:left;">Tiêu đề &amp; Kết quả kiểm định</th><th>Thao tác 1-Click</th></tr></thead><tbody>' + rRows + '</tbody></table></div>' +
    renderChannelProgressAndLog_('radar', 'Nhật ký riêng — Google Radar') +
  '</div>';
}

async function handleAdminTs10StudioPanelsClick_(act, el) {
  if (act === 'pcStWebMode') { AdmPcStudio.webMode = String(el.getAttribute('data-val') || 'yhw'); AdmPcStudio.webUrl = AdmPcStudio.webMode === 'yhw' ? 'https://yourhomework.net/news/vi/de-thi-tieng-anh-vao-lop-10' : 'https://thuviennhatruong.edu.vn/de-online/lop-9/tieng-anh-phap-nga-trung-nhat'; AdmPcStudio.webItems = []; AdmPcStudio.webFilter = ''; renderCurrentScreen(); return true; }
  if (act === 'pcStWebPreset') { AdmPcStudio.webMode = 'tvnt'; AdmPcStudio.webUrl = String(el.getAttribute('data-url') || ''); AdmPcStudio.webItems = []; renderCurrentScreen(); return true; }
  if (act === 'pcStWebApplyFilt') { AdmPcStudio.webFilter = String((document.getElementById('pcStWebFilter') || {}).value || ''); renderCurrentScreen(); return true; }
  if (act === 'pcStWebSelAll' || act === 'pcStWebSelNone') { var fl = act === 'pcStWebSelAll'; document.querySelectorAll('.pcst-web-chk').forEach(function (c) { c.checked = fl; }); AppUI.toast(fl ? '☑ Đã chọn tất cả.' : '☐ Đã bỏ chọn tất cả.'); return true; }
  if (act === 'pcStWebDisc') {
    var wu = String((document.getElementById('pcStWebUrl') || {}).value || AdmPcStudio.webUrl || '').trim(), wp = parseInt((document.getElementById('pcStWebPages') || {}).value || '6', 10) || 6, en = !!(document.getElementById('pcStWebEnOnly') || {}).checked;
    AdmPcStudio.webUrl = wu; AdmPcStudio.webMaxPages = wp; AdmPcStudio.webEnOnly = en; AppUI.toast('🔍 Đang quét danh sách đề...');
    try { var wd = await pcStudioApi_('/api/web/discover', 'POST', { mode: AdmPcStudio.webMode, url: wu, max_pages: wp, english_only: en }); AdmPcStudio.webItems = wd.items || []; renderCurrentScreen(); AppUI.toast('✅ Tìm thấy ' + AdmPcStudio.webItems.length + ' đề Tiếng Anh!'); }
    catch (e) { AppUI.toast('Lỗi quét web: ' + e.message); }
    return true;
  }
  if (act === 'pcStWebCrawl') {
    var urls = []; document.querySelectorAll('.pcst-web-chk:checked').forEach(function (c) { var it = AdmPcStudio.webItems[parseInt(c.getAttribute('data-idx'), 10)]; if (it && it.url) urls.push(it.url); });
    if (!urls.length) { var rawU = String((document.getElementById('pcStWebUrl') || {}).value || '').trim(); if (rawU.indexOf('http') === 0) urls = [rawU]; }
    if (!urls.length) { AppUI.toast('Hãy chọn ít nhất 1 đề!'); return true; }
    var ao = !!(document.getElementById('pcStWebAutoOcr') || {}).checked, fc = !!(document.getElementById('pcStWebForce') || {}).checked;
    AdmPcStudio.webAutoOcr = ao; AdmPcStudio.webForce = fc;
    try { var wc = await pcStudioApi_('/api/web/crawl', 'POST', { mode: AdmPcStudio.webMode, urls: urls, auto_ocr: ao, force: fc }); AdmPcStudio.running = true; AdmPcStudio.activeChannel = 'web'; AppUI.toast(wc.message || '🚀 Đang mở Edge cào đề!'); await pingPcStudio_(true); ensurePcStudioPoll_(); }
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
      if (el.getAttribute('data-val') === '1') { await pcStudioApi_('/api/radar/run', 'POST', { action: 'audit', max_pages: 10 }); AdmPcStudio.running = true; AdmPcStudio.activeChannel = 'radar'; ensurePcStudioPoll_(); }
      else { await loadPcRadarState_(); }
    } catch (e) { AppUI.toast('Lỗi nhập link: ' + e.message); }
    return true;
  }
  if (act === 'pcStRadarRun' || act === 'pcStRadarReaudit') {
    var ra = act === 'pcStRadarReaudit' ? 'audit' : (el.getAttribute('data-val') || 'full');
    try { var rr = await pcStudioApi_('/api/radar/run', 'POST', { action: ra, max_pages: 10, reaudit: act === 'pcStRadarReaudit' }); AdmPcStudio.running = true; AdmPcStudio.activeChannel = 'radar'; AppUI.toast(rr.message || '🔍 Đang chạy Google Radar!'); await pingPcStudio_(true); ensurePcStudioPoll_(); }
    catch (e) { AppUI.toast('Lỗi chạy Radar: ' + e.message); }
    return true;
  }
  if (act === 'pcStRadarResetCp') { try { var rc = await pcStudioApi_('/api/radar/reset_checkpoint', 'POST', {}); AppUI.toast(rc.message || '↺ Đã reset!'); } catch (e) { AppUI.toast('Lỗi reset: ' + e.message); } return true; }
  if (act === 'pcStRadarLoad') { var selEl = document.getElementById('pcStRadarTierSel'), qEl = document.getElementById('pcStRadarSearch'); if (selEl) AdmPcStudio.radarTier = selEl.value || 'ALL'; if (qEl) AdmPcStudio.radarQ = qEl.value || ''; await loadPcRadarState_(); return true; }
  if (act === 'pcStCopyTier1') {
    var t1 = (AdmPcStudio.radarItems || []).filter(function (x) { return String(x.tier || '').indexOf('TIER_1') === 0; }).map(function (x) { return x.final_url || x.norm_url; });
    if (!t1.length) { AppUI.toast('Chưa có link TIER 1 trong bảng!'); return true; }
    try { await navigator.clipboard.writeText(t1.join('\n')); AppUI.toast('📋 Đã copy ' + t1.length + ' link TIER 1!'); } catch (e) { AppUI.toast('Không copy tự động được.'); }
    return true;
  }
  if (act === 'pcStCopyGoogleF12') {
    try { var sc = await pcStudioApi_('/api/drive/f12_script', 'GET'); await navigator.clipboard.writeText(sc.google_js || ''); AppUI.toast('📋 Đã copy Script F12 lấy link Google (0đ)!'); }
    catch (e) { AppUI.toast('Lỗi copy script: ' + e.message); }
    return true;
  }
  if (act === 'pcStRadarToDrive') { AdmPcStudio.driveUrl = String(el.getAttribute('data-url') || ''); AdmPcStudio.srcTab = 'drive'; renderCurrentScreen(); AppUI.toast('🌐 Đã chuyển link Drive sang mục 1B!'); return true; }
  if (act === 'pcStRadarDl') { try { var dl = await pcStudioApi_('/api/radar/download_direct', 'POST', { url: el.getAttribute('data-url') || '' }); AppUI.toast(dl.message || '✅ Đã tải!'); await pingPcStudio_(false); } catch (e) { AppUI.toast('Lỗi tải thẳng: ' + e.message); } return true; }
  return false;
}
