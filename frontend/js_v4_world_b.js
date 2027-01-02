// =========================================================================
// FILE: js_v4_world_b.js | S16 v3.65 (RỒNG 2K PHUN LỬA + THÁNH ĐIỆN TIÊN HIỆP 3D + CHỢ ĐEN ĐỦ 100% BÙA + KHO BÁU 2K)
// =========================================================================

var V4WorldBClock = { _tmr: null, secToday: 0, dayKey: '', hall: 'boss', mktFilter: 'ALL', baloSelId: '', baloMobTab: 'chests' };
var WB_BG_FILES_ = { gate: 'bg_wb_gate.webp', sanctuary: 'bg_wb_sanctuary.webp', market: 'bg_wb_market.webp', balo: 'bg_wb_balo.webp', boss: 'bg_wb_boss.webp', bossFallback: 'boss_dragon_pot.webp', dragonSprite: 'tbb_dragon_fly.webp' };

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
  if (V4WorldBClock._tmr) return;
  wbLoadSecToday_();
  V4WorldBClock._tmr = setInterval(function () {
    if (AppState.screen !== 'dashboard' || AppState.worldMode !== 'worldB' || document.visibilityState !== 'visible') return;
    V4WorldBClock.secToday++;
    if (V4WorldBClock.secToday % 10 === 0) wbSaveSecToday_();
    var el = document.getElementById('s16WbClockPill');
    var wp = AppState.worldBPolicy || { mode: 'FULL_OPEN', limitMins: 0, label: 'Mở Full' };
    var lim = parseInt(wp.limitMins, 10) || 0;
    if (el) el.textContent = lim > 0 ? ('⏳ ' + fmtWbClock_(Math.max(0, lim * 60 - V4WorldBClock.secToday))) : ('⏱️ ' + fmtWbClock_(V4WorldBClock.secToday));
    if (isWbTimeExpired_()) { wbSaveSecToday_(); renderCurrentScreen(); }
  }, 1000);
}

function wbSyncDragonEngine_() {
  if (typeof V4DragonOrbit3D === 'undefined') return;
  if (AppState.screen === 'dashboard' && AppState.worldMode === 'worldB' && (V4WorldBClock.hall || 'boss') === 'boss') {
    setTimeout(function () { V4DragonOrbit3D.start(); }, 20);
  } else {
    V4DragonOrbit3D.stop();
  }
}

/* ==================== SẢNH 4: BOSS TỤ BẢO BỒN + RỒNG 2K PHUN LỬA ==================== */
function renderWbHallBoss_(p, pv) {
  var dc = AppState.dashboardCache || {}, tr = (pv && pv.treasury) || {};
  var wb = tr.worldBoss || (pv && pv.worldBoss) || { hp: 20000, maxHp: 20000, cycle: 1, topContributors: [] };
  var pool = tr.pool || Math.max(0, (dc.totalTax || 0) + ((pv && pv.lottoPool) || 0));
  var tier = pool >= 200000 ? 5 : (pool >= 100000 ? 4 : (pool >= 50000 ? 3 : (pool >= 20000 ? 2 : 1)));
  var hpPct = Math.max(0, Math.min(100, Math.round((wb.hp * 100) / Math.max(1, wb.maxHp || 20000))));

  return '<div class="wb-float-hud">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:12.5px;font-weight:800;">' +
        '<span style="color:#facc15;">🐉 BOSS TỤ BẢO BỒN · KỲ #' + (wb.cycle || 1) + ' · CẤP ' + tier + '/5</span>' +
        '<span style="color:#fde68a;">🏺 Quỹ Thưởng: <b style="color:#facc15;font-size:14.5px;">' + fmtGold(pool) + 'V</b></span>' +
      '</div>' +
      '<div class="wb-boss-hp-wrap"><div class="wb-boss-hp-fill" style="width:' + hpPct + '%;"></div></div>' +
      '<div style="display:flex;justify-content:space-between;font-size:11.5px;color:#e2e8f0;"><span>🔥 HP Phong Ấn: <b>' + fmtGold(wb.hp) + ' / ' + fmtGold(wb.maxHp || 20000) + '</b> (' + hpPct + '%)</span><span>Vỡ Ấn chia 75% Hũ cho cả lớp!</span></div>' +
    '</div>' +
    '<div id="s16DrgArena" class="wb-drg-arena wb-tbb-dragon-wrap" data-act="openTbbTierGuide" title="Bấm xem 5 Cấp tiến hóa Tụ Bảo Bồn">' +
      '<div class="wb-tbb-mouth-glow"></div>' +
      '<canvas id="s16DrgBack" class="wb-drg-cv wb-drg-back"></canvas>' +
      '<img class="wb-tbb-pot-img" src="assets/tbb_pot_hero.webp" alt="Tụ Bảo Bồn Cấp ' + tier + '">' +
      '<canvas id="s16DrgFront" class="wb-drg-cv wb-drg-front"></canvas>' +
    '</div>' +
    '<div class="wb-action-dock">' +
      '<div class="wb-cta-row">' +
        '<button type="button" class="btn wb-big-btn btn-red" data-act="openBossBuy" data-tier="STD">⚔️ ĐỘT KÍCH THƯỜNG (' + fmtGold(getRuleNum('BOSS_RAID_STD_COST', 6000)) + 'V)</button>' +
        '<button type="button" class="btn wb-big-btn btn-yellow" data-act="openBossBuy" data-tier="VIP">🔥 ĐỘT KÍCH ĐẠI GIA (' + fmtGold(getRuleNum('BOSS_RAID_VIP_COST', 11000)) + 'V)</button>' +
      '</div>' +
      '<div class="wb-pop-row">' +
        '<button type="button" class="btn wb-pop-btn" data-act="wbOpenBossTopPop">🏆 TOP CÔNG THẦN</button>' +
        '<button type="button" class="btn wb-pop-btn" data-act="openVoLamHub">⚔️ VÕ LÂM 1V1</button>' +
        '<button type="button" class="btn wb-pop-btn" data-act="openTreasuryLog">📜 SỔ KÊ KHAI KHỐ</button>' +
        '<button type="button" class="btn wb-pop-btn" data-act="openLB">👑 BẢNG PHONG THẦN</button>' +
      '</div></div>';
}

/* ==================== SẢNH 1: THÁNH ĐIỆN TIÊN HIỆP 3D ==================== */
function renderWbHallSanctuary_(p, pv) {
  if (typeof renderWbHallSanctuaryStage_ === 'function') return renderWbHallSanctuaryStage_(p, pv);
  return '<div class="wb-float-hud">Đang mở Thánh Điện...</div>';
}

/* ==================== SẢNH 2: CHỢ ĐEN — FULL 100% TOÀN BỘ BÙA & VẬT PHẨM ==================== */
function getAllWbMarketItems_() {
  var pv = AppState.pvpState || {}, pvpOn = AppState.pvpAttackOn !== false && pv.pvpAttackOn !== false;
  var extras = [
    { id: 'LOUPE', grp: 'STUDY', name: '🔍 Kính Lúp Soi Chữ (L2+ & Sổ Đen)', costKey: 'LOUPE_COST', fb: 1200, desc: 'Mở gợi ý 2 chữ cái đầu + loa đọc chuẩn (chỉ dùng ở Tự Luyện L2+ & Sổ Đen).' },
    { id: 'STREAK', grp: 'STUDY', name: '🩹 Bùa Vá Chuỗi Ngày', costKey: 'STREAK_FIX_COST', fb: 1500, desc: 'Tự nối chuỗi ngày chuyên cần khi lỡ nghỉ học đúng 1 ngày.' },
    { id: 'SP_DAIXA', grp: 'STUDY', name: '📜 Sắc Lệnh Đại Xá (VIP 1+)', costKey: 'SP_DAIXA_COST', fb: 24000, desc: 'Quét sạch 100% Sổ Đen trong 1 giây sang Sổ Tay Thù Vặt!' },
    { id: 'PEACE_1D', grp: 'PVP', pvpOnly: true, name: '🛡️ Bùa Thổ - Bình An 1N', costKey: 'PEACE_1D_COST', fb: 2500, desc: '2 Lớp Giáp chặn 70% PvP suốt 24 giờ.' },
    { id: 'PEACE_3D', grp: 'PVP', pvpOnly: true, name: '🛡️ Bùa Thổ - Bình An 3N', costKey: 'PEACE_3D_COST', fb: 6000, desc: '3 Lớp Giáp chặn 75% PvP suốt 72 giờ (mảnh ghép Thần Giáp 3N).' },
    { id: 'PEACE_7D', grp: 'PVP', pvpOnly: true, name: '🛡️ Bùa Thổ - Bình An 7N (VIP 1+)', costKey: 'PEACE_7D_COST', fb: 12000, desc: '5 Lớp Giáp kiên cố chặn 80% PvP trọn 7 ngày!' },
    { id: 'SP_REFLECT7D', grp: 'PVP', pvpOnly: true, name: '⚡ Gói Phản Đòn 7N (VIP 2+)', costKey: 'SP_REFLECT7D_COST', fb: 16000, desc: '4 lần Phản Đòn bí mật suốt 7 ngày (+3.400V/lần, Hũ +600V)!' },
    { id: 'SP_SPY_CHECK', grp: 'PVP', pvpOnly: true, name: '🕵️ Bùa Thủy - Mật Thám', costKey: 'SP_SPY_CHECK_COST', fb: 1600, desc: 'Kiểm tra trạng thái lộ mặt các phi vụ 72h + tùy chọn Xóa Dấu 24h.' }
  ];
  var base = (typeof BASIC_ITEMS_S16 !== 'undefined' ? BASIC_ITEMS_S16 : []).map(function (x) {
    return Object.assign({}, x, { grp: /^(COMBO_SCHOLAR|GR_|FC_)/.test(x.id) ? 'NGU_HANH' : 'STUDY' });
  });
  var spells = (typeof SPELLS_15_S16 !== 'undefined' ? SPELLS_15_S16 : []).map(function (x) {
    var isSoc = /^(SP_MOC1|SP_MOC2|SP_HOA1|SP_HOA3|SP_THO2|SP_THUY3)$/.test(x.id);
    return Object.assign({}, x, { grp: x.id === 'SP_THUY3' ? 'STUDY' : (isSoc ? 'SOC' : 'PVP'), pvpOnly: !isSoc });
  });
  var seen = {}, out = [];
  base.concat(extras).concat(spells).forEach(function (it) {
    if (!it || !it.id || seen[it.id]) return;
    if (!pvpOn && it.pvpOnly) return;
    seen[it.id] = true; out.push(it);
  });
  return out;
}

function openWbMarketDetailModal_(itemId) {
  var it = getAllWbMarketItems_().find(function (x) { return x.id === itemId; });
  if (!it) return;
  var inv = (AppState.profile && AppState.profile.inventory) || {}, gold = (AppState.profile && AppState.profile.gold) || 0;
  var prBase = getRuleNum(it.costKey, it.fb || 2000);
  var prInfo = (typeof getEffectivePriceFE === 'function') ? getEffectivePriceFE(prBase, true, true, it.id) : { finalPrice: prBase, discPct: 0 };
  var pr = prInfo.finalPrice || prBase, afterGold = gold - pr, qty = parseInt(inv[it.id], 10) || 0;
  var rar = (typeof getItemRarityMeta === 'function') ? getItemRarityMeta(it.id) : { label: 'Hiếm', badgeCls: 'rar-badge rare', cls: 'rar-rare' };
  var ic = typeof s16ItemIconHtml === 'function' ? s16ItemIconHtml(it.id, 'mkt-insp-hero-img') : '✨';
  var guideHtml = (typeof renderKidGuideBoxHtml_ === 'function' && typeof KID_GUIDES_S16 !== 'undefined' && KID_GUIDES_S16[it.id])
    ? renderKidGuideBoxHtml_(it.id, false)
    : '<div class="neo-card" style="background:#f8fafc;font-size:14px;line-height:1.55;">' + escapeHtml(it.desc || '') + '</div>';
  var body = '<div class="mkt-insp-stage ' + rar.cls + '" style="padding:14px;margin-bottom:10px;text-align:center;">' + ic +
      '<div style="font-size:19px;font-weight:900;color:#0f172a;margin-top:6px;">' + escapeHtml(it.name) + '</div>' +
      '<div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-top:6px;">' +
        '<span class="' + rar.badgeCls + '">✦ ' + escapeHtml(rar.label) + '</span>' +
        '<span class="pill" style="background:#111;color:#facc15;">Giá: ' + fmtGold(pr) + 'V' + (prInfo.discPct ? (' (-' + prInfo.discPct + '%)') : '') + '</span>' +
        '<span class="pill" style="background:#dcfce7;color:#14532d;">Trong Balo: x' + qty + '</span>' +
      '</div></div>' + guideHtml +
    '<div class="neo-card" style="background:#fffbeb;border-color:#d97706;margin-top:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '<div style="font-size:13px;font-weight:800;color:#78350f;">Ví: <b>' + fmtGold(gold) + 'V</b> · Sau mua: <b style="color:' + (afterGold >= 0 ? '#15803d' : '#dc2626') + ';">' + fmtGold(afterGold) + 'V</b></div>' +
      '<button type="button" class="btn v4-btn-cta ' + (gold < pr ? 'btn-disabled' : 'btn-yellow') + '" data-act="buyShopToBalo" data-id="' + escapeHtml(it.id) + '" data-ck="' + escapeHtml(it.costKey || '') + '" data-fb="' + prBase + '">🛒 Chốt Đơn (' + fmtGold(pr) + 'V)</button>' +
    '</div>';
  AppUI.openModal('🏮 CHI TIẾT BẢO BỐI — ' + it.name, body, '#1e1b4b', '#fef08a', '<button type="button" class="btn v4-btn-thin btn-blue" data-act="openMarketTab" data-tab="vip">👑 Xem VIP &amp; Đặc Quyền</button>');
}

function renderWbHallMarket_(p) {
  var inv = (p && p.inventory) || {}, flt = V4WorldBClock.mktFilter || 'ALL', allItems = getAllWbMarketItems_();
  var shown = allItems.filter(function (it) { return flt === 'ALL' ? true : it.grp === flt; });
  var tabs = [
    ['ALL', '✨ Tất Cả (' + allItems.length + ')'],
    ['NGU_HANH', '☯️ 5 Bùa Ngũ Hành & Học Bá'],
    ['STUDY', '⚖️ Học & Sổ Đen'],
    ['PVP', '🛡️ Khiên & PvP'],
    ['SOC', '🌿 Đồng Đội & 1v1']
  ].map(function (t) {
    return '<button type="button" class="btn v4-btn-thin ' + (flt === t[0] ? 'btn-yellow' : '') + '" style="' + (flt === t[0] ? '' : 'background:rgba(15,23,48,0.92);color:#e2e8f0;') + '" data-act="wbMktFilt" data-val="' + t[0] + '">' + t[1] + '</button>';
  }).join('');
  var tiles = shown.map(function (it) {
    var pr = getRuleNum(it.costKey, it.fb || 2000), qty = parseInt(inv[it.id], 10) || 0;
    var ic = typeof s16ItemIconHtml === 'function' ? s16ItemIconHtml(it.id, '') : '✨';
    return '<button type="button" class="wb-mkt-tile' + (/^(COMBO_SCHOLAR|GR_SEAL|SP_DAIXA|PEACE_7D|SP_REFLECT7D)$/.test(it.id) ? ' is-gold' : '') + '" data-act="wbMktOpenItem" data-id="' + escapeHtml(it.id) + '">' + ic +
      '<div style="font-size:11.5px;font-weight:800;color:#fef08a;line-height:1.25;">' + escapeHtml(it.name) + '</div>' +
      '<div style="width:100%;display:flex;justify-content:space-between;align-items:center;font-size:11px;border-top:1px dashed rgba(250,204,21,0.3);padding-top:4px;"><b style="color:#facc15;">' + fmtGold(pr) + 'V</b>' + (qty ? ('<span style="color:#4ade80;">x' + qty + '</span>') : '<span style="color:#93c5fd;">Mua →</span>') + '</div></button>';
  }).join('');

  return '<div class="wb-float-hud" style="padding:6px 12px;">' +
      '<b style="font-size:14.5px;color:#fef08a;">🏮 PHỐ CHỢ ĐEN HUYỀN BÍ — ĐẦY ĐỦ ' + allItems.length + ' BÙA &amp; BẢO BỐI</b>' +
    '</div>' +
    '<div style="flex:1;min-height:90px;"></div>' +
    '<div class="wb-mkt-frame">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
        '<div class="v4-hscroll">' + tabs + '</div>' +
        '<div class="v4-hscroll"><button type="button" class="btn v4-btn-ico btn-purple" data-act="openMarketTab" data-tab="vip">👑 VIP</button><button type="button" class="btn v4-btn-ico btn-green" data-act="openGiftModal">🎁 Tặng</button></div>' +
      '</div>' +
      '<div class="wb-mkt-scroll">' + tiles + '</div>' +
    '</div>';
}

/* ==================== SẢNH 3: KHO BÁU HOÀNG GIA — ĐÀI RƯƠNG & 30 Ô MỞ RỘNG ==================== */
function openWbVault30Modal_() {
  var p = AppState.profile || { gold: 0, inventory: {} }, pv = AppState.pvpState || {}, gold = p.gold || 0;
  var cSt = typeof getChestStateFE_ === 'function' ? getChestStateFE_(pv) : { daily: 0, quest: 0, vip2Bag: 0, vip3Bag: 0, tycoon: 0, keys: 0 };
  var bi = typeof getChestBagInfoFE_ === 'function' ? getChestBagInfoFE_(cSt) : { cap: 5, extra: 0, nextExpand: { step: 1, add: 2, cost: 8000 } };
  var bagItems = [];
  var addN = function (n, img, tag, kind) { for (var k = 0; k < (n || 0); k++) bagItems.push({ img: img, tag: tag, kind: kind }); };
  addN(cSt.tycoon || 0, 'chest_vip', 'ĐG', 'chests'); addN(cSt.vip3Bag || 0, 'chest_vip', 'V3', 'chests');
  addN(cSt.vip2Bag || 0, 'chest_vip2', 'V2', 'chests'); addN(cSt.quest || 0, 'chest_quest', 'NV', 'chests'); addN(cSt.daily || 0, 'chest_daily', 'CC', 'daily');
  var unlocked = Math.min(30, Math.max(bagItems.length, bi.cap || 5)), stepLbls = [];
  [2, 2, 2, 3, 3, 3, 5].forEach(function (cnt, i) { for (var j = 0; j < cnt; j++) stepLbls.push('N' + (i + 1)); });
  var slots30 = [];
  for (var sIdx = 0; sIdx < 30; sIdx++) {
    if (sIdx < bagItems.length) {
      var biIt = bagItems[sIdx];
      slots30.push('<div class="wb-vslot filled" data-act="wbOpenChestSlot" data-kind="' + biIt.kind + '">' + (typeof s16ArtImg === 'function' ? s16ArtImg(biIt.img, '', biIt.tag, '🎁') : '🎁') + '<span>' + biIt.tag + '</span></div>');
    } else if (sIdx < unlocked) {
      slots30.push('<div class="wb-vslot"><span>Trống</span></div>');
    } else {
      var lPos = sIdx - unlocked, expRem = Math.max(0, 20 - (bi.extra || 0));
      if (lPos < expRem) slots30.push('<div class="wb-vslot locked" data-act="expandChestBag" title="Bấm mua mở rộng ô Kho Rương"><span>🔒</span><span>' + (stepLbls[(bi.extra || 0) + lPos] || 'Mở') + '</span></div>');
      else slots30.push('<div class="wb-vslot locked-vip" data-act="openMarket" title="Mở tự động khi lên VIP"><span>👑</span><span>' + (sIdx >= 28 ? 'VIP3' : (sIdx >= 26 ? 'VIP2' : 'VIP1')) + '</span></div>');
    }
  }
  var nxt = bi.nextExpand;
  var expCta = nxt ? '<button type="button" class="btn v4-btn-cta ' + (gold < (nxt.finalCost || nxt.cost) ? 'btn-disabled' : 'btn-yellow') + '" data-act="expandChestBag">🔓 Mở Rộng Nấc ' + nxt.step + '/7 (+' + nxt.add + ' ô · ' + fmtGold(nxt.finalCost || nxt.cost) + 'V)</button>' : '<span class="pill" style="background:#16a34a;color:#fff;">✅ ĐÃ MỞ MAX 7/7 NẤC</span>';
  var body = '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
      '<b style="font-size:14px;color:#0f172a;">📦 Sức chứa Kho Rương: ' + bagItems.length + ' / ' + (bi.cap || 5) + ' ô mở (Tổng 30 ô)</b>' +
      '<span class="pill" style="background:#f5f3ff;color:#5b21b6;">🗝️ Chìa khóa: x' + (cSt.keys || 0) + '</span></div>' +
    '<div class="wb-vault-30">' + slots30.join('') + '</div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;align-items:center;margin-top:10px;">' + expCta +
      '<button type="button" class="btn v4-btn-thin btn-purple" data-act="openBaloChests">🎁 Đài Khai Rương Chi Tiết</button></div>';
  AppUI.openModal('🎁 KHO 30 Ô RƯƠNG BÁU & MỞ RỘNG', body, '#7c2d12', '#fef08a', '<button type="button" class="btn v4-btn-thin btn-green" data-act="openFreeChestGuide">🎁 9 Cách Nhận Rương Free</button>');
}

function renderWbHallBalo_(p, pv) {
  var inv = (p && p.inventory) || {}, cSt = typeof getChestStateFE_ === 'function' ? getChestStateFE_(pv) : { daily: 0, quest: 0, vip2Bag: 0, vip3Bag: 0, tycoon: 0, keys: 0 };
  var allMeta = typeof getBaloCatalog_ === 'function' ? getBaloCatalog_() : [];
  var ownedCnt = allMeta.filter(function (it) { return (parseInt(inv[it.id], 10) || 0) > 0; }).length;
  var totalChests = (cSt.daily || 0) + (cSt.quest || 0) + (cSt.vip2Bag || 0) + (cSt.vip3Bag || 0) + (cSt.tycoon || 0);
  var chests = [
    { img: 'chest_daily', name: 'Rương Chuyên Cần', cnt: cSt.daily || 0, kind: 'daily' },
    { img: 'chest_quest', name: 'Rương Nhiệm Vụ', cnt: cSt.quest || 0, kind: 'chests' },
    { img: 'chest_vip2', name: 'Rương Phú Hào V2', cnt: cSt.vip2Bag || 0, kind: 'chests' },
    { img: 'chest_vip', name: 'Siêu Rương VIP 3', cnt: cSt.vip3Bag || 0, kind: 'chests' }
  ].map(function (ch) {
    var imgH = typeof s16ArtImg === 'function' ? s16ArtImg(ch.img, '', ch.name, '🎁') : '🎁';
    return '<button type="button" class="wb-shelf-card" data-act="wbOpenChestSlot" data-kind="' + ch.kind + '">' + imgH +
      '<div style="font-size:12px;font-weight:800;color:#fef08a;">' + ch.name + '</div>' +
      '<span class="pill" style="background:rgba(250,204,21,0.22);color:#fef08a;">Đang có: x' + ch.cnt + '</span></button>';
  }).join('');

  return '<div class="wb-float-hud" style="padding:6px 12px;">' +
      '<b style="font-size:14.5px;color:#fef08a;">👑 KHO BÁU HOÀNG GIA — ' + totalChests + ' RƯƠNG BÁU &amp; ' + ownedCnt + ' LOẠI BÙA</b>' +
    '</div>' +
    '<div style="flex:1;min-height:110px;"></div>' +
    '<div class="wb-float-shelf">' + chests + '</div>' +
    '<div class="wb-action-dock">' +
      '<div class="wb-cta-row">' +
        '<button type="button" class="btn wb-big-btn btn-yellow" data-act="wbOpenVault30Pop">🎁 KHO 30 Ô RƯƠNG &amp; MỞ RỘNG</button>' +
        '<button type="button" class="btn wb-big-btn btn-blue" data-act="openBalo">🎒 MỞ HÀNH TRANG &amp; XÀI BÙA</button>' +
      '</div>' +
      '<div class="wb-pop-row">' +
        '<button type="button" class="btn wb-pop-btn" data-act="openBaloChests">🗝️ ĐÀI KHAI RƯƠNG</button>' +
        '<button type="button" class="btn wb-pop-btn" data-act="expandChestBag">🔓 MỞ RỘNG KHO</button>' +
        '<button type="button" class="btn wb-pop-btn" data-act="buyRoyalKey">🔑 CHÌA KHÓA (x' + (cSt.keys || 0) + ')</button>' +
        '<button type="button" class="btn wb-pop-btn" data-act="openFreeChestGuide">🎁 RƯƠNG MIỄN PHÍ</button>' +
      '</div></div>';
}

function openWbBossTopPopup_() {
  var dc = AppState.dashboardCache || {}, pv = AppState.pvpState || {}, tr = pv.treasury || {}, wb = tr.worldBoss || {};
  var topSrc = (wb.topContributors && wb.topContributors.length) ? wb.topContributors.map(function (c) { return { name: c.name, val: c.pct + '% sát thương Boss' }; })
    : ((dc.topGold && dc.topGold.length ? dc.topGold : (AppState.students || []).filter(function (s) { return s.id !== 'T11' && s.status !== 'PAUSED'; })).slice().sort(function (a, b) { return (b.gold || 0) - (a.gold || 0); }).slice(0, 10).map(function (s) { return { name: s.name, val: fmtGold(s.gold || 0) + 'V' }; }));
  var rows = topSrc.map(function (s, i) {
    return '<tr><td><b>#' + (i + 1) + '</b></td><td style="text-align:left;font-weight:800;">' + escapeHtml(s.name) + '</td><td style="color:#b45309;font-weight:900;">' + escapeHtml(s.val) + '</td></tr>';
  }).join('') || '<tr><td colspan="3">Chưa có dữ liệu bảng xếp hạng.</td></tr>';
  AppUI.openModal('🏆 TOP CÔNG THẦN PHÁ ẤN & PHÚ HÀO', '<div class="tbl-wrap"><table class="s16-tbl"><thead><tr><th>Hạng</th><th style="text-align:left;">Học Sinh</th><th>Thành Tích</th></tr></thead><tbody>' + rows + '</tbody></table></div>', '#7c2d12', '#fef08a', '<button type="button" class="btn v4-btn-thin btn-yellow" data-act="openLB">👑 Xem Đủ 4 BXH</button>');
}

function wbBuildActiveHallHtml_(p, pv) {
  var h = V4WorldBClock.hall || 'boss';
  return h === 'market' ? renderWbHallMarket_(p) : (h === 'balo' ? renderWbHallBalo_(p, pv) : (h === 'sanctuary' ? renderWbHallSanctuary_(p, pv) : renderWbHallBoss_(p, pv)));
}

function wbPatchHallInPlace_() {
  var inner = document.getElementById('s16WbSceneInner'), bgEl = document.getElementById('s16WbBgAnim');
  if (!inner) { renderCurrentScreen(); return; }
  var p = AppState.profile || { gold: 0, inventory: {} }, pv = AppState.pvpState || {}, h = V4WorldBClock.hall || 'boss';
  if (bgEl) bgEl.className = 'wb-bg-anim wb-bg-' + h;
  inner.innerHTML = wbBuildActiveHallHtml_(p, pv);
  document.querySelectorAll('[data-act="wbSwitchHall"]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-hall') === h); });
  wbSyncDragonEngine_();
}

function renderWorldBMidnightStageHtml_(p, pv, isPrev) {
  wbLoadSecToday_();
  var wp = AppState.worldBPolicy || { mode: 'FULL_OPEN', limitMins: 0, label: 'Mở Full' }, lim = parseInt(wp.limitMins, 10) || 0;
  if (isWbTimeExpired_()) {
    return '<div class="wb-curtain-lock"><div style="font-size:22px;font-weight:900;color:#facc15;margin-bottom:8px;">🌙 CỔNG TRỜI ĐÓNG CỬA — HỒI TRẦN HỌC BÀI!</div>' +
      '<div style="font-size:14px;color:#e2e8f0;margin-bottom:14px;">' + (wp.mode === 'EXAM_OFF' ? 'Thầy Tiến đang bật Chế Độ Mùa Thi để cả lớp tập trung tối đa.' : ('Bạn đã dùng hết thời lượng giải lao quy định (' + (wp.label || '') + ') hôm nay!')) + '</div>' +
      '<button type="button" class="btn v4-btn-cta btn-yellow" data-act="v4GoWorldA">📘 Quay Về Bàn Học</button></div>';
  }
  startWorldBClock_();
  var hall = V4WorldBClock.hall || 'boss', gold = (p && p.gold) || 0;
  var clockTxt = lim > 0 ? ('⏳ ' + fmtWbClock_(Math.max(0, lim * 60 - V4WorldBClock.secToday))) : ('⏱️ ' + fmtWbClock_(V4WorldBClock.secToday));
  var tabs = [['boss', '🐉 Tụ Bảo Bồn', '🐉 Boss'], ['sanctuary', '🏛️ Thánh Điện', '🏛️ Vệ Sĩ'], ['market', '🏮 Chợ Đen', '🏮 Chợ Đen'], ['balo', '👑 Kho Báu', '👑 Kho Báu']];

  return '<div class="wb-palace-full">' +
    '<div class="wb-nav-top">' +
      '<button type="button" class="btn v4-btn-ico btn-blue" data-act="v4GoWorldA">← <span class="v4-mob-hide">Bàn </span>Học</button>' +
      '<div class="wb-nav-tabs">' + tabs.map(function (t) { return '<button type="button" class="wb-tab-btn' + (hall === t[0] ? ' active' : '') + '" data-act="wbSwitchHall" data-hall="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div class="wb-hud-right">' +
        '<span class="wb-gold-pill">💰 ' + fmtGold(gold) + 'V</span>' +
        '<span id="s16WbClockPill" class="wb-clock-pill">' + escapeHtml(clockTxt) + '</span>' +
        '<button type="button" class="btn v4-btn-ico ' + (AppState.liteMode ? 'btn-green' : '') + '" style="' + (AppState.liteMode ? '' : 'background:rgba(15,23,48,0.9);color:#fef08a;') + '" data-act="toggleLite" title="Máy Yếu">⚡</button>' +
      '</div></div>' +
    '<div class="wb-stage-scene">' +
      '<div id="s16WbBgAnim" class="wb-bg-anim wb-bg-' + hall + '"></div><div class="wb-bg-veil"></div><div class="wb-ambient-rays"></div><div class="wb-sparks-layer"></div>' +
      '<div id="s16WbSceneInner" class="wb-scene-inner">' + wbBuildActiveHallHtml_(p, pv) + '</div></div>' +
    '<div class="wb-mob-dock">' + tabs.map(function (t) { return '<button type="button" class="' + (hall === t[0] ? 'active' : '') + '" data-act="wbSwitchHall" data-hall="' + t[0] + '">' + t[2] + '</button>'; }).join('') + '</div></div>';
}

function renderWorldBPalaceScreen_(root) {
  var isPrev = (typeof isStudentPreviewMode === 'function' && isStudentPreviewMode());
  var p = AppState.profile || { gold: 0, blackbook: { errors: [] }, inventory: {} };
  var pv = AppState.pvpState || {};
  root.innerHTML = buildImpersonateBarHtml() + (typeof renderV4TesterOmnibarHtml_ === 'function' ? renderV4TesterOmnibarHtml_() : '') + renderWorldBMidnightStageHtml_(p, pv, isPrev);
  wbSyncDragonEngine_();
}

async function handleV4WorldBClick(act, el) {
  if (typeof handleV4SanctuaryStageClick === 'function' && (await handleV4SanctuaryStageClick(act, el))) return true;
  if (act === 'wbSwitchHall') {
    V4WorldBClock.hall = el.getAttribute('data-hall') || 'boss';
    if (V4WorldBClock.hall === 'sanctuary' && typeof V4SancStageState !== 'undefined') V4SancStageState.descentKey++;
    wbPatchHallInPlace_(); return true;
  }
  if (act === 'wbMktFilt') { V4WorldBClock.mktFilter = el.getAttribute('data-val') || 'ALL'; wbPatchHallInPlace_(); return true; }
  if (act === 'wbMktOpenItem') { openWbMarketDetailModal_(el.getAttribute('data-id') || ''); return true; }
  if (act === 'wbBaloTab') { V4WorldBClock.baloMobTab = el.getAttribute('data-tab') || 'chests'; wbPatchHallInPlace_(); return true; }
  if (act === 'wbOpenVault30Pop') { openWbVault30Modal_(); return true; }
  if (act === 'wbOpenBossTopPop') { openWbBossTopPopup_(); return true; }
  if (act === 'wbOpenPetCombosPop') { if (typeof PetSanctuaryState !== 'undefined') PetSanctuaryState.tab = 'combos'; if (typeof openPetSanctuaryModal === 'function') openPetSanctuaryModal(); return true; }
  if (act === 'wbOpenChestSlot') {
    if (el.getAttribute('data-kind') === 'daily' && typeof runNewChestAnimStage_ === 'function') runNewChestAnimStage_({ mode: 'chestAction', action: 'openDailyChest', studentId: AppState.studentId }, 'ĐANG KHAI MỞ RƯƠNG CHUYÊN CẦN...');
    else openWbVault30Modal_();
    return true;
  }
  return false;
}
