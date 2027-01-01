// =========================================================================
// FILE: js_v4_world_b.js | S16 v3.61 (ĐẠI SẢNH ĐÊM HOÀNG CUNG 4 SẢNH CHUYỂN CẢNH TỨC THÌ)
// =========================================================================

var V4WorldBClock = { _tmr: null, secToday: 0, dayKey: '', hall: 'sanctuary', mktFilter: 'ALL', mktSelId: 'COMBO_SCHOLAR', baloSelId: '' };

function wbTodayKey_() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function wbLoadSecToday_() {
  var dk = wbTodayKey_(), k = 's16_wb_sec_' + (AppState.studentId || 'HS') + '_' + dk;
  if (V4WorldBClock.dayKey !== dk) { V4WorldBClock.dayKey = dk; V4WorldBClock.secToday = parseInt(S16Local.getItem(k) || '0', 10) || 0; }
  return V4WorldBClock.secToday;
}
function wbSaveSecToday_() { try { S16Local.setItem('s16_wb_sec_' + (AppState.studentId || 'HS') + '_' + wbTodayKey_(), String(V4WorldBClock.secToday || 0)); } catch (e) {} }
function fmtWbClock_(sec) { var s = Math.max(0, parseInt(sec, 10) || 0); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }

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
    if (el) el.textContent = lim > 0 ? ('⏳ Còn ' + fmtWbClock_(Math.max(0, lim * 60 - V4WorldBClock.secToday)) + ' / ' + lim + ':00') : ('⏱️ Giải lao: ' + fmtWbClock_(V4WorldBClock.secToday));
    if (isWbTimeExpired_()) { wbSaveSecToday_(); renderCurrentScreen(); }
  }, 1000);
}

function renderWbHallSanctuary_(p, pv) {
  var inv = (p && p.inventory) || {}, ps = (pv && pv.petState) || (typeof getPetStateFE_ === 'function' ? getPetStateFE_() : { activeId: 1, activeLv: 1, owned: { '1': 1 }, ownedCount: 1, points: 0, claimedCombos: 0 });
  var curId = parseInt(ps.activeId, 10) || 1, curLv = Math.max(1, Math.min(5, parseInt((ps.owned || {})[String(curId)] || ps.activeLv || 1, 10)));
  var meta = (typeof PETS_S16 !== 'undefined' && PETS_S16[curId - 1]) || { id: 1, name: 'Tôn Ngộ Không', icon: '🐒' };
  var imgCode = 'v3_pet_' + String(curId).padStart(2, '0') + '_lv' + curLv;
  var petImg = typeof s16ArtImg === 'function' ? s16ArtImg(imgCode, '', meta.name, meta.icon) : ('<span style="font-size:64px;">' + meta.icon + '</span>');
  var afk = ps.afkState || { exp: parseInt(inv._petExp, 10) || 0, expCap: 200, expPct: 0, effRate: 20, claimableGold: 0, upgradeDiscPct: 0 };
  var stars = '★'.repeat(curLv) + '☆'.repeat(5 - curLv);
  var grid9 = (typeof PETS_S16 !== 'undefined' ? PETS_S16 : []).slice(0, 9).map(function (pt) {
    var lv = parseInt((ps.owned || {})[String(pt.id)], 10) || 0;
    var ic = typeof s16ArtImg === 'function' ? s16ArtImg('v3_ava_' + String(pt.id).padStart(2, '0') + '_lv' + (lv || 1), '', pt.name, pt.icon) : pt.icon;
    return '<button type="button" class="wb-pet-cell' + (pt.id === curId ? ' active' : '') + '" data-act="openPetSanctuary">' + ic +
      '<div style="font-size:11.5px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escapeHtml(pt.name) + '</div>' +
      '<div style="font-size:10.5px;color:' + (lv ? '#facc15' : '#94a3b8') + ';">' + (lv ? ('Lv.' + lv) : '🔒 Chưa mở') + '</div></button>';
  }).join('');

  return '<div class="wb-split-2">' +
    '<div class="wb-glass-panel wb-shrine-hero">' +
      '<div><span class="pill" style="background:rgba(250,204,21,0.2);border:1px solid #facc15;color:#fef08a;">⚡ THÁNH ĐIỆN LINH VỆ SĨ</span>' +
      '<div class="wb-aura-orb">' + petImg + '</div>' +
      '<div style="font-size:20px;font-weight:900;color:#fef08a;">' + escapeHtml(meta.name.toUpperCase()) + ' · LV.' + curLv + '</div>' +
      '<div style="color:#facc15;font-size:15px;letter-spacing:3px;margin:2px 0 8px 0;">' + stars + '</div></div>' +
      '<div style="width:100%;max-width:460px;">' +
        '<div style="display:flex;justify-content:space-between;font-size:12.5px;color:#fde68a;"><span>✨ Linh Khí Tu Luyện</span><b>' + fmtGold(afk.exp) + ' / ' + fmtGold(afk.expCap) + (afk.upgradeDiscPct ? (' (-' + afk.upgradeDiscPct + '% Vàng Độ Kiếp)') : '') + '</b></div>' +
        '<div class="wb-exp-bar"><div class="wb-exp-fill" style="width:' + Math.min(100, afk.expPct || 15) + '%;"></div></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:10px;">' +
          '<button type="button" class="btn btn-sm btn-yellow" data-act="v4ClaimAfkJar">🏺 Thu Hũ Tụ Bảo AFK (' + fmtGold(afk.effRate || 20) + 'V/h)</button>' +
          '<button type="button" class="btn btn-sm btn-green" data-act="openPetSanctuary">⚡ Độ Kiếp &amp; 24 Vệ Sĩ</button>' +
          ((parseInt(inv.ITM2, 10) || 0) > 0 ? '<button type="button" class="btn btn-sm btn-blue" data-act="useBaloAnyItem" data-id="ITM2">🍡 Cho Ăn Linh Đan (x' + inv.ITM2 + ')</button>' : '') +
        '</div></div></div>' +
    '<div class="wb-glass-panel">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><b style="color:#fef08a;font-size:14.5px;">🐉 BỘ SƯU TẬP 24 LINH VỆ SĨ (' + (ps.ownedCount || 1) + '/24)</b><button type="button" class="btn btn-sm btn-yellow" data-act="openPetSanctuary">Xem đủ 24 →</button></div>' +
      '<div class="wb-pet-mini-grid">' + grid9 + '</div>' +
      '<div style="margin-top:10px;padding:8px 10px;background:rgba(15,23,42,0.75);border:1px dashed rgba(250,204,21,0.45);border-radius:10px;font-size:12px;color:#fde68a;">🏆 <b>7 Bộ Combo Thánh Điện:</b> Mỗi bộ cộng <b>+5% tốc độ Hũ Tụ Bảo AFK</b> (tối đa +35%) · Mốc 25 / 50 / 80 điểm nhận Siêu Rương!</div>' +
    '</div></div>';
}

function renderWbHallMarket_(p) {
  var inv = (p && p.inventory) || {}, gold = (p && p.gold) || 0, flt = V4WorldBClock.mktFilter || 'ALL';
  var all = (typeof BASIC_ITEMS_S16 !== 'undefined' ? BASIC_ITEMS_S16 : []).concat(typeof SPELLS_15_S16 !== 'undefined' ? SPELLS_15_S16 : []);
  var list = all.filter(function (it) {
    if (flt === 'STUDY') return /^(COMBO_SCHOLAR|GR_|FC_|ITM2|ITM3|ITM5)/.test(it.id);
    if (flt === 'PVP') return /^SP_/.test(it.id);
    return true;
  }).slice(0, 8);
  var sel = list.find(function (x) { return x.id === V4WorldBClock.mktSelId; }) || list[0] || null;
  if (sel) V4WorldBClock.mktSelId = sel.id;
  var fBar = [['ALL', 'Tất cả bảo bối'], ['STUDY', '✨ 5 Bùa Ngũ Hành & Học Bá'], ['PVP', '🛡️ Bùa PvP & Phòng Thủ']].map(function (t) {
    return '<button type="button" class="btn btn-sm ' + (flt === t[0] ? 'btn-yellow' : '') + '" style="' + (flt === t[0] ? '' : 'background:rgba(15,23,48,0.85);color:#e2e8f0;') + '" data-act="wbMktFilt" data-val="' + t[0] + '">' + t[1] + '</button>';
  }).join(' ');
  var cards = list.map(function (it) {
    var pr = getRuleNum(it.costKey, 2000), ic = typeof s16ItemIconHtml === 'function' ? s16ItemIconHtml(it.id, '') : '✨';
    return '<button type="button" class="wb-item-card' + (it.id === 'COMBO_SCHOLAR' ? ' rar-gold' : '') + (sel && sel.id === it.id ? ' sel' : '') + '" data-act="wbMktSel" data-id="' + escapeHtml(it.id) + '">' + ic +
      '<div style="min-width:0;flex:1;"><div style="font-size:13px;font-weight:800;color:#fef08a;">' + escapeHtml(it.name) + '</div>' +
      '<div style="font-size:11.5px;color:#cbd5e1;margin-top:2px;">💰 ' + fmtGold(pr) + 'V · Đang có: ' + (parseInt(inv[it.id], 10) || 0) + '</div></div></button>';
  }).join('');
  var insp = sel ? (function () {
    var pr = getRuleNum(sel.costKey, 2000), ic = typeof s16ItemIconHtml === 'function' ? s16ItemIconHtml(sel.id, 'mkt-ic-lg') : '✨';
    return '<div style="text-align:center;">' + ic + '<div style="font-size:16px;font-weight:900;color:#facc15;margin:8px 0 6px 0;">' + escapeHtml(sel.name) + '</div>' +
      '<div style="font-size:13px;color:#e2e8f0;line-height:1.5;margin-bottom:12px;">' + escapeHtml(sel.desc || '') + '</div>' +
      '<button type="button" class="btn btn-yellow" style="width:100%;margin-bottom:8px;" data-act="buyShopToBalo" data-id="' + escapeHtml(sel.id) + '" data-ck="' + escapeHtml(sel.costKey || '') + '" data-fb="' + pr + '">🛒 CHỐT ĐƠN CHỢ ĐEN (' + fmtGold(pr) + 'V)</button>' +
      '<button type="button" class="btn btn-sm btn-blue" style="width:100%;" data-act="openMarket">🏪 Mở Toàn Bộ Chợ Đen (VIP &amp; Đấu Giá)</button></div>';
  })() : '';
  return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;"><div style="display:flex;gap:6px;flex-wrap:wrap;">' + fBar + '</div><span class="pill" style="background:rgba(15,23,42,0.88);color:#fde047;">💰 Ví hiện có: ' + fmtGold(gold) + 'V</span></div>' +
    '<div class="wb-split-2"><div class="wb-mkt-grid">' + cards + '</div><div class="wb-glass-panel">' + insp + '</div></div>';
}

function renderWbHallBalo_(p, pv) {
  var inv = (p && p.inventory) || {}, cSt = typeof getChestStateFE_ === 'function' ? getChestStateFE_(pv) : { daily: 0, quest: 0, vip2Bag: 0, vip3Bag: 0 };
  var allMeta = typeof getBaloCatalog_ === 'function' ? getBaloCatalog_() : [];
  var owned = allMeta.filter(function (it) { return (parseInt(inv[it.id], 10) || 0) > 0; });
  var sel = owned.find(function (x) { return x.id === V4WorldBClock.baloSelId; }) || owned[0] || null;
  if (sel) V4WorldBClock.baloSelId = sel.id;
  var bagGrid = owned.slice(0, 9).map(function (it) {
    var ic = typeof s16ItemIconHtml === 'function' ? s16ItemIconHtml(it.id, '') : '✨';
    return '<button type="button" class="wb-pet-cell' + (sel && sel.id === it.id ? ' active' : '') + '" data-act="wbBaloSel" data-id="' + escapeHtml(it.id) + '">' + ic +
      '<div style="font-size:11px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escapeHtml(it.name) + '</div>' +
      '<div style="font-size:10.5px;color:#facc15;">x' + inv[it.id] + '</div></button>';
  }).join('') || '<div style="grid-column:1/-1;padding:18px;text-align:center;color:#cbd5e1;">Hành trang đang trống — hãy ghé 🏮 Chợ Đen sắm bảo bối nhé!</div>';
  var chests = [
    { img: 'chest_daily', name: 'Rương Chuyên Cần', cnt: cSt.daily || 0, kind: 'daily' },
    { img: 'chest_quest', name: 'Rương Nhiệm Vụ', cnt: cSt.quest || 0, kind: 'chests' },
    { img: 'chest_vip2', name: 'Rương Phú Hào VIP 2', cnt: cSt.vip2Bag || 0, kind: 'chests' },
    { img: 'chest_vip', name: 'Siêu Rương Đế Vương VIP 3', cnt: cSt.vip3Bag || 0, kind: 'chests' }
  ].map(function (ch) {
    var imgH = typeof s16ArtImg === 'function' ? s16ArtImg(ch.img, '', ch.name, '🎁') : '🎁';
    return '<div class="wb-chest-slot">' + imgH + '<div style="font-size:12.5px;font-weight:800;color:#fef08a;">' + ch.name + '</div>' +
      '<div style="font-size:11.5px;color:#93c5fd;margin:3px 0 7px 0;">Đang có: <b>' + ch.cnt + '</b></div>' +
      '<button type="button" class="btn btn-sm btn-yellow" style="width:100%;" data-act="wbOpenChestSlot" data-kind="' + ch.kind + '">🗝️ Mở / Xem</button></div>';
  }).join('');
  return '<div class="wb-split-eq">' +
    '<div class="wb-glass-panel">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><b style="color:#fef08a;">🎒 NGĂN 1 — HÀNH TRANG &amp; KÍCH HOẠT BÙA (' + owned.length + ')</b><button type="button" class="btn btn-sm btn-blue" data-act="openBalo">Mở Full</button></div>' +
      '<div class="wb-pet-mini-grid">' + bagGrid + '</div>' +
      (sel ? ('<div style="margin-top:10px;padding:9px;background:rgba(15,23,42,0.8);border-radius:10px;border:1px solid #f59e0b;"><div style="font-size:13px;font-weight:800;color:#fef08a;">' + escapeHtml(sel.name) + ' (x' + inv[sel.id] + ')</div><div style="font-size:12px;color:#cbd5e1;margin:3px 0 8px 0;">' + escapeHtml(sel.desc || '') + '</div><button type="button" class="btn btn-sm btn-green" style="width:100%;" data-act="useBaloAnyItem" data-id="' + escapeHtml(sel.id) + '">✨ KÍCH HOẠT / XEM CÁCH DÙNG</button></div>') : '') +
    '</div>' +
    '<div class="wb-glass-panel">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><b style="color:#fef08a;">🎁 NGĂN 2 — ĐÀI KHAI 4 HẠNG RƯƠNG BÁU</b><button type="button" class="btn btn-sm btn-yellow" data-act="openBaloChests">Đài Rương Full</button></div>' +
      '<div class="wb-chest-grid">' + chests + '</div></div></div>';
}

function renderWbHallBoss_(p, pv) {
  var wb = (pv && pv.worldBoss) || { hp: 14500, maxHp: 20000, cycle: 1 }, tr = (pv && pv.treasury) || { pool: 0 };
  var hpPct = Math.max(0, Math.min(100, Math.round((wb.hp * 100) / Math.max(1, wb.maxHp || 20000))));
  var top5 = (AppState.students || []).filter(function (s) { return s.id !== 'T11' && s.status !== 'PAUSED'; }).slice().sort(function (a, b) { return b.gold - a.gold; }).slice(0, 5);
  var topRows = top5.map(function (s, i) {
    return '<div style="display:flex;justify-content:space-between;padding:6px 8px;border-radius:8px;background:rgba(15,23,42,0.75);border:1px solid rgba(250,204,21,0.3);margin-bottom:5px;font-size:12.5px;"><span><b>#' + (i + 1) + '</b> ' + escapeHtml(s.name) + '</span><b style="color:#facc15;">' + fmtGold(s.gold) + 'V</b></div>';
  }).join('') || '<div style="font-size:12px;color:#cbd5e1;">Đang cập nhật bảng xếp hạng...</div>';
  var bf = (pv && pv.activeBuffs) || {}, hasShield = !!(bf.peaceShield && bf.peaceShield.hp > 0);
  return '<div class="wb-split-2">' +
    '<div class="wb-glass-panel" style="display:flex;flex-direction:column;justify-content:space-between;min-height:390px;">' +
      '<div><span class="pill" style="background:#991b1b;color:#fef08a;border:1px solid #facc15;">🐉 BOSS THẾ GIỚI: TỤ BẢO BỒN (VÒNG ' + (wb.cycle || 1) + ')</span>' +
      '<div style="font-size:13px;color:#fde68a;margin-top:8px;">Hợp sức cả lớp trả lời đúng câu hỏi sạch để bào HP Boss &amp; chia Kho Quỹ Thưởng!</div></div>' +
      '<div><div style="display:flex;justify-content:space-between;font-size:13px;font-weight:800;color:#fef08a;"><span>HP Cả Lớp</span><span>' + fmtGold(wb.hp) + ' / ' + fmtGold(wb.maxHp || 20000) + ' (' + hpPct + '%)</span></div>' +
      '<div class="wb-boss-hp-wrap"><div class="wb-boss-hp-fill" style="width:' + hpPct + '%;"></div></div>' +
      '<div style="font-size:12.5px;color:#fde68a;margin-bottom:10px;">🏺 Kho Quỹ Thưởng Lớp: <b style="color:#facc15;">' + fmtGold(tr.pool || 0) + 'V</b></div>' +
      '<div class="grid-2" style="gap:8px;"><button type="button" class="btn btn-red" data-act="startBossRaid" data-tier="1">⚔️ ĐỘT KÍCH CẤP 1</button><button type="button" class="btn btn-yellow" data-act="startBossRaid" data-tier="2">🔥 ĐỘT KÍCH CẤP 2</button></div></div></div>' +
    '<div style="display:flex;flex-direction:column;gap:12px;">' +
      '<div class="wb-glass-panel"><b style="color:#fef08a;font-size:14px;display:block;margin-bottom:8px;">🏆 TOP PHÚ HÀO HOÀNG CUNG</b>' + topRows + '</div>' +
      '<div class="wb-glass-panel"><b style="color:#fef08a;font-size:14px;display:block;margin-bottom:6px;">🛡️ ĐẤU TRƯỜNG VÕ LÂM &amp; HÌNH BỘ</b>' +
        '<div style="font-size:12.5px;color:#cbd5e1;margin-bottom:8px;">Khiên Bảo Hộ: <b style="color:' + (hasShield ? '#4ade80' : '#fca5a5') + ';">' + (hasShield ? ('ĐANG BẬT (' + bf.peaceShield.hp + ' Giáp)') : 'Chưa bật') + '</b></div>' +
        '<div class="grid-2" style="gap:6px;"><button type="button" class="btn btn-sm btn-yellow" data-act="openVoLamHub">⚔️ Vào Võ Lâm 1v1</button><button type="button" class="btn btn-sm btn-blue" data-act="openLB">🏆 Bảng Phong Thần</button></div></div>' +
    '</div></div>';
}

function renderWorldBMidnightStageHtml_(p, pv, isPrev) {
  wbLoadSecToday_();
  var wp = AppState.worldBPolicy || { mode: 'FULL_OPEN', limitMins: 0, label: 'Mở Full (Tham quan)' };
  var lim = parseInt(wp.limitMins, 10) || 0;
  if (isWbTimeExpired_()) {
    return '<div class="wb-curtain-lock"><div style="font-size:24px;font-weight:900;color:#facc15;margin-bottom:8px;">🌙 CỔNG TRỜI ĐÓNG CỬA — HỒI TRẦN HỌC BÀI!</div>' +
      '<div style="font-size:14.5px;color:#e2e8f0;margin-bottom:14px;">' + (wp.mode === 'EXAM_OFF' ? 'Thầy Tiến đang bật Chế Độ Mùa Thi để cả lớp tập trung tối đa.' : ('Bạn đã dùng hết thời lượng giải lao quy định (' + (wp.label || '') + ') của hôm nay!')) + '</div>' +
      '<button type="button" class="btn btn-yellow" data-act="v4GoWorldA">📘 QUAY VỀ BÀN HỌC</button></div>';
  }
  startWorldBClock_();
  var hall = V4WorldBClock.hall || 'sanctuary', gold = (p && p.gold) || 0;
  var bgMap = { sanctuary: 'assets/bg_wb_sanctuary.webp', market: 'assets/bg_wb_market.webp', balo: 'assets/bg_wb_balo.webp', boss: 'assets/bg_wb_boss.webp' };
  var bgUrl = AppState.liteMode ? '' : ('background-image:url(' + (bgMap[hall] || 'assets/bg_wb_gate.webp') + ');');
  var clockTxt = lim > 0 ? ('⏳ Còn ' + fmtWbClock_(Math.max(0, lim * 60 - V4WorldBClock.secToday)) + ' / ' + lim + ':00') : ('⏱️ Giải lao: ' + fmtWbClock_(V4WorldBClock.secToday));
  var tabs = [['sanctuary', '🏛️ Thánh Điện Vệ Sĩ', '🏛️ Vệ Sĩ'], ['market', '🏮 Chợ Đen', '🏮 Chợ Đen'], ['balo', '🎒 Túi Đồ & Rương', '🎒 Túi Đồ'], ['boss', '⚔️ Boss & PvP', '⚔️ Boss']];
  var hallHtml = hall === 'market' ? renderWbHallMarket_(p) : (hall === 'balo' ? renderWbHallBalo_(p, pv) : (hall === 'boss' ? renderWbHallBoss_(p, pv) : renderWbHallSanctuary_(p, pv)));

  return '<div class="wb-palace-full">' +
    '<div class="wb-nav-top">' +
      '<button type="button" class="btn btn-sm btn-blue" data-act="v4GoWorldA">← Về Bàn Học</button>' +
      '<div class="wb-nav-tabs">' + tabs.map(function (t) { return '<button type="button" class="wb-tab-btn' + (hall === t[0] ? ' active' : '') + '" data-act="wbSwitchHall" data-hall="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">' +
        '<span class="pill" style="background:rgba(250,204,21,0.2);border:1px solid #facc15;color:#fef08a;">💰 ' + fmtGold(gold) + 'V</span>' +
        '<span id="s16WbClockPill" class="wb-clock-pill">' + escapeHtml(clockTxt) + '</span>' +
        '<button type="button" class="btn btn-sm ' + (AppState.liteMode ? 'btn-green' : '') + '" data-act="toggleLite">' + (AppState.liteMode ? '⚡ Máy Yếu: BẬT' : '⚡ Máy Yếu') + '</button>' +
      '</div></div>' +
    '<div class="wb-stage-scene" style="' + bgUrl + '"><div class="wb-scene-inner">' + hallHtml + '</div></div>' +
    '<div class="wb-mob-dock">' + tabs.map(function (t) { return '<button type="button" class="' + (hall === t[0] ? 'active' : '') + '" data-act="wbSwitchHall" data-hall="' + t[0] + '">' + t[2] + '</button>'; }).join('') + '</div></div>';
}

function renderWorldBPalaceScreen_(root) {
  var isPrev = (typeof isStudentPreviewMode === 'function' && isStudentPreviewMode());
  var p = AppState.profile || { gold: 0, blackbook: { errors: [] }, inventory: {} };
  var pv = AppState.pvpState || {};
  root.innerHTML = buildImpersonateBarHtml() + (typeof renderV4TesterOmnibarHtml_ === 'function' ? renderV4TesterOmnibarHtml_() : '') + renderWorldBMidnightStageHtml_(p, pv, isPrev);
}

function handleV4WorldBClick(act, el) {
  if (act === 'wbSwitchHall') { V4WorldBClock.hall = el.getAttribute('data-hall') || 'sanctuary'; renderCurrentScreen(); return true; }
  if (act === 'wbMktFilt') { V4WorldBClock.mktFilter = el.getAttribute('data-val') || 'ALL'; renderCurrentScreen(); return true; }
  if (act === 'wbMktSel') { V4WorldBClock.mktSelId = el.getAttribute('data-id') || ''; renderCurrentScreen(); return true; }
  if (act === 'wbBaloSel') { V4WorldBClock.baloSelId = el.getAttribute('data-id') || ''; renderCurrentScreen(); return true; }
  if (act === 'wbOpenChestSlot') { if (el.getAttribute('data-kind') === 'daily' && typeof runNewChestAnimStage_ === 'function') runNewChestAnimStage_({ mode: 'chestAction', action: 'openDailyChest', studentId: AppState.studentId }, 'ĐANG KHAI MỞ RƯƠNG CHUYÊN CẦN...'); else if (typeof openBaloVltkModal === 'function') openBaloVltkModal('chests'); return true; }
  return false;
}
