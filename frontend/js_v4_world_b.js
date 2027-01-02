// =========================================================================
// FILE: js_v4_world_b.js | S16 v3.63 (2K DUAL-ASPECT ĐÊM HOÀNG CUNG + RỒNG VÀNG BAY QUỸ ĐẠO 3D + THIN MOBILE-FIRST)
// =========================================================================

var V4WorldBClock = { _tmr: null, secToday: 0, dayKey: '', hall: 'sanctuary', mktFilter: 'ALL', baloSelId: '', baloMobTab: 'chests' };
var WB_BG_FILES_ = { gate: 'bg_wb_gate.webp', sanctuary: 'bg_wb_sanctuary.webp', market: 'bg_wb_market.webp', balo: 'bg_wb_balo.webp', boss: 'bg_wb_boss.webp', bossFallback: 'boss_dragon_pot.webp' };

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

function renderWbHallSanctuary_(p, pv) {
  var inv = (p && p.inventory) || {}, ps = (pv && pv.petState) || (typeof getPetStateFE_ === 'function' ? getPetStateFE_() : { activeId: 1, activeLv: 1, owned: { '1': 1 }, ownedCount: 1, points: 0 });
  var curId = parseInt(ps.activeId, 10) || 1, curLv = Math.max(1, Math.min(5, parseInt((ps.owned || {})[String(curId)] || ps.activeLv || 1, 10)));
  var meta = (typeof PETS_S16 !== 'undefined' && PETS_S16[curId - 1]) || { id: 1, name: 'Tôn Ngộ Không', icon: '🐒' };
  var petImg = typeof s16ArtImg === 'function' ? s16ArtImg('v3_pet_' + String(curId).padStart(2, '0') + '_lv' + curLv, 'wb-guardian-img', meta.name, meta.icon) : ('<span style="font-size:64px;">' + meta.icon + '</span>');
  var afk = ps.afkState || { exp: parseInt(inv._petExp, 10) || 0, expCap: 200, expPct: 0, effRate: 20, upgradeDiscPct: 0 };
  var stars = '★'.repeat(curLv) + '☆'.repeat(5 - curLv);
  var grid9 = (typeof PETS_S16 !== 'undefined' ? PETS_S16 : []).slice(0, 9).map(function (pt) {
    var lv = parseInt((ps.owned || {})[String(pt.id)], 10) || 0;
    var ic = typeof s16ArtImg === 'function' ? s16ArtImg('v3_ava_' + String(pt.id).padStart(2, '0') + '_lv' + (lv || 1), '', pt.name, pt.icon) : pt.icon;
    return '<button type="button" class="wb-pet-cell' + (pt.id === curId ? ' active' : '') + '" data-act="openPetSanctuary">' +
      '<div class="wb-pet-medallion">' + ic + '</div>' +
      '<div style="font-size:11.5px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;width:100%;">' + escapeHtml(pt.name) + '</div>' +
      '<div style="font-size:10.5px;color:' + (lv ? '#facc15' : '#94a3b8') + ';">' + (lv ? ('Lv.' + lv) : '🔒') + '</div></button>';
  }).join('');

  return '<div class="wb-split-2">' +
    '<div class="wb-glass-panel wb-shrine-hero">' +
      '<div><span class="pill" style="background:rgba(250,204,21,0.22);border:1px solid #facc15;color:#fef08a;">⚡ THÁNH ĐIỆN LINH VỆ SĨ</span>' +
      '<div class="wb-guardian-stage"><div class="wb-halo-ring"></div><div class="wb-halo-core"></div>' + petImg + '</div>' +
      '<div style="font-size:19px;font-weight:900;color:#fef08a;">' + escapeHtml(meta.name.toUpperCase()) + ' · LV.' + curLv + '</div>' +
      '<div style="color:#facc15;font-size:15px;letter-spacing:3px;margin:2px 0 6px 0;">' + stars + '</div></div>' +
      '<div style="width:100%;max-width:460px;">' +
        '<div style="display:flex;justify-content:space-between;font-size:12px;color:#fde68a;"><span>✨ Linh Khí Tu Luyện</span><b>' + fmtGold(afk.exp) + '/' + fmtGold(afk.expCap) + (afk.upgradeDiscPct ? (' (-' + afk.upgradeDiscPct + '%)') : '') + '</b></div>' +
        '<div class="wb-exp-bar"><div class="wb-exp-fill" style="width:' + Math.min(100, afk.expPct || 15) + '%;"></div></div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin-top:9px;">' +
          '<button type="button" class="btn v4-btn-cta btn-yellow" data-act="v4ClaimAfkJar">🏺 Thu Hũ AFK (' + fmtGold(afk.effRate || 20) + 'V/h)</button>' +
          '<button type="button" class="btn v4-btn-thin btn-green" data-act="openPetSanctuary">⚡ 24 Vệ Sĩ &amp; Độ Kiếp</button>' +
          ((parseInt(inv.ITM2, 10) || 0) > 0 ? '<button type="button" class="btn v4-btn-thin btn-blue" data-act="useBaloAnyItem" data-id="ITM2">🍡 Linh Đan (x' + inv.ITM2 + ')</button>' : '') +
        '</div></div></div>' +
    '<div class="wb-glass-panel">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><b style="color:#fef08a;font-size:14px;">🐉 BỘ 24 LINH VỆ SĨ (' + (ps.ownedCount || 1) + '/24)</b><button type="button" class="btn v4-btn-ico btn-yellow" data-act="openPetSanctuary">Mở 24 →</button></div>' +
      '<div class="wb-pet-mini-grid">' + grid9 + '</div>' +
      '<div style="margin-top:8px;padding:7px 9px;background:rgba(15,23,42,0.82);border:1px dashed rgba(250,204,21,0.45);border-radius:9px;font-size:11.5px;color:#fde68a;">🏆 <b>7 Bộ Combo:</b> +5% Hũ Tụ Bảo AFK/bộ (max +35%) · Mốc 25 / 50 / 80 nhận Siêu Rương!</div>' +
    '</div></div>';
}

function getAllWbMarketItems_() {
  return (typeof BASIC_ITEMS_S16 !== 'undefined' ? BASIC_ITEMS_S16 : []).concat(typeof SPELLS_15_S16 !== 'undefined' ? SPELLS_15_S16 : []);
}

function openWbMarketDetailModal_(itemId) {
  var it = getAllWbMarketItems_().find(function (x) { return x.id === itemId; });
  if (!it) return;
  var inv = (AppState.profile && AppState.profile.inventory) || {}, gold = (AppState.profile && AppState.profile.gold) || 0;
  var prBase = getRuleNum(it.costKey, 2000);
  var prInfo = (typeof getEffectivePriceFE === 'function') ? getEffectivePriceFE(prBase, true, true, it.id) : { finalPrice: prBase, discPct: 0 };
  var pr = prInfo.finalPrice || prBase, afterGold = gold - pr, qty = parseInt(inv[it.id], 10) || 0;
  var rar = (typeof getItemRarityMeta === 'function') ? getItemRarityMeta(it.id) : { label: 'Hiếm', badgeCls: 'rar-badge rare', cls: 'rar-rare' };
  var ic = typeof s16ItemIconHtml === 'function' ? s16ItemIconHtml(it.id, 'mkt-insp-hero-img') : '✨';
  var guideHtml = (typeof renderKidGuideBoxHtml_ === 'function' && typeof KID_GUIDES_S16 !== 'undefined' && KID_GUIDES_S16[it.id])
    ? renderKidGuideBoxHtml_(it.id, false)
    : '<div class="neo-card" style="background:#f8fafc;font-size:14px;line-height:1.55;">' + escapeHtml(it.desc || '') + '</div>';
  var body = '<div style="max-width:760px;margin:0 auto;">' +
    '<div class="mkt-insp-stage ' + rar.cls + '" style="padding:16px;margin-bottom:12px;text-align:center;">' + ic +
      '<div style="font-size:20px;font-weight:900;color:#0f172a;margin-top:6px;">' + escapeHtml(it.name) + '</div>' +
      '<div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-top:6px;">' +
        '<span class="' + rar.badgeCls + '">✦ ' + escapeHtml(rar.label) + '</span>' +
        '<span class="pill" style="background:#111;color:#facc15;">Giá: ' + fmtGold(pr) + 'V' + (prInfo.discPct ? (' (-' + prInfo.discPct + '%)') : '') + '</span>' +
        '<span class="pill" style="background:#dcfce7;color:#14532d;">Trong Balo: x' + qty + '</span>' +
      '</div></div>' + guideHtml +
    '<div class="neo-card" style="background:#fffbeb;border-color:#d97706;margin-top:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '<div style="font-size:13px;font-weight:800;color:#78350f;">Ví: <b>' + fmtGold(gold) + 'V</b> · Sau mua: <b style="color:' + (afterGold >= 0 ? '#15803d' : '#dc2626') + ';">' + fmtGold(afterGold) + 'V</b></div>' +
      '<button type="button" class="btn v4-btn-cta ' + (gold < pr ? 'btn-disabled' : 'btn-yellow') + '" data-act="buyShopToBalo" data-id="' + escapeHtml(it.id) + '" data-ck="' + escapeHtml(it.costKey || '') + '" data-fb="' + prBase + '">🛒 Chốt Đơn (' + fmtGold(pr) + 'V)</button>' +
    '</div></div>';
  AppUI.openModal('🏮 CHI TIẾT BẢO BỐI — ' + it.name, body, '#1e1b4b', '#fef08a', '<button type="button" class="btn v4-btn-thin btn-blue" data-act="openMarket">🏪 Kho VIP &amp; Flash Sale</button>');
}

function renderWbHallMarket_(p) {
  var flt = V4WorldBClock.mktFilter || 'ALL', allItems = getAllWbMarketItems_();
  var list = allItems.filter(function (it) {
    if (flt === 'STUDY') return /^(COMBO_SCHOLAR|GR_|FC_|ITM2|ITM3|ITM5)/.test(it.id);
    if (flt === 'PVP') return /^SP_/.test(it.id);
    return true;
  });
  var fBar = [['ALL', '✨ Tất cả (' + allItems.length + ')'], ['STUDY', '📜 5 Bùa Ngũ Hành'], ['PVP', '🛡️ PvP & Phòng Thủ']].map(function (t) {
    return '<button type="button" class="btn v4-btn-thin ' + (flt === t[0] ? 'btn-yellow' : '') + '" style="' + (flt === t[0] ? '' : 'background:rgba(15,23,48,0.9);color:#e2e8f0;') + '" data-act="wbMktFilt" data-val="' + t[0] + '">' + t[1] + '</button>';
  }).join('');
  var cards = list.map(function (it) {
    var pr = getRuleNum(it.costKey, 2000), ic = typeof s16ItemIconHtml === 'function' ? s16ItemIconHtml(it.id, '') : '✨';
    return '<button type="button" class="wb-item-card' + (/^(COMBO_SCHOLAR|GR_SEAL)/.test(it.id) ? ' rar-gold' : '') + '" data-act="wbMktOpenItem" data-id="' + escapeHtml(it.id) + '">' + ic +
      '<div style="font-size:12.5px;font-weight:800;color:#fef08a;line-height:1.25;">' + escapeHtml(it.name) + '</div>' +
      '<div style="width:100%;display:flex;justify-content:space-between;align-items:center;border-top:1px dashed rgba(250,204,21,0.3);padding-top:5px;font-size:11.5px;"><b style="color:#facc15;">💰 ' + fmtGold(pr) + 'V</b><span style="color:#93c5fd;">Chi tiết →</span></div></button>';
  }).join('');
  return '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:10px;">' +
    '<div class="v4-hscroll">' + fBar + '</div>' +
    '<button type="button" class="btn v4-btn-ico btn-blue" data-act="openMarket">👑 VIP</button></div>' +
    '<div class="wb-mkt-grid-4">' + cards + '</div>';
}

function renderWbHallBalo_(p, pv) {
  var inv = (p && p.inventory) || {}, gold = (p && p.gold) || 0, mTab = V4WorldBClock.baloMobTab || 'chests';
  var cSt = typeof getChestStateFE_ === 'function' ? getChestStateFE_(pv) : { daily: 0, quest: 0, vip2Bag: 0, vip3Bag: 0, tycoon: 0, keys: 0 };
  var bi = typeof getChestBagInfoFE_ === 'function' ? getChestBagInfoFE_(cSt) : { cap: 5, extra: 0, nextExpand: { step: 1, add: 2, cost: 8000 } };
  var allMeta = typeof getBaloCatalog_ === 'function' ? getBaloCatalog_() : [];
  var owned = allMeta.filter(function (it) { return (parseInt(inv[it.id], 10) || 0) > 0; });
  var sel = owned.find(function (x) { return x.id === V4WorldBClock.baloSelId; }) || owned[0] || null;
  if (sel) V4WorldBClock.baloSelId = sel.id;
  var bagGrid = owned.slice(0, 9).map(function (it) {
    var ic = typeof s16ItemIconHtml === 'function' ? s16ItemIconHtml(it.id, '') : '✨';
    return '<button type="button" class="wb-pet-cell' + (sel && sel.id === it.id ? ' active' : '') + '" data-act="wbBaloSel" data-id="' + escapeHtml(it.id) + '">' + ic +
      '<div style="font-size:11px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;width:100%;">' + escapeHtml(it.name) + '</div>' +
      '<div style="font-size:10.5px;color:#facc15;">x' + inv[it.id] + '</div></button>';
  }).join('') || '<div style="grid-column:1/-1;padding:18px;text-align:center;color:#cbd5e1;font-size:12.5px;">Hành trang trống — ghé 🏮 Chợ Đen sắm bảo bối nhé!</div>';

  var chests = [
    { img: 'chest_daily', name: 'Chuyên Cần', cnt: cSt.daily || 0, kind: 'daily' },
    { img: 'chest_quest', name: 'Nhiệm Vụ', cnt: cSt.quest || 0, kind: 'chests' },
    { img: 'chest_vip2', name: 'Phú Hào V2', cnt: cSt.vip2Bag || 0, kind: 'chests' },
    { img: 'chest_vip', name: 'Đế Vương V3', cnt: cSt.vip3Bag || 0, kind: 'chests' }
  ].map(function (ch) {
    var imgH = typeof s16ArtImg === 'function' ? s16ArtImg(ch.img, '', ch.name, '🎁') : '🎁';
    return '<div class="wb-chest-slot">' + imgH + '<div style="font-size:11px;font-weight:800;color:#fef08a;">' + ch.name + '</div>' +
      '<div style="font-size:10.5px;color:#93c5fd;margin:1px 0 4px 0;">x' + ch.cnt + '</div>' +
      '<button type="button" class="btn v4-btn-ico btn-yellow" style="width:100%;" data-act="wbOpenChestSlot" data-kind="' + ch.kind + '">🗝️ Mở</button></div>';
  }).join('');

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
      if (lPos < expRem) slots30.push('<div class="wb-vslot locked" data-act="expandChestBag" title="Mở rộng ô Kho Rương"><span>🔒</span><span>' + (stepLbls[(bi.extra || 0) + lPos] || 'Mở') + '</span></div>');
      else slots30.push('<div class="wb-vslot locked-vip" data-act="openMarket" title="Mở khi lên VIP"><span>👑</span><span>' + (sIdx >= 28 ? 'VIP3' : (sIdx >= 26 ? 'VIP2' : 'VIP1')) + '</span></div>');
    }
  }
  var nxt = bi.nextExpand;
  var expCta = nxt ? '<button type="button" class="btn v4-btn-thin ' + (gold < (nxt.finalCost || nxt.cost) ? 'btn-disabled' : 'btn-yellow') + '" data-act="expandChestBag">🔓 Mở Nấc ' + nxt.step + '/7 (+' + nxt.add + ' ô · ' + fmtGold(nxt.finalCost || nxt.cost) + 'V)</button>' : '<span class="pill" style="background:#16a34a;color:#fff;">✅ MAX 7/7</span>';

  return '<div class="wb-balo-mob-switch">' +
      '<button type="button" class="btn v4-btn-thin ' + (mTab === 'items' ? 'btn-yellow' : '') + '" style="' + (mTab === 'items' ? '' : 'background:rgba(15,23,48,0.9);color:#e2e8f0;') + '" data-act="wbBaloTab" data-tab="items">🎒 Hành Trang (' + owned.length + ')</button>' +
      '<button type="button" class="btn v4-btn-thin ' + (mTab === 'chests' ? 'btn-yellow' : '') + '" style="' + (mTab === 'chests' ? '' : 'background:rgba(15,23,48,0.9);color:#e2e8f0;') + '" data-act="wbBaloTab" data-tab="chests">🎁 Kho 30 Rương (' + bagItems.length + '/' + (bi.cap || 5) + ')</button>' +
    '</div><div class="wb-split-eq">' +
    '<div class="wb-glass-panel wb-balo-col' + (mTab !== 'items' ? ' mob-hidden' : '') + '">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><b style="color:#fef08a;font-size:13.5px;">🎒 NGĂN 1 — HÀNH TRANG (' + owned.length + ')</b><button type="button" class="btn v4-btn-ico btn-blue" data-act="openBalo">Mở Full</button></div>' +
      '<div class="wb-pet-mini-grid">' + bagGrid + '</div>' +
      (sel ? ('<div style="margin-top:8px;padding:9px;background:rgba(15,23,42,0.88);border-radius:10px;border:1px solid #f59e0b;"><div style="font-size:13px;font-weight:800;color:#fef08a;">' + escapeHtml(sel.name) + ' (x' + inv[sel.id] + ')</div><div style="font-size:11.5px;color:#cbd5e1;margin:3px 0 7px 0;">' + escapeHtml(sel.desc || '') + '</div><button type="button" class="btn v4-btn-cta btn-green" style="width:100%;" data-act="useBaloAnyItem" data-id="' + escapeHtml(sel.id) + '">✨ Kích Hoạt Ngay</button></div>') : '') +
    '</div>' +
    '<div class="wb-glass-panel wb-balo-col' + (mTab !== 'chests' ? ' mob-hidden' : '') + '">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:5px;margin-bottom:7px;"><b style="color:#fef08a;font-size:13.5px;">🎁 NGĂN 2 — ĐÀI RƯƠNG (' + bagItems.length + '/' + (bi.cap || 5) + ')</b><div style="display:flex;gap:4px;"><button type="button" class="btn v4-btn-ico btn-purple" data-act="buyRoyalKey">🗝️ x' + (cSt.keys || 0) + '</button><button type="button" class="btn v4-btn-ico btn-yellow" data-act="openBaloChests">Full</button></div></div>' +
      '<div class="wb-chest-tier-4">' + chests + '</div>' +
      '<div style="font-size:11.5px;font-weight:800;color:#fde68a;">📦 KHO 30 Ô RƯƠNG (Chạm 🔒 mua mở rộng):</div>' +
      '<div class="wb-vault-30">' + slots30.join('') + '</div>' +
      '<div class="v4-hscroll">' + expCta + '<button type="button" class="btn v4-btn-thin btn-green" data-act="openFreeChestGuide">🎁 Rương Free</button></div>' +
    '</div></div>';
}

function renderWbHallBoss_(p, pv) {
  var dc = AppState.dashboardCache || {}, tr = (pv && pv.treasury) || {};
  var wb = tr.worldBoss || (pv && pv.worldBoss) || { hp: 20000, maxHp: 20000, cycle: 1, topContributors: [] };
  var pool = tr.pool || Math.max(0, (dc.totalTax || 0) + ((pv && pv.lottoPool) || 0));
  var tier = pool >= 200000 ? 5 : (pool >= 100000 ? 4 : (pool >= 50000 ? 3 : (pool >= 20000 ? 2 : 1)));
  var hpPct = Math.max(0, Math.min(100, Math.round((wb.hp * 100) / Math.max(1, wb.maxHp || 20000))));
  var topSrc = (wb.topContributors && wb.topContributors.length) ? wb.topContributors.map(function (c) { return { name: c.name, valTxt: c.pct + '%' }; })
    : ((dc.topGold && dc.topGold.length ? dc.topGold : (AppState.students || []).filter(function (s) { return s.id !== 'T11' && s.status !== 'PAUSED'; })).slice().sort(function (a, b) { return (b.gold || 0) - (a.gold || 0); }).slice(0, 5).map(function (s) { return { name: s.name, valTxt: fmtGold(s.gold || 0) + 'V' }; }));
  var topRows = topSrc.map(function (s, i) {
    return '<div style="display:flex;justify-content:space-between;padding:6px 8px;border-radius:8px;background:rgba(15,23,42,0.84);border:1px solid rgba(250,204,21,0.32);margin-bottom:5px;font-size:12.5px;"><span><b>#' + (i + 1) + '</b> ' + escapeHtml(s.name) + '</span><b style="color:#facc15;">' + escapeHtml(s.valTxt) + '</b></div>';
  }).join('') || '<div style="font-size:12px;color:#cbd5e1;">Đang cập nhật bảng xếp hạng...</div>';
  var bf = (pv && pv.activeBuffs) || {}, hasShield = !!(bf.peaceShield && bf.peaceShield.hp > 0);

  return '<div class="wb-split-2">' +
    '<div class="wb-glass-panel">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
        '<span class="pill" style="background:#991b1b;color:#fef08a;border:1px solid #facc15;">🐉 BOSS TỤ BẢO BỒN · KỲ #' + (wb.cycle || 1) + '</span>' +
        '<button type="button" class="btn v4-btn-ico" style="background:#fff;color:#0f172a;" data-act="openTreasuryLog">📜 Sổ Khố</button></div>' +
      '<div class="wb-tbb-stage" data-act="openTbbTierGuide" title="Bấm xem 5 Cấp Tụ Bảo Bồn">' +
        '<div class="wb-tbb-halo"></div><div class="wb-tbb-mouth-glow"></div>' +
        '<img class="wb-tbb-pot-img" src="assets/tbb_pot_hero.webp" alt="Tụ Bảo Bồn Cấp ' + tier + '">' +
        '<div class="wb-tbb-dragon-wrap"><img class="wb-tbb-dragon-img" src="assets/tbb_dragon_fly.webp" alt="Thần Long Vàng Bay Lượn"></div>' +
        '<span class="wb-tbb-lv-pill">🏺 CẤP ' + tier + '/5 ⓘ</span>' +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:800;color:#fef08a;"><span>🔥 HP Phong Ấn</span><span>' + fmtGold(wb.hp) + '/' + fmtGold(wb.maxHp || 20000) + ' (' + hpPct + '%)</span></div>' +
      '<div class="wb-boss-hp-wrap"><div class="wb-boss-hp-fill" style="width:' + hpPct + '%;"></div></div>' +
      '<div style="font-size:12.5px;color:#fde68a;margin-bottom:9px;">🏺 Quỹ Thưởng: <b style="color:#facc15;font-size:16px;">' + fmtGold(pool) + 'V</b> · Vỡ Ấn chia 75% Hũ</div>' +
      '<div class="grid-2" style="gap:7px;">' +
        '<button type="button" class="btn v4-btn-cta btn-red" data-act="openBossBuy" data-tier="STD">⚔️ Đột Kích (' + fmtGold(getRuleNum('BOSS_RAID_STD_COST', 6000)) + 'V)</button>' +
        '<button type="button" class="btn v4-btn-cta btn-yellow" data-act="openBossBuy" data-tier="VIP">🔥 Đại Gia (' + fmtGold(getRuleNum('BOSS_RAID_VIP_COST', 11000)) + 'V)</button>' +
      '</div></div>' +
    '<div style="display:flex;flex-direction:column;gap:10px;">' +
      '<div class="wb-glass-panel"><b style="color:#fef08a;font-size:13.5px;display:block;margin-bottom:7px;">🏆 ' + ((wb.topContributors && wb.topContributors.length) ? 'TOP CÔNG THẦN PHÁ ẤN' : 'TOP PHÚ HÀO HOÀNG CUNG') + '</b>' + topRows + '</div>' +
      '<div class="wb-glass-panel"><b style="color:#fef08a;font-size:13.5px;display:block;margin-bottom:5px;">🛡️ ĐẤU TRƯỜNG PVP &amp; PHONG THẦN</b>' +
        '<div style="font-size:12px;color:#cbd5e1;margin-bottom:7px;">Khiên Bảo Hộ: <b style="color:' + (hasShield ? '#4ade80' : '#fca5a5') + ';">' + (hasShield ? ('BẬT (' + bf.peaceShield.hp + ' Giáp)') : 'Chưa bật') + '</b></div>' +
        '<div class="grid-2" style="gap:6px;"><button type="button" class="btn v4-btn-thin btn-yellow" data-act="openVoLamHub">⚔️ Võ Lâm 1v1</button><button type="button" class="btn v4-btn-thin btn-blue" data-act="openLB">🏆 Phong Thần</button></div></div>' +
    '</div></div>';
}

function wbBuildActiveHallHtml_(p, pv) {
  var h = V4WorldBClock.hall || 'sanctuary';
  return h === 'market' ? renderWbHallMarket_(p) : (h === 'balo' ? renderWbHallBalo_(p, pv) : (h === 'boss' ? renderWbHallBoss_(p, pv) : renderWbHallSanctuary_(p, pv)));
}

function wbPatchHallInPlace_() {
  var inner = document.getElementById('s16WbSceneInner'), bgEl = document.getElementById('s16WbBgAnim');
  if (!inner) { renderCurrentScreen(); return; }
  var p = AppState.profile || { gold: 0, inventory: {} }, pv = AppState.pvpState || {}, h = V4WorldBClock.hall || 'sanctuary';
  if (bgEl) bgEl.className = 'wb-bg-anim wb-bg-' + h;
  inner.innerHTML = wbBuildActiveHallHtml_(p, pv);
  document.querySelectorAll('[data-act="wbSwitchHall"]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-hall') === h); });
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
  var hall = V4WorldBClock.hall || 'sanctuary', gold = (p && p.gold) || 0;
  var clockTxt = lim > 0 ? ('⏳ ' + fmtWbClock_(Math.max(0, lim * 60 - V4WorldBClock.secToday))) : ('⏱️ ' + fmtWbClock_(V4WorldBClock.secToday));
  var tabs = [['sanctuary', '🏛️ Thánh Điện', '🏛️ Vệ Sĩ'], ['market', '🏮 Chợ Đen', '🏮 Chợ Đen'], ['balo', '🎒 Túi Đồ & Rương', '🎒 Túi Đồ'], ['boss', '🐉 Boss & PvP', '🐉 Boss']];

  return '<div class="wb-palace-full">' +
    '<div class="wb-nav-top">' +
      '<button type="button" class="btn v4-btn-ico btn-blue" data-act="v4GoWorldA">← <span class="v4-mob-hide">Bàn </span>Học</button>' +
      '<div class="wb-nav-tabs">' + tabs.map(function (t) { return '<button type="button" class="wb-tab-btn' + (hall === t[0] ? ' active' : '') + '" data-act="wbSwitchHall" data-hall="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div class="wb-hud-right">' +
        '<span class="wb-gold-pill">💰 ' + fmtGold(gold) + 'V</span>' +
        '<span id="s16WbClockPill" class="wb-clock-pill">' + escapeHtml(clockTxt) + '</span>' +
        '<button type="button" class="btn v4-btn-ico ' + (AppState.liteMode ? 'btn-green' : '') + '" style="' + (AppState.liteMode ? '' : 'background:rgba(15,23,48,0.9);color:#fef08a;') + '" data-act="toggleLite" title="Bật/tắt chế độ Máy Yếu">⚡</button>' +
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
}

function handleV4WorldBClick(act, el) {
  if (act === 'wbSwitchHall') { V4WorldBClock.hall = el.getAttribute('data-hall') || 'sanctuary'; wbPatchHallInPlace_(); return true; }
  if (act === 'wbMktFilt') { V4WorldBClock.mktFilter = el.getAttribute('data-val') || 'ALL'; wbPatchHallInPlace_(); return true; }
  if (act === 'wbMktOpenItem') { openWbMarketDetailModal_(el.getAttribute('data-id') || ''); return true; }
  if (act === 'wbBaloSel') { V4WorldBClock.baloSelId = el.getAttribute('data-id') || ''; wbPatchHallInPlace_(); return true; }
  if (act === 'wbBaloTab') { V4WorldBClock.baloMobTab = el.getAttribute('data-tab') || 'chests'; wbPatchHallInPlace_(); return true; }
  if (act === 'wbOpenChestSlot') {
    if (el.getAttribute('data-kind') === 'daily' && typeof runNewChestAnimStage_ === 'function') runNewChestAnimStage_({ mode: 'chestAction', action: 'openDailyChest', studentId: AppState.studentId }, 'ĐANG KHAI MỞ RƯƠNG CHUYÊN CẦN...');
    else if (typeof openBaloVltkModal === 'function') openBaloVltkModal('chests');
    return true;
  }
  return false;
}
