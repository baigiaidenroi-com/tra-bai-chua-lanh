// =========================================================================
// FILE: js_v4_world_a.js | S16 v3.61 (BÀN HỌC PASTEL + 2 LIỄN ĐỐI MAI ĐÀO + FLASHCARD 3D LẬT MƯỢT)
// =========================================================================

var V4WorldAState = {
  fcFlipped: false, fcFlipAt: 0, trapSec: 0, trapOpen: false, _trapTmr: null,
  trapReadMap: {}, trapClaimedWk: false
};

function isV4SuperTester_() {
  var id = String((AppState && AppState.studentId) || '').trim().toUpperCase();
  return id === 'T1' || id === 'T2' || id === 'T11' || !!(AppState && AppState.impersonating);
}

function renderV4WatermarkOverlayHtml_() {
  var d = new Date(), ds = String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
  var txt = (AppState.studentId || 'HS') + ' · ' + (AppState.studentName || 'S16') + ' · ' + ds + ' · Thầy Tiến S16';
  return '<div class="s16-wm-layer" aria-hidden="true">' + escapeHtml(txt + '   ✦   ' + txt) + '</div>';
}

function renderV4TesterOmnibarHtml_() {
  if (!isV4SuperTester_()) return '';
  var curW = AppState.worldMode === 'worldB' ? 'worldB' : 'worldA';
  var sc = AppState.screen || 'dashboard';
  return '<div class="s16-tester-omni">' +
    '<div style="font-size:12.5px;font-weight:800;">🧪 CHẾ ĐỘ TEST FULL [' + escapeHtml(AppState.studentId || 'T1') + ' · L' + escapeHtml(AppState.grade || 'SANDBOX') + ']</div>' +
    '<div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;">' +
      '<button type="button" class="btn btn-sm ' + (sc === 'dashboard' && curW === 'worldA' ? 'btn-yellow' : '') + '" data-act="v4GoWorldA">📘 Bàn Học</button>' +
      '<button type="button" class="btn btn-sm ' + (sc === 'dashboard' && curW === 'worldB' ? 'btn-yellow' : '') + '" data-act="v4GoWorldB">🏯 Hoàng Cung</button>' +
      '<button type="button" class="btn btn-sm btn-blue" data-act="openGrammarAcademy">🎬 Học Viện Video</button>' +
      '<button type="button" class="btn btn-sm btn-green" data-act="goTs10">🎯 TS10</button>' +
      '<button type="button" class="btn btn-sm ' + (sc === 'parent' ? 'btn-yellow' : '') + '" data-act="v4GoParentView">👨‍👩‍👧 Cổng Phụ Huynh</button>' +
      '<button type="button" class="btn btn-sm" data-act="v4OpenAcadLog">📋 Sổ Nhật Ký</button>' +
      (AppState.impersonating || AppState.adminToken ? '<button type="button" class="btn btn-sm btn-red" data-act="v4BackAdmin">👑 Về Admin T11</button>' : '') +
    '</div></div>';
}

function renderV4QuickTestLoginStrip_() {
  var show = S16_CONFIG.ENV_MODE === 'SANDBOX' || /[?&](sb|admin)=1/i.test(window.location.search) || AppState.showSbBtn;
  if (!show) return '';
  return '<div style="margin-top:9px;padding:8px 10px;background:#f0fdf4;border:1.5px dashed #16a34a;border-radius:10px;display:flex;gap:6px;flex-wrap:wrap;align-items:center;justify-content:center;">' +
    '<span style="font-size:12px;font-weight:800;color:#14532d;">⚡ Vào nhanh bản thử nghiệm Full:</span>' +
    '<button type="button" class="btn btn-sm btn-green" data-act="v4QuickLogin" data-id="T1">🧪 T1 (GD Mới Full)</button>' +
    '<button type="button" class="btn btn-sm btn-blue" data-act="v4QuickLogin" data-id="T2">🧪 T2 (GD Mới Full)</button>' +
    '<button type="button" class="btn btn-sm btn-yellow" data-act="v4QuickLogin" data-id="T11">👑 T11 (Admin)</button>' +
  '</div>';
}

function renderWorldADashboardScreen_(root) {
  var isPrev = (typeof isStudentPreviewMode === 'function' && isStudentPreviewMode());
  var p = AppState.profile || { gold: 0, blackbook: { errors: [], fixed: [] }, inventory: {} };
  var dc = AppState.dashboardCache || {};
  var bbCnt = (p.blackbook && p.blackbook.errors) ? p.blackbook.errors.length : 0;
  var grDebts = (p.inventory && Array.isArray(p.inventory._grDebts)) ? p.inventory._grDebts.length : 0;
  var wp = AppState.worldBPolicy || { mode: 'FULL_OPEN', label: 'Mở Full (Tham quan)', studentTip: '✨ Đang mở tham quan Hoàng Cung Giải Trí · Sắp tới chỉ mở khi thi L1 trung thực & giới hạn thời gian mỗi ngày.' };
  var isTester = isV4SuperTester_();
  var wbBlocked = !isTester && wp.mode === 'EXAM_OFF';
  var wbBtnHtml = wbBlocked
    ? '<span class="pill" style="background:#fee2e2;color:#991b1b;">📵 Đang tạm đóng Hoàng Cung mùa thi</span>'
    : '<button type="button" class="btn btn-yellow" style="font-size:14px;padding:10px 16px;" data-act="v4GoWorldB">✨ BƯỚC VÀO ĐÊM HOÀNG CUNG →</button>';

  var doneMap = (dc.classSummary && dc.classSummary.attendanceDoneMap) || {};
  var missDl = (AppState.deadlines || []).filter(function (dl) {
    var up = 'Unit ' + dl.unit + (dl.part !== '0' ? (' - P' + dl.part) : '');
    var doneLocal = (AppState.recentLogs || []).some(function (lg) { return lg.subj === dl.type && lg.unit === up && (lg.anXa || (lg.secStatus !== 'SURRENDER' && lg.secStatus !== 'ABORT')); });
    return !doneLocal && !doneMap[AppState.studentId + '|' + dl.type + '|' + up];
  });
  var qtHtml = typeof renderQuanTinhCapBaoHtml_ === 'function' ? renderQuanTinhCapBaoHtml_(missDl, isPrev) : '';
  var vst = typeof calcBankVocabStats === 'function' ? calcBankVocabStats() : { total: 0, b1: 0, b2: 0, c: 0 };
  var ieltsCard = '<div class="wa-room-card" style="background:#f8fafc;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '<div><b style="font-size:15px;color:#1e3a8a;">📊 TIẾN ĐỘ TRI THỨC IELTS (ĐẾN UNIT ' + (AppState.maxUnit || 7) + ')</b>' +
      '<div style="font-size:12.5px;color:#475569;margin-top:2px;">Tổng kho đang học: <b style="color:#0f172a;">' + (vst.total || 0) + ' từ</b> · A1–B1: <b>' + vst.b1 + '</b> · B2 (5.5–6.5): <b style="color:#2563eb;">' + vst.b2 + '</b> · C (7.0+): <b style="color:#b45309;">' + vst.c + '</b></div></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;"><button type="button" class="btn btn-sm btn-yellow" data-act="openCefr">📖 Từ điển B2–C</button><button type="button" class="btn btn-sm btn-blue" data-act="openPhrasal">🔗 Phrasal Verbs</button></div>' +
    '</div></div>';

  var tickerHtml = typeof renderStrictDeficitTickerHtml_ === 'function' ? renderStrictDeficitTickerHtml_('student') : '';
  var subCards = [
    { key: 'vocab', cls: 'wa-tile-vocab', ic: '📒', title: '1. Từ Vựng (Vocab)', sub: 'Thẻ Vàng kem → Xanh bạc hà · Lật 3D & đọc 2 tốc độ' },
    { key: 'wordform', cls: 'wa-tile-wf', ic: '🧬', title: '2. Từ Loại (Word Form)', sub: 'Thẻ Tím oải hương → Xanh lam · Gia đình từ [v][n][adj]' },
    { key: 'prep', cls: 'wa-tile-prep', ic: '🔗', title: '3. Giới Từ & Cụm ĐT', sub: 'Thẻ Hồng đào → Xanh ngọc · Phân biệt cụm dễ nhầm' }
  ].map(function (c) {
    return '<div class="wa-note-tile ' + c.cls + '">' +
      '<div><div style="font-size:15.5px;font-weight:800;color:#0f172a;">' + c.ic + ' ' + c.title + '</div>' +
      '<div style="font-size:12.5px;color:#334155;margin-top:3px;">' + c.sub + '</div></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">' +
        '<button type="button" class="btn btn-sm btn-blue" style="flex:1;" data-act="v4OpenRoom1" data-subj="' + c.key + '" data-mode="learn">📚 Flashcard</button>' +
        '<button type="button" class="btn btn-sm btn-green" style="flex:1;" data-act="v4OpenRoom1" data-subj="' + c.key + '" data-mode="test">✍️ Thi L1 / L2+</button>' +
      '</div></div>';
  }).join('');

  var cpL = typeof renderTallCoupletCol_ === 'function' ? renderTallCoupletCol_('left') : '';
  var cpR = typeof renderTallCoupletCol_ === 'function' ? renderTallCoupletCol_('right') : '';
  var mobCp = typeof renderTetCoupletMobHtml === 'function' ? renderTetCoupletMobHtml() : '';

  root.innerHTML = buildImpersonateBarHtml() + renderV4TesterOmnibarHtml_() +
    '<div class="pc-dash-stage">' + cpL + '<div class="pc-center-col"><div class="wa-shell">' +
      '<div class="wa-topbar">' +
        '<div><div style="font-size:17px;font-weight:800;color:#0f172a;">📘 BÀN HỌC THÔNG MINH — TRẢ BÀI S16 <span class="pill" style="background:#dbeafe;color:#1e40af;font-size:11px;">' + escapeHtml(S16_CONFIG.CLIENT_VERSION) + '</span></div>' +
        '<div style="font-size:13px;color:#475569;">Học sinh: <b style="color:#1e3a8a;">' + escapeHtml(AppState.studentName) + ' (' + escapeHtml(AppState.studentId) + ')</b> · Khối ' + escapeHtml(AppState.grade) + '</div></div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
          '<button type="button" class="btn btn-sm btn-blue" data-act="v4OpenAcadLog">📋 Sổ Nhật Ký Học Tập</button>' +
          '<button type="button" class="btn btn-sm" data-act="v4GoParentView">👨‍👩‍👧 Cổng Phụ Huynh</button>' +
          '<button type="button" class="btn btn-sm btn-red" data-act="logout">🚪 Thoát</button>' +
        '</div></div>' + mobCp +
      '<div class="wa-body">' + tickerHtml + qtHtml +
        '<div class="wa-room-card">' +
          '<div class="wa-room-head">' +
            '<div><div style="font-size:16px;font-weight:800;color:#0f172a;">📌 PHÒNG 1 — TRẢ BÀI TUẦN &amp; SỔ ĐEN PHỤC THÙ</div>' +
            '<div style="font-size:12.5px;color:#475569;">Flashcard 3 màu lật 3D · Thi L1 nghiêm túc 1 lượt (0 trợ giúp) · L2+ tự luyện thoải mái · Sổ Đen tự phục thù</div></div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              '<button type="button" class="btn btn-sm ' + (bbCnt ? 'btn-red' : 'btn-green') + '" data-act="openBB">⚖️ Sổ Đen Phục Thù (' + bbCnt + ' từ)</button>' +
              '<button type="button" class="btn btn-sm btn-yellow" data-act="openStuPen" data-u="' + (AppState.targetUnit || 7) + '">📸 Nộp Viết Phạt ×15</button>' +
            '</div></div>' +
          '<div class="wa-sub-grid">' + subCards + '</div></div>' +
        '<div class="grid-2" style="gap:14px;margin-bottom:14px;">' +
          '<div class="wa-room-card" style="margin:0;background:#eff6ff;border-color:#1e3a8a;">' +
            '<div style="font-size:16px;font-weight:800;color:#1e3a8a;">🎬 PHÒNG 2 — HỌC VIỆN NGỮ PHÁP VIDEO</div>' +
            '<div style="font-size:13px;color:#334155;margin:6px 0 10px 0;">Bài giảng YouTube Thầy Tiến + Thẻ Công Thức Chốt + Test Ngữ Pháp (+300V/-100V) &amp; Nộp phạt ×5.' + (grDebts ? (' <b style="color:#dc2626;">(Đang nợ ' + grDebts + ' câu ×5)</b>') : '') + '</div>' +
            '<button type="button" class="btn btn-blue" style="width:100%;" data-act="openGrammarAcademy">▶ VÀO HỌC VIỆN NGỮ PHÁP VIDEO</button></div>' +
          '<div class="wa-room-card" style="margin:0;background:#f0fdf4;border-color:#15803d;">' +
            '<div style="font-size:16px;font-weight:800;color:#14532d;">🎯 PHÒNG 3 — LUYỆN THI TS10 TP.HCM 2027</div>' +
            '<div style="font-size:13px;color:#334155;margin:6px 0 10px 0;">9 chuyên đề trọng tâm chuẩn Sở GD TP.HCM (Phát âm, Trọng âm, Biển báo, Đọc hiểu, Word Form, Viết lại câu).</div>' +
            '<button type="button" class="btn btn-green" style="width:100%;" data-act="goTs10">🚀 VÀO KHO LUYỆN THI TS10</button></div>' +
        '</div>' + ieltsCard +
        '<div class="wa-portal-b">' +
          '<div style="flex:1;min-width:220px;"><div style="font-size:16px;font-weight:800;color:#facc15;">🏯 CÁNH CỔNG ĐÊM HOÀNG CUNG (' + escapeHtml(wp.label || 'Mở Full') + ')</div>' +
          '<div style="font-size:13px;color:#fde68a;margin-top:3px;">' + escapeHtml(wp.studentTip || '') + '</div>' +
          '<div style="font-size:12px;color:#cbd5e1;margin-top:3px;">Thánh Điện 24 Linh Vệ Sĩ · 🏺 Hũ Tụ Bảo AFK · Chợ Đen Ngũ Hành · Túi Đồ &amp; Đài Rương · Boss &amp; PvP</div></div>' +
          '<div>' + wbBtnHtml + '</div></div>' +
      '</div></div></div>' + cpR + '</div>';
}

function stopV4TrapTimer_() { if (V4WorldAState._trapTmr) { clearInterval(V4WorldAState._trapTmr); V4WorldAState._trapTmr = null; } }

function renderV4PastelFlashcardScreen_(root) {
  var ex = AppState.exam; if (!ex || !ex.qs.length) { goScreen('dashboard'); return true; }
  var q = ex.qs[ex.idx], subj = ex.subj || 'vocab';
  var mem = (AppState.profile && AppState.profile.memoryBox && AppState.profile.memoryBox[subj]) || [];
  var saved = mem.some(function (x) { return x.vn === q.vn; }), tpInfo = typeof extractFcTrap_ === 'function' ? extractFcTrap_(q) : { meaning: q.meaning || '', examples: q.examples || '', trapHtml: '' };
  var cleanVn = String(q.vn || '').replace(/[\*~]/g, '').trim(), cleanEn = String(q.en || '').replace(/[\*~]/g, '').trim();
  var themeCls = subj === 'wordform' ? 'fc-p-wordform' : (subj === 'prep' ? 'fc-p-prep' : 'fc-p-vocab');
  var badgeMap = { vocab: '📒 TỪ VỰNG (Vàng → Bạc hà)', wordform: '🧬 TỪ LOẠI WORD FORM (Tím → Xanh lam)', prep: '🔗 GIỚI TỪ & CỤM ĐT (Hồng đào → Xanh ngọc)' };
  var frontTitle = cleanEn, backHtml = '', speakTarget = cleanEn;
  if (subj === 'wordform' || cleanEn.indexOf('|') > -1) {
    var segs = cleanEn.split('|');
    frontTitle = (/^[A-Za-z\s'-]+$/.test(cleanVn) ? cleanVn : segs[0].split(':').pop()).replace(/\([^)]*\)/g, '').trim().toUpperCase();
    speakTarget = segs.map(function (s) { return s.split(':').pop().replace(/\([^)]*\)/g, '').trim(); }).join(', ');
    backHtml = segs.map(function (s) {
      var sp = s.split(':'), pos = sp.length > 1 ? sp[0].trim().toUpperCase() : 'WORD', wd = (sp.length > 1 ? sp[1] : sp[0]).trim();
      return '<div style="margin:6px 0;font-size:19px;font-weight:800;"><span class="pill" style="background:#1e3a8a;color:#fff;margin-right:6px;">[' + escapeHtml(pos) + ']</span>' + escapeHtml(wd) + '</div>';
    }).join('') + (tpInfo.meaning ? ('<div style="margin-top:8px;font-size:15px;font-weight:700;color:#0f172a;">Nghĩa: ' + escapeHtml(tpInfo.meaning) + '</div>') : '');
  } else if (subj === 'prep') {
    var hasGap = /(\.{3}|_{2,})/.test(cleanVn);
    frontTitle = hasGap ? cleanVn.replace(/(\.{3}|_{2,})/g, '___') : (cleanVn + ' ___');
    speakTarget = hasGap ? cleanVn.replace(/(\.{3}|_{2,})/g, cleanEn) : (cleanVn + ' ' + cleanEn);
    backHtml = '<div style="font-size:26px;font-weight:800;">' + escapeHtml(speakTarget) + '</div>' + (tpInfo.meaning ? ('<div style="margin-top:8px;font-size:17px;font-weight:700;">' + escapeHtml(tpInfo.meaning) + '</div>') : '');
  } else {
    backHtml = '<div style="font-size:28px;font-weight:800;">' + escapeHtml(cleanVn) + '</div>' + (tpInfo.meaning ? ('<div style="margin-top:8px;font-size:16px;font-weight:700;">' + escapeHtml(tpInfo.meaning) + '</div>') : '');
  }
  if (tpInfo.examples) backHtml += '<div style="margin-top:8px;font-size:14px;font-style:italic;opacity:0.9;">"' + escapeHtml(tpInfo.examples) + '"</div>';
  AppState.fcSpeakText = speakTarget;

  var trapKey = subj + '|' + ex.idx + '|' + cleanEn.slice(0, 20), readCnt = Object.keys(V4WorldAState.trapReadMap || {}).length;
  var trapDone = !!V4WorldAState.trapReadMap[trapKey];
  var trapTxt = (q.trap || q.note || tpInfo.meaning || 'Chú ý phân biệt ngữ cảnh, hậu tố từ loại & giới từ đi kèm trong đề thi TS10.');
  var trapBox = '<div id="s16V4TrapBox">' + (trapDone
    ? '<div style="margin-top:10px;padding:8px 10px;background:#fff;border:1.5px solid #d97706;border-radius:10px;font-size:13px;color:#92400e;"><b>✓ ĐÃ NẠP MẸO &amp; BẪY (' + Math.min(15, readCnt) + '/15 thẻ tuần):</b> ' + escapeHtml(trapTxt) + (readCnt >= 15 && !V4WorldAState.trapClaimedWk ? ' <button type="button" class="btn btn-sm btn-green" data-act="v4ClaimTrapRew">🎁 Nhận Bùa Mẹo Bẫy 24h!</button>' : '') + '</div>'
    : (V4WorldAState.trapSec > 0
      ? '<div style="margin-top:10px;padding:8px 10px;background:#fffbeb;border:1.5px dashed #d97706;border-radius:10px;font-size:13px;color:#92400e;font-weight:800;">⏳ Đang tập trung đọc Mẹo &amp; Bẫy... còn ' + V4WorldAState.trapSec + ' giây</div>'
      : '<div style="margin-top:10px;"><button type="button" class="btn btn-sm btn-yellow" data-act="v4StartTrapRead" data-tk="' + escapeHtml(trapKey) + '">💡 Xem Mẹo &amp; Bẫy (5 giây · ' + Math.min(15, readCnt) + '/15 thẻ nhận Bùa)</button></div>')) + '</div>';

  var footBtns = '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;position:relative;z-index:3;">' +
    '<button type="button" class="btn btn-sm" style="background:#fff;" data-act="v4SpeakSpeed" data-rate="0.8">🐢 Đọc chậm 0.8×</button>' +
    '<button type="button" class="btn btn-sm btn-blue" data-act="v4SpeakSpeed" data-rate="1.0">🔊 Đọc chuẩn 1.0×</button></div>';

  root.innerHTML = buildImpersonateBarHtml() + renderV4TesterOmnibarHtml_() +
    '<div class="wa-shell s16-no-copy">' +
      '<div class="wa-topbar">' +
        '<button type="button" class="btn btn-sm" data-act="exitFc">← Về Bàn Học</button>' +
        '<span class="pill" style="background:#1e3a8a;color:#fff;">' + escapeHtml(badgeMap[subj] || 'Flashcard') + ' · Thẻ ' + (ex.idx + 1) + '/' + ex.qs.length + '</span>' +
        '<b style="font-size:13.5px;color:#0f172a;">' + escapeHtml(ex.unitPart) + '</b></div>' +
      '<div class="wa-body">' +
        (typeof renderFcNavStripHtml_ === 'function' ? renderFcNavStripHtml_(ex) : '') +
        '<div class="fc-pastel-stage ' + themeCls + '">' +
          '<div id="s16Fc3dInner" class="fc3d-inner' + (V4WorldAState.fcFlipped ? ' is-flipped' : '') + '" data-act="v4FlipPastelFc">' +
            '<div class="fc3d-face fc3d-front">' + renderV4WatermarkOverlayHtml_() +
              '<div style="display:flex;justify-content:space-between;align-items:center;position:relative;z-index:3;"><span class="pill" style="background:rgba(255,255,255,0.88);color:#0f172a;">MẶT TRƯỚC · THỬ THÁCH</span><button type="button" class="btn btn-sm" style="background:#fff;" data-act="heartFc">' + (saved ? '❤️ Đã lưu' : '🤍 Lưu ôn') + '</button></div>' +
              '<div style="text-align:center;margin:auto 0;position:relative;z-index:3;padding:12px 0;"><div style="font-size:clamp(30px,6.8vw,48px);font-weight:800;line-height:1.25;">' + escapeHtml(frontTitle) + '</div><div style="margin-top:20px;font-size:13.5px;opacity:0.75;">👆 Chạm vào thẻ để lật 3D xem nghĩa &amp; mẹo nhớ</div></div>' +
              footBtns +
            '</div>' +
            '<div class="fc3d-face fc3d-back">' + renderV4WatermarkOverlayHtml_() +
              '<div style="display:flex;justify-content:space-between;align-items:center;position:relative;z-index:3;"><span class="pill" style="background:rgba(255,255,255,0.88);color:#0f172a;">MẶT SAU · ĐÁP ÁN &amp; MẸO</span><button type="button" class="btn btn-sm" style="background:#fff;" data-act="heartFc">' + (saved ? '❤️ Đã lưu' : '🤍 Lưu ôn') + '</button></div>' +
              '<div style="text-align:center;margin:auto 0;position:relative;z-index:3;padding:10px 0;">' + backHtml + trapBox + '</div>' +
              footBtns +
            '</div>' +
          '</div></div>' +
        '<div class="grid-2" style="max-width:680px;margin:14px auto 0 auto;gap:10px;">' +
          '<button type="button" class="btn" style="background:#fff;" data-act="v4FcNav" data-dir="-1">← Thẻ trước</button>' +
          '<button type="button" class="btn ' + (ex.idx === ex.qs.length - 1 ? 'btn-green' : 'btn-blue') + '" data-act="v4FcNav" data-dir="1">' + (ex.idx === ex.qs.length - 1 ? 'Hoàn thành ✓' : 'Thẻ tiếp →') + '</button>' +
        '</div></div></div>';
  return true;
}

async function handleV4WorldAClick(act, el) {
  if (act === 'v4GoWorldA') { AppState.worldMode = 'worldA'; goScreen('dashboard'); return true; }
  if (act === 'v4GoWorldB') { AppState.worldMode = 'worldB'; goScreen('dashboard'); return true; }
  if (act === 'v4GoParentView') { goScreen('parent'); return true; }
  if (act === 'goTs10') { if (typeof Ts10State !== 'undefined') Ts10State.view = 'hub'; goScreen('ts10'); if (typeof loadTs10HubData_ === 'function') loadTs10HubData_(false); return true; }
  if (act === 'v4OpenAcadLog') { if (typeof openV4AcademicLogModal_ === 'function') openV4AcademicLogModal_(); return true; }
  if (act === 'v4BackAdmin') {
    AppState.impersonating = false; AppState.impReadOnly = false; AppState.studentId = 'T11'; AppState.studentName = 'Thầy Tiến (Admin)';
    if (typeof enterAdminSuite === 'function') await enterAdminSuite(); else goScreen('admin');
    return true;
  }
  if (act === 'v4QuickLogin') {
    var qid = el.getAttribute('data-id') || 'T1';
    if (!AppState.grade) AppState.grade = 'SANDBOX';
    V4RebootUIState.loginRole = 'student'; AppState.worldMode = 'worldA';
    var inp = document.getElementById('s16LoginId'); if (inp) inp.value = qid;
    if (typeof performLogin === 'function') await performLogin();
    return true;
  }
  if (act === 'v4AdminOpenNewUi') {
    if (!AppState.grade) AppState.grade = 'SANDBOX';
    AppState.impersonating = true; AppState.impReadOnly = false; AppState.worldMode = 'worldA';
    var tid = 'T1';
    AppUI.toast('🚀 Đang mở Giao Diện Mới Full (chế độ Test T1 không bị khóa)...');
    try {
      var sy = await ApiClient.get('loginSync', { studentId: tid, deviceId: AppState.deviceId, token: AppState.sessionToken, adminToken: AppState.adminToken || '', fast: '1' }, 25000);
      if (sy && sy.status === 'ok') {
        AppState.studentId = tid; AppState.profile = sy.profile || { id: tid, name: 'Test T1', gold: 500000, inventory: {}, blackbook: { errors: [], fixed: [] } };
        AppState.studentName = (AppState.profile && AppState.profile.name) || 'Test T1';
        AppState.recentLogs = sy.recentLogs || []; AppState.totalLogs = sy.totalLogsCount || 0;
        if (sy.deficitSummary) AppState.deficitSummary = sy.deficitSummary;
        if (sy.classTest3p) AppState.classTest3p = sy.classTest3p;
        goScreen('dashboard');
      } else AppUI.toast((sy && sy.message) || 'Hãy chuyển sang Khối SANDBOX (hoặc Khối có HS T1) rồi bấm lại!');
    } catch (e) { AppUI.toast('Lỗi mở T1: ' + e.message); }
    return true;
  }
  if (act === 'v4OpenRoom1') {
    AppState.arenaSubj = el.getAttribute('data-subj') || 'vocab';
    AppState.arenaMode = el.getAttribute('data-mode') || 'learn';
    AppState.arenaStep = 'units';
    goScreen('arena'); return true;
  }
  if (act === 'v4FlipPastelFc') {
    var ex = AppState.exam; if (!ex) return true;
    V4WorldAState.fcFlipped = !V4WorldAState.fcFlipped; V4WorldAState.fcFlipAt = Date.now();
    ex.flipped = ex.flipped || {}; ex.flipped[ex.idx] = true;
    var cardEl = document.getElementById('s16Fc3dInner');
    if (cardEl) cardEl.classList.toggle('is-flipped', V4WorldAState.fcFlipped);
    else renderCurrentScreen();
    return true;
  }
  if (act === 'v4FcNav') {
    var ex2 = AppState.exam; if (!ex2) return true;
    var dir = parseInt(el.getAttribute('data-dir'), 10) || 1;
    if (dir > 0 && V4WorldAState.fcFlipped && (Date.now() - V4WorldAState.fcFlipAt) < 1800) {
      AppUI.toast('⏳ Hãy đọc kỹ mặt sau ít nhất 2 giây để ghi nhớ nhé!'); return true;
    }
    stopV4TrapTimer_(); V4WorldAState.fcFlipped = false; V4WorldAState.trapSec = 0;
    if (dir < 0) { if (ex2.idx > 0) ex2.idx--; renderCurrentScreen(); }
    else if (ex2.idx < ex2.qs.length - 1) { ex2.idx++; renderCurrentScreen(); }
    else if (typeof finishFlashcard === 'function') finishFlashcard(false);
    return true;
  }
  if (act === 'v4SpeakSpeed') {
    var rate = parseFloat(el.getAttribute('data-rate')) || 1.0, txt = AppState.fcSpeakText || '';
    if (txt && window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(txt); u.lang = 'en-US'; u.rate = rate; window.speechSynthesis.speak(u); } catch (e) {}
    }
    return true;
  }
  if (act === 'v4StartTrapRead') {
    var tk = el.getAttribute('data-tk') || '';
    stopV4TrapTimer_(); V4WorldAState.trapSec = 5; renderCurrentScreen();
    V4WorldAState._trapTmr = setInterval(function () {
      if (document.visibilityState !== 'visible') return;
      V4WorldAState.trapSec--;
      if (V4WorldAState.trapSec <= 0) { stopV4TrapTimer_(); V4WorldAState.trapReadMap[tk] = true; AppUI.toast('✓ Đã nạp 1 thẻ Mẹo & Bẫy!'); }
      if (AppState.screen === 'flashcard') renderCurrentScreen();
    }, 1000);
    return true;
  }
  if (act === 'v4ClaimTrapRew') {
    try {
      var rTr = await ApiClient.post({ mode: 'economyAction', action: 'claimTrapTipReward', studentId: AppState.studentId });
      if (rTr && rTr.status === 'ok') { syncGoldAndInvFromRes(rTr); V4WorldAState.trapClaimedWk = true; AppUI.toast(rTr.message, 5000); renderCurrentScreen(); }
    } catch (e) { AppUI.toast('Lỗi nhận thưởng Mẹo Bẫy: ' + e.message); }
    return true;
  }
  return false;
}
