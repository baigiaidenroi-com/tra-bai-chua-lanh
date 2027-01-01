// =========================================================================
// FILE: js_v4_world_b.js | S16 v3.60 (GĐ 4 — ĐÊM HOÀNG CUNG THẾ GIỚI B 4 GÓC + ĐỒNG HỒ GIẢI LAO)
// =========================================================================

var V4WorldBClock = { _tmr: null, secToday: 0, dayKey: '' };

function wbTodayKey_() {
  var d = new Date();
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}

function wbLoadSecToday_() {
  var dk = wbTodayKey_(), storeKey = 's16_wb_sec_' + (AppState.studentId || 'HS') + '_' + dk;
  if (V4WorldBClock.dayKey !== dk) {
    V4WorldBClock.dayKey = dk;
    V4WorldBClock.secToday = parseInt(S16Local.getItem(storeKey) || '0', 10) || 0;
  }
  return V4WorldBClock.secToday;
}

function wbSaveSecToday_() {
  var dk = wbTodayKey_(), storeKey = 's16_wb_sec_' + (AppState.studentId || 'HS') + '_' + dk;
  try { S16Local.setItem(storeKey, String(V4WorldBClock.secToday || 0)); } catch (e) {}
}

function fmtWbClock_(sec) {
  var s = Math.max(0, parseInt(sec, 10) || 0);
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

function isWbTimeExpired_() {
  if (typeof isV4SuperTester_ === 'function' && isV4SuperTester_()) return false;
  var wp = AppState.worldBPolicy || { mode: 'FULL_OPEN', limitMins: 0 };
  if (wp.mode === 'EXAM_OFF') return true;
  if (wp.mode === 'WEEKEND_ONLY') { var dow = new Date().getDay(); if (dow !== 0 && dow !== 6) return true; }
  var lim = parseInt(wp.limitMins, 10) || 0;
  return lim > 0 && wbLoadSecToday_() >= lim * 60;
}

function startWorldBClock_() {
  if (V4WorldBClock._tmr) clearInterval(V4WorldBClock._tmr);
  wbLoadSecToday_();
  V4WorldBClock._tmr = setInterval(function () {
    if (AppState.screen !== 'dashboard' || AppState.worldMode !== 'worldB' || document.visibilityState !== 'visible') return;
    V4WorldBClock.secToday++;
    if (V4WorldBClock.secToday % 5 === 0) wbSaveSecToday_();
    var el = document.getElementById('s16WbClockPill');
    var wp = AppState.worldBPolicy || { mode: 'FULL_OPEN', limitMins: 0, label: 'Mở Full (Tham quan)' };
    var lim = parseInt(wp.limitMins, 10) || 0;
    if (el) {
      el.textContent = lim > 0
        ? ('⏳ Giải lao còn lại: ' + fmtWbClock_(Math.max(0, lim * 60 - V4WorldBClock.secToday)) + ' / ' + lim + ':00')
        : ('⏱️ Giải lao hôm nay: ' + fmtWbClock_(V4WorldBClock.secToday) + ' · ' + (wp.label || 'Mở Full'));
    }
    if (isWbTimeExpired_()) { wbSaveSecToday_(); renderCurrentScreen(); }
  }, 1000);
}

function renderWorldBMidnightStageHtml_(p, pv, isPrev) {
  wbLoadSecToday_();
  var wp = AppState.worldBPolicy || { mode: 'FULL_OPEN', limitMins: 0, label: 'Mở Full (Tham quan)' };
  var lim = parseInt(wp.limitMins, 10) || 0;
  if (isWbTimeExpired_()) {
    return '<div class="wb-curtain-lock">' +
      '<div style="font-size:24px;font-weight:900;color:#facc15;margin-bottom:8px;">🌙 CỔNG TRỜI ĐÓNG CỬA — HỒI TRẦN HỌC BÀI!</div>' +
      '<div style="font-size:14.5px;color:#e2e8f0;margin-bottom:14px;">' + (wp.mode === 'EXAM_OFF' ? 'Thầy Tiến đang bật Chế Độ Mùa Thi để cả lớp tập trung tối đa.' : ('Bạn đã dùng hết thời lượng giải lao quy định (' + (wp.label || '') + ') của hôm nay. Hẹn gặp lại ở Đêm Hoàng Cung ngày mai nhé!')) + '</div>' +
      '<button type="button" class="btn btn-yellow" data-act="v4GoWorldA">📘 QUAY VỀ BÀN HỌC (THẾ GIỚI A)</button></div>';
  }
  startWorldBClock_();
  var bgGate = AppState.liteMode ? '' : 'background-image:url(assets/bg_wb_gate.webp);';
  var clockTxt = lim > 0
    ? ('⏳ Giải lao còn lại: ' + fmtWbClock_(Math.max(0, lim * 60 - V4WorldBClock.secToday)) + ' / ' + lim + ':00')
    : ('⏱️ Giải lao hôm nay: ' + fmtWbClock_(V4WorldBClock.secToday) + ' · ' + (wp.label || 'Mở Full (Tham quan)'));
  var inv = (p && p.inventory) || {}, gold = (p && p.gold) || 0;
  var corners = [
    { bg: 'assets/bg_wb_sanctuary.webp', title: '🏛️ GÓC 1 — THÁNH ĐIỆN 24 LINH VỆ SĨ', sub: 'Linh Khí Tu Luyện (-30% Độ Kiếp) · 🏺 Hũ Tụ Bảo Thần Tài AFK · 7 Bộ Combo', btn1: '<button type="button" class="btn btn-sm btn-yellow" data-act="openPetSanctuary">🏛️ Vào Thánh Điện</button>', btn2: '<button type="button" class="btn btn-sm btn-green" data-act="v4ClaimAfkJar">🏺 Thu Hũ Tụ Bảo</button>' },
    { bg: 'assets/bg_wb_market.webp', title: '🏮 GÓC 2 — CHỢ ĐEN NGŨ HÀNH HUYỀN BÍ', sub: '5 Bùa Ngũ Hành Học Tập · 🎓 Cẩm Nang Học Bá 7N (15kV) · Khiên & VIP', btn1: '<button type="button" class="btn btn-sm btn-yellow" data-act="openMarket">🛒 Ghé Chợ Đen</button>', btn2: '<span class="pill" style="background:rgba(15,23,42,0.8);color:#fde047;">💰 ' + fmtGold(gold) + 'V</span>' },
    { bg: 'assets/bg_wb_balo.webp', title: '🎒 GÓC 3 — TÚI ĐỒ HÀNH TRANG & ĐÀI KHAI RƯƠNG', sub: 'Ngăn 1 Pháp Bảo Ngũ Hành · Ngăn 2 Khai 4 Hạng Rương minh bạch xác suất', btn1: '<button type="button" class="btn btn-sm btn-blue" data-act="openBalo">🎒 Mở Balo Đồ</button>', btn2: '<button type="button" class="btn btn-sm btn-yellow" data-act="openBaloChests">🎁 Mở Đài Rương</button>' },
    { bg: 'assets/bg_wb_boss.webp', title: '🐉 GÓC 4 — BOSS TỤ BẢO BỒN & LÔI ĐÀI PVP', sub: 'Hợp sức cả lớp hạ Boss nhận Rương · Thách đấu 1v1 từ vựng lành mạnh', btn1: '<button type="button" class="btn btn-sm btn-red" data-act="openVoLamHub">⚔️ Vào Võ Lâm</button>', btn2: '<button type="button" class="btn btn-sm" style="background:#fff;color:#0f172a;" data-act="openBB">⚖️ Hình Bộ Sổ Đen</button>' }
  ];
  var cardsHtml = corners.map(function (c) {
    return '<div class="wb-corner-card">' +
      (AppState.liteMode ? '' : ('<img class="wb-corner-bg" loading="lazy" decoding="async" src="' + c.bg + '" alt="' + escapeHtml(c.title) + '">')) +
      '<div class="wb-corner-inner"><div style="font-size:15px;font-weight:900;color:#fef08a;text-shadow:0 2px 6px rgba(0,0,0,0.85);">' + c.title + '</div>' +
      '<div style="font-size:12.5px;color:#f1f5f9;margin-top:4px;text-shadow:0 1px 4px rgba(0,0,0,0.9);">' + c.sub + '</div></div>' +
      '<div class="wb-corner-inner" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:10px;">' + c.btn1 + c.btn2 + '</div></div>';
  }).join('');

  return '<div class="wb-stage-shell">' +
    '<div class="wb-hero-banner" style="' + bgGate + '">' +
      '<div class="wb-hero-content">' +
        '<div><div style="font-size:19px;font-weight:900;color:#facc15;letter-spacing:0.3px;">🏯 ĐÊM HOÀNG CUNG — THẾ GIỚI B</div>' +
        '<div style="font-size:12.5px;color:#fde68a;">Không gian giải lao tách biệt · Bảo toàn 100% Vàng, 24 Linh Vệ Sĩ &amp; Balo của bạn</div></div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
          '<button type="button" class="btn btn-sm btn-blue" data-act="v4GoWorldA">← Về Bàn Học (Thế Giới A)</button>' +
          '<button type="button" class="btn btn-sm ' + (AppState.liteMode ? 'btn-green' : '') + '" data-act="toggleLite">' + (AppState.liteMode ? '⚡ Máy Yếu: BẬT' : '⚡ Máy Yếu') + '</button>' +
        '</div></div>' +
      '<div class="wb-hero-content">' +
        '<span id="s16WbClockPill" class="wb-clock-pill">' + escapeHtml(clockTxt) + '</span>' +
        '<span class="pill" style="background:rgba(250,204,21,0.18);border:1px solid #facc15;color:#fef08a;">✨ Linh Khí: ' + fmtGold(parseInt(inv._petExp, 10) || 0) + ' · 💰 Ví: ' + fmtGold(gold) + 'V</span>' +
      '</div></div>' +
    '<div class="wb-4grid">' + cardsHtml + '</div></div>';
}
