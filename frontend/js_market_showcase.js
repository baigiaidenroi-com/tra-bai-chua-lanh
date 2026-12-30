// =========================================================================
// FILE: js_market_showcase.js | S16 v1.03 (DOT 3: SMART MARKET IA + PC SPLIT-VIEW + MOBILE SHOWCASE SHEET)
// =========================================================================

var MarketShowcaseState = {
  search: '',
  quick: 'ALL',
  sort: 'DEFAULT',
  selId: '',
  items: [],
  gold: 0,
  isPrev: false,
  tabKey: 'basic'
};

function enrichMarketItem_(raw, gold, isPrev) {
  var allowV = raw.noVip ? false : true;
  var pr = (!isPrev && typeof getEffectivePriceFE === 'function')
    ? getEffectivePriceFE(raw.cost, allowV, allowV, raw.id)
    : { finalPrice: raw.cost, usedFlash: false, discPct: 0 };
  var myVipT = (!isPrev && typeof getClientVipInfo === 'function') ? getClientVipInfo().tier : 0;
  var lockVip = !isPrev && (raw.minVip || 0) > myVipT;
  var dailyMax = (!isPrev && (raw.id === 'ITM1' || raw.id === 'ITM2' || raw.id === 'SP_KIM2'))
    ? (raw.id === 'SP_KIM2' ? 2 : (raw.id === 'ITM1' ? getRuleNum('ITM1_MAX_DAY', 3) : 3)) : 0;
  var boughtD = (dailyMax && typeof getDailyBoughtCntFE === 'function') ? getDailyBoughtCntFE(raw.id) : 0;
  var soldOutD = dailyMax > 0 && boughtD >= dailyMax;
  var poor = isPrev || gold < pr.finalPrice || soldOutD || lockVip;
  var rar = (typeof getItemRarityMeta === 'function')
    ? getItemRarityMeta(raw.id)
    : { tier: 'common', rank: 1, label: 'Thường', cls: 'rar-common', badgeCls: 'rar-badge common' };
  var pHtml = isPrev ? previewPriceBadgeHtml()
    : ((typeof fmtPriceTagFE === 'function') ? fmtPriceTagFE(raw.cost, allowV, allowV, raw.id) : ('<b>' + fmtGold(raw.cost) + 'V</b>'));
  return Object.assign({}, raw, {
    gold: gold, allowV: allowV, prObj: pr, pHtml: pHtml,
    finalPrice: pr.finalPrice, usedFlash: !!pr.usedFlash, discPct: pr.discPct || 0,
    lockVip: lockVip, dailyMax: dailyMax, boughtD: boughtD, soldOutD: soldOutD,
    poor: poor, canAfford: !poor && !isPrev, rar: rar
  });
}

function filterAndSortMarketItems_(enriched) {
  var q = (typeof stripVN === 'function') ? stripVN(MarketShowcaseState.search || '').trim() : String(MarketShowcaseState.search || '').toLowerCase().trim();
  var qk = MarketShowcaseState.quick || 'ALL';
  var srt = MarketShowcaseState.sort || 'DEFAULT';
  var list = enriched.filter(function (it) {
    if (q) {
      var hay = (typeof stripVN === 'function') ? stripVN(it.name + ' ' + it.desc + ' ' + (it.comboTag || '') + ' ' + it.rar.label) : (it.name + ' ' + it.desc).toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    if (qk === 'AFFORD' && !it.canAfford) return false;
    if (qk === 'UNOWNED' && (it.owned || 0) > 0) return false;
    if (qk === 'SALE' && !it.usedFlash && !(it.discPct > 0)) return false;
    if (qk === 'COMBO' && !it.comboTag) return false;
    return true;
  });
  if (srt === 'RARITY_DESC') list.sort(function (a, b) { return (b.rar.rank - a.rar.rank) || (b.finalPrice - a.finalPrice); });
  else if (srt === 'PRICE_ASC') list.sort(function (a, b) { return a.finalPrice - b.finalPrice; });
  else if (srt === 'PRICE_DESC') list.sort(function (a, b) { return b.finalPrice - a.finalPrice; });
  return list;
}

function renderMarketArtworkImg_(id, cls) {
  if (typeof s16ItemIconHtml !== 'function') return '';
  return s16ItemIconHtml(id, cls).replace('<img ', '<img loading="lazy" decoding="async" ');
}

function renderShowcaseCardHtml_(it, isSel, isPrev) {
  var rightTag = '';
  if (it.usedFlash) rightTag = '<span class="mkt-sc-tag sale">-' + it.discPct + '%</span>';
  else if (it.lockVip) rightTag = '<span class="mkt-sc-tag lock">VIP ' + it.minVip + '</span>';
  else if (!isPrev && it.owned > 0) rightTag = '<span class="mkt-sc-tag qty">x' + it.owned + '</span>';
  else if (it.comboTag) rightTag = '<span class="mkt-sc-tag" style="background:#FEF08A;color:#9A3412;">★ Combo</span>';

  var justBought = (typeof BaloVltkState !== 'undefined' && BaloVltkState.justBoughtId === it.id);
  var priceStr = isPrev ? '<span style="color:#64748b;">Sắp mở</span>'
    : ((it.finalPrice < it.cost ? ('<del>' + fmtGold(it.cost) + 'V</del>') : '') + '<span>' + fmtGold(it.finalPrice) + 'V</span>');
  var buyBtn = isPrev
    ? '<button type="button" class="btn btn-sm btn-disabled mkt-qbuy-btn" data-act="previewLockTip" data-feat="' + escapeHtml(it.name) + '">🔒</button>'
    : '<button type="button" class="btn btn-sm ' + (it.poor ? 'btn-disabled' : (it.btnCls || 'btn-purple')) + ' mkt-qbuy-btn" ' + (it.lockVip ? 'disabled' : it.actAttr) + '>' + (it.lockVip ? '🔒' : '🛒') + '</button>';

  var cleanName = String(it.name || '').replace(/^[^\w\u00C0-\u1EF9]+\s*/, '');
  var fsBar = it.usedFlash ? ('<div class="mkt-fire-bar"><div class="mkt-fire-fill" style="width:' + (68 + (String(it.id).charCodeAt(0) % 24)) + '%;"></div><span>🔥 ĐANG CHÁY HÀNG</span></div>') : '';
  return '<div class="mkt-sc-card ' + it.rar.cls + (it.usedFlash ? ' flash-fire-card' : '') + (isSel ? ' sel' : '') + (justBought ? ' mkt-buy-flash' : '') + '" data-act="mktSelectCard" data-id="' + escapeHtml(it.id) + '">' +
    '<div>' +
      '<div class="mkt-sc-top"><span class="' + it.rar.badgeCls + '">' + escapeHtml(it.rar.label) + '</span>' + rightTag + '</div>' +
      '<div class="mkt-sc-art">' + renderMarketArtworkImg_(it.id, 'mkt-sc-img') + '</div>' +
      '<div class="mkt-sc-name" title="' + escapeHtml(it.name) + '">' + escapeHtml(cleanName || it.name) + '</div>' + fsBar +
    '</div>' +
    '<div class="mkt-sc-foot"><div class="mkt-sc-price">' + priceStr + '</div>' + buyBtn + '</div>' +
  '</div>';
}

function buildShowcaseDetailBodyHtml_(it, isPrev, isSheet) {
  if (!it) return '<div style="text-align:center;padding:24px;color:var(--ds-muted);font-weight:800;">Chọn 1 vật phẩm bên trái để xem chi tiết &amp; bảng hoàn vốn ROI!</div>';
  var kid = (typeof KID_GUIDES_S16 !== 'undefined' && KID_GUIDES_S16[it.id]) ? KID_GUIDES_S16[it.id] : null;
  var descTxt = (typeof scrubPreviewGold_ === 'function' && isPrev) ? scrubPreviewGold_(it.desc) : it.desc;
  var limTxt = isPrev ? '' : (it.dailyMax ? (it.soldOutD ? ('⛔ Hết lượt hôm nay (' + it.boughtD + '/' + it.dailyMax + ')') : ('Còn ' + (it.dailyMax - it.boughtD) + '/' + it.dailyMax + ' lượt/ngày')) : (it.limit || ''));

  var metaPills = '<span class="' + it.rar.badgeCls + '">✦ ' + escapeHtml(it.rar.label) + '</span>' +
    (!isPrev ? ('<span class="pill" style="background:#dcfce7;color:#14532d;">Đang có: x' + (it.owned || 0) + '</span>') : '') +
    (it.comboTag ? ('<span class="pill" style="background:#fef08a;color:#9a3412;">' + escapeHtml(it.comboTag) + '</span>') : '') +
    (limTxt ? ('<span class="pill" style="background:#f1f5f9;color:#334155;">' + escapeHtml(limTxt) + '</span>') : '');

  var ctaBtn = isPrev
    ? '<button type="button" class="btn btn-disabled mkt-insp-cta" data-act="previewLockTip" data-feat="' + escapeHtml(it.name) + '">🔒 SẮP MỞ NGÀY KHAI TRƯƠNG</button>'
    : '<button type="button" class="btn ' + (it.poor ? 'btn-disabled' : (it.btnCls || 'btn-purple')) + ' mkt-insp-cta" ' + (it.lockVip ? 'disabled' : it.actAttr) + '>' + (it.lockVip ? ('🔒 CẦN VIP ' + it.minVip + ' ĐỂ MUA') : (it.soldOutD ? '⛔ HẾT LƯỢT HÔM NAY' : ('🛒 MUA NGAY (' + fmtGold(it.finalPrice) + 'V)'))) + '</button>';

  var heroCls = isSheet ? 'mkt-sheet-hero-img' : 'mkt-insp-hero-img';
  return '<div class="mkt-insp-stage ' + it.rar.cls + '">' +
      renderMarketArtworkImg_(it.id, heroCls) +
      '<div class="mkt-insp-title">' + escapeHtml(it.name) + '</div>' +
      '<div class="mkt-insp-meta">' + metaPills + '</div>' +
    '</div>' +
    '<div class="mkt-insp-desc">' + escapeHtml(descTxt) + (kid && kid.how ? ('<div style="margin-top:6px;padding-top:6px;border-top:1px dashed rgba(28,25,23,0.16);font-size:12.5px;color:#1e3a8a;"><b>Cách dùng:</b> ' + escapeHtml(kid.how) + '</div>') : '') + '</div>' +
    '<div class="mkt-insp-price-row"><span>Giá hiện tại:</span><span style="font-size:15.5px;">' + it.pHtml + '</span></div>' +
    (!isPrev && typeof buildSimpleRoiCompareHtml_ === 'function' ? buildSimpleRoiCompareHtml_(it.id, it.finalPrice) : '') +
    '<div class="mkt-insp-actions">' +
      (!isPrev ? '<button type="button" class="btn btn-sm btn-yellow" data-act="openRoiCalc" data-k="' + escapeHtml(it.id) + '">🎚️ TÙY CHỈNH GIẢ LẬP</button>' : '') +
      '<button type="button" class="btn btn-sm" style="background:#fff;color:#111;" data-act="openItemDemo" data-k="' + escapeHtml(it.id) + '">📖 CÁCH DÙNG</button>' +
    '</div>' +
    (isSheet ? '' : ctaBtn);
}

function openMobileItemShowcaseSheet_(itemId) {
  var it = MarketShowcaseState.items.find(function (x) { return x.id === itemId; });
  if (!it) return;
  var isPrev = MarketShowcaseState.isPrev;
  var body = '<div style="display:flex;flex-direction:column;gap:10px;">' + buildShowcaseDetailBodyHtml_(it, isPrev, true) + '</div>';
  var foot = isPrev
    ? '<button type="button" class="btn btn-disabled" style="width:100%;" data-act="previewLockTip" data-feat="' + escapeHtml(it.name) + '">🔒 SẮP MỞ</button>'
    : '<button type="button" class="btn ' + (it.poor ? 'btn-disabled' : (it.btnCls || 'btn-purple')) + ' mkt-insp-cta" ' + (it.lockVip ? 'disabled' : it.actAttr) + '>' + (it.lockVip ? ('🔒 CẦN VIP ' + it.minVip) : (it.soldOutD ? '⛔ HẾT LƯỢT HÔM NAY' : ('🛒 MUA NGAY — ' + fmtGold(it.finalPrice) + 'V'))) + '</button>';
  if (typeof AppUI.openSheet === 'function') AppUI.openSheet('✨ ' + it.name, body, '#1e1b4b', '#facc15', foot, '', { group: 'MKT_ITEM_' + it.id, fullMob: true });
  else AppUI.openModal('✨ ' + it.name, body, '#1e1b4b', '#facc15', foot);
}

function updateMarketShowcaseViewOnly_() {
  var filtered = filterAndSortMarketItems_(MarketShowcaseState.items);
  var sel = filtered.find(function (x) { return x.id === MarketShowcaseState.selId; }) || filtered[0] || null;
  MarketShowcaseState.selId = sel ? sel.id : '';

  var gridEl = document.getElementById('s16MktGridArea');
  if (gridEl) {
    gridEl.innerHTML = filtered.length
      ? filtered.map(function (it) { return renderShowcaseCardHtml_(it, sel && it.id === sel.id, MarketShowcaseState.isPrev); }).join('')
      : '<div class="neo-card" style="grid-column:1/-1;text-align:center;padding:24px;font-weight:800;color:var(--ds-muted);">Không tìm thấy vật phẩm khớp bộ lọc — bấm <b>Tất cả</b> hoặc xóa ô tìm kiếm!</div>';
  }
  var inspEl = document.getElementById('s16MktInspArea');
  if (inspEl) inspEl.innerHTML = buildShowcaseDetailBodyHtml_(sel, MarketShowcaseState.isPrev, false);
  var cntEl = document.getElementById('s16MktCountPill');
  if (cntEl) cntEl.textContent = filtered.length + '/' + MarketShowcaseState.items.length + ' món';
}

function renderMarketShowcaseTab_(rawItems, opts) {
  var o = opts || {}, gold = o.gold || 0, isPrev = !!o.isPrev;
  MarketShowcaseState.gold = gold;
  MarketShowcaseState.isPrev = isPrev;
  MarketShowcaseState.tabKey = o.tabKey || 'basic';
  MarketShowcaseState.items = (rawItems || []).map(function (r) { return enrichMarketItem_(r, gold, isPrev); });

  var filtered = filterAndSortMarketItems_(MarketShowcaseState.items);
  var sel = filtered.find(function (x) { return x.id === MarketShowcaseState.selId; }) || filtered[0] || null;
  MarketShowcaseState.selId = sel ? sel.id : '';

  var qChips = [
    ['ALL', 'Tất cả'],
    ['AFFORD', '💰 Đủ tiền mua'],
    ['UNOWNED', '✨ Chưa có'],
    ['SALE', '🔥 Đang Sale'],
    ['COMBO', '👑 Mảnh Combo']
  ];
  var sortOpts = [
    ['DEFAULT', '↕ Đề xuất'],
    ['RARITY_DESC', '✦ Độ hiếm ↓'],
    ['PRICE_ASC', '💰 Giá ↑'],
    ['PRICE_DESC', '💰 Giá ↓']
  ];

  var extraBar = o.extraFilterHtml || '';
  var smartBar = '<div class="mkt-smart-bar">' +
    '<div class="mkt-search-row">' +
      '<div class="mkt-search-wrap">' +
        '<input id="s16MktSearch" class="mkt-search-inp" type="search" value="' + escapeHtml(MarketShowcaseState.search) + '" placeholder="🔎 Tìm bùa, vật phẩm..." autocomplete="off">' +
        (MarketShowcaseState.search ? '<button type="button" class="mkt-search-clr" data-act="mktClearSearch" title="Xóa tìm kiếm">✕</button>' : '') +
      '</div>' +
      '<select id="s16MktSort" class="mkt-sort-sel" aria-label="Sắp xếp vật phẩm">' +
        sortOpts.map(function (sp) { return '<option value="' + sp[0] + '"' + (MarketShowcaseState.sort === sp[0] ? ' selected' : '') + '>' + sp[1] + '</option>'; }).join('') +
      '</select>' +
    '</div>' +
    '<div class="mkt-filter-row">' +
      '<span id="s16MktCountPill" class="pill" style="background:#fff;color:var(--ds-accent-blue);flex-shrink:0;">' + filtered.length + '/' + MarketShowcaseState.items.length + ' món</span>' +
      qChips.map(function (c) {
        return '<button type="button" class="mkt-chip' + (MarketShowcaseState.quick === c[0] ? ' active' : '') + '" data-act="mktQuickFilt" data-q="' + c[0] + '">' + c[1] + '</button>';
      }).join('') +
    '</div>' + extraBar + '</div>';

  var cardsHtml = filtered.length
    ? filtered.map(function (it) { return renderShowcaseCardHtml_(it, sel && it.id === sel.id, isPrev); }).join('')
    : '<div class="neo-card" style="grid-column:1/-1;text-align:center;padding:24px;font-weight:800;color:var(--ds-muted);">Không tìm thấy vật phẩm khớp bộ lọc!</div>';

  return smartBar +
    '<div class="mkt-split-shell">' +
      '<div id="s16MktGridArea" class="mkt-showcase-grid">' + cardsHtml + '</div>' +
      '<aside id="s16MktInspArea" class="mkt-inspector-panel">' + buildShowcaseDetailBodyHtml_(sel, isPrev, false) + '</aside>' +
    '</div>';
}

function handleMarketShowcaseClick(act, el) {
  if (act === 'mktSelectCard') {
    var id = el.getAttribute('data-id') || '';
    if (!id) return true;
    MarketShowcaseState.selId = id;
    if (window.innerWidth <= 899) {
      openMobileItemShowcaseSheet_(id);
    } else {
      updateMarketShowcaseViewOnly_();
    }
    return true;
  }
  if (act === 'mktQuickFilt') {
    MarketShowcaseState.quick = el.getAttribute('data-q') || 'ALL';
    document.querySelectorAll('.mkt-chip[data-act="mktQuickFilt"]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-q') === MarketShowcaseState.quick);
    });
    updateMarketShowcaseViewOnly_();
    return true;
  }
  if (act === 'mktClearSearch') {
    MarketShowcaseState.search = '';
    var inp = document.getElementById('s16MktSearch');
    if (inp) inp.value = '';
    el.remove();
    updateMarketShowcaseViewOnly_();
    return true;
  }
  return false;
}

document.addEventListener('input', function (ev) {
  if (ev.target && ev.target.id === 's16MktSearch') {
    MarketShowcaseState.search = ev.target.value || '';
    updateMarketShowcaseViewOnly_();
  }
});
document.addEventListener('change', function (ev) {
  if (ev.target && ev.target.id === 's16MktSort') {
    MarketShowcaseState.sort = ev.target.value || 'DEFAULT';
    updateMarketShowcaseViewOnly_();
  }
});
