// =========================================================================
// FILE: js_v4_reboot_gd1.js | S16 v3.57 (GD1: BOARD ADMIN + WORLD B SWITCH + AFK JAR + 2-TAB LOGIN)
// =========================================================================

var V4RebootUIState = { loginRole: 'student', busy: false };

function renderV4LoginRoleSwitchHtml_() {
  var isPh = V4RebootUIState.loginRole === 'parent';
  return '<div style="display:flex;gap:6px;margin-bottom:10px;background:#f1f5f9;padding:4px;border-radius:10px;border:1.5px solid #cbd5e1;">' +
    '<button type="button" class="btn btn-sm ' + (!isPh ? 'btn-blue' : '') + '" style="flex:1;' + (isPh ? 'background:#fff;color:#0f172a;' : '') + '" data-act="v4PickLoginRole" data-role="student">🎓 HỌC SINH (Vào Học · T11)</button>' +
    '<button type="button" class="btn btn-sm ' + (isPh ? 'btn-blue' : '') + '" style="flex:1;' + (!isPh ? 'background:#fff;color:#0f172a;' : '') + '" data-act="v4PickLoginRole" data-role="parent">👨‍👩‍👧 PHỤ HUYNH (Chỉ Đọc)</button>' +
  '</div>' +
  (isPh ? '<div style="font-size:12px;color:#1e3a8a;background:#eff6ff;border:1px solid #93c5fd;border-radius:8px;padding:6px 10px;margin-bottom:8px;font-weight:700;">Phụ huynh chỉ cần chọn Khối &amp; nhập Mã Học Sinh của con để xem hồ sơ học tập của con.</div>' : '');
}

function renderV4WorldBAwareStripHtml_() {
  var wp = (AppState && AppState.worldBPolicy) || { mode: 'FULL_OPEN', label: 'Mở Full (Tham quan)', studentTip: '✨ Đang mở tham quan Thế Giới B · Sắp tới chỉ mở khi thi L1 trung thực & giới hạn thời gian mỗi ngày.' };
  var bg = wp.mode === 'EXAM_OFF' ? '#fef2f2;border-color:#dc2626;color:#991b1b;' : '#fffbeb;border-color:#f59e0b;color:#92400e;';
  return '<div style="margin:6px 0 8px 0;padding:6px 10px;border-radius:8px;border:1.5px solid;font-size:12.5px;font-weight:700;' + bg + '">' + escapeHtml(wp.studentTip || wp.label) + '</div>';
}

function renderV4AdminBoardHtml_() {
  var bd = (AdminState && AdminState.cockpit && AdminState.cockpit.v4Board) || null;
  if (!bd) return '';
  var curM = (bd.worldBPolicy && bd.worldBPolicy.mode) || 'FULL_OPEN';
  var mBtns = (bd.worldBModes || []).map(function (m) {
    var act = m.mode === curM;
    return '<button type="button" class="btn btn-sm ' + (act ? 'btn-yellow' : '') + '" style="padding:4px 8px;font-size:12px;' + (act ? 'border-color:#111;' : 'background:#fff;') + '" data-act="v4SetWorldB" data-val="' + escapeHtml(m.mode) + '">' + escapeHtml(m.label) + '</button>';
  }).join('');
  var pends = Array.isArray(bd.pendingItems) ? bd.pendingItems : [];
  var pRows = pends.map(function (it) {
    var hi = it.priority === 'HIGH';
    return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;background:#fff;border:1px solid ' + (hi ? '#fca5a5' : '#cbd5e1') + ';border-left:4px solid ' + (hi ? '#dc2626' : '#2563eb') + ';border-radius:7px;margin-top:5px;">' +
      '<div style="flex:1;min-width:180px;"><div style="font-size:13px;font-weight:700;color:#0f172a;">' + (hi ? '🔴 ' : '🔵 ') + escapeHtml(it.title) + '</div>' +
      '<div style="font-size:12px;color:#475569;">' + escapeHtml(it.note) + '</div></div>' +
      '<button type="button" class="btn btn-sm btn-green" style="padding:4px 8px;font-size:11.5px;white-space:nowrap;" data-act="v4ResolvePending" data-id="' + escapeHtml(it.id) + '">✅ Đã chốt xong</button></div>';
  }).join('');
  return '<div class="s16-v4-board">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '<div style="font-size:13.5px;font-weight:700;color:#1e3a8a;">🎛️ CÔNG TẮC THẾ GIỚI B: <span class="pill" style="background:#fef08a;color:#9a3412;">' + escapeHtml((bd.worldBPolicy && bd.worldBPolicy.label) || 'Mở Full') + '</span></div>' +
      '<div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;">' + mBtns +
        '<button type="button" class="btn btn-sm btn-green" style="padding:4px 8px;font-size:12px;" data-act="v4AdminOpenNewUi">👁️ Mở Giao Diện Mới Full (T1)</button>' +
        '<button type="button" class="btn btn-sm btn-blue" style="padding:4px 8px;font-size:12px;" data-act="v4RefundL1Grade" title="Thu hồi bùa L1 cũ & hoàn 100% Vàng cho cả Khối">♻️ Hoàn Vàng Bùa L1 Cũ</button>' +
      '</div></div>' +
    (pends.length
      ? '<details open style="margin-top:7px;"><summary style="cursor:pointer;font-size:13px;font-weight:700;color:#991b1b;">📌 BẢNG VIỆC CẦN CHỐT (' + pends.length + ' mục chưa khóa · Xong tự ẩn)</summary>' + pRows + '</details>'
      : '<div style="margin-top:6px;font-size:12.5px;color:#15803d;font-weight:700;">✅ Bảng Việc Cần Chốt đã xử lý sạch 100%!</div>') +
  '<div style="margin-top:7px;padding-top:6px;border-top:1px dashed #cbd5e1;display:flex;gap:6px;flex-wrap:wrap;align-items:center;"><span style="font-size:12.5px;font-weight:700;color:#1e3a8a;">⚖️ Nhập nhanh Điểm Test 3p tại lớp:</span><input id="v4T3Sid" class="inp" style="width:95px;padding:3px 7px;font-size:12px;" placeholder="Mã HS (T1)"><input id="v4T3Score" type="number" step="0.5" min="0" max="10" class="inp" style="width:80px;padding:3px 7px;font-size:12px;" placeholder="Điểm"><button type="button" class="btn btn-sm btn-blue" style="padding:3px 9px;font-size:12px;" data-act="v4SaveTest3p">💾 Lưu điểm 3p</button></div>' +
  '</div>';
}

function renderV4PetAfkBarHtml_(st) {
  var afk = st && st.afkState;
  if (!afk) return '';
  var skillHtml = (afk.skills || []).map(function (sk) {
    return '<span class="pill" style="font-size:11px;padding:2px 7px;background:' + (sk.active ? '#dcfce7;color:#14532d;' : '#f1f5f9;color:#64748b;') + '">' + (sk.active ? '✓ ' : '🔒 ') + escapeHtml(sk.name) + '</span>';
  }).join(' ');
  var jarBtn = afk.sleeping
    ? '<span class="pill" style="background:#fee2e2;color:#991b1b;font-size:12px;">' + escapeHtml(afk.sleepReason) + '</span>'
    : '<button type="button" class="btn btn-sm btn-yellow" data-act="v4ClaimAfkJar">🏺 THU HOẠCH TỤ BẢO (+' + fmtGold(afk.claimableGold) + 'V)</button>';
  var ovBtn = afk.lv5OverflowReady
    ? ' <button type="button" class="btn btn-sm btn-green" data-act="v4ClaimLv5Chest">🎁 ĐỔI 1.000 LINH KHÍ → +1 RƯƠNG (' + afk.lv5WkUsed + '/2)</button>'
    : '';
  return '<div class="neo-card" style="background:linear-gradient(135deg,#fffbeb,#fef3c7);border-color:#d97706;padding:10px 12px;margin-bottom:10px;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '<div><div style="font-size:13.5px;font-weight:900;color:#9a3412;">🏺 HŨ TỤ BẢO THẦN TÀI AFK · ' + fmtGold(afk.effRate) + 'V/giờ <small style="color:#78350f;">(Trần 24h: ' + fmtGold(afk.maxJarGold) + 'V' + (afk.comboBonusPct ? (' · Combo +' + afk.comboBonusPct + '%') : '') + (afk.scholarBonusPct ? ' · Học Bá +25%' : '') + (afk.highExpBonusPct ? ' · No Linh Khí +15%' : '') + ')</small></div>' +
      '<div style="font-size:12px;color:#1e3a8a;font-weight:800;margin-top:3px;">✨ Linh Khí Tu Luyện: <b>' + fmtGold(afk.exp) + '/' + fmtGold(afk.expCap) + '</b> (' + afk.expPct + '%)' + (afk.upgradeDiscPct ? (' → <b>Giảm -' + afk.upgradeDiscPct + '% Vàng Độ Kiếp Thăng Tiên!</b>') : '') + '</div></div>' +
      '<div>' + jarBtn + ovBtn + '</div></div>' +
    '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:7px;">' + skillHtml + '</div></div>';
}

async function handleV4RebootClick(act, el) {
  if (act === 'v4PickLoginRole') {
    V4RebootUIState.loginRole = (el.getAttribute('data-role') === 'parent') ? 'parent' : 'student';
    renderCurrentScreen(); return true;
  }
  if (act === 'v4SetWorldB') {
    var mv = el.getAttribute('data-val') || 'FULL_OPEN';
    var rW = await ApiClient.post({ mode: 'adminAction', cmd: 'setWorldBPolicy', worldBMode: mv });
    if (rW && rW.status === 'ok') { if (AdminState.cockpit && rW.v4Board) AdminState.cockpit.v4Board = rW.v4Board; AppUI.toast(rW.message || 'Đã cập nhật Thế Giới B!'); renderCurrentScreen(); }
    else AppUI.toast((rW && rW.message) || 'Không cập nhật được!');
    return true;
  }
  if (act === 'v4ResolvePending') {
    var pid = el.getAttribute('data-id') || '';
    var rP = await ApiClient.post({ mode: 'adminAction', cmd: 'resolvePendingItem', itemId: pid, done: true });
    if (rP && rP.status === 'ok') { if (AdminState.cockpit && rP.v4Board) AdminState.cockpit.v4Board = rP.v4Board; AppUI.toast(rP.message || 'Đã chốt xong!'); renderCurrentScreen(); }
    else AppUI.toast((rP && rP.message) || 'Lỗi chốt mục!');
    return true;
  }
  if (act === 'v4RefundL1Grade') {
    var okR = (typeof AppUI.confirm === 'function') ? await AppUI.confirm('HOÀN 100% VÀNG BÙA L1 CŨ?', 'Thu hồi toàn bộ 7 bùa L1 cũ (Gương, Ngưng Đọng, Nhân 10, Giữ Chuỗi, Thêm 45s, Ấn Thiên Đỉnh) trong Khối ' + AppState.grade + ' và cộng đủ 100% Vàng gốc vào ví học sinh?') : window.confirm('Thu hồi bùa L1 cũ & hoàn 100% Vàng cho Khối ' + AppState.grade + '?');
    if (!okR) return true;
    var rF = await ApiClient.post({ mode: 'adminAction', cmd: 'refundAllLegacyL1', targetGrade: AppState.grade });
    AppUI.toast((rF && rF.message) || 'Hoàn tất hoàn Vàng!');
    if (typeof loadAdminTabData === 'function') await loadAdminTabData(true);
    return true;
  }
  if (act === 'v4ClaimAfkJar' || act === 'v4ClaimLv5Chest') {
    if (AppState.impersonating && AppState.impReadOnly) { AppUI.toast('Đang khóa CHỈ ĐỌC!'); return true; }
    if (V4RebootUIState.busy) return true;
    V4RebootUIState.busy = true;
    try {
      var cmdP = act === 'v4ClaimAfkJar' ? 'claimAfkJar' : 'claimLv5Chest';
      var rA = await ApiClient.post({ mode: 'petAction', action: cmdP, studentId: AppState.studentId });
      if (rA && rA.status === 'ok') {
        syncGoldAndInvFromRes(rA);
        AppState.pvpState = AppState.pvpState || {};
        if (rA.petState) AppState.pvpState.petState = rA.petState;
        if (typeof spawnGoldCoinRain === 'function') spawnGoldCoinRain(10);
        AppUI.toast(rA.message || 'Thành công!');
        renderCurrentScreen(); if (typeof renderPetSanctuaryModal_ === 'function') renderPetSanctuaryModal_();
      } else AppUI.toast((rA && rA.message) || 'Chưa thu hoạch được!');
    } finally { V4RebootUIState.busy = false; }
    return true;
  }
  return false;
}
