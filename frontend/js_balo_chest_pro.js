// =========================================================================
// FILE: js_balo_chest_pro.js | S16 v1.04 (DOT 4: SMART BALO SHOWCASE + 30-SLOT CHEST SPLIT-VIEW)
// =========================================================================

var BaloProState = {
  search: '',
  sort: 'RARITY_DESC',
  ownedList: [],
  chestData: null
};

function enrichOwnedBaloItem_(x) {
  var rar = (typeof getItemRarityMeta === 'function')
    ? getItemRarityMeta(x.id)
    : { tier: 'common', rank: 1, label: 'Thường', cls: 'rar-common', badgeCls: 'rar-badge common' };
  var baseC = getRuleNum(x.costKey, x.fbCost || 1200);
  var sellP = (typeof calcSellBackPriceFE === 'function') ? calcSellBackPriceFE(baseC) : Math.floor(baseC * 0.32);
  return Object.assign({}, x, { rar: rar, sellP: sellP });
}

function filterAndSortBaloOwned_(list) {
  var filt = (typeof BaloVltkState !== 'undefined' && BaloVltkState.filter) ? BaloVltkState.filter : 'ALL';
  var q = (typeof stripVN === 'function') ? stripVN(BaloProState.search || '').trim() : String(BaloProState.search || '').toLowerCase().trim();
  var srt = BaloProState.sort || 'RARITY_DESC';
  var out = (list || []).filter(function (x) {
    if (filt === 'NOW' && x.ic.useKind !== 'NOW') return false;
    if (filt === 'SIT' && x.ic.useKind !== 'SIT') return false;
    if (filt === 'COMBO' && !x.ic.combo) return false;
    if (q) {
      var hay = (typeof stripVN === 'function') ? stripVN(x.name + ' ' + x.desc + ' ' + x.rar.label + ' ' + (x.ic.elLbl || '')) : (x.name + ' ' + x.desc).toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  });
  if (srt === 'RARITY_DESC') out.sort(function (a, b) { return (b.rar.rank - a.rar.rank) || (b.qty - a.qty); });
  else if (srt === 'QTY_DESC') out.sort(function (a, b) { return (b.qty - a.qty) || (b.rar.rank - a.rar.rank); });
  else if (srt === 'NAME_ASC') out.sort(function (a, b) { return String(a.name || '').localeCompare(String(b.name || ''), 'vi'); });
  return out;
}

function renderBaloCardProHtml_(x, isSel, activeCombo) {
  var isNew = (typeof BaloVltkState !== 'undefined' && BaloVltkState.justBoughtId === x.id);
  var isMate = !isSel && activeCombo && x.ic.combo === activeCombo;
  var cleanName = String(x.name || '').replace(/^[^\w\u00C0-\u1EF9]+\s*/, '');
  var tagR = isNew ? '<span class="mkt-sc-tag sale">MỚI</span>' : (x.ic.combo ? '<span class="mkt-sc-tag" style="background:#FEF08A;color:#9A3412;">★ Combo</span>' : '');
  return '<div class="mkt-sc-card ' + x.rar.cls + (isSel ? ' sel' : '') + (isMate ? ' combo-lit' : '') + '" data-act="baloSel" data-id="' + escapeHtml(x.id) + '" title="' + escapeHtml(x.name) + '">' +
    '<div>' +
      '<div class="mkt-sc-top"><span class="' + x.rar.badgeCls + '">' + escapeHtml(x.rar.label) + '</span>' + tagR + '</div>' +
      '<div class="mkt-sc-art">' + s16ItemIconHtml(x.id, 'mkt-sc-img') + '<span class="balo-qty-pill">x' + x.qty + '</span></div>' +
      '<div class="mkt-sc-name">' + escapeHtml(cleanName || x.name) + '</div>' +
    '</div>' +
    '<div style="padding-top:6px;border-top:1px dashed rgba(28,25,23,0.14);text-align:center;font-size:11.5px;font-weight:900;color:var(--ds-muted);">' + escapeHtml(x.ic.elLbl || 'Pháp Bảo') + '</div>' +
  '</div>';
}

function buildBaloInspectorHtml_(selObj, isSheet) {
  if (!selObj) return '<div style="text-align:center;padding:24px;color:var(--ds-muted);font-weight:800;">Chọn 1 vật phẩm bên trái để xem công dụng, sử dụng hoặc bán lại!</div>';
  var useLbl = (typeof getBaloUseBtnLabel_ === 'function') ? getBaloUseBtnLabel_(selObj.id, selObj.ic.useKind) : '⚡ SỬ DỤNG NGAY';
  var useBtn = '<button type="button" class="btn ' + (selObj.ic.useKind === 'SIT' ? 'btn-blue' : 'btn-red') + ' mkt-insp-cta" data-act="useBaloAnyItem" data-id="' + escapeHtml(selObj.id) + '">' + useLbl + '</button>';
  var guideHtml = (typeof renderKidGuideBoxHtml_ === 'function' && typeof KID_GUIDES_S16 !== 'undefined' && KID_GUIDES_S16[selObj.id])
    ? renderKidGuideBoxHtml_(selObj.id, true)
    : ('<div class="mkt-insp-desc">' + escapeHtml(selObj.desc) + '</div>');
  var sellRow = selObj.noSell
    ? '<div style="font-size:12px;font-weight:900;color:#b45309;text-align:center;">👑 Siêu phẩm quý hiếm — giữ lại trang bị cực mạnh!</div>'
    : ('<div class="vltk-sell-sep"><span style="font-size:12px;font-weight:800;color:var(--ds-muted);">Dư không dùng hết?</span><button type="button" class="btn btn-sm btn-yellow" data-act="sellBaloItem" data-id="' + escapeHtml(selObj.id) + '" data-name="' + escapeHtml(selObj.name) + '" data-val="' + selObj.sellP + '">💰 BÁN 1 CÁI (+' + fmtGold(selObj.sellP) + 'V)</button></div>');
  var heroCls = isSheet ? 'mkt-sheet-hero-img' : 'mkt-insp-hero-img';
  return '<div class="mkt-insp-stage ' + selObj.rar.cls + '">' +
      s16ItemIconHtml(selObj.id, heroCls) +
      '<div class="mkt-insp-title">' + escapeHtml(selObj.name) + '</div>' +
      '<div class="mkt-insp-meta"><span class="' + selObj.rar.badgeCls + '">✦ ' + escapeHtml(selObj.rar.label) + '</span><span class="pill" style="background:#1C1917;color:#FACC15;">' + escapeHtml(selObj.ic.elLbl) + '</span><span class="pill" style="background:#dcfce7;color:#14532d;">Đang có: x' + selObj.qty + '</span></div>' +
    '</div>' + guideHtml + (isSheet ? '' : useBtn) + sellRow;
}

function openMobileBaloShowcaseSheet_(itemId) {
  var selObj = BaloProState.ownedList.find(function (x) { return x.id === itemId; });
  if (!selObj) return;
  var useLbl = (typeof getBaloUseBtnLabel_ === 'function') ? getBaloUseBtnLabel_(selObj.id, selObj.ic.useKind) : '⚡ SỬ DỤNG NGAY';
  var body = '<div style="display:flex;flex-direction:column;gap:10px;">' + buildBaloInspectorHtml_(selObj, true) + '</div>';
  var foot = '<button type="button" class="btn ' + (selObj.ic.useKind === 'SIT' ? 'btn-blue' : 'btn-red') + ' mkt-insp-cta" data-act="useBaloAnyItem" data-id="' + escapeHtml(selObj.id) + '">' + useLbl + '</button>';
  if (typeof AppUI.openSheet === 'function') AppUI.openSheet('✨ ' + selObj.name, body, '#581c87', '#fef08a', foot, '', { group: 'BALO_ITEM_' + selObj.id });
  else AppUI.openModal('✨ ' + selObj.name, body, '#581c87', '#fef08a', foot);
}

function updateBaloProViewOnly_() {
  var shown = filterAndSortBaloOwned_(BaloProState.ownedList);
  var selObj = shown.find(function (x) { return x.id === BaloVltkState.selectedId; }) || shown[0] || null;
  if (selObj) BaloVltkState.selectedId = selObj.id;
  var activeCombo = selObj && selObj.ic.combo ? selObj.ic.combo : '';

  var gridEl = document.getElementById('s16BaloGridArea');
  if (gridEl) {
    gridEl.innerHTML = shown.length
      ? shown.map(function (x) { return renderBaloCardProHtml_(x, selObj && selObj.id === x.id, activeCombo); }).join('')
      : '<div class="neo-card" style="grid-column:1/-1;text-align:center;padding:22px;font-weight:800;color:var(--ds-muted);">Không tìm thấy vật phẩm khớp bộ lọc — bấm <b>Tất cả</b> hoặc ghé Chợ Đen mua thêm nhé!</div>';
  }
  var inspEl = document.getElementById('s16BaloInspArea');
  if (inspEl) inspEl.innerHTML = buildBaloInspectorHtml_(selObj, false);
  var cntEl = document.getElementById('s16BaloCountPill');
  if (cntEl) cntEl.textContent = shown.length + '/' + BaloProState.ownedList.length + ' loại';
}

function renderBaloItemsProHtml_(ownedRaw) {
  BaloProState.ownedList = (ownedRaw || []).map(enrichOwnedBaloItem_);
  var shown = filterAndSortBaloOwned_(BaloProState.ownedList);
  var selObj = shown.find(function (x) { return x.id === BaloVltkState.selectedId; }) || shown[0] || null;
  if (selObj) BaloVltkState.selectedId = selObj.id;
  var activeCombo = selObj && selObj.ic.combo ? selObj.ic.combo : '';
  var filt = BaloVltkState.filter || 'ALL';

  var fChips = [
    ['ALL', 'Tất cả (' + BaloProState.ownedList.length + ')'],
    ['NOW', '⚡ Dùng Ngay'],
    ['SIT', '⚔️ Thi / Sổ Đen'],
    ['COMBO', '🔥 Siêu Ghép 3']
  ];
  var sortOpts = [
    ['RARITY_DESC', '✦ Độ hiếm ↓'],
    ['QTY_DESC', '📦 Số lượng ↓'],
    ['NAME_ASC', '🔤 Tên A–Z']
  ];

  var smartBar = '<div class="mkt-smart-bar">' +
    '<div class="mkt-search-row">' +
      '<div class="mkt-search-wrap">' +
        '<input id="s16BaloSearch" class="mkt-search-inp" type="search" value="' + escapeHtml(BaloProState.search) + '" placeholder="🔎 Tìm nhanh trong Túi Đồ..." autocomplete="off">' +
        (BaloProState.search ? '<button type="button" class="mkt-search-clr" data-act="baloClearSearch" title="Xóa tìm kiếm">✕</button>' : '') +
      '</div>' +
      '<select id="s16BaloSort" class="mkt-sort-sel" aria-label="Sắp xếp túi đồ">' +
        sortOpts.map(function (sp) { return '<option value="' + sp[0] + '"' + (BaloProState.sort === sp[0] ? ' selected' : '') + '>' + sp[1] + '</option>'; }).join('') +
      '</select>' +
    '</div>' +
    '<div class="mkt-filter-row">' +
      '<span id="s16BaloCountPill" class="pill" style="background:#fff;color:var(--ds-accent-purple);flex-shrink:0;">' + shown.length + '/' + BaloProState.ownedList.length + ' loại</span>' +
      fChips.map(function (f) {
        return '<button type="button" class="mkt-chip' + (filt === f[0] ? ' active' : '') + '" data-act="baloFilt" data-f="' + f[0] + '">' + f[1] + '</button>';
      }).join('') +
    '</div></div>';

  var comboBox = (typeof renderComboNudgeHtml === 'function') ? ('<div style="margin-top:10px;">' + renderComboNudgeHtml('balo') + '</div>') : '';
  if (!BaloProState.ownedList.length) {
    return smartBar + '<div class="neo-card" style="text-align:center;padding:24px;font-weight:800;color:var(--ds-muted);">Túi Đồ đang trống! Ghé Chợ Đen săn Bùa Ngũ Hành và Vật Phẩm nhé.</div>' + comboBox;
  }

  var cardsHtml = shown.length
    ? shown.map(function (x) { return renderBaloCardProHtml_(x, selObj && selObj.id === x.id, activeCombo); }).join('')
    : '<div class="neo-card" style="grid-column:1/-1;text-align:center;padding:22px;font-weight:800;color:var(--ds-muted);">Không có vật phẩm khớp bộ lọc hiện tại!</div>';

  return smartBar +
    '<div class="mkt-split-shell">' +
      '<div id="s16BaloGridArea" class="mkt-showcase-grid">' + cardsHtml + '</div>' +
      '<aside id="s16BaloInspArea" class="mkt-inspector-panel">' + buildBaloInspectorHtml_(selObj, false) + '</aside>' +
    '</div>' + comboBox;
}

// =========================================================================
// NGAN 2: KHO RUONG 30 O THONG MINH (PC SPLIT-VIEW 6x5 + LIVE DROP % | MOBILE 5x6 0-SCROLL)
// =========================================================================
function buildChestProbMiniHtml_(kind, cSt, vipTier) {
  var pt = (cSt && cSt.probTables) || (typeof CHEST_PROB_FALLBACK_S16 !== 'undefined' ? CHEST_PROB_FALLBACK_S16 : {});
  var rows = [];
  if (kind === 'daily') rows = (pt.daily || []).map(function (r) { return [r.pct + '%', r.tier + ': ' + r.desc]; });
  else if (kind === 'vip2') rows = (pt.vip2 || []).map(function (r) { return [r.pct + '%', r.tier + ': ' + r.desc]; });
  else if (kind === 'vip3') rows = (pt.vip3 || []).map(function (r) { return [r.pct + '%', r.tier + ': ' + r.desc]; });
  else if (kind === 'tycoon') rows = [['100%', 'Phiếu Co-Pay giảm 40–50% (48h) + Mảnh Siêu Combo cực hiếm!']];
  else {
    var vk = 'v' + Math.max(0, Math.min(3, parseInt(vipTier, 10) || 0));
    rows = (pt.quest || []).map(function (r) { return [(r[vk] !== undefined ? r[vk] : r.v0) + '%', r.name + ': ' + r.desc]; });
  }
  return '<div class="chest-prob-mini"><div style="font-size:11.5px;font-weight:900;color:var(--ds-ink);">📊 TỶ LỆ RƠI VẬT PHẨM (CÔNG KHAI):</div>' +
    rows.map(function (r) { return '<div class="chest-prob-row"><span>' + escapeHtml(r[1]) + '</span><span class="chest-prob-pct">' + escapeHtml(r[0]) + '</span></div>'; }).join('') + '</div>';
}

function buildChestInspectorHtml_(selK, cSt, gold, vipB) {
  var cashV = getRuleNum('CHEST_QUEST_CASH', 600);
  var keyBase = getRuleNum('KEY_ROYAL_COST', 2400);
  var keyPr = (typeof getEffectivePriceFE === 'function') ? getEffectivePriceFE(keyBase, true, true, 'KEY_ROYAL').finalPrice : keyBase;
  var metaMap = {
    tycoon: { id: 'CHEST_TYCOON', img: 'chest_vip', title: '👑 RƯƠNG ĐẠI GIA (MỐC 30N)', qty: cSt.tycoon || 0, sub: 'Mở 0 Chìa · Rơi Phiếu Co-Pay 40–50% & Mảnh Combo!' },
    vip3: { id: 'CHEST_VIP3', img: 'chest_vip', title: '👑 SIÊU RƯƠNG ĐẾ VƯƠNG (VIP 3)', qty: cSt.vip3Bag || 0, sub: 'Độc quyền Chiến Giáp Đế Vương 14N (6 Giáp 85% + 4 Phản Đòn)!' },
    vip2: { id: 'CHEST_VIP2', img: 'chest_vip2', title: '💎 RƯƠNG PHÚ HÀO (VIP 2)', qty: cSt.vip2Bag || 0, sub: 'Mở 0 Chìa · Chắc chắn nổ bộ đôi siêu phẩm + Phiếu 45–50%!' },
    daily: { id: 'CHEST_DAILY', img: 'chest_daily', title: '🟢 RƯƠNG CHUYÊN CẦN', qty: cSt.daily || 0, sub: 'Mở miễn phí 0 Chìa · Quà chuỗi ngày học thật!' },
    quest: { id: 'CHEST_QUEST', img: 'chest_quest', title: '🟡 RƯƠNG NHIỆM VỤ', qty: cSt.quest || 0, sub: 'Chỉ rơi từ học thật · Mở bằng 1 Chìa hoặc bán nhanh +' + fmtGold(cashV) + 'V!' }
  };
  var m = metaMap[selK] || metaMap.quest;
  var rar = (typeof getItemRarityMeta === 'function') ? getItemRarityMeta(m.id) : { cls: 'rar-rare', badgeCls: 'rar-badge rare', label: 'Hiếm' };
  var imgH = (typeof s16ArtImg === 'function') ? s16ArtImg(m.img, 'chest-insp-img', m.title, '🎁') : '🎁';
  var probH = buildChestProbMiniHtml_(selK, cSt, vipB ? vipB.tier : 0);

  var mainAct = '';
  if (selK === 'tycoon' && m.qty > 0) mainAct = '<button type="button" class="btn btn-red mkt-insp-cta" data-act="openTycoonChest">👑 MỞ RƯƠNG ĐẠI GIA (x' + m.qty + ')</button>';
  else if (selK === 'vip3' && m.qty > 0) mainAct = '<button type="button" class="btn btn-red mkt-insp-cta" data-act="openVipChestFromBalo" data-tier="VIP3">👑 MỞ SIÊU RƯƠNG VIP 3 (x' + m.qty + ')</button>';
  else if (selK === 'vip2' && m.qty > 0) mainAct = '<button type="button" class="btn btn-purple mkt-insp-cta" data-act="openVipChestFromBalo" data-tier="VIP2">💎 MỞ RƯƠNG VIP 2 (x' + m.qty + ')</button>';
  else if (selK === 'daily' && m.qty > 0) mainAct = '<button type="button" class="btn btn-green mkt-insp-cta" data-act="openDailyChest">🟢 MỞ CHUYÊN CẦN (x' + m.qty + ' · 0 CHÌA)</button>';
  else if (selK === 'quest' && m.qty > 0) {
    mainAct = '<button type="button" class="btn btn-yellow mkt-insp-cta" data-act="openQuestChestKey">' + ((cSt.keys || 0) > 0 ? ('🗝️ MỞ RƯƠNG NHIỆM VỤ (x' + m.qty + ')') : ('🗝️ MUA CHÌA (' + fmtGold(keyPr) + 'V) & MỞ')) + '</button>' +
      '<button type="button" class="btn btn-sm" style="width:100%;background:#fff;" data-act="openQuestChestCash">♻️ Bán nhanh 1 Rương (+' + fmtGold(cashV) + 'V)</button>';
  } else {
    mainAct = '<button type="button" class="btn btn-sm btn-green" style="width:100%;" data-act="openFreeChestGuide">🎁 XEM 9 CÁCH NHẬN RƯƠNG MIỄN PHÍ</button>';
  }

  return '<div class="chest-insp-stage ' + rar.cls + '">' +
      imgH +
      '<div style="font-size:15px;font-weight:900;color:var(--ds-ink);">' + m.title + '</div>' +
      '<div class="mkt-insp-meta"><span class="' + rar.badgeCls + '">✦ ' + escapeHtml(rar.label) + '</span><span class="pill" style="background:#dcfce7;color:#14532d;">Trong kho: x' + m.qty + '</span></div>' +
      '<div style="font-size:12px;font-weight:700;color:#475569;">' + m.sub + '</div>' +
    '</div>' + probH + mainAct;
}

var CHEST_BAG_STEPS_FE_ = [
  { step: 1, add: 2, cost: 8000 }, { step: 2, add: 2, cost: 7000 }, { step: 3, add: 2, cost: 6000 },
  { step: 4, add: 3, cost: 4400 }, { step: 5, add: 3, cost: 3000 }, { step: 6, add: 3, cost: 2000 }, { step: 7, add: 5, cost: 1600 }
];
function getChestBagInfoFE_(cSt) {
  var inv = (AppState.profile && AppState.profile.inventory) || {};
  var vipT = (typeof getClientVipInfo === 'function') ? (getClientVipInfo().tier || 0) : 0;
  var vipBonus = (cSt && cSt.vipBagBonus !== undefined) ? cSt.vipBagBonus : (vipT >= 3 ? 6 : (vipT === 2 ? 4 : (vipT === 1 ? 2 : 0)));
  var extraInv = Math.max(0, Math.min(20, parseInt(inv._cBagExtra, 10) || 0));
  var extra = Math.max(extraInv, parseInt(cSt && cSt.bagExtra, 10) || 0);
  var baseCap = 5, cap = Math.max(baseCap + extra + vipBonus, parseInt(cSt && cSt.bagCap, 10) || 5);
  var acc = 0, stepIdx = CHEST_BAG_STEPS_FE_.length;
  for (var i = 0; i < CHEST_BAG_STEPS_FE_.length; i++) { if (extra <= acc) { stepIdx = i; break; } acc += CHEST_BAG_STEPS_FE_[i].add; }
  var nxt = stepIdx < CHEST_BAG_STEPS_FE_.length ? Object.assign({}, CHEST_BAG_STEPS_FE_[stepIdx]) : null;
  if (nxt) {
    nxt.finalCost = (typeof getEffectivePriceFE === 'function') ? getEffectivePriceFE(nxt.cost, true, false).finalPrice : nxt.cost;
    nxt.capAfter = Math.min(25 + vipBonus, cap + nxt.add);
  }
  var remSteps = CHEST_BAG_STEPS_FE_.slice(stepIdx), rawAll = 0, addAll = 0;
  remSteps.forEach(function (st) { rawAll += ((typeof getEffectivePriceFE === 'function') ? getEffectivePriceFE(st.cost, true, false).finalPrice : st.cost); addAll += st.add; });
  var allCost = remSteps.length >= 2 ? Math.max(1000, rawAll - 1000) : 0;
  return { used: (cSt && cSt.bagUsed) || 0, cap: cap, baseCap: baseCap, extra: extra, extraMax: 20, vipBonus: vipBonus, stepIdx: stepIdx, nextExpand: nxt, steps: CHEST_BAG_STEPS_FE_, remCount: remSteps.length, addAll: addAll, rawAll: rawAll, allCost: allCost };
}

function renderChestVaultProHtml_(cSt, gold, vipB) {
  var bi = (typeof getChestBagInfoFE_ === 'function') ? getChestBagInfoFE_(cSt) : { used: 0, cap: 5, extra: 0, nextExpand: { step: 1, add: 2, cost: 8000 } };
  var keyBase = getRuleNum('KEY_ROYAL_COST', 2400), cashV = getRuleNum('CHEST_QUEST_CASH', 600);
  var keyPr = (typeof getEffectivePriceFE === 'function') ? getEffectivePriceFE(keyBase, true, true, 'KEY_ROYAL').finalPrice : keyBase;
  var cV2 = getRuleNum('CHEST_VIP2_COST', 9000), cV3 = getRuleNum('CHEST_VIP3_COST', 20000);
  var v2Bag = cSt.vip2Bag || 0, v3Bag = cSt.vip3Bag || 0, tyBag = cSt.tycoon || 0;
  var v2Rem = Math.max(0, (cSt.vip2Max || 2) - (cSt.vip2Used || 0) - v2Bag), v3Rem = Math.max(0, (cSt.vip3Max || 1) - (cSt.vip3Used || 0) - v3Bag);

  var items = [];
  var pushN = function (n, kind, img, cls, tag) { for (var i = 0; i < (n || 0); i++) items.push({ kind: kind, img: img, cls: cls, tag: tag }); };
  pushN(tyBag, 'tycoon', 'chest_vip', 'filled-tycoon', 'ĐG');
  pushN(v3Bag, 'vip3', 'chest_vip', 'filled-vip3', 'V3');
  pushN(v2Bag, 'vip2', 'chest_vip2', 'filled-vip2', 'V2');
  pushN(cSt.quest || 0, 'quest', 'chest_quest', 'filled-quest', 'NV');
  pushN(cSt.daily || 0, 'daily', 'chest_daily', 'filled-daily', 'CC');

  if (typeof S16PhaBState === 'undefined') S16PhaBState = { bxhTab: 'gold', chestSelKind: '' };
  if (!S16PhaBState.chestSelKind || !items.some(function (x) { return x.kind === S16PhaBState.chestSelKind; })) {
    S16PhaBState.chestSelKind = items.length ? items[0].kind : 'quest';
  }
  var selK = S16PhaBState.chestSelKind;
  BaloProState.chestData = { cSt: cSt, gold: gold, vipB: vipB };

  var totalGrid = 30, unlocked = Math.min(totalGrid, Math.max(items.length, bi.cap || 5));
  var stepLabels = [];
  [2, 2, 2, 3, 3, 3, 5].forEach(function (cnt, idx) { for (var k = 0; k < cnt; k++) stepLabels.push('N' + (idx + 1)); });
  var cells = [];
  for (var idx = 0; idx < totalGrid; idx++) {
    if (idx < items.length) {
      var it = items[idx], isSel = it.kind === selK;
      var imgH = (typeof s16ArtImg === 'function') ? s16ArtImg(it.img, '', it.tag, '🎁') : '🎁';
      var keyPin = (it.kind === 'quest') ? '<span class="cg-key-pin" title="Rương cần 1 Chìa Khóa để mở">🔑</span>' : '';
      cells.push('<div class="cg-slot ' + it.cls + (isSel ? ' sel' : '') + '" data-act="chestSlotPick" data-kind="' + it.kind + '" title="Bấm xem tỷ lệ rơi & mở rương">' + keyPin + imgH + '<span class="cg-slot-tag">' + it.tag + '</span></div>');
    } else if (idx < unlocked) {
      cells.push('<div class="cg-slot empty"><span>Trống</span></div>');
    } else {
      var lockPos = idx - unlocked, expRem = Math.max(0, 20 - (bi.extra || 0));
      if (lockPos < expRem) {
        var nLbl = stepLabels[(bi.extra || 0) + lockPos] || 'Mở';
        cells.push('<div class="cg-slot locked" data-act="expandChestBag" title="Bấm mở rộng thêm ô Kho Rương"><span>🔒</span><span>' + nLbl + '</span></div>');
      } else {
        var vTag = (idx >= 28) ? 'VIP3' : ((idx >= 26) ? 'VIP2' : 'VIP1');
        cells.push('<div class="cg-slot locked-vip" data-act="openMarketTab" data-tab="vip" title="Mở tự động khi lên ' + vTag + '"><span>👑</span><span>' + vTag + '</span></div>');
      }
    }
  }

  var nxt = bi.nextExpand;
  var expBtn = nxt ? ('<button type="button" class="btn btn-sm ' + (gold < (nxt.finalCost || nxt.cost) ? 'btn-disabled' : 'btn-yellow') + '" data-act="expandChestBag">🔓 MỞ NẤC ' + nxt.step + '/7 (+' + nxt.add + ' ô · ' + fmtGold(nxt.finalCost || nxt.cost) + 'V)</button>') : '<span class="pill" style="background:#16a34a;color:#fff;">✅ MAX 7/7 NẤC</span>';

  var topBar = '<div class="cg-top-bar">' +
    '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:13px;font-weight:900;color:var(--ds-ink);">' +
      '<span>📦 Rương: <b style="color:#B91C1C;">' + items.length + '/' + bi.cap + '</b></span>' +
      '<span class="pill" style="background:#F5F3FF;color:#5B21B6;border-color:#C4B5FD;">🗝️ x' + (cSt.keys || 0) + '</span>' +
    '</div>' +
    '<div style="display:flex;gap:5px;flex-wrap:nowrap;">' +
      '<button type="button" class="btn btn-sm ' + (gold < keyPr ? 'btn-disabled' : 'btn-purple') + '" data-act="buyRoyalKey">🛒 Chìa ' + fmtGold(keyPr) + 'V</button>' +
      '<button type="button" class="btn btn-sm btn-green" data-act="openFreeChestGuide">🎁 Rương Free</button>' +
    '</div></div>';

  // Quick 1-click action strip below grid (keeps all owned chest triggers + VIP buy reachable on both Mobile & POV tests!)
  var qBtns = [];
  if (tyBag > 0) qBtns.push('<button type="button" class="btn btn-sm btn-red" data-act="openTycoonChest">👑 MỞ ĐẠI GIA (x' + tyBag + ')</button>');
  if ((cSt.quest || 0) > 0) {
    qBtns.push('<button type="button" class="btn btn-sm btn-yellow" data-act="openQuestChestKey">🗝️ MỞ NHIỆM VỤ (x' + cSt.quest + ')</button>');
    qBtns.push('<button type="button" class="btn btn-sm" style="background:#fff;" data-act="openQuestChestCash">♻️ Bán +' + fmtGold(cashV) + 'V</button>');
  }
  if ((cSt.daily || 0) > 0) qBtns.push('<button type="button" class="btn btn-sm btn-green" data-act="openDailyChest">🟢 MỞ CHUYÊN CẦN (x' + cSt.daily + ')</button>');
  if (v2Bag > 0) qBtns.push('<button type="button" class="btn btn-sm btn-purple" data-act="openVipChestFromBalo" data-tier="VIP2">💎 MỞ VIP 2 (x' + v2Bag + ')</button>');
  if (v3Bag > 0) qBtns.push('<button type="button" class="btn btn-sm btn-red" data-act="openVipChestFromBalo" data-tier="VIP3">👑 MỞ VIP 3 (x' + v3Bag + ')</button>');
  if (vipB && vipB.tier >= 2 && v2Rem > 0) qBtns.push('<button type="button" class="btn btn-sm ' + (gold < cV2 ? 'btn-disabled' : 'btn-blue') + '" data-act="buyVipChest" data-tier="VIP2">🛒 MUA VIP 2 (' + fmtGold(cV2) + 'V)</button>');
  if (vipB && vipB.tier >= 3 && v3Rem > 0) qBtns.push('<button type="button" class="btn btn-sm ' + (gold < cV3 ? 'btn-disabled' : 'btn-red') + '" data-act="buyVipChest" data-tier="VIP3">🛒 MUA VIP 3 (' + fmtGold(cV3) + 'V)</button>');
  qBtns.push(expBtn);

  return topBar +
    '<div class="chest-split-shell">' +
      '<div><div class="chest-grid-30">' + cells.join('') + '</div><div class="chest-quick-strip">' + qBtns.join('') + '</div></div>' +
      '<aside id="s16ChestInspArea" class="chest-insp-panel">' + buildChestInspectorHtml_(selK, cSt, gold, vipB) + '</aside>' +
    '</div>';
}

function handleBaloProClick(act, el) {
  if (act === 'baloClearSearch') {
    BaloProState.search = '';
    var inp = document.getElementById('s16BaloSearch');
    if (inp) inp.value = '';
    el.remove();
    updateBaloProViewOnly_();
    return true;
  }
  if (act === 'baloSel' && document.getElementById('s16BaloGridArea')) {
    var bid = el.getAttribute('data-id') || '';
    if (!bid) return true;
    BaloVltkState.selectedId = bid;
    if (window.innerWidth <= 899) openMobileBaloShowcaseSheet_(bid);
    else updateBaloProViewOnly_();
    return true;
  }
  if (act === 'chestSlotPick' && document.getElementById('s16ChestInspArea') && BaloProState.chestData) {
    var ck = el.getAttribute('data-kind') || 'quest';
    if (typeof S16PhaBState !== 'undefined') S16PhaBState.chestSelKind = ck;
    document.querySelectorAll('.chest-grid-30 .cg-slot').forEach(function (s) {
      s.classList.toggle('sel', s.getAttribute('data-kind') === ck);
    });
    var d = BaloProState.chestData;
    var insp = document.getElementById('s16ChestInspArea');
    if (insp) insp.innerHTML = buildChestInspectorHtml_(ck, d.cSt, d.gold, d.vipB);
    if (window.innerWidth <= 899 && typeof AppUI.openSheet === 'function') {
      AppUI.openSheet('🎁 CHI TIẾT RƯƠNG & TỶ LỆ RƠI', '<div style="display:flex;flex-direction:column;gap:9px;">' + buildChestInspectorHtml_(ck, d.cSt, d.gold, d.vipB) + '</div>', '#b45309', '#fff', '', '', { group: 'CHEST_DET_' + ck });
    }
    return true;
  }
  return false;
}

document.addEventListener('input', function (ev) {
  if (ev.target && ev.target.id === 's16BaloSearch') {
    BaloProState.search = ev.target.value || '';
    updateBaloProViewOnly_();
  }
});
document.addEventListener('change', function (ev) {
  if (ev.target && ev.target.id === 's16BaloSort') {
    BaloProState.sort = ev.target.value || 'RARITY_DESC';
    updateBaloProViewOnly_();
  }
});
