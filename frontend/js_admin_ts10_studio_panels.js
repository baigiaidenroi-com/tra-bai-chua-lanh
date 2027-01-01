// =========================================================================
// FILE: js_admin_ts10_studio_panels.js | S16 v3.55 — FULL PANELS 1C (WEB) & 1D (RADAR)
// =========================================================================

function renderPcStudioWebPanel_() {
  var qf = String(AdmPcStudio.webFilter || '').trim().toLowerCase();
  var allW = AdmPcStudio.webItems || [];
  var shownW = [];
  allW.forEach(function (it, idx) {
    if (!qf || String(it.title || '').toLowerCase().indexOf(qf) >= 0 || String(it.url || '').toLowerCase().indexOf(qf) >= 0) {
      shownW.push({ it: it, idx: idx });
    }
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
      '<input id="pcStWebPages" type="number" min="1" max="15" value="' + (AdmPcStudio.webMaxPages || 6) + '" class="inp" style="width:74px;" title="Số trang mục lục">' +
      '<button class="btn btn-sm btn-blue" data-act="pcStWebDisc">🔍 B1: Quét danh sách</button>' +
      '<button class="btn btn-sm btn-green" data-act="pcStWebCrawl">🚀 B2: Cào mục đã chọn → S16</button>' +
    '</div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">' +
      '<button class="btn btn-sm" data-act="pcStWebSelAll">☑ Chọn tất cả</button>' +
      '<button class="btn btn-sm" data-act="pcStWebSelNone">☐ Bỏ chọn tất cả</button>' +
      '<input id="pcStWebFilter" class="inp" style="width:210px;padding:6px 10px;" placeholder="Lọc nhanh (HCM, 2025...)" value="' + escapeHtml(AdmPcStudio.webFilter || '') + '">' +
      '<button class="btn btn-sm" data-act="pcStWebApplyFilt">Lọc</button>' +
      '<label style="cursor:pointer;font-size:13.5px;"><input id="pcStWebEnOnly" type="checkbox"' + (AdmPcStudio.webEnOnly !== false ? ' checked' : '') + '> Chỉ Tiếng Anh</label>' +
      '<label style="cursor:pointer;font-size:13.5px;"><input id="pcStWebForce" type="checkbox"' + (AdmPcStudio.webForce ? ' checked' : '') + '> Cào lại đề cũ</label>' +
      '<label style="cursor:pointer;font-size:13.5px;"><input id="pcStWebAutoOcr" type="checkbox"' + (AdmPcStudio.webAutoOcr !== false ? ' checked' : '') + '> Tự chạy OCR 5×</label>' +
      '<button class="btn btn-sm btn-yellow" data-act="pcStEdgeLoginOk">✔ Xong CAPTCHA Edge</button>' +
    '</div>' +
    '<div style="font-size:13.5px;color:#475569;margin-bottom:6px;">Hiển thị ' + shownW.length + '/' + allW.length + ' đề tìm thấy (cửa sổ Edge sẽ mở trực quan trước mắt khi cào).</div>' +
    '<div class="tbl-wrap" style="max-height:220px;overflow:auto;"><table class="s16-tbl"><thead><tr><th style="width:44px;">Chọn</th><th style="text-align:left;">Tiêu đề đề</th><th>Loại</th></tr></thead><tbody>' + wRows + '</tbody></table></div>' +
  '</div>';
}

function renderPcStudioRadarPanel_() {
  var rCfg = AdmPcStudio.radarCfg || { serper_count: 0, serper_masked: [], keywords: [] };
  var items = AdmPcStudio.radarItems || [];
  var tierOpts = [
    ['ALL', 'Tất cả 5 Tầng (' + (AdmPcStudio.radarTotal || 0) + ')'],
    ['TIER_1', '🟢 TIER 1 — Drive Mở / File Tải Thẳng'],
    ['TIER_2', '🔵 TIER 2 — Web Có File Ẩn / Đọc Online'],
    ['TIER_3', '🟠 TIER 3 — Paywall Khóa Server'],
    ['TIER_4', '🟡 TIER 4 — Demo / Zalo / Facebook'],
    ['TIER_5', '🔴 TIER 5 — Chặn Bot / Lỗi'],
    ['PENDING', '⏳ Chờ kiểm định']
  ].map(function (o) {
    return '<option value="' + o[0] + '"' + (AdmPcStudio.radarTier === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
  }).join('');

  var rRows = items.slice(0, 80).map(function (it) {
    var u = it.final_url || it.norm_url, hids = it.hidden_files || [];
    var drv = hids.find(function (x) { return /drive\.google\.com|docs\.google\.com/i.test(x); }) || (/drive\.google\.com|docs\.google\.com/i.test(u) ? u : '');
    var dir = hids.find(function (x) { return /\.(pdf|docx|zip)(\?|$)/i.test(x); }) || (/\.(pdf|docx|zip)(\?|$)/i.test(u) ? u : '');
    var actB = (drv ? '<button class="btn btn-sm btn-blue" data-act="pcStRadarToDrive" data-url="' + escapeHtml(drv) + '">🌐 Thu Drive</button> ' : '') +
      (dir ? '<button class="btn btn-sm btn-green" data-act="pcStRadarDl" data-url="' + escapeHtml(dir) + '">📥 Tải về</button> ' : '') +
      '<a class="btn btn-sm" href="' + escapeHtml(u) + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">🔗 Mở</a>';
    return '<tr><td style="text-align:left;">' + escapeHtml(it.tier) + '<br><small>' + escapeHtml(it.domain) + ' · HTTP ' + escapeHtml(it.http_status || '—') + '</small></td>' +
      '<td style="text-align:left;">' + escapeHtml((it.title || '(Không tiêu đề)').slice(0, 85)) + '<br><small style="color:#15803d;">' + escapeHtml(it.can_download) + '</small></td>' +
      '<td>' + actB + '</td></tr>';
  }).join('') || '<tr><td colspan="3" style="color:#64748b;">Chưa có link nào ở bộ lọc này. Hãy nhập Serper Key bấm Quét 10 trang hoặc dán link tay (0đ).</td></tr>';

  return '<div class="s16-sub-panel">' +
    '<div class="grid-2" style="margin-bottom:10px;">' +
      '<div><div class="s16-step-sub">Serper API Keys (' + rCfg.serper_count + ' đang lưu' + ((rCfg.serper_masked || []).length ? ': ' + escapeHtml(rCfg.serper_masked.join(', ')) : '') + ') &amp; Công thức từ khóa TP.HCM 2027:</div>' +
        '<input id="pcStSerperIn" class="inp" style="margin:5px 0;" placeholder="Dán Serper API Key mới (miễn phí 2500 lượt tại serper.dev)...">' +
        '<textarea id="pcStKwsIn" class="inp" style="height:68px;font-family:monospace;">' + escapeHtml((rCfg.keywords || []).join('\n')) + '</textarea>' +
        '<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap;">' +
          '<button class="btn btn-sm" data-act="pcStRadarSave">💾 Lưu cấu hình</button>' +
          '<button class="btn btn-sm btn-green" data-act="pcStRadarRun" data-val="full">▶ Chạy Full Radar (10 trang)</button>' +
          '<button class="btn btn-sm btn-blue" data-act="pcStRadarRun" data-val="audit">🧪 Kiểm định link</button>' +
          '<button class="btn btn-sm" data-act="pcStRadarReaudit">🔁 Kiểm lại link lỗi</button>' +
          '<button class="btn btn-sm" data-act="pcStRadarResetCp">↺ Reset Checkpoint từ khóa</button>' +
        '</div></div>' +
      '<div><div class="s16-step-sub">Nhập link tay (0đ — dán hàng loạt link từ Google / Facebook / Zalo):</div>' +
        '<textarea id="pcStManualLinks" class="inp" style="height:106px;margin-top:5px;font-family:monospace;" placeholder="Mỗi dòng 1 link (hoặc URL | Tiêu đề)..."></textarea>' +
        '<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap;">' +
          '<button class="btn btn-sm btn-blue" data-act="pcStRadarImp" data-val="1">⚡ Nhập &amp; Kiểm định ngay</button>' +
          '<button class="btn btn-sm" data-act="pcStRadarImp" data-val="0">📥 Chỉ lưu kho</button>' +
          '<button class="btn btn-sm btn-yellow" data-act="pcStCopyGoogleF12">📋 Copy Script F12 lấy link Google (0đ)</button>' +
        '</div></div>' +
    '</div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">' +
      '<select id="pcStRadarTierSel" class="inp" style="width:270px;">' + tierOpts + '</select>' +
      '<input id="pcStRadarSearch" class="inp" style="width:220px;" placeholder="Tìm tên miền / tiêu đề..." value="' + escapeHtml(AdmPcStudio.radarQ || '') + '">' +
      '<button class="btn btn-sm btn-blue" data-act="pcStRadarLoad">🔍 Lọc &amp; Tải bảng</button>' +
      '<button class="btn btn-sm btn-green" data-act="pcStCopyTier1">📋 Copy tất cả link TIER 1</button>' +
    '</div>' +
    '<div class="tbl-wrap" style="max-height:220px;overflow:auto;"><table class="s16-tbl"><thead><tr><th style="text-align:left;">Tầng &amp; Tên miền</th><th style="text-align:left;">Tiêu đề &amp; Khả năng tải</th><th>Thao tác 1-Click</th></tr></thead><tbody>' + rRows + '</tbody></table></div>' +
  '</div>';
}

async function handleAdminTs10StudioPanelsClick_(act, el) {
  if (act === 'pcStWebMode') {
    AdmPcStudio.webMode = String(el.getAttribute('data-val') || 'yhw');
    AdmPcStudio.webUrl = AdmPcStudio.webMode === 'yhw' ? 'https://yourhomework.net/news/vi/de-thi-tieng-anh-vao-lop-10' : 'https://thuviennhatruong.edu.vn/de-online/lop-9/tieng-anh-phap-nga-trung-nhat';
    AdmPcStudio.webItems = []; AdmPcStudio.webFilter = ''; renderCurrentScreen(); return true;
  }
  if (act === 'pcStWebPreset') {
    AdmPcStudio.webMode = 'tvnt'; AdmPcStudio.webUrl = String(el.getAttribute('data-url') || ''); AdmPcStudio.webItems = []; renderCurrentScreen(); return true;
  }
  if (act === 'pcStWebApplyFilt') {
    AdmPcStudio.webFilter = String((document.getElementById('pcStWebFilter') || {}).value || ''); renderCurrentScreen(); return true;
  }
  if (act === 'pcStWebSelAll' || act === 'pcStWebSelNone') {
    var flag = act === 'pcStWebSelAll';
    document.querySelectorAll('.pcst-web-chk').forEach(function (c) { c.checked = flag; });
    AppUI.toast(flag ? '☑ Đã chọn tất cả các đề đang hiện.' : '☐ Đã bỏ chọn tất cả.'); return true;
  }
  if (act === 'pcStWebDisc') {
    var wu = String((document.getElementById('pcStWebUrl') || {}).value || AdmPcStudio.webUrl || '').trim();
    var wp = parseInt((document.getElementById('pcStWebPages') || {}).value || '6', 10) || 6;
    var en = !!(document.getElementById('pcStWebEnOnly') || {}).checked;
    AdmPcStudio.webUrl = wu; AdmPcStudio.webMaxPages = wp; AdmPcStudio.webEnOnly = en;
    AppUI.toast('🔍 Đang quét danh sách đề...');
    try {
      var wd = await pcStudioApi_('/api/web/discover', 'POST', { mode: AdmPcStudio.webMode, url: wu, max_pages: wp, english_only: en });
      AdmPcStudio.webItems = wd.items || []; renderCurrentScreen();
      AppUI.toast('✅ Tìm thấy ' + AdmPcStudio.webItems.length + ' đề Tiếng Anh!');
    } catch (e) { AppUI.toast('Lỗi quét web: ' + e.message); }
    return true;
  }
  if (act === 'pcStWebCrawl') {
    var urls = [];
    document.querySelectorAll('.pcst-web-chk:checked').forEach(function (c) { var it = AdmPcStudio.webItems[parseInt(c.getAttribute('data-idx'), 10)]; if (it && it.url) urls.push(it.url); });
    if (!urls.length) { var rawU = String((document.getElementById('pcStWebUrl') || {}).value || '').trim(); if (rawU.indexOf('http') === 0) urls = [rawU]; }
    if (!urls.length) { AppUI.toast('Hãy chọn ít nhất 1 đề!'); return true; }
    var ao = !!(document.getElementById('pcStWebAutoOcr') || {}).checked;
    var fc = !!(document.getElementById('pcStWebForce') || {}).checked;
    AdmPcStudio.webAutoOcr = ao; AdmPcStudio.webForce = fc;
    try {
      var wc = await pcStudioApi_('/api/web/crawl', 'POST', { mode: AdmPcStudio.webMode, urls: urls, auto_ocr: ao, force: fc });
      AdmPcStudio.running = true; AdmPcStudio.mode = 'web_crawl';
      AppUI.toast(wc.message || '🚀 Đang mở Edge cào đề!');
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
      var ri = await pcStudioApi_('/api/radar/import_manual', 'POST', { raw_text: mt }); AppUI.toast(ri.message || '📥 Đã nhập!');
      if (el.getAttribute('data-val') === '1') { await pcStudioApi_('/api/radar/run', 'POST', { action: 'audit', max_pages: 10 }); AdmPcStudio.running = true; AdmPcStudio.mode = 'radar'; ensurePcStudioPoll_(); }
      else { await loadPcRadarState_(); }
    } catch (e) { AppUI.toast('Lỗi nhập link: ' + e.message); }
    return true;
  }
  if (act === 'pcStRadarRun' || act === 'pcStRadarReaudit') {
    var ra = act === 'pcStRadarReaudit' ? 'audit' : (el.getAttribute('data-val') || 'full');
    try {
      var rr = await pcStudioApi_('/api/radar/run', 'POST', { action: ra, max_pages: 10, reaudit: act === 'pcStRadarReaudit' });
      AdmPcStudio.running = true; AdmPcStudio.mode = 'radar';
      AppUI.toast(rr.message || '🔍 Đang chạy Google Radar!'); await pingPcStudio_(true); ensurePcStudioPoll_();
    } catch (e) { AppUI.toast('Lỗi chạy Radar: ' + e.message); }
    return true;
  }
  if (act === 'pcStRadarResetCp') {
    try { var rc = await pcStudioApi_('/api/radar/reset_checkpoint', 'POST', {}); AppUI.toast(rc.message || '↺ Đã reset!'); }
    catch (e) { AppUI.toast('Lỗi reset Radar: ' + e.message); }
    return true;
  }
  if (act === 'pcStRadarLoad') {
    var selEl = document.getElementById('pcStRadarTierSel'), qEl = document.getElementById('pcStRadarSearch');
    if (selEl) AdmPcStudio.radarTier = selEl.value || 'ALL';
    if (qEl) AdmPcStudio.radarQ = qEl.value || '';
    await loadPcRadarState_(); return true;
  }
  if (act === 'pcStCopyTier1') {
    var t1 = (AdmPcStudio.radarItems || []).filter(function (x) { return String(x.tier || '').indexOf('TIER_1') === 0; }).map(function (x) { return x.final_url || x.norm_url; });
    if (!t1.length) { AppUI.toast('Chưa có link TIER 1 trong bảng đang lọc!'); return true; }
    try { await navigator.clipboard.writeText(t1.join('\n')); AppUI.toast('📋 Đã copy ' + t1.length + ' link TIER 1!'); }
    catch (e) { AppUI.toast('Không copy được tự động — hãy cho phép Clipboard trên Chrome.'); }
    return true;
  }
  if (act === 'pcStCopyGoogleF12') {
    try { var sc = await pcStudioApi_('/api/drive/f12_script', 'GET'); await navigator.clipboard.writeText(sc.google_js || ''); AppUI.toast('📋 Đã copy Script F12 lấy link Google (0đ)! Mở trang tìm kiếm Google → F12 → Console → Dán Enter.'); }
    catch (e) { AppUI.toast('Lỗi copy script: ' + e.message); }
    return true;
  }
  if (act === 'pcStRadarToDrive') {
    AdmPcStudio.driveUrl = String(el.getAttribute('data-url') || ''); AdmPcStudio.srcTab = 'drive';
    renderCurrentScreen(); AppUI.toast('🌐 Đã chuyển link Drive sang mục 1B — bấm 🚀 Bắt đầu thu Drive A → Z!'); return true;
  }
  if (act === 'pcStRadarDl') {
    try { var dl = await pcStudioApi_('/api/radar/download_direct', 'POST', { url: el.getAttribute('data-url') || '' }); AppUI.toast(dl.message || '✅ Đã tải!'); await pingPcStudio_(false); }
    catch (e) { AppUI.toast('Lỗi tải thẳng: ' + e.message); }
    return true;
  }
  return false;
}
