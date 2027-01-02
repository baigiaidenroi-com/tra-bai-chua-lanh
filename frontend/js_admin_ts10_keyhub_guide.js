// =========================================================================
// FILE: js_admin_ts10_keyhub_guide.js | S16 v3.65 — TOP BAR LED, TIER BEST & CAM NANG
// MO TA: 1. Dan den chip LED LIVE tren Top Bar Admin (nhap nhay that khi AI chay).
//        2. Chu thich day du moi ky hieu (Ban 503, HAN=0, Nghi 1p, Het ngay, Ko mo...).
//        3. Bang tu van "Tier nao xai viec gi la BEST" thong minh, gon mat.
// =========================================================================

var KhTopLedState = {
  active: false,
  provider: '',
  actionLabel: '',
  lastEvent: '',
  lastOk: true,
  lastAt: '',
  bootFetched: false
};

function ensureKhLedStyles_() {
  if (typeof document === 'undefined' || document.getElementById('s16KhLedCss')) return;
  var st = document.createElement('style');
  st.id = 's16KhLedCss';
  st.textContent =
    '@keyframes s16LedPulse{0%,100%{transform:scale(1);box-shadow:0 0 0 0 rgba(250,204,21,.95);opacity:1}50%{transform:scale(1.22);box-shadow:0 0 10px 3px rgba(56,189,248,.95);opacity:.65}}' +
    '.kh-led-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;background:#0f172a;color:#e2e8f0;border:2px solid #000;border-radius:10px;padding:6px 10px;margin:8px 0;box-shadow:3px 3px 0 #000;font-size:11.5px;}' +
    '.kh-led-row{display:flex;align-items:center;gap:4px;flex-wrap:wrap;}' +
    '.kh-led-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:999px;border:1px solid #334155;background:#1e293b;color:#f8fafc;font-weight:800;font-size:10.5px;cursor:pointer;line-height:1.2;}' +
    '.kh-led-dot{width:8px;height:8px;border-radius:50%;display:inline-block;flex-shrink:0;}' +
    '.kh-led-blink{animation:s16LedPulse .65s infinite ease-in-out;border-color:#facc15 !important;background:#1e3a8a !important;}';
  document.head.appendChild(st);
}

function khKindLabel_(kind) {
  if (kind === 'GROQ') return 'GROQ · gsk_ (Chữ/JSON)';
  if (kind === 'AQ_VERTEX') return 'GEMINI AQ · VERTEX/STUDIO';
  if (kind === 'AIZA_STUDIO') return 'GEMINI AIza · STUDIO';
  return 'KHÁC';
}

function khTierStyle_(tc) {
  if (tc === 'S+') return 'background:#7c3aed;color:#fef08a;border:1px solid #facc15;';
  if (tc === 'S') return 'background:#4f46e5;color:#fff;';
  if (tc === 'A+') return 'background:#1d4ed8;color:#fff;';
  if (tc === 'A') return 'background:#0284c7;color:#fff;';
  if (tc === 'B') return 'background:#059669;color:#fff;';
  if (tc === 'C') return 'background:#d97706;color:#fff;';
  return 'background:#64748b;color:#fff;';
}

function khTierBadgeHtml_(tc) {
  var code = String(tc || 'C');
  return '<span class="pill" style="' + khTierStyle_(code) + 'font-size:10px;padding:1px 6px;font-weight:900;">Hạng ' + escapeHtml(code) + '</span>';
}

function khTierShortRole_(tc) {
  if (tc === 'S+') return '★ Đề cực khó';
  if (tc === 'S') return '★ Logic/Đọc sâu';
  if (tc === 'A+') return '★ Ảnh 2 cột/mờ';
  if (tc === 'A') return '★ Cân bằng';
  if (tc === 'B') return '★ Cày chính 500';
  if (tc === 'C') return '★ Chữ siêu rẻ';
  return '★ Tác vụ nhẹ';
}

function khExplainStatusVi_(st, code) {
  if (st === 'OK') return 'Sẵn sàng chạy ngay! Key và model này đang hoạt động tốt.';
  if (st === 'RPM') return 'Bị giới hạn theo phút (RPM). Chờ 60 giây rồi bấm [🔄 SOI LẠI KEY VÀNG/LỖI]; nếu vẫn bị hãy kiểm tra xem Gmail đó có bị limit=0 không.';
  if (st === 'RPD') return 'Đã dùng hết suất miễn phí hôm nay (RPD). Google tự bơm lại lúc ~15h00 chiều mai (giờ VN) — không cần xóa key.';
  if (st === 'LIMIT0') return 'Bị khóa HẠN=0 (limit=0): thường do lúc tạo API Key đã chọn nhầm Project Cloud thay vì Default Gemini API trên AI Studio! Gmail KHÔNG chết — chỉ cần tạo lại key bằng nút mặc định trong AI Studio.';
  if (st === 'QUOTA_429') return 'Google trả giới hạn 429 chung. Bấm nút [🔍 Soi] cạnh Gmail để đọc nguyên văn phản hồi từ Google.';
  if (st === 'OVERLOAD') return 'Bận 503 (Server Google đang đông khách tạm thời ở giây đó, nhất là model mới). Key KHÔNG hề hỏng — vài giây/phút sau tự hết và App tự chuyển sang model xanh khác!';
  if (st === 'NOT_FOUND') return 'Gói miễn phí của key này không mở model này (HTTP 404, vd 4 Argon chỉ dành cho gói trả phí). Bình thường — App tự né sang ô xanh.';
  if (st === 'INVALID') return 'Key sai chuỗi, bị thu hồi hoặc khóa quyền (HTTP ' + (code || 403) + '). Nên bấm Xóa và thay key mới.';
  return 'Lỗi kết nối tạm thời (HTTP ' + (code || 0) + '). Bấm [↻ Soi] ở đầu cột để thử lại.';
}

function khBadgeHtml_(c) {
  if (!c || !c.status) return '<span class="pill" style="background:#f1f5f9;color:#64748b;">Chưa kiểm</span>';
  var st = c.status;
  var viNote = khExplainStatusVi_(st, c.code);
  var techLine = '[' + (c.gateway || 'API') + ' · ' + (c.model || '') + (c.code ? (' · HTTP ' + c.code) : '') + (c.ms ? (' · ' + c.ms + 'ms') : '') + '] ' + (c.message || 'OK');
  var fullTip = viNote + ' || Gốc máy chủ: ' + techLine;
  var style = 'background:#f1f5f9;color:#475569;', lbl = '❌ Lỗi (' + (c.badge || st) + ')';
  if (st === 'OK') { style = 'background:#dcfce7;color:#15803d;'; lbl = '🟢 Sẵn sàng'; }
  else if (st === 'RPM') { style = 'background:#fef9c3;color:#a16207;'; lbl = '🟡 Nghỉ 1p'; }
  else if (st === 'LIMIT0') { style = 'background:#fecaca;color:#7f1d1d;'; lbl = '⛔ HẠN=0'; }
  else if (st === 'RPD') { style = 'background:#fee2e2;color:#b91c1c;'; lbl = '🔴 Hết ngày'; }
  else if (st === 'QUOTA_429') { style = 'background:#ffedd5;color:#9a3412;'; lbl = '🟠 429'; }
  else if (st === 'OVERLOAD') { style = 'background:#ffedd5;color:#c2410c;'; lbl = '🟠 Bận 503'; }
  else if (st === 'NOT_FOUND') { style = 'background:#f1f5f9;color:#64748b;'; lbl = '⚪ Ko mở'; }
  else if (st === 'INVALID') { style = 'background:#fee2e2;color:#991b1b;'; lbl = '❌ Hỏng ' + (c.badge || '403'); }
  return '<button type="button" class="pill" style="' + style + 'border:1px solid #cbd5e1;cursor:pointer;white-space:nowrap;" data-act="admKhShowDiag" data-msg="' + escapeHtml(fullTip) + '" title="' + escapeHtml(fullTip) + '">' + escapeHtml(lbl) + '</button>';
}

function khIsLimit0Key_(k) {
  if (!k || !k.enabled || (k.alive_count || 0) > 0 || !k.probe) return false;
  return Object.keys(k.probe).some(function (m) { return k.probe[m] && k.probe[m].status === 'LIMIT0'; });
}

function khPickPrimaryRowErr_(probe) {
  if (!probe) return '';
  var prio = { LIMIT0: 1, INVALID: 2, RPD: 3, QUOTA_429: 4, RPM: 5, OVERLOAD: 6, NOT_FOUND: 7, ERR: 8 };
  var best = null, bestP = 99;
  Object.keys(probe).forEach(function (m) {
    var c = probe[m];
    if (!c || !c.message || c.status === 'OK') return;
    var p = prio[c.status] || 9;
    if (p < bestP) { bestP = p; best = c; }
  });
  if (!best) return '';
  var vi = best.status === 'LIMIT0' ? '⛔ HẠN=0 (tạo lại key chọn Default Gemini Project là sống lại!)'
    : (best.status === 'INVALID' ? '❌ Key hỏng/bị thu hồi'
    : (best.status === 'RPD' ? '🔴 Hết ngày (tự hồi ~15h chiều mai)'
    : (best.status === 'OVERLOAD' ? '🟠 Bận 503 (server Google đông tạm, key ko hỏng)'
    : (best.status === 'RPM' ? '🟡 Giới hạn phút (chờ 60s)' : '🟠 Lỗi ' + (best.code || 0)))));
  return vi + ' · ' + best.message;
}

function khKeyLedDotColor_(k) {
  if (!k || !k.enabled) return '#64748b';
  if ((k.alive_count || 0) > 0) return '#22c55e';
  var pr = k.probe || {}, ks = Object.keys(pr);
  if (!ks.length) return '#94a3b8';
  var hasLim0 = ks.some(function (m) { return pr[m] && (pr[m].status === 'LIMIT0' || pr[m].status === 'RPD' || pr[m].status === 'INVALID'); });
  if (hasLim0) return '#ef4444';
  var hasBusy = ks.some(function (m) { return pr[m] && (pr[m].status === 'OVERLOAD' || pr[m].status === 'QUOTA_429'); });
  return hasBusy ? '#f97316' : '#eab308';
}

function renderAdminTopKeyLedBarHtml_() {
  ensureKhLedStyles_();
  var v = (typeof AdmKeyHubState !== 'undefined' && AdmKeyHubState.vault) ? AdmKeyHubState.vault : null;
  var keys = (v && Array.isArray(v.keys)) ? v.keys : [];
  var gemLive = 0, gemEn = 0, groqLive = 0, groqEn = 0, offCnt = 0;
  var activeChips = [];

  keys.forEach(function (k) {
    if (!k.enabled) { offCnt++; return; }
    var isG = k.kind === 'GROQ';
    if (isG) { groqEn++; if ((k.alive_count || 0) > 0) groqLive++; }
    else { gemEn++; if ((k.alive_count || 0) > 0) gemLive++; }
    var col = khKeyLedDotColor_(k);
    var blinking = KhTopLedState.active && (KhTopLedState.provider === 'ALL' || (isG && KhTopLedState.provider === 'GROQ') || (!isG && KhTopLedState.provider === 'GEMINI'));
    var shortLbl = (isG ? 'G' : 'K') + k.index;
    var tip = '#' + k.index + ' ' + k.email + ' (' + khKindLabel_(k.kind) + ') · Sống: ' + (k.alive_count || 0) + '/' + (k.total_models || 1) + ' · Đã dùng: ' + (k.uses || 0) + ' lượt';
    activeChips.push(
      '<button type="button" class="kh-led-chip' + (blinking ? ' kh-led-blink' : '') + '" data-act="admKhJumpLed" title="' + escapeHtml(tip) + '">' +
      '<span class="kh-led-dot" style="background:' + col + ';box-shadow:0 0 6px ' + col + ';"></span>' + shortLbl + '</button>'
    );
  });

  var liveBadge = KhTopLedState.active
    ? '<span class="pill kh-led-blink" style="background:#facc15;color:#111;font-size:10.5px;">⚡ ĐANG CHẠY AI: ' + escapeHtml(KhTopLedState.actionLabel || 'LIVE...') + '</span>'
    : (KhTopLedState.lastEvent
      ? '<span class="pill" style="background:' + (KhTopLedState.lastOk ? '#14532d;color:#bbf7d0;' : '#7f1d1d;color:#fecaca;') + 'font-size:10.5px;">' + escapeHtml(KhTopLedState.lastEvent) + '</span>'
      : '<span class="pill" style="background:#1e293b;color:#94a3b8;font-size:10.5px;">🟢 Đèn LED LIVE sẵn sàng</span>');

  var sumTxt = !v
    ? '<span style="color:#94a3b8;font-weight:700;">⏳ Đang nạp dàn đèn API Key...</span>'
    : ('<span style="font-weight:900;color:#facc15;">🔑 AI LIVE:</span> ' +
       '<span style="color:#86efac;font-weight:800;">Gem ' + gemLive + '/' + gemEn + '</span> · ' +
       '<span style="color:#67e8f9;font-weight:800;">Groq ' + groqLive + '/' + groqEn + '</span>' +
       (offCnt ? (' <span style="color:#94a3b8;">(+' + offCnt + ' tắt)</span>') : ''));

  return '<div id="s16TopKeyLedBar" class="kh-led-bar">' +
    '<div class="kh-led-row">' + sumTxt + activeChips.join('') + '</div>' +
    '<div class="kh-led-row">' + liveBadge +
      '<button type="button" class="btn btn-sm btn-yellow" style="padding:2px 8px;font-size:10.5px;" data-act="admKhJumpLed">🔑 KEY HUB</button>' +
    '</div></div>';
}

function updateTopKeyLedBarDom_() {
  var el = typeof document !== 'undefined' ? document.getElementById('s16TopKeyLedBar') : null;
  if (!el) return;
  var tmp = document.createElement('div');
  tmp.innerHTML = renderAdminTopKeyLedBarHtml_();
  if (tmp.firstChild) el.replaceWith(tmp.firstChild);
}

window.s16KhLedPulseStart = function (actionLabel, providerHint) {
  KhTopLedState.active = true;
  KhTopLedState.actionLabel = String(actionLabel || 'Gọi AI').slice(0, 44);
  KhTopLedState.provider = providerHint || 'ALL';
  updateTopKeyLedBarDom_();
};

window.s16KhLedPulseEnd = function (ok, res, ms) {
  KhTopLedState.active = false;
  KhTopLedState.lastOk = !!ok;
  if (res && res.vault && typeof AdmKeyHubState !== 'undefined') {
    AdmKeyHubState.vault = res.vault;
    AdmKeyHubState.cloudReady = true;
  }
  var tag = ok ? '✅ ' : '⚠️ ';
  if (res && res.model && res.email) tag += res.email.split('@')[0] + ' · ' + res.model + ' (' + (res.ms || ms || 0) + 'ms)';
  else if (res && res.columns && res.columns.length) tag += 'Soi ' + res.columns.join(',') + ' (' + (res.elapsedMs || ms || 0) + 'ms)';
  else if (res && res.model) tag += res.model + ' (' + (ms || 0) + 'ms)';
  else tag += (KhTopLedState.actionLabel || 'AI') + ' (' + (ms || 0) + 'ms)';
  KhTopLedState.lastEvent = tag.slice(0, 64);
  updateTopKeyLedBarDom_();
};

function ensureKeyHubLedLoaded_() {
  if (KhTopLedState.bootFetched || KhTopLedState.bootLoading || (typeof AdmKeyHubState !== 'undefined' && AdmKeyHubState.vault)) return;
  KhTopLedState.bootLoading = true;
  ApiClient.get('ts10Action', { cmd: 'getKeyHubState' }, 20000).then(function (r) {
    if (r && r.status === 'ok' && r.vault && typeof AdmKeyHubState !== 'undefined') {
      KhTopLedState.bootFetched = true;
      AdmKeyHubState.vault = r.vault; AdmKeyHubState.cloudReady = true; AdmKeyHubState.lastErr = '';
      updateTopKeyLedBarDom_();
      if (AppState.screen === 'admin' && AdminState.tab === 'ts10' && typeof AdmTs10State !== 'undefined' && AdmTs10State.subTab === 'keyhub') renderCurrentScreen();
    }
  }).catch(function () {}).finally(function () { KhTopLedState.bootLoading = false; });
}

function renderKhSymbolLegendBarHtml_() {
  return '<div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;padding:6px 8px;background:#f8fafc;border:1.5px solid #cbd5e1;border-radius:8px;margin-bottom:7px;font-size:11px;font-weight:700;color:#334155;">' +
    '<b style="color:#0f172a;">Chú thích nhanh:</b>' +
    '<span class="pill" style="background:#dcfce7;color:#15803d;">🟢 Sẵn sàng</span> Dùng ngay ·' +
    '<span class="pill" style="background:#ffedd5;color:#c2410c;">🟠 Bận 503</span> Server Google đông tạm (key <b>ko hỏng</b>) ·' +
    '<span class="pill" style="background:#fef9c3;color:#a16207;">🟡 Nghỉ 1p</span> Chạm trần phút (60s hồi) ·' +
    '<span class="pill" style="background:#fee2e2;color:#b91c1c;">🔴 Hết ngày</span> Hồi ~15h mai ·' +
    '<span class="pill" style="background:#fecaca;color:#7f1d1d;">⛔ HẠN=0</span> Sai Project khi tạo (tạo lại Default Gemini là sống) ·' +
    '<span class="pill" style="background:#f1f5f9;color:#64748b;">⚪ Ko mở</span> Gói Free ko có model này ·' +
    '<span class="pill" style="background:#fee2e2;color:#991b1b;">❌ Hỏng</span> Cần tạo lại' +
  '</div>';
}

function renderKhTierBestGuideHtml_(isOpen) {
  var hdr = '<div class="neo-card" style="background:#eff6ff;border-color:#1d4ed8;padding:8px 12px;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '<b style="font-size:12.5px;color:#1e3a8a;">🏆 BẢNG CHỌN HẠNG TIER: HẠNG NÀO XÀI VIỆC GÌ LÀ BEST NHẤT? (GỌN · KHÔNG RỐI MẮT)</b>' +
      '<button type="button" class="btn btn-sm btn-blue" data-act="admKhToggleTierBest">' + (isOpen ? '▲ THU GỌN' : '▼ XEM TƯ VẤN BEST CHO TỪNG TIER') + '</button></div>';
  if (!isOpen) return hdr + '</div>';
  var rows = [
    ['S+', '4 Hydrogen / 4 Argon*', '20/ngày', 'Đề scan cực mờ, ảnh nghiêng khó đọc, câu bẫy ngữ pháp nâng cao (TS10 Lv3)', 'Dành riêng cho ca khó nhất (*4 Argon cần gói trả phí)'],
    ['S', '4 Helium / Helium', '20/ngày', 'Đọc hiểu dài (Reading), suy luận trích dẫn bằng chứng & sửa lỗi sai tinh vi', 'Dùng khi cần độ chính xác học thuật cực cao'],
    ['A+', '3.8 Flash / 3.7 Flash', '20/ngày', 'OCR đề PDF 2 cột, bảng biểu, giữ gạch chân <u> phát âm/trọng âm', 'Nhạy bố cục đề thi — cực tốt cho Tầng 3 OCR'],
    ['A', '3.6 / 3.5 / 3 Flash', '20/ngày', 'Chấm ảnh viết phạt chữ xấu, tách đề hỗn hợp vừa có hình vừa có chữ', 'Cân bằng tốc độ + thông minh'],
    ['B', '3.5 Lite / 3.1 Lite', '500/ngày', 'CHỦ LỰC CÀY HẰNG NGÀY: Chấm ảnh viết phạt HS, OCR đề chụp rõ, chạy số lượng lớn', 'Bền nhất trong dàn Gemini (6 Gmail = 3.000 lượt/ngày!)'],
    ['C', 'Gemma 4 31B / 2.5 Lite', '14.4K / 20', 'Gemma 4 31B xử lý chữ, giải thích ngắn, dự phòng khi dàn Groq tạm bận', 'Hạn mức ngày cực lớn (14.400 lượt/ngày)'],
    ['D', 'Gemma 4 26B', '14.4K/ngày', 'Tóm tắt nhanh, phân loại thẻ từ vựng cơ bản, kiểm tra chính tả đơn giản', 'Nhẹ nhất, dự phòng cuối cùng'],
    ['GROQ', '⚡ Groq gsk_ (5/5 sống)', 'Rất rộng', 'BEST SỐ 1 CHO CHỮ & JSON: Ép khuôn Ngân hàng Đề (Tầng 4), vá 5 Cổng (Tầng 4C)', 'Gánh 70–100% việc chữ giúp tiết kiệm tuyệt đối quota Gemini!']
  ].map(function (r) {
    var badge = r[0] === 'GROQ' ? '<span class="pill" style="background:#059669;color:#fff;font-weight:900;">⚡ GROQ</span>' : khTierBadgeHtml_(r[0]);
    return '<tr><td>' + badge + '</td><td style="text-align:left;"><b>' + r[1] + '</b></td><td><b>' + r[2] + '</b></td><td style="text-align:left;"><b>' + r[3] + '</b></td><td style="text-align:left;color:#475569;font-size:11.5px;">' + r[4] + '</td></tr>';
  }).join('');
  return hdr + '<div class="tbl-wrap" style="margin-top:8px;"><table class="s16-tbl"><thead><tr><th>Tier</th><th>Model tiêu biểu</th><th>Suất Free</th><th>Xài việc gì là BEST nhất?</th><th>Chiến lược S16</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
}

function renderKhHealthVerdictHtml_(v) {
  var keys = (v && v.keys) || [];
  var groqLive = 0, groqTot = 0, gemLive = 0, gemTot = 0, lim0Cnt = 0, probedAny = false;
  keys.forEach(function (k) {
    if (!k.enabled) return;
    if (k.probe && Object.keys(k.probe).length) probedAny = true;
    if (khIsLimit0Key_(k)) lim0Cnt++;
    if (k.kind === 'GROQ') { groqTot++; if ((k.alive_count || 0) > 0) groqLive++; }
    else { gemTot++; if ((k.alive_count || 0) > 0) gemLive++; }
  });
  if (typeof AdmKeyHubState !== 'undefined' && !AdmKeyHubState.cloudReady) {
    return '<div class="neo-card" style="background:#eff6ff;border-color:#2563eb;font-size:12.5px;font-weight:800;color:#1e3a8a;">⏳ <b>ĐANG KẾT NỐI CLOUD DRIVE NẠP DÀN KEY ĐÃ LƯU...</b> (Các key của thầy vẫn an toàn 100% trên Drive — chờ 2–4 giây hoặc bấm <b>[🔄 TẢI LẠI]</b> nếu mạng chậm).</div>';
  }
  if (!keys.length) return '<div class="neo-card" style="background:#fffbeb;border-color:#d97706;font-size:12.5px;font-weight:800;color:#92400e;">💡 <b>CHƯA CÓ KEY NÀO:</b> Bấm sang mục <b>[⚙️ 2. THÊM / XÓA KEY]</b> dán dàn Gmail + Key 1 lần để App nhớ mãi.</div>';
  if (!probedAny) return '<div class="neo-card" style="background:#eff6ff;border-color:#2563eb;font-size:12.5px;font-weight:800;color:#1e3a8a;">ℹ️ Đã lưu <b>' + gemTot + ' key Gemini</b> &amp; <b>' + groqTot + ' key Groq</b>. Bấm <b>[⚡ KIỂM TRA SIÊU TỐC]</b> để soi toàn bảng!</div>';
  var bg = '#f0fdf4;border-color:#16a34a;color:#14532d;', title = '✅ DÀN KEY ĐANG RẤT KHỎE — SẴN SÀNG CHẠY MƯỢT!';
  var advice = 'Đang có <b>' + gemLive + '/' + gemTot + ' key Gemini sống</b> (chấm viết phạt &amp; OCR mờ) + <b>' + groqLive + '/' + groqTot + ' key Groq sống</b> (ép khuôn JSON &amp; giải thích). Chỉ cần giữ 3–5 key xanh là chạy dư sức!';
  if (gemLive === 0 && groqLive === 0) {
    bg = '#fef2f2;border-color:#dc2626;color:#991b1b;'; title = '🚨 CHƯA CÓ KEY NÀO SẴN SÀNG CHẠY!';
    advice = 'Bấm [🔍 Soi] cạnh 1 Gmail bất kỳ để xem phản hồi gốc từ Google, hoặc bấm [🔄 SOI LẠI KEY VÀNG/LỖI] sau 60 giây.';
  } else if (gemLive === 0) {
    bg = '#fffbeb;border-color:#d97706;color:#92400e;'; title = '⚠️ GROQ KHỎE (' + groqLive + '/' + groqTot + '), TẠM THIẾU GEMINI NHÌN ẢNH!';
    advice = 'Phần chữ/JSON vẫn chạy mượt bằng Groq. Để chấm ảnh viết phạt &amp; OCR ảnh mờ, chờ qua 15h chiều mai hoặc thêm 1–2 Gmail mới.';
  }
  var limBtn = lim0Cnt > 0
    ? '<div style="margin-top:7px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;"><span style="color:#991b1b;font-weight:800;">⛔ Phát hiện <b>' + lim0Cnt + ' Gmail</b> bị <b>HẠN=0</b> (do chọn sai Project Cloud khi tạo key — vào AI Studio tạo lại bằng <b>Default Gemini Project</b> là sống lại!):</span><button type="button" class="btn btn-sm btn-red" data-act="admKhDisableLimit0">🔇 TẮT TẠM ' + lim0Cnt + ' KEY HẠN=0</button></div>'
    : '';
  return '<div class="neo-card" style="background:' + bg + 'font-size:12.5px;line-height:1.45;"><div style="font-weight:900;font-size:13.5px;margin-bottom:3px;">' + title + '</div><div style="font-weight:700;">' + advice + '</div>' + limBtn + '</div>';
}

function renderKhNonTechGuideHtml_(isOpen) {
  var hdr = '<div class="neo-card" style="background:#f8fafc;border-color:#475569;padding:8px 12px;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '<b style="font-size:12.5px;color:#0f172a;">📖 CẨM NANG NHANH (RPM · RPD · TPM · BẬN 503 · HẠN=0 LÀ GÌ?)</b>' +
      '<button type="button" class="btn btn-sm btn-dark" data-act="admKhToggleGuide">' + (isOpen ? '▲ THU GỌN' : '▼ XEM GIẢI THÍCH') + '</button></div>';
  if (!isOpen) return hdr + '</div>';
  return hdr +
    '<div style="margin-top:8px;font-size:12px;line-height:1.5;color:#1e293b;">' +
      '<div>• <b>🟠 Bận 503 (Server quá tải tạm):</b> Lúc đó máy chủ Google cho model đó đang quá đông người dùng toàn cầu. <b>Key của thầy hoàn toàn KHÔNG hỏng</b> — vài giây/phút sau hết, App tự nhảy sang cột xanh khác!</div>' +
      '<div>• <b>⛔ HẠN=0 (limit=0):</b> Khi tạo key, nếu chọn nhầm Project Cloud thường (không phải <i>Default Gemini API</i> trên AI Studio) thì Google cấp hạn mức = 0. Gmail không bị khóa — chỉ cần vào AI Studio tạo lại key mặc định là xanh ngay.</div>' +
      '<div>• <b>RPM / RPD / TPM:</b> <b>RPM</b> = lượt/phút (chờ 60s hồi) · <b>RPD</b> = lượt/ngày (tự bơm lại lúc <b>~15h00 chiều hôm sau</b> giờ VN) · <b>TPM</b> = lượng chữ/phút.</div>' +
    '</div></div>';
}

function renderKhModelPickerHtml_(v, dis) {
  var all = (v && Array.isArray(v.all_discovered_models)) ? v.all_discovered_models : [];
  if (!all.length) return '';
  var curIds = {};
  ((v && v.models) || []).forEach(function (m) { curIds[m.id] = true; });
  var chips = all.map(function (m) {
    var on = !!curIds[m.id], tc = m.tierCode || 'C';
    var bg = on ? '#0f172a;color:#facc15;' : '#f1f5f9;color:#475569;';
    return '<button type="button" class="btn btn-sm" style="background:' + bg + 'padding:3px 7px;font-size:11px;display:inline-flex;align-items:center;gap:4px;" data-act="admKhToggleModel" data-model="' + escapeHtml(m.id) + '" data-label="' + escapeHtml(m.label || m.id) + '" data-tier="' + escapeHtml(m.tier || '20/ngày') + '"' + dis + '>' +
      (on ? '✓' : '+') + ' ' + khTierBadgeHtml_(tc) + ' <span>' + escapeHtml(m.label || m.id) + ' (' + escapeHtml(m.tier || '') + ')</span></button>';
  }).join('');
  return '<div class="neo-card" style="background:#f8fafc;padding:8px 10px;"><div style="font-size:11.5px;font-weight:900;color:#0f172a;margin-bottom:5px;">🎛️ CHỌN MODEL HIỆN TRONG BẢNG (XẾP TỪ XỊN NHẤT S+ → DỎM NHẤT D · BẤM ĐỂ BẬT/ẨN):</div><div style="display:flex;gap:5px;flex-wrap:wrap;">' + chips + '</div></div>';
}
