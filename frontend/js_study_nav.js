// =========================================================================
// FILE: js_study_nav.js | S16 v1.02 (DOT 2: WAYFINDING + QUESTION NAVIGATOR + AUTO-SAVE DRAFT + PC SHORTCUTS)
// =========================================================================

var Ts10DraftMgr = (function () {
  function key() {
    var g = String(AppState.grade || 'SANDBOX').toUpperCase();
    var sid = String(AppState.studentId || '').toUpperCase();
    return sid ? ('s16_ts10_draft_' + g + '_' + sid) : '';
  }
  function save(s) {
    var k = key();
    if (!k || !s || !Array.isArray(s.items) || !s.items.length || s.serverRes) return;
    try {
      var payload = {
        ts: Date.now(), topic: s.topic, topicName: s.topicName, level: s.level,
        items: s.items, idx: s.idx || 0, answers: s.answers || {}, flags: s.flags || {},
        correctHashes: s.correctHashes || [], wrongItems: s.wrongItems || [],
        startMs: s.startMs || Date.now()
      };
      var raw = JSON.stringify(payload);
      if (raw.length < 180000) S16Local.setItem(k, raw);
    } catch (e) {}
  }
  function load() {
    var k = key();
    if (!k) return null;
    try {
      var raw = S16Local.getItem(k);
      if (!raw) return null;
      var d = JSON.parse(raw);
      if (!d || !Array.isArray(d.items) || !d.items.length || (Date.now() - (d.ts || 0)) > 72 * 3600000) {
        S16Local.removeItem(k);
        return null;
      }
      return d;
    } catch (e) { return null; }
  }
  function clear() {
    var k = key();
    if (k) { try { S16Local.removeItem(k); } catch (e) {} }
  }
  return { save: save, load: load, clear: clear };
})();

function renderStudyBreadcrumbHtml_(crumbs, extraCls) {
  if (!Array.isArray(crumbs) || !crumbs.length) return '';
  return '<nav class="s16-crumb-bar' + (extraCls ? (' ' + extraCls) : '') + '" aria-label="Vị trí hiện tại">' + crumbs.map(function (c, i) {
    var sep = i > 0 ? '<span class="s16-crumb-sep">›</span>' : '';
    if (c.act) {
      return sep + '<button type="button" class="s16-crumb-link" data-act="studyCrumbNav" data-to="' + escapeHtml(c.act) + '">' + escapeHtml(c.lbl) + '</button>';
    }
    return sep + '<span class="s16-crumb-cur">' + escapeHtml(c.lbl) + '</span>';
  }).join('') + '</nav>';
}

function syncTs10ActiveQuestion_(s) {
  if (!s) return;
  s.answers = s.answers || {};
  s.flags = s.flags || {};
  var rec = s.answers[s.idx];
  if (rec && rec.checked) {
    s.checked = true; s.picked = rec.picked || ''; s.userText = rec.userText || ''; s.isRight = !!rec.isRight;
  } else {
    s.checked = false; s.picked = ''; s.userText = ''; s.isRight = false;
  }
}

function jumpTs10Question_(targetIdx) {
  var s = Ts10State.session;
  if (!s || !Array.isArray(s.items) || !s.items.length) return;
  var nIdx = Math.max(0, Math.min(s.items.length - 1, parseInt(targetIdx, 10) || 0));
  s.idx = nIdx;
  syncTs10ActiveQuestion_(s);
  Ts10State.mobTab = 'q';
  Ts10DraftMgr.save(s);
  renderCurrentScreen();
}

function countTs10Answered_(s) {
  if (!s || !s.answers) return 0;
  return Object.keys(s.answers).filter(function (k) { return s.answers[k] && s.answers[k].checked; }).length;
}
function countTs10Flags_(s) {
  if (!s || !s.flags) return 0;
  return Object.keys(s.flags).filter(function (k) { return !!s.flags[k]; }).length;
}

function renderTs10DraftBannerHtml_() {
  var d = Ts10DraftMgr.load();
  if (!d) return '';
  var doneN = Object.keys(d.answers || {}).filter(function (k) { return d.answers[k] && d.answers[k].checked; }).length;
  var flagN = Object.keys(d.flags || {}).filter(function (k) { return !!d.flags[k]; }).length;
  return '<div class="neo-card s16-draft-banner">' +
    '<div style="flex:1;min-width:200px;"><div style="font-size:14px;font-weight:900;color:#9a3412;">📌 BÀI ÔN TS10 ĐANG LÀM DỞ — CĐ' + escapeHtml(d.topic) + ': ' + escapeHtml(d.topicName) + ' (Lv' + d.level + ')</div>' +
    '<div style="font-size:12.5px;font-weight:800;color:#78350f;margin-top:2px;">Đang ở Câu ' + ((d.idx || 0) + 1) + '/' + d.items.length + ' · Đã trả lời: <b>' + doneN + '/' + d.items.length + '</b>' + (flagN ? (' · ⚑ Đánh dấu: <b>' + flagN + '</b>') : '') + '</div></div>' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
      '<button class="btn btn-sm btn-green" data-act="ts10ResumeDraft">▶ LÀM TIẾP NGAY</button>' +
      '<button class="btn btn-sm" style="background:#fff;" data-act="ts10DiscardDraft">✕ BỎ QUA</button>' +
    '</div></div>';
}

function buildTs10DotsHtml_(s, forSheet) {
  var ans = s.answers || {}, flg = s.flags || {};
  return (s.items || []).map(function (_, i) {
    var r = ans[i], isCur = i === s.idx, isFlg = !!flg[i];
    var cls = 'qmap-dot' + (r && r.checked ? (r.isRight ? ' ok' : ' bad') : ' todo') + (isFlg ? ' flag' : '') + (isCur ? ' cur' : '');
    return '<button type="button" class="' + cls + '" data-act="ts10JumpQ" data-idx="' + i + '" data-sheet="' + (forSheet ? '1' : '0') + '">' + (i + 1) + (isFlg ? '<span class="qmap-flg-ico">⚑</span>' : '') + '</button>';
  }).join('');
}

function renderTs10NavMobileBarHtml_(s) {
  var tot = s.items.length, doneN = countTs10Answered_(s), flagN = countTs10Flags_(s);
  var pct = Math.round((doneN * 100) / Math.max(1, tot));
  var curFlg = !!(s.flags && s.flags[s.idx]);
  return '<div class="ts10-nav-mob-bar">' +
    '<button type="button" class="btn btn-sm ts10-mob-back-btn ts10-back-btn" data-act="ts10BackHub" title="Quay lại danh sách TS10">← Quay lại</button>' +
    '<button type="button" class="ts10-nav-prog-btn" data-act="ts10OpenNavSheet">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:5px;font-size:12px;font-weight:900;">' +
        '<span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">CĐ' + escapeHtml(s.topic) + '·L' + s.level + ' · Câu ' + (s.idx + 1) + '/' + tot + ' · Đúng ' + (s.correctHashes || []).length + (flagN ? (' · ⚑' + flagN) : '') + '</span>' +
        '<span style="color:var(--ds-accent-blue);flex-shrink:0;">Bản đồ ▼</span></div>' +
      '<div class="ts10-mini-track"><div class="ts10-mini-fill" style="width:' + pct + '%;"></div></div>' +
    '</button>' +
    '<button type="button" class="btn btn-sm ts10-mob-flag-btn ' + (curFlg ? 'btn-yellow' : '') + '" style="' + (curFlg ? '' : 'background:#fff;') + '" data-act="ts10FlagQ" title="Đánh dấu câu phân vân">' + (curFlg ? '⚑' : '⚐') + '</button>' +
  '</div>';
}

function renderTs10NavHorizBarHtml_(s) {
  var tot = s.items.length, doneN = countTs10Answered_(s), curFlg = !!(s.flags && s.flags[s.idx]);
  var mainCtaShown = !!(s.checked && s.idx + 1 >= tot);
  var subBtn = mainCtaShown ? '' : (doneN >= tot
    ? ('<button type="button" class="btn btn-sm btn-green" data-act="ts10SubmitNow">' + (s.serverRes ? '📊 Bảng điểm' : '🏁 Nộp bài &amp; nhận thưởng') + '</button>')
    : (doneN > 0 ? ('<button type="button" class="btn btn-sm ts10-early-sub" data-act="ts10SubmitNow">Nộp sớm (' + doneN + '/' + tot + ')</button>') : ''));
  return '<div class="ts10-nav-horiz">' +
    '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;flex:1;"><b style="font-size:13px;color:var(--ds-ink);white-space:nowrap;">🗺️ Bản đồ (' + doneN + '/' + tot + '):</b><div class="ts10-qmap-horiz">' + buildTs10DotsHtml_(s, false) + '</div></div>' +
    '<div style="display:flex;gap:6px;flex-shrink:0;">' +
      '<button type="button" class="btn btn-sm ' + (curFlg ? 'btn-yellow' : '') + '" style="' + (curFlg ? '' : 'background:#fff;') + '" data-act="ts10FlagQ">' + (curFlg ? '⚑ Bỏ cờ' : '⚐ Gắn cờ') + '</button>' + subBtn +
    '</div></div>';
}

function renderTs10NavSidebarHtml_(s) {
  var tot = s.items.length, doneN = countTs10Answered_(s), flagN = countTs10Flags_(s);
  var curFlg = !!(s.flags && s.flags[s.idx]), mainCtaShown = !!(s.checked && s.idx + 1 >= tot);
  var subBtn = mainCtaShown ? '' : (doneN >= tot
    ? ('<button type="button" class="btn btn-sm btn-green" style="width:100%;margin-top:6px;" data-act="ts10SubmitNow">' + (s.serverRes ? '📊 QUAY LẠI BẢNG ĐIỂM' : '🏁 NỘP BÀI &amp; NHẬN THƯỞNG') + '</button>')
    : (doneN > 0 ? ('<button type="button" class="btn btn-sm ts10-early-sub" style="width:100%;margin-top:6px;" data-act="ts10SubmitNow">Nộp sớm (' + doneN + '/' + tot + ')</button>') : ''));
  return '<aside class="neo-card ts10-nav-sidebar">' +
    '<div style="font-size:13.5px;font-weight:900;color:var(--ds-ink);margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;"><span>🗺️ BẢN ĐỒ CÂU HỎI</span><span style="font-size:12px;color:var(--ds-accent-blue);">' + doneN + '/' + tot + '</span></div>' +
    '<div class="ts10-qmap-grid">' + buildTs10DotsHtml_(s, false) + '</div>' +
    '<div class="qmap-legend"><span><i class="lg-dot ok"></i>Đúng</span><span><i class="lg-dot bad"></i>Sai</span><span><i class="lg-dot flag"></i>Cờ (' + flagN + ')</span><span><i class="lg-dot todo"></i>Chưa</span></div>' +
    '<button type="button" class="btn btn-sm ' + (curFlg ? 'btn-yellow' : '') + '" style="width:100%;margin-top:8px;' + (curFlg ? '' : 'background:#fff;') + '" data-act="ts10FlagQ">' + (curFlg ? '⚑ BỎ GẮN CỜ CÂU ' + (s.idx + 1) : '⚐ GẮN CỜ PHÂN VÂN') + '</button>' + subBtn +
    '<div class="qmap-keys-tip">⌨️ Phím tắt PC: <b>←/→</b> Chuyển câu · <b>1–4</b> Chọn A–D · <b>F</b> Cờ · <b>Enter</b> Tiếp</div>' +
  '</aside>';
}

function openTs10NavSheet_() {
  var s = Ts10State.session; if (!s) return;
  var doneN = countTs10Answered_(s), flagN = countTs10Flags_(s);
  var body = '<div class="qmap-legend" style="margin-bottom:10px;"><span><i class="lg-dot ok"></i>Đúng (' + (s.correctHashes || []).length + ')</span><span><i class="lg-dot bad"></i>Sai (' + (s.wrongItems || []).length + ')</span><span><i class="lg-dot flag"></i>Gắn cờ (' + flagN + ')</span><span><i class="lg-dot todo"></i>Chưa (' + Math.max(0, s.items.length - doneN) + ')</span></div>' +
    '<div class="ts10-qmap-grid sheet-grid">' + buildTs10DotsHtml_(s, true) + '</div>';
  var foot = doneN > 0 ? ('<button class="btn btn-sm btn-green" style="width:100%;" data-act="ts10SubmitNow">🏁 NỘP BÀI &amp; NHẬN THƯỞNG (' + doneN + '/' + s.items.length + ')</button>') : '';
  if (typeof AppUI.openSheet === 'function') AppUI.openSheet('🗺️ BẢN ĐỒ CÂU HỎI TS10', body, '#1e3a8a', '#fff', foot, '', { group: 'TS10_NAV' });
  else AppUI.openModal('🗺️ BẢN ĐỒ CÂU HỎI TS10', body, '#1e3a8a', '#fff', foot);
}

async function confirmLeaveTs10Session_(dest) {
  var s = Ts10State.session;
  var hasProg = !!(s && !s.serverRes && (countTs10Answered_(s) > 0 || countTs10Flags_(s) > 0));
  var isBot = typeof navigator !== 'undefined' && !!navigator.webdriver;
  if (hasProg && !isBot) {
    Ts10DraftMgr.save(s);
    var doneC = countTs10Answered_(s), allDone = doneC >= s.items.length;
    if (allDone) {
      var claimNow = await AppUI.confirm(
        '🎁 NHẬN VÀNG TRƯỚC KHI RỜI?',
        'Bạn đã hoàn thành ' + doneC + '/' + s.items.length + ' câu! Bấm Nộp & Nhận Vàng ngay để lưu điểm vào hồ sơ nhé.',
        '🏁 NỘP & NHẬN VÀNG',
        'Để sau (Giữ bài)'
      );
      if (claimNow && typeof finishTs10Session_ === 'function') { await finishTs10Session_(); return; }
    } else {
      var leave = await AppUI.confirm(
        '💾 LƯU BÀI & QUAY LẠI?',
        'Bạn đã làm ' + doneC + '/' + s.items.length + ' câu. Bài đã được tự giữ nguyên — quay lại bất cứ lúc nào để làm tiếp!',
        '← Lưu & Quay lại',
        'Làm tiếp'
      );
      if (!leave) return;
    }
  } else if (hasProg) {
    Ts10DraftMgr.save(s);
  }
  Ts10State.view = 'hub';
  Ts10State.session = null;
  if (dest === 'dash') { goScreen('dashboard'); }
  else { renderCurrentScreen(); }
}

// Flashcard Smart Navigator (PC compact bar + Mobile Bottom Sheet)
function renderFcNavStripHtml_(ex) {
  if (!ex || !Array.isArray(ex.qs) || !ex.qs.length) return '';
  ex.flags = ex.flags || {};
  var tot = ex.qs.length, flp = Object.keys(ex.flipped || {}).length;
  var flgCnt = Object.keys(ex.flags).filter(function (k) { return !!ex.flags[k]; }).length;
  var curFlg = !!ex.flags[ex.idx], pct = Math.round((flp * 100) / Math.max(1, tot));
  return '<div class="fc-nav-strip">' +
    '<button type="button" class="ts10-nav-prog-btn" data-act="fcOpenNavSheet">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:12.5px;font-weight:900;">' +
        '<span>🃏 Đã lật ' + flp + '/' + tot + ' thẻ' + (flgCnt ? (' · ⚑ ' + flgCnt) : '') + '</span>' +
        '<span style="color:var(--ds-accent-blue);">Chọn thẻ ▼</span></div>' +
      '<div class="ts10-mini-track"><div class="ts10-mini-fill" style="width:' + pct + '%;"></div></div>' +
    '</button>' +
    '<button type="button" class="btn btn-sm ' + (curFlg ? 'btn-yellow' : '') + '" style="flex-shrink:0;' + (curFlg ? '' : 'background:#fff;') + '" data-act="fcFlagQ">' + (curFlg ? '⚑ THẺ KHÓ' : '⚐ ĐÁNH DẤU') + '</button>' +
  '</div>';
}

function openFcNavSheet_() {
  var ex = AppState.exam; if (!ex || ex.mode !== 'flashcard') return;
  ex.flags = ex.flags || {};
  var dots = ex.qs.map(function (_, i) {
    var done = !!(ex.flipped && ex.flipped[i]), flg = !!ex.flags[i], cur = i === ex.idx;
    var cls = 'qmap-dot' + (done ? ' ok' : ' todo') + (flg ? ' flag' : '') + (cur ? ' cur' : '');
    return '<button type="button" class="' + cls + '" data-act="fcJumpQ" data-idx="' + i + '">' + (i + 1) + (flg ? '<span class="qmap-flg-ico">⚑</span>' : '') + '</button>';
  }).join('');
  var body = '<div class="qmap-legend" style="margin-bottom:10px;"><span><i class="lg-dot ok"></i>Đã lật</span><span><i class="lg-dot flag"></i>Thẻ khó</span><span><i class="lg-dot todo"></i>Chưa lật</span></div>' +
    '<div class="ts10-qmap-grid sheet-grid">' + dots + '</div>';
  if (typeof AppUI.openSheet === 'function') AppUI.openSheet('🃏 BẢN ĐỒ THẺ FLASHCARD (' + ex.qs.length + ' THẺ)', body, '#1e3a8a', '#fff', '', '', { group: 'FC_NAV' });
  else AppUI.openModal('🃏 BẢN ĐỒ THẺ FLASHCARD', body, '#1e3a8a', '#fff', '');
}

async function handleStudyNavClick(act, el) {
  if (act === 'studyCrumbNav') {
    var to = el.getAttribute('data-to') || '';
    if (to === 'ts10GoDashSafe') { await confirmLeaveTs10Session_('dash'); return true; }
    if (to === 'ts10BackHub') { await confirmLeaveTs10Session_('hub'); return true; }
    if (to === 'exitFc') { if (typeof finishFlashcard === 'function') finishFlashcard('Rút quân'); return true; }
    if (to === 'goDash') { goScreen('dashboard'); return true; }
    return true;
  }
  if (act === 'ts10JumpQ') {
    if (el.getAttribute('data-sheet') === '1') AppUI.closeModal();
    jumpTs10Question_(el.getAttribute('data-idx')); return true;
  }
  if (act === 'ts10FlagQ') {
    var sF = Ts10State.session; if (!sF) return true;
    sF.flags = sF.flags || {}; sF.flags[sF.idx] = !sF.flags[sF.idx];
    Ts10DraftMgr.save(sF); renderCurrentScreen(); return true;
  }
  if (act === 'ts10OpenNavSheet') { openTs10NavSheet_(); return true; }
  if (act === 'ts10SubmitNow') {
    AppUI.closeModal();
    var sSub = Ts10State.session; if (!sSub) return true;
    var unAns = sSub.items.length - countTs10Answered_(sSub);
    if (unAns > 0 && !(typeof navigator !== 'undefined' && navigator.webdriver)) {
      var okSub = await AppUI.confirm('🏁 NỘP CỤM TS10?', 'Vẫn còn ' + unAns + ' câu chưa trả lời. Bạn muốn nộp bài ngay hay quay lại làm nốt?', 'NỘP NGAY', 'LÀM TIẾP');
      if (!okSub) return true;
    }
    if (typeof finishTs10Batch_ === 'function') await finishTs10Batch_();
    return true;
  }
  if (act === 'ts10ResumeDraft') {
    var dR = Ts10DraftMgr.load();
    if (!dR) { AppUI.toast('Không tìm thấy bài nháp!'); renderCurrentScreen(); return true; }
    Ts10State.session = Object.assign({ serverRes: null }, dR);
    syncTs10ActiveQuestion_(Ts10State.session);
    Ts10State.view = 'play'; Ts10State.mobTab = 'q'; renderCurrentScreen();
    AppUI.toast('📌 Đã khôi phục bài đang làm dở ở Câu ' + (Ts10State.session.idx + 1) + '!');
    return true;
  }
  if (act === 'ts10DiscardDraft') {
    Ts10DraftMgr.clear(); AppUI.toast('Đã hủy bài nháp TS10.'); renderCurrentScreen(); return true;
  }
  if (act === 'ts10GoDashSafe') { await confirmLeaveTs10Session_('dash'); return true; }
  if (act === 'fcOpenNavSheet') { openFcNavSheet_(); return true; }
  if (act === 'fcJumpQ') {
    var exJ = AppState.exam; if (!exJ) return true;
    AppUI.closeModal();
    exJ.idx = Math.max(0, Math.min(exJ.qs.length - 1, parseInt(el.getAttribute('data-idx'), 10) || 0));
    renderCurrentScreen(); return true;
  }
  if (act === 'fcFlagQ') {
    var exF = AppState.exam; if (!exF) return true;
    exF.flags = exF.flags || {}; exF.flags[exF.idx] = !exF.flags[exF.idx];
    renderCurrentScreen(); return true;
  }
  return false;
}

// PC Keyboard Shortcuts for TS10 & Flashcard (0 interference with text inputs or modals!)
document.addEventListener('keydown', function (ev) {
  var mOv = document.getElementById('s16ModalOv'), dOv = document.getElementById('s16DialogOv');
  if ((mOv && mOv.classList.contains('show')) || (dOv && dOv.classList.contains('show'))) return;
  var tg = ev.target, tag = tg ? String(tg.tagName || '').toUpperCase() : '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    if (ev.key === 'Enter' && tg.id === 's16Ts10Inp') {
      ev.preventDefault();
      var bChk = document.querySelector('[data-act="ts10CheckInp"]');
      if (bChk && !bChk.disabled) bChk.click();
    }
    return;
  }
  if (AppState.screen === 'ts10' && typeof Ts10State !== 'undefined' && Ts10State.view === 'play' && Ts10State.session) {
    var s = Ts10State.session;
    if (ev.key === 'ArrowLeft' && s.idx > 0) { ev.preventDefault(); jumpTs10Question_(s.idx - 1); return; }
    if (ev.key === 'ArrowRight' && s.idx + 1 < s.items.length) { ev.preventDefault(); jumpTs10Question_(s.idx + 1); return; }
    if (ev.key === 'f' || ev.key === 'F') { ev.preventDefault(); var bf = document.querySelector('[data-act="ts10FlagQ"]'); if (bf) bf.click(); return; }
    if (!s.checked && /^[1-4]$/.test(ev.key)) {
      var lts = ['A', 'B', 'C', 'D'], lt = lts[Number(ev.key) - 1];
      var bo = document.querySelector('[data-act="ts10PickOpt"][data-lt="' + lt + '"]');
      if (bo && !bo.disabled) { ev.preventDefault(); bo.click(); }
      return;
    }
    if (ev.key === 'Enter' && s.checked && s.idx + 1 < s.items.length) {
      var bn = document.querySelector('[data-act="ts10Next"]');
      if (bn) { ev.preventDefault(); bn.click(); }
    }
    return;
  }
  if (AppState.screen === 'flashcard' && AppState.exam) {
    if (ev.key === ' ') { ev.preventDefault(); var fc = document.getElementById('s16FcCard'); if (fc) { fc.classList.toggle('flipped'); AppState.exam.flipped[AppState.exam.idx] = true; } return; }
    if (ev.key === 'ArrowLeft' && AppState.exam.idx > 0) { ev.preventDefault(); AppState.exam.idx--; renderCurrentScreen(); return; }
    if (ev.key === 'ArrowRight' && AppState.exam.idx + 1 < AppState.exam.qs.length) { ev.preventDefault(); AppState.exam.idx++; renderCurrentScreen(); return; }
    if (ev.key === 'f' || ev.key === 'F') { ev.preventDefault(); var bff = document.querySelector('[data-act="fcFlagQ"]'); if (bff) bff.click(); }
  }
});
