// =========================================================================
// FILE: js_grammar_academy.js | S16 v3.58 (GĐ 2: HỌC VIỆN VIDEO NGỮ PHÁP + TEST + AI VIẾT PHẠT ×5)
// =========================================================================

var GrAcadState = {
  open: false, loading: false, lessons: [], selId: '', watched: {}, mastery: {}, debts: [],
  sessionCode: '', charms: { GR_SCISSOR: 0, GR_SCROLL: 0, GR_SEAL: 0 },
  videoPlaying: false, watchSec: 0, _watchTmr: null, videoEnded: false,
  test: null, lastRes: null, images: [], submitting: false
};

function stopGrWatchTimer_() { if (GrAcadState._watchTmr) { clearInterval(GrAcadState._watchTmr); GrAcadState._watchTmr = null; } }

async function openGrammarAcademyModal(prefTopicId) {
  if (!AppState.studentId || AppState.studentId === 'T11') { AppUI.toast('Tính năng dành cho tài khoản Học sinh!'); return; }
  stopGrWatchTimer_();
  GrAcadState.open = true; GrAcadState.loading = true; GrAcadState.videoPlaying = false; GrAcadState.videoEnded = false; GrAcadState.test = null; GrAcadState.lastRes = null; GrAcadState.images = [];
  if (prefTopicId) GrAcadState.selId = String(prefTopicId).toUpperCase();
  renderGrammarAcademyModal_();
  try {
    var r = await ApiClient.get('grammarAction', { cmd: 'getAcademyState', studentId: AppState.studentId }, 20000);
    if (r && r.status === 'ok') {
      GrAcadState.lessons = r.lessons || [];
      GrAcadState.watched = r.watched || {}; GrAcadState.mastery = r.mastery || {};
      GrAcadState.debts = r.debts || []; GrAcadState.sessionCode = r.sessionCode || '';
      GrAcadState.charms = r.charms || { GR_SCISSOR: 0, GR_SCROLL: 0, GR_SEAL: 0 };
      if (r.deficit) AppState.deficitSummary = r.deficit;
      if (!GrAcadState.selId || !GrAcadState.lessons.some(function (x) { return x.id === GrAcadState.selId; })) {
        GrAcadState.selId = GrAcadState.lessons.length ? GrAcadState.lessons[0].id : 'GR01';
      }
    } else AppUI.toast((r && r.message) || 'Không tải được Học Viện Ngữ Pháp!');
  } catch (e) { AppUI.toast('Lỗi tải Học Viện: ' + e.message); }
  finally { GrAcadState.loading = false; if (GrAcadState.open) renderGrammarAcademyModal_(); }
}

function checkImageBlurAndCompressFE_(file, cb) {
  var reader = new FileReader();
  reader.onload = function (ev) {
    var img = new Image();
    img.onload = function () {
      var maxW = 1600, w = img.width, h = img.height;
      if (w > maxW) { h = Math.round(h * maxW / w); w = maxW; }
      var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      var ctx = cv.getContext('2d'); ctx.drawImage(img, 0, 0, w, h);
      var warn = '';
      try {
        var sw = Math.min(240, w), sh = Math.min(240, h), dt = ctx.getImageData(0, 0, sw, sh).data;
        var lumSum = 0, edgeSum = 0, cnt = sw * sh;
        for (var i = 0; i < dt.length; i += 4) lumSum += (0.299 * dt[i] + 0.587 * dt[i + 1] + 0.114 * dt[i + 2]);
        var avgLum = lumSum / Math.max(1, cnt);
        for (var y = 1; y < sh - 1; y += 2) {
          for (var x = 1; x < sw - 1; x += 2) {
            var k = (y * sw + x) * 4, kr = k + 4, kb = k + sw * 4;
            edgeSum += Math.abs(dt[k] - dt[kr]) + Math.abs(dt[k] - dt[kb]);
          }
        }
        var sharp = edgeSum / Math.max(1, (sw * sh) / 4);
        if (avgLum < 52) warn = 'Ảnh quá tối — hãy bật đèn chụp rõ trang vở hơn!';
        else if (sharp < 9) warn = 'Ảnh bị rung/mờ nét bút — giữ yên tay chụp lại để AI đọc chính xác!';
      } catch (eQ) {}
      var dataUrl = cv.toDataURL('image/jpeg', 0.88);
      cb({ ok: !warn, warn: warn, mimeType: 'image/jpeg', data: dataUrl.split(',')[1] || '', preview: dataUrl });
    };
    img.onerror = function () { cb({ ok: false, warn: 'Tệp ảnh không hợp lệ!' }); };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

function renderGrammarTestAreaHtml_(cur) {
  var t = GrAcadState.test;
  if (!t) {
    var ms = GrAcadState.mastery[cur.id];
    return '<div class="neo-card" style="background:#f0fdf4;border-color:#16a34a;margin-bottom:10px;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
        '<div><b style="font-size:14.5px;color:#14532d;">📝 TEST NGỮ PHÁP CHUYÊN ĐỀ (' + escapeHtml(cur.id) + (cur.unit ? (' · UNIT ' + cur.unit) : '') + ')</b>' +
        '<div style="font-size:12.5px;color:#334155;">Đúng <b>+300V/câu</b> · Sai trừ nhẹ <b>-100V</b> (không âm ví) + ghi Thần Chú viết phạt ×5 · Max 3 bùa/bài' + (ms !== undefined ? (' · Thành thạo: <b>' + ms + '%</b>') : '') + '</div></div>' +
        '<button type="button" class="btn btn-sm btn-green" data-act="grStartTest" data-id="' + escapeHtml(cur.id) + '">▶ BẮT ĐẦU TEST NGỮ PHÁP</button>' +
      '</div></div>';
  }
  var q = t.qs[t.idx], ch = GrAcadState.charms || {};
  var totUsed = (t.scissorUsed || 0) + (t.scrollUsed || 0);
  var canSc = (ch.GR_SCISSOR || 0) > (t.scissorUsed || 0) && (t.scissorUsed || 0) < 2 && totUsed < 3 && !t.cutMap[q.id];
  var canSr = (ch.GR_SCROLL || 0) > (t.scrollUsed || 0) && (t.scrollUsed || 0) < 2 && totUsed < 3 && !t.scrollMap[q.id];
  var sealChk = (ch.GR_SEAL || 0) > 0 && t.idx === 0
    ? '<label style="font-size:12px;font-weight:800;color:#9a3412;background:#fef9c3;padding:4px 8px;border-radius:7px;cursor:pointer;"><input id="grUseSealChk" type="checkbox"' + (t.useSeal ? ' checked' : '') + ' data-act="grToggleSeal"> 🏆 Bật [KIM] Kim Ấn (≥8.0đ &amp; 0 Kéo 50/50 → x2 Vàng + 1 Rương)</label>' : '';
  var hiddenOpts = t.cutMap[q.id] || [];
  var optsHtml = (q.opts || []).map(function (o, oi) {
    var lt = 'ABCD'.charAt(oi), dis = hiddenOpts.indexOf(lt) > -1, picked = t.picks[t.idx] === lt;
    return '<button type="button" class="btn btn-sm ' + (picked ? 'btn-blue' : '') + '" style="text-align:left;justify-content:flex-start;' + (dis ? 'opacity:0.25;text-decoration:line-through;' : '') + '" ' + (dis ? 'disabled' : 'data-act="grPickOpt" data-opt="' + lt + '"') + '><b>' + lt + '.</b> ' + escapeHtml(o) + '</button>';
  }).join('');
  return '<div class="neo-card" style="background:#fff;border:2px solid #2563eb;margin-bottom:10px;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px;">' +
      '<span class="pill" style="background:#1e3a8a;color:#fff;">Câu ' + (t.idx + 1) + '/' + t.qs.length + ' · ' + escapeHtml(cur.id) + '</span>' +
      '<div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">' + sealChk +
        (canSc ? '<button type="button" class="btn btn-sm btn-blue" data-act="grUseScissor">✂️ [THỦY] Kéo 50/50 (' + (2 - (t.scissorUsed || 0)) + ')</button>' : '') +
        (canSr ? '<button type="button" class="btn btn-sm btn-green" data-act="grUseScroll">📜 [MỘC] Bí Kíp (' + (2 - (t.scrollUsed || 0)) + ')</button>' : '') +
      '</div></div>' +
    '<div style="font-size:15.5px;font-weight:700;color:#0f172a;margin-bottom:8px;">' + escapeHtml(q.q) + '</div>' +
    (t.scrollMap[q.id] ? '<div class="neo-card" style="background:#fefce8;border-color:#d97706;padding:7px 10px;font-size:13px;color:#92400e;margin-bottom:8px;">📜 <b>[MỘC] Công thức:</b> ' + escapeHtml(q.formula || cur.formula) + '</div>' : '') +
    '<div class="grid-2" style="gap:7px;margin-bottom:10px;">' + optsHtml + '</div>' +
    '<div style="display:flex;justify-content:space-between;gap:8px;">' +
      '<button type="button" class="btn btn-sm" data-act="grNavQ" data-dir="-1"' + (t.idx === 0 ? ' disabled' : '') + '>← Câu trước</button>' +
      (t.idx < t.qs.length - 1
        ? '<button type="button" class="btn btn-sm btn-blue" data-act="grNavQ" data-dir="1">Câu tiếp →</button>'
        : '<button type="button" class="btn btn-sm btn-green" data-act="grSubmitTest">✅ NỘP BÀI TEST NGỮ PHÁP</button>') +
    '</div></div>';
}

function renderGrammarPenaltySubmitCardHtml_() {
  var debts = GrAcadState.debts || [];
  if (!debts.length) return '';
  var rows = debts.slice(0, 10).map(function (d, i) {
    return '<div style="padding:6px 8px;background:#fff;border:1px solid #fecaca;border-radius:7px;margin-bottom:5px;font-size:12.5px;">' +
      '<b>' + (i + 1) + '. [' + escapeHtml(d.topicId) + ']</b> ' + escapeHtml(d.q) + ' <span style="color:#dc2626;">(Chọn: ' + escapeHtml(d.picked) + ' → Đúng: ' + escapeHtml(d.correct) + ')</span>' +
      '<div style="color:#1e3a8a;margin-top:2px;">✍️ <b>Thần chú chép ×5 lần (đánh số 1..5):</b> ' + escapeHtml(d.mantra) + '</div></div>';
  }).join('');
  var thumbs = (GrAcadState.images || []).map(function (im, i) {
    return '<div style="position:relative;width:82px;height:82px;border:2px solid #111;border-radius:8px;overflow:hidden;"><img src="' + im.preview + '" style="width:100%;height:100%;object-fit:cover;"><button type="button" data-act="grRemImg" data-idx="' + i + '" style="position:absolute;top:2px;right:2px;background:#dc2626;color:#fff;border:none;border-radius:4px;font-size:10px;cursor:pointer;">✕</button></div>';
  }).join('');
  return '<div class="neo-card" style="background:#fef2f2;border:2px solid #dc2626;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;">' +
      '<b style="font-size:14px;color:#991b1b;">✍️ NỢ VIẾT PHẠT NGỮ PHÁP ×5 (' + debts.length + ' CÂU · AI CHẤM DUYỆT +250V/CÂU)</b>' +
      '<span class="pill" style="background:#111;color:#facc15;">MÃ PHIÊN VIẾT TAY GÓC GIẤY: ' + escapeHtml(GrAcadState.sessionCode || 'HS-GR-#K49') + '</span></div>' +
    '<div style="max-height:170px;overflow:auto;margin-bottom:8px;">' + rows + '</div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
      '<label class="btn btn-sm btn-yellow" style="cursor:pointer;">📸 CHỤP / CHỌN ẢNH GỘP (1–3 ẢNH)<input id="s16GrPenFile" type="file" accept="image/*" multiple style="display:none;"></label>' +
      '<button type="button" class="btn btn-sm btn-green" data-act="grSubmitPen"' + (GrAcadState.submitting || !GrAcadState.images.length ? ' disabled' : '') + '>' + (GrAcadState.submitting ? '⏳ AI ĐANG CHẤM...' : '🤖 NỘP GỘP CHO AI DUYỆT & +VÀNG NGAY') + '</button>' +
    '</div>' +
    (thumbs ? '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">' + thumbs + '</div>' : '') +
  '</div>';
}

function renderGrammarAcademyModal_() {
  if (GrAcadState.loading) {
    AppUI.openModal('🎬 PHÒNG 2 — HỌC VIỆN NGỮ PHÁP VIDEO', '<div style="text-align:center;padding:28px;font-weight:800;">⏳ Đang mở Học Viện Ngữ Pháp Video của Thầy Tiến...</div>', '#1e3a8a', '#fff', '');
    return;
  }
  var list = GrAcadState.lessons || [], cur = list.find(function (x) { return x.id === GrAcadState.selId; }) || list[0] || { id: 'GR01', title: 'Chuyên đề Ngữ Pháp', formula: '', trap: '', youtubeId: '' };
  var sideHtml = list.map(function (it) {
    var act = it.id === cur.id, wd = (GrAcadState.watched[it.id] || {}).done, ms = GrAcadState.mastery[it.id];
    var debtCnt = (GrAcadState.debts || []).filter(function (d) { return d.topicId === it.id; }).length;
    return '<button type="button" class="btn btn-sm ' + (act ? 'btn-blue' : '') + '" style="width:100%;text-align:left;justify-content:space-between;margin-bottom:5px;' + (act ? '' : 'background:#fff;color:#0f172a;') + '" data-act="grPickTopic" data-id="' + escapeHtml(it.id) + '">' +
      '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escapeHtml(it.title) + '</span>' +
      '<span style="font-size:11px;flex-shrink:0;">' + (debtCnt ? ('🔴×' + debtCnt) : (wd ? '✓' : (ms !== undefined ? (ms + '%') : ''))) + '</span></button>';
  }).join('');

  var ytHtml = '';
  if (!cur.youtubeId) {
    ytHtml = '<div style="background:#0f172a;color:#e2e8f0;border-radius:10px;padding:28px 14px;text-align:center;font-size:13.5px;">🎬 Chuyên đề này đang chờ Thầy Tiến gắn link YouTube trong Admin Tab 7.6.<br>Bạn vẫn có thể học Công thức chốt bên phải &amp; bấm làm Test Ngữ Pháp bên dưới!</div>';
  } else if (GrAcadState.videoEnded) {
    ytHtml = '<div style="background:linear-gradient(135deg,#1e3a8a,#0f172a);color:#fff;border-radius:10px;padding:28px 14px;text-align:center;"><div style="font-size:17px;font-weight:900;color:#facc15;margin-bottom:6px;">🎉 HOÀN THÀNH BÀI GIẢNG VIDEO!</div><div style="font-size:13px;margin-bottom:10px;">Hệ thống đã ẩn lưới gợi ý YouTube để bạn tập trung 100% làm Test Ngữ Pháp bên dưới.</div><button type="button" class="btn btn-sm btn-yellow" data-act="grPlayVideo">↻ Xem lại bài giảng</button></div>';
  } else if (!GrAcadState.videoPlaying) {
    ytHtml = '<div class="s16-yt-facade" data-act="grPlayVideo" style="background-image:url(https://i.ytimg.com/vi/' + escapeHtml(cur.youtubeId) + '/hqdefault.jpg);">' +
      '<div class="s16-yt-play">▶ XEM BÀI GIẢNG THẦY TIẾN (0 QUẢNG CÁO RÁC)</div></div>';
  } else {
    ytHtml = '<div class="s16-yt-wrap"><div class="s16-yt-top-shield" title="Giữ tập trung trong Học Viện S16"></div>' +
      '<iframe src="https://www.youtube-nocookie.com/embed/' + escapeHtml(cur.youtubeId) + '?rel=0&modestbranding=1&iv_load_policy=3&playsinline=1&autoplay=1" allow="autoplay; encrypted-media" allowfullscreen></iframe>' +
      '<button type="button" class="btn btn-sm btn-green" style="position:absolute;bottom:8px;right:8px;z-index:12;font-size:11.5px;" data-act="grFinishVideo">✓ Xong Video → Chuyển Làm Test</button></div>';
  }

  var formulaCard = '<div class="neo-card" style="background:#fefce8;border:2px solid #d97706;margin:0;height:100%;">' +
    '<div style="font-weight:900;font-size:13.5px;color:#9a3412;margin-bottom:6px;">📌 TÓM TẮT CÔNG THỨC CHỐT</div>' +
    '<div style="font-size:13.5px;line-height:1.5;color:#0f172a;margin-bottom:8px;">' + escapeHtml(cur.formula || 'Xem chi tiết trong bài giảng của Thầy Tiến.') + '</div>' +
    '<div style="background:#fef2f2;border:1px solid #fca5a5;border-radius:8px;padding:7px 9px;font-size:12.5px;color:#991b1b;">⚠️ <b>Bẫy hay sai TS10:</b> ' + escapeHtml(cur.trap || 'Đọc kỹ chủ ngữ & thì của động từ.') + '</div></div>';

  var resBanner = GrAcadState.lastRes ? ('<div class="neo-card" style="background:#eff6ff;border-color:#2563eb;font-size:13.5px;font-weight:800;color:#1e3a8a;">' + escapeHtml(GrAcadState.lastRes.message || '') + '</div>') : '';
  var body = '<div class="s16-gr-grid">' +
    '<div class="s16-gr-side"><div style="font-size:12px;font-weight:900;color:#1e3a8a;margin-bottom:5px;">📚 CHUYÊN ĐỀ NGỮ PHÁP (' + list.length + ')</div><div class="s16-gr-list">' + sideHtml + '</div></div>' +
    '<div class="s16-gr-main"><div class="grid-2" style="gap:10px;margin-bottom:10px;"><div>' + ytHtml + '</div><div>' + formulaCard + '</div></div>' +
      resBanner + renderGrammarTestAreaHtml_(cur) + renderGrammarPenaltySubmitCardHtml_() + '</div></div>';
  AppUI.openModal('🎬 PHÒNG 2 — HỌC VIỆN NGỮ PHÁP VIDEO & TEST', body, '#1e3a8a', '#fef08a', '<button type="button" class="btn btn-sm btn-yellow" data-act="grClose">ĐÓNG HỌC VIỆN</button>');
}

async function handleGrammarAcademyClick(act, el) {
  if (act === 'openGrammarAcademy') { await openGrammarAcademyModal(el.getAttribute('data-id') || ''); return true; }
  if (act === 'grClose') { stopGrWatchTimer_(); GrAcadState.open = false; AppUI.closeModal(); return true; }
  if (act === 'grPickTopic') { stopGrWatchTimer_(); GrAcadState.selId = el.getAttribute('data-id') || 'GR01'; GrAcadState.videoPlaying = false; GrAcadState.videoEnded = false; GrAcadState.test = null; GrAcadState.lastRes = null; renderGrammarAcademyModal_(); return true; }
  if (act === 'grPlayVideo') {
    GrAcadState.videoPlaying = true; GrAcadState.videoEnded = false; GrAcadState.watchSec = 0;
    stopGrWatchTimer_();
    GrAcadState._watchTmr = setInterval(function () { if (document.visibilityState === 'visible' && GrAcadState.videoPlaying) GrAcadState.watchSec += 5; }, 5000);
    renderGrammarAcademyModal_(); return true;
  }
  if (act === 'grFinishVideo') {
    stopGrWatchTimer_(); GrAcadState.videoPlaying = false; GrAcadState.videoEnded = true;
    try {
      var rW = await ApiClient.post({ mode: 'grammarAction', cmd: 'recordVideoWatch', studentId: AppState.studentId, topicId: GrAcadState.selId, watchedSec: Math.max(180, GrAcadState.watchSec), durationSec: 200 });
      if (rW && rW.status === 'ok') { if (rW.watched) GrAcadState.watched = rW.watched; AppUI.toast(rW.message || 'Đã ghi nhận xem video!'); }
    } catch (e) {}
    renderGrammarAcademyModal_(); return true;
  }
  if (act === 'grStartTest') {
    var tid = el.getAttribute('data-id') || GrAcadState.selId;
    AppUI.toast('📝 Đang nạp câu hỏi Test Ngữ Pháp...');
    try {
      var rT = await ApiClient.get('grammarAction', { cmd: 'getGrammarTest', studentId: AppState.studentId, topicId: tid }, 15000);
      if (rT && rT.status === 'ok' && (rT.questions || []).length) {
        GrAcadState.test = { topicId: tid, qs: rT.questions, idx: 0, picks: {}, cutMap: {}, scrollMap: {}, scissorUsed: 0, scrollUsed: 0, useSeal: false };
        GrAcadState.lastRes = null; renderGrammarAcademyModal_();
      } else AppUI.toast((rT && rT.message) || 'Chưa có câu hỏi Test!');
    } catch (e) { AppUI.toast('Lỗi nạp Test: ' + e.message); }
    return true;
  }
  if (act === 'grPickOpt' && GrAcadState.test) { GrAcadState.test.picks[GrAcadState.test.idx] = el.getAttribute('data-opt') || ''; renderGrammarAcademyModal_(); return true; }
  if (act === 'grToggleSeal' && GrAcadState.test) { GrAcadState.test.useSeal = !GrAcadState.test.useSeal; renderGrammarAcademyModal_(); return true; }
  if (act === 'grNavQ' && GrAcadState.test) { var d = parseInt(el.getAttribute('data-dir'), 10) || 0; GrAcadState.test.idx = Math.max(0, Math.min(GrAcadState.test.qs.length - 1, GrAcadState.test.idx + d)); renderGrammarAcademyModal_(); return true; }
  if (act === 'grUseScissor' && GrAcadState.test) {
    var t1 = GrAcadState.test, q1 = t1.qs[t1.idx], wrongLs = ['A', 'B', 'C', 'D'].filter(function (x) { return x !== q1.ans; }).slice(0, 2);
    t1.cutMap[q1.id] = wrongLs; t1.scissorUsed = (t1.scissorUsed || 0) + 1; AppUI.toast('✂️ [THỦY] Đã cắt 2 đáp án nhiễu!'); renderGrammarAcademyModal_(); return true;
  }
  if (act === 'grUseScroll' && GrAcadState.test) {
    var t2 = GrAcadState.test, q2 = t2.qs[t2.idx];
    t2.scrollMap[q2.id] = true; t2.scrollUsed = (t2.scrollUsed || 0) + 1; AppUI.toast('📜 [MỘC] Đã mở Bí Kíp Công Thức!'); renderGrammarAcademyModal_(); return true;
  }
  if (act === 'grSubmitTest' && GrAcadState.test) {
    var ts = GrAcadState.test, answers = ts.qs.map(function (q, i) { return { id: q.id, pick: ts.picks[i] || '' }; });
    try {
      var rS = await ApiClient.post({ mode: 'grammarAction', cmd: 'submitGrammarTest', studentId: AppState.studentId, topicId: ts.topicId, answers: answers, scissorUsed: ts.scissorUsed || 0, scrollUsed: ts.scrollUsed || 0, scissorQIds: Object.keys(ts.cutMap || {}), useSeal: !!ts.useSeal }, 20000);
      if (rS && rS.status === 'ok') {
        syncGoldAndInvFromRes(rS); GrAcadState.test = null; GrAcadState.lastRes = rS;
        GrAcadState.debts = rS.allDebts || []; if (rS.sessionCode) GrAcadState.sessionCode = rS.sessionCode;
        if (rS.deficit) AppState.deficitSummary = rS.deficit;
        AppUI.toast(rS.message); renderGrammarAcademyModal_(); renderCurrentScreen();
      } else AppUI.toast((rS && rS.message) || 'Lỗi nộp bài!');
    } catch (e) { AppUI.toast('Lỗi nộp Test: ' + e.message); }
    return true;
  }
  if (act === 'grRemImg') { GrAcadState.images.splice(parseInt(el.getAttribute('data-idx'), 10) || 0, 1); renderGrammarAcademyModal_(); return true; }
  if (act === 'grSubmitPen') {
    if (!GrAcadState.images.length || GrAcadState.submitting) return true;
    GrAcadState.submitting = true; renderGrammarAcademyModal_();
    try {
      var rP = await ApiClient.post({ mode: 'grammarAction', cmd: 'submitGrammarPenaltyImages', studentId: AppState.studentId, images: GrAcadState.images.map(function (x) { return { mimeType: x.mimeType, data: x.data }; }) }, 45000);
      if (rP && rP.status === 'ok') {
        syncGoldAndInvFromRes(rP); GrAcadState.debts = rP.remainingDebts || []; GrAcadState.images = [];
        if (rP.nextSessionCode) GrAcadState.sessionCode = rP.nextSessionCode;
        if (rP.deficit) AppState.deficitSummary = rP.deficit;
        GrAcadState.lastRes = rP; AppUI.toast(rP.message, 6000); renderCurrentScreen();
      } else AppUI.toast((rP && rP.message) || 'AI chưa chấm được!');
    } catch (e) { AppUI.toast('Lỗi nộp ảnh: ' + e.message); }
    finally { GrAcadState.submitting = false; renderGrammarAcademyModal_(); }
    return true;
  }
  return false;
}

document.addEventListener('change', function (ev) {
  if (!ev.target || ev.target.id !== 's16GrPenFile' || !ev.target.files || !ev.target.files.length) return;
  Array.prototype.slice.call(ev.target.files).slice(0, 3 - GrAcadState.images.length).forEach(function (f) {
    checkImageBlurAndCompressFE_(f, function (res) {
      if (!res.ok) { AppUI.toast('⚠️ ' + res.warn, 5000); return; }
      GrAcadState.images.push(res); renderGrammarAcademyModal_();
    });
  });
  ev.target.value = '';
});
