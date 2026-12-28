function showVipCelebrateOverlay(tierId, msg) {
  if (AppState.liteMode) { AppUI.alert('👑 KÍCH HOẠT VIP THÀNH CÔNG!', msg, 'TUYỆT VỜI!'); return; }
  var tNum = tierId === 'VIP3' ? 3 : (tierId === 'VIP2' ? 2 : 1);
  var meta = {
    1: { icon: '🥉', title: 'VIP 1 — ẤN TÍN ĐỒNG (30 NGÀY)', bg: 'radial-gradient(circle,#9a3412 0%,#431407 55%,#0c0a09 100%)', border: '#fb923c', clr: '#ffedd5', tag: '🔥 GIẢM -15% TOÀN CHỢ ĐEN + MỞ KHÓA ĐẠI XÁ & BÌNH AN 7N' },
    2: { icon: '🥈', title: 'VIP 2 — KIM BÀI BẠC (30 NGÀY)', bg: 'radial-gradient(circle,#334155 0%,#0f172a 60%,#020617 100%)', border: '#e2e8f0', clr: '#f1f5f9', tag: '⚡ GIẢM -25% CHỢ ĐEN + GIẢM 15% ĐỘT KÍCH + +2 LƯỢT RƯƠNG/NGÀY' },
    3: { icon: '👑', title: 'VIP 3 — HOÀNG KIM ĐẾ VƯƠNG (90 NGÀY)', bg: 'radial-gradient(circle,#ca8a04 0%,#78350f 55%,#1c1917 100%)', border: '#facc15', clr: '#fef9c3', tag: '👑 GIẢM KỊCH SÀN -35% + ĐỘC QUYỀN 2 MÓN CHÍ TÔN + +3 LƯỢT RƯƠNG/NGÀY' }
  }[tNum];
  var old = document.getElementById('s16VipOv'); if (old) old.remove();
  var ov = document.createElement('div'); ov.id = 's16VipOv';
  ov.style.cssText = 'position:fixed;inset:0;background:' + meta.bg + ';z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;';
  ov.innerHTML = '<div style="max-width:520px;width:100%;border:5px solid ' + meta.border + ';border-radius:22px;padding:28px 22px;text-align:center;background:rgba(0,0,0,0.45);box-shadow:0 0 42px ' + meta.border + ';">' +
    '<div style="font-size:88px;line-height:1;margin-bottom:10px;filter:drop-shadow(0 0 22px ' + meta.border + ');">' + meta.icon + '</div>' +
    '<div class="vip-crest vip-crest-' + tNum + '" style="font-size:19px;padding:8px 20px;margin-bottom:12px;">✨ ' + meta.title + ' ✨</div>' +
    '<div style="font-size:13px;font-weight:900;color:#facc15;margin-bottom:12px;">' + meta.tag + '</div>' +
    '<div style="font-size:15.5px;font-weight:800;line-height:1.55;color:' + meta.clr + ';margin-bottom:20px;">' + escapeHtml(msg) + '</div>' +
    '<button id="s16VipOkBtn" class="btn btn-yellow" style="padding:13px 28px;font-size:16px;border-color:#fff;">🎉 NHẬN QUYỀN LỰC VIP NGAY!</button></div>';
  document.body.appendChild(ov);
  if (typeof spawnCoinRain === 'function') { spawnCoinRain(); setTimeout(spawnCoinRain, 420); }
  document.getElementById('s16VipOkBtn').onclick = function () { if (ov.parentNode) ov.remove(); };
}
function openGiftItemModal() {
  AppState.inMarketModal = false;
  var stus = (AppState.students || []).filter(function (s) { return s.id !== 'T11' && s.id !== AppState.studentId && s.status !== 'PAUSED'; });
  var sOpts = stus.map(function (s) { return '<option value="' + escapeHtml(s.id) + '">' + escapeHtml(s.name) + '</option>'; }).join('');
  var items = getSwapItemsListFE_().concat([{ id: 'SP_THUY2', n: 'Thủy — Nguyệt Thiên Nhãn', c: getRuleNum('SP_THUY2_COST', 1200) }]);
  var iOpts = items.map(function (it) {
    var eff = getEffectivePriceFE(it.c, true, false, it.id).finalPrice, tot = eff + Math.max(100, Math.round(eff * 0.10));
    return '<option value="' + it.id + '">' + escapeHtml(it.n) + ' — Tổng ' + fmtGold(tot) + 'V (gồm +10% gói quà)</option>';
  }).join('');
  var body = '<div class="neo-card" style="background:#f0fdf4;border-color:#16a34a;font-size:13px;font-weight:800;color:#166534;">🎁 Phú Hào hào phóng! Chọn 1 vật phẩm cất thẳng vào Balo bạn thân + ghi danh lên Bản Tin Hóng Hớt toàn khối!</div>' +
    '<label style="font-size:12px;font-weight:900;">1. Chọn bạn nhận quà:</label><select id="s16GiftTarget" class="inp" style="margin:4px 0 10px 0;">' + sOpts + '</select>' +
    '<label style="font-size:12px;font-weight:900;">2. Chọn vật phẩm tặng (áp dụng giảm VIP của bạn + 10% phí gói quà):</label><select id="s16GiftItem" class="inp" style="margin:4px 0 10px 0;">' + iOpts + '</select>' +
    '<label style="font-size:12px;font-weight:900;">3. Lời nhắn gửi bạn:</label><input id="s16GiftNote" class="inp" maxlength="80" style="margin-top:4px;margin-bottom:8px;" placeholder="Chúc bạn thi 10 điểm nhé!">' +
    '<label style="display:flex;align-items:center;gap:6px;font-weight:900;font-size:12.5px;cursor:pointer;"><input type="checkbox" id="s16GiftAnon" style="width:17px;height:17px;"> 🕵️ Ẩn thông tin (Nhật Ký hiện "1 bạn X ẩn danh → 1 bạn Y bí ẩn")</label>';
  AppUI.openModal('🎁 MUA ĐỒ TẶNG BẠN THÂN', body, '#16a34a', '#fff', '<button class="btn btn-green" style="width:100%;" data-act="submitGiftItem">🎁 GÓI QUÀ &amp; GỬI NGAY!</button>');
}
function todayCompactVnFE_() {
  var d = new Date(Date.now() + 7 * 3600000);
  return d.getUTCFullYear() + String(d.getUTCMonth() + 1).padStart(2, '0') + String(d.getUTCDate()).padStart(2, '0');
}
function getDailyBoughtCntFE(itemId) {
  var inv = (AppState.profile && AppState.profile.inventory) || {};
  return parseInt(inv['_db_' + itemId + '_' + todayCompactVnFE_()], 10) || 0;
}
function runOptimisticShopBuy(el, itemId, costKey, fbCost, payload, addBalo) {
  var p = AppState.profile; if (!p) return;
  if (itemId === 'ITM1' || itemId === 'ITM2') {
    var bLim = itemId === 'ITM1' ? getRuleNum('ITM1_MAX_DAY', 3) : 3, bought = getDailyBoughtCntFE(itemId);
    if (bought >= bLim) { AppUI.toast('⛔ Món HOT này hôm nay bạn đã mua đủ ' + bLim + '/' + bLim + ' cái rồi! Hẹn ngày mai nhé.'); return; }
  }
  var baseC = getRuleNum(costKey, fbCost);
  var pr = (typeof getEffectivePriceFE === 'function') ? getEffectivePriceFE(baseC, true, true, itemId) : { finalPrice: baseC, usedFlash: false, flashKey: '' };
  if ((p.gold || 0) < pr.finalPrice) { AppUI.toast('Không đủ ' + fmtGold(pr.finalPrice) + ' Vàng!'); return; }
  var prevGold = p.gold, prevInv = JSON.parse(JSON.stringify(p.inventory || {}));
  p.gold = prevGold - pr.finalPrice;
  p.inventory = p.inventory || {};
  if (addBalo) p.inventory[itemId] = (parseInt(p.inventory[itemId], 10) || 0) + 1;
  if (itemId === 'ITM1' || itemId === 'ITM2') { var dk = '_db_' + itemId + '_' + todayCompactVnFE_(); p.inventory[dk] = (parseInt(p.inventory[dk], 10) || 0) + 1; }
  if (pr.usedFlash && pr.flashKey) p.inventory[pr.flashKey] = 1;
  spawnBuyWowFx(el, -pr.finalPrice, addBalo ? '🎒 +1' : '✨');
  renderCurrentScreen();
  if (document.getElementById('s16ModalOv').classList.contains('show') && AppState.inMarketModal) renderMarketBody();
  ApiClient.post(payload).then(function (res) {
    if (res && res.status === 'ok') {
      syncGoldAndInvFromRes(res); AppUI.toast(res.message);
      renderCurrentScreen();
      if (document.getElementById('s16ModalOv').classList.contains('show') && AppState.inMarketModal) renderMarketBody();
    } else {
      p.gold = prevGold; p.inventory = prevInv;
      AppUI.toast((res && res.message) || 'Giao dịch bị từ chối — đã hoàn số dư!');
      renderCurrentScreen();
      if (document.getElementById('s16ModalOv').classList.contains('show') && AppState.inMarketModal) renderMarketBody();
    }
  }).catch(function () {
    p.gold = prevGold; p.inventory = prevInv;
    AppUI.toast('Mạng yếu — chưa lưu giao dịch mua, vui lòng thử lại!');
    renderCurrentScreen();
    if (document.getElementById('s16ModalOv').classList.contains('show') && AppState.inMarketModal) renderMarketBody();
  });
}
function calcSellBackPriceFE(baseCost) {
  var base = Math.max(0, Math.round(parseFloat(baseCost) || 0));
  var maxDisc = Math.max(45, getRuleNum('VIP3_DISC_PCT', 35), getRuleNum('FLASH_SALE_DISC_PCT', 30));
  var floorBuy = Math.round(base * (100 - Math.min(80, maxDisc)) / 100);
  return Math.max(50, Math.floor((floorBuy * 0.50) / 10) * 10);
}
function spawnBuyWowFx(btnEl, goldDelta, badgeTxt) {
  if (AppState.liteMode) return;
  try {
    var rect = (btnEl && btnEl.getBoundingClientRect) ? btnEl.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 40, height: 24 };
    var cx = rect.left + rect.width / 2, cy = rect.top;
    if (goldDelta) {
      var fl = document.createElement('div'), isPos = goldDelta > 0;
      fl.textContent = (isPos ? '+' : '') + fmtGold(goldDelta) + ' V';
      fl.style.cssText = 'position:fixed;left:' + Math.round(cx) + 'px;top:' + Math.round(cy - 6) + 'px;transform:translate(-50%,0);z-index:99999;pointer-events:none;font-size:18px;font-weight:900;padding:4px 11px;border-radius:10px;border:3px solid #111;box-shadow:3px 3px 0 #111;background:' + (isPos ? '#22c55e;color:#fff;' : '#fef08a;color:#dc2626;');
      document.body.appendChild(fl);
      if (fl.animate) fl.animate([{ transform: 'translate(-50%,0) scale(0.8)', opacity: 1 }, { transform: 'translate(-50%,-56px) scale(1.18)', opacity: 1, offset: 0.65 }, { transform: 'translate(-50%,-88px) scale(0.95)', opacity: 0 }], { duration: 1050, easing: 'ease-out', fill: 'forwards' });
      setTimeout(function () { if (fl.parentNode) fl.remove(); }, 1100);
    }
    var balo = document.getElementById('s16TopBaloBtn');
    if (badgeTxt && balo) {
      var br = balo.getBoundingClientRect(), fly = document.createElement('div');
      fly.textContent = badgeTxt;
      fly.style.cssText = 'position:fixed;left:' + Math.round(cx) + 'px;top:' + Math.round(cy) + 'px;z-index:99998;pointer-events:none;background:#7c3aed;color:#fef08a;border:2.5px solid #111;border-radius:20px;padding:4px 10px;font-size:12px;font-weight:900;box-shadow:3px 3px 0 #111;';
      document.body.appendChild(fly);
      if (fly.animate) fly.animate([{ left: Math.round(cx) + 'px', top: Math.round(cy) + 'px', transform: 'scale(1.15)', opacity: 1 }, { left: Math.round(br.left + 8) + 'px', top: Math.round(br.top + 4) + 'px', transform: 'scale(0.55)', opacity: 0.25 }], { duration: 680, easing: 'cubic-bezier(0.22,1,0.36,1)', fill: 'forwards' });
      setTimeout(function () { if (fly.parentNode) fly.remove(); }, 720);
    }
  } catch (e) {}
}
// FILE: js_economy_ui.js | S16 V12.1-ULTIMATE (VIP, Flash Sale, Chest, Gift, Upsales)

var _nickSwapCart = {};

function getClientVipInfo() {
  var inv = (AppState.profile && AppState.profile.inventory) || {};
  var tier = parseInt(inv._vipTier, 10) || 0, exp = parseInt(inv._vipExp, 10) || 0;
  if (tier < 1 || tier > 3 || exp <= Date.now()) return { tier: 0, expMs: 0, active: false, discPct: 0, label: '' };
  var disc = tier === 3 ? getRuleNum('VIP3_DISC_PCT', 35) : (tier === 2 ? getRuleNum('VIP2_DISC_PCT', 25) : getRuleNum('VIP1_DISC_PCT', 15));
  var lbl = tier === 3 ? '🥇 VIP 3 ĐẾ VƯƠNG' : (tier === 2 ? '🥈 VIP 2 BẠC' : '🥉 VIP 1 ĐỒNG');
  var daysLeft = Math.max(1, Math.ceil((exp - Date.now()) / 86400000));
  return { tier: tier, expMs: exp, active: true, discPct: disc, label: lbl, daysLeft: daysLeft };
}

function getFlashDealsForSlotFE_(dKey, slotNum) {
  var seed = (parseInt(String(dKey || '20261225').slice(-6), 10) || 1) + (slotNum === 2 ? 17 : 0);
  var p1 = ['ITM1', 'ITM2', 'SP_KIM3', 'SP_HOA2', 'SP_THO3'];
  var p2 = ['PEACE_3D', 'SP_BREAK', 'SP_KIM1', 'SP_KIM2', 'SP_REFLECT7D', 'SP_THUY3'];
  var p3 = ['KEY_ROYAL', 'ITM5', 'SP_DAIXA', 'SP_HOA3', 'PEACE_7D'];
  var map = {};
  map[p1[seed % p1.length]] = slotNum === 2 ? 40 : 35;
  map[p2[(seed * 3 + 1) % p2.length]] = slotNum === 2 ? 40 : 35;
  map[p3[(seed * 5 + 2) % p3.length]] = slotNum === 2 ? 45 : 40;
  return map;
}
function getFlashSaleStateFE_() {
  var vn = new Date(Date.now() + 7 * 3600000), h = vn.getUTCHours(), m = vn.getUTCMinutes(), tot = h * 60 + m;
  var dKey = todayCompactVnFE_(), on = Number(AppState.rules.FLASH_SALE_ON) !== 0;
  if (!on) return { active: false, slotNum: 0, slot: '', slotKey: '', deals: {}, nextSlot: '', nextDeals: {} };
  if (tot >= 17 * 60 + 30 && tot <= 19 * 60) return { active: true, slotNum: 1, slot: '17h30–19h00', slotKey: dKey + '_S1', deals: getFlashDealsForSlotFE_(dKey, 1), nextSlot: '19h30–21h00', nextDeals: getFlashDealsForSlotFE_(dKey, 2) };
  if (tot >= 19 * 60 + 30 && tot <= 21 * 60) return { active: true, slotNum: 2, slot: '19h30–21h00', slotKey: dKey + '_S2', deals: getFlashDealsForSlotFE_(dKey, 2), nextSlot: '17h30 ngày mai', nextDeals: {} };
  var nextN = tot < 17 * 60 + 30 ? 1 : (tot < 19 * 60 + 30 ? 2 : 1);
  var nextDKey = tot > 21 * 60 ? (function () { var t = new Date(Date.now() + 31 * 3600000); return t.getUTCFullYear() + String(t.getUTCMonth() + 1).padStart(2, '0') + String(t.getUTCDate()).padStart(2, '0'); })() : dKey;
  return { active: false, slotNum: 0, slot: '', slotKey: '', deals: {}, nextSlot: nextN === 1 ? (tot > 21 * 60 ? '17h30 ngày mai' : '17h30 hôm nay') : '19h30 hôm nay', nextDeals: getFlashDealsForSlotFE_(nextDKey, nextN) };
}
function getEffectivePriceFE(baseCost, allowVip, allowFlash, itemId) {
  var base = Math.max(0, Math.round(parseFloat(baseCost) || 0)), inv = (AppState.profile && AppState.profile.inventory) || {};
  var vip = allowVip ? getClientVipInfo() : { active: false, discPct: 0 };
  var fs = allowFlash ? getFlashSaleStateFE_() : { active: false, slotKey: '', deals: {} };
  var idU = String(itemId || '').toUpperCase(), dealPct = (fs.active && idU && fs.deals[idU]) ? fs.deals[idU] : 0;
  var fsKey = idU ? ('_fs_' + fs.slotKey + '_' + idU) : '';
  var fsCan = dealPct > 0 && !inv[fsKey];
  var fsPct = fsCan ? Math.max(dealPct, getRuleNum('FLASH_SALE_DISC_PCT', 30)) : 0;
  var bestPct = Math.max(vip.discPct, fsPct), usedFlash = fsCan && fsPct >= vip.discPct && fsPct > 0;
  return { base: base, finalPrice: Math.round(base * (100 - bestPct) / 100), discPct: bestPct, usedFlash: usedFlash, flashKey: usedFlash ? fsKey : '', saved: base - Math.round(base * (100 - bestPct) / 100) };
}
function fmtPriceTagFE(baseCost, allowVip, allowFlash, itemId) {
  var p = getEffectivePriceFE(baseCost, allowVip, allowFlash, itemId);
  if (p.usedFlash && p.finalPrice < p.base) {
    return '<div style="line-height:1.15;"><div><s style="color:#64748b;font-size:13px;font-weight:800;">' + fmtGold(p.base) + 'V</s> <b style="color:#dc2626;font-size:21px;text-shadow:0 1px 0 #fff;">' + fmtGold(p.finalPrice) + 'V</b> <span class="pill hot-badge-wow" style="background:#dc2626;color:#fef08a;padding:2px 7px;">🔥 -' + p.discPct + '%</span></div><div style="font-size:11px;font-weight:900;color:#15803d;">Tiết kiệm ngay ' + fmtGold(p.saved) + 'V so với giá gốc!</div></div>';
  }
  if (p.discPct > 0 && p.finalPrice < p.base) {
    return '<s style="color:#94a3b8;font-size:12.5px;">' + fmtGold(p.base) + '</s> <b style="color:#dc2626;font-size:17px;">' + fmtGold(p.finalPrice) + 'V</b> <span class="pill" style="background:#fef08a;color:#9a3412;padding:1px 6px;">-' + p.discPct + '%</span>';
  }
  return '<b style="color:#b45309;font-size:16px;">' + fmtGold(p.base) + ' V</b>';
}

function getSwapItemsListFE_() {
  return [
    { id: 'ITM1', n: 'Gương Tiền Tri', c: getRuleNum('ITM1_COST', 2000) },
    { id: 'ITM2', n: 'Linh Đan Tụ Khí (25p)', c: getRuleNum('ITM2_COST', 4500) },
    { id: 'ITM3', n: 'Hộ Thể Kim Chung', c: getRuleNum('ITM3_COST', 1000) },
    { id: 'ITM4', n: 'Bùa Ngưng Đọng', c: getRuleNum('ITM4_COST', 4000) },
    { id: 'ITM5', n: 'Thánh Chỉ Ân Xá', c: getRuleNum('ITM5_COST', 5000) },
    { id: 'LOUPE', n: 'Kính Lúp Học Giả', c: getRuleNum('LOUPE_COST', 800) },
    { id: 'STREAK', n: 'Bùa Vá Chuỗi Ngày', c: getRuleNum('STREAK_FIX_COST', 1500) },
    { id: 'SP_KIM2', n: 'Kim Cang Phản Phệ', c: getRuleNum('SP_KIM2_COST', 1800) },
    { id: 'SP_KIM3', n: 'Kim Bài Trạng Nguyên', c: getRuleNum('SP_KIM3_COST', 1500) },
    { id: 'SP_HOA2', n: 'Hỏa Phụng Liên Trảm', c: getRuleNum('SP_HOA2_COST', 2000) },
    { id: 'SP_THO3', n: 'Thổ Sơn Định Thời', c: getRuleNum('SP_THO3_COST', 1500) }
  ];
}

function openNickSwapModal() {
  var inv = (AppState.profile && AppState.profile.inventory) || {};
  var cred = parseInt(inv._nickSwapCredit, 10) || 0;
  if (cred <= 0) { AppUI.toast('Bạn chưa có Phiếu Đổi Ngang Vật Phẩm nào!'); return; }
  var list = getSwapItemsListFE_(), used = 0;
  list.forEach(function (it) { used += (parseInt(_nickSwapCart[it.id], 10) || 0) * it.c; });
  var rem = cred - used;
  var rows = list.map(function (it) {
    var q = parseInt(_nickSwapCart[it.id], 10) || 0;
    return '<div style="display:flex;justify-content:space-between;align-items:center;padding:7px 9px;border:2px solid #111;border-radius:8px;margin-bottom:6px;background:' + (q ? '#fef9c3' : '#fff') + ';color:#111;">' +
      '<div><b style="font-size:12px;">' + escapeHtml(it.n) + '</b><div style="font-size:11px;color:#b45309;font-weight:800;">' + fmtGold(it.c) + ' V/món</div></div>' +
      '<div style="display:flex;align-items:center;gap:6px;"><button class="btn btn-sm" data-act="swapSub" data-id="' + it.id + '">-</button><b style="min-width:20px;text-align:center;">' + q + '</b><button class="btn btn-sm btn-yellow" ' + (rem < it.c ? 'disabled' : '') + ' data-act="swapAdd" data-id="' + it.id + '">+</button></div></div>';
  }).join('');
  var html = '<div class="neo-card" style="background:#fef2f2;border-color:#dc2626;color:#991b1b;font-size:12px;font-weight:800;">🔄 QUY TẮC ĐỔI NGANG CÔNG BẰNG (KHÔNG HOÀN VÀNG MẶT):<br>Chọn bất kỳ vật phẩm Chợ Đen nào bên dưới miễn tổng giá trị <b>&lt;= ' + fmtGold(cred) + ' Vàng</b>!</div>' +
    '<div style="display:flex;justify-content:space-between;font-size:13px;font-weight:900;margin-bottom:8px;"><span>Đã chọn: <b style="color:#2563eb;">' + fmtGold(used) + 'V</b></span><span>Còn dư: <b style="color:#16a34a;">' + fmtGold(rem) + 'V</b></span></div>' + rows;
  AppUI.openModal('ĐỔI NGANG VẬT PHẨM CHỢ ĐEN', html, '#0f172a', '#facc15', '<button class="btn btn-green" style="width:100%;" ' + (used <= 0 || used > cred ? 'disabled' : '') + ' data-act="submitNickSwap">XÁC NHẬN NHẬN VẬT PHẨM VÀO BALO</button>');
}

function openAuctionBidModal() {
  var minB = getRuleNum('AUCTION_MIN_BID', 20000), gold = (AppState.profile && AppState.profile.gold) || 0;
  var html = '<div class="neo-card" style="background:#fffbeb;border-color:#d97706;font-size:12px;font-weight:800;color:#78350f;">🔨 ĐẤU GIÁ KÍN CUỐI THÁNG (1 PHẦN QUÀ ĐẶC BIỆT DUY NHẤT / KHỐI):<br>• Mức tối thiểu: <b>' + fmtGold(minB) + ' Vàng</b> (Ví bạn: ' + fmtGold(gold) + 'V).<br>• Không ai biết mức giá của bạn! Cuối tháng ai cao nhất thắng; các bạn chưa trúng được <b>hoàn lại 90% Vàng</b> (đốt 10% phí tham dự).</div>' +
    '<input id="s16AucBidInp" type="number" class="inp" min="' + minB + '" step="1000" value="' + minB + '" placeholder="Nhập số Vàng muốn đấu kín...">';
  AppUI.openModal('PHIẾU ĐẤU GIÁ KÍN CUỐI THÁNG', html, '#b45309', '#fff', '<button class="btn btn-red" style="width:100%;" data-act="submitAuctionBid">BỎ PHIẾU ĐẤU GIÁ KÍN</button>');
}

function openPerkFormModal_(pkId) {
  var html = '', title = '';
  if (pkId === 'PERK_NICK') {
    title = 'ĐỔI BIỆT DANH HOÀNG CUNG (30 NGÀY)';
    html = '<div style="font-size:12px;font-weight:800;margin-bottom:8px;">Ai chốt trước giữ độc quyền 30 ngày! Nếu biệt danh đã có bạn khác khóa trước, phiếu sẽ tự chuyển sang <b>Đổi Ngang Vật Phẩm Chợ Đen</b> (không hoàn Vàng mặt).</div>' +
      '<input id="s16PerkInp1" class="inp" maxlength="24" placeholder="Nhập biệt danh muốn khóa (VD: Độc Cô Cầu Bại)...">';
  } else if (pkId === 'PERK_ALLY') {
    title = 'CỨU BỒ ĐỒNG ĐỘI (GIẢM 50% VIẾT PHẠT)';
    var stus = (AppState.students || []).filter(function (s) { return s.id !== 'T11' && s.id !== AppState.studentId && s.status !== 'PAUSED'; });
    var opts = stus.map(function (s) { return '<option value="' + escapeHtml(s.id) + '">' + escapeHtml(s.name) + '</option>'; }).join('');
    html = '<div style="font-size:12px;font-weight:800;margin-bottom:8px;">Chọn người bạn thân muốn giảm 50% số dòng viết phạt (phí: <b>' + fmtGold(getRuleNum('PERK_RESCUE_ALLY_COST', 60000)) + 'V</b>):</div>' +
      '<select id="s16PerkTarget" class="inp" style="margin-bottom:8px;">' + opts + '</select>' +
      '<input id="s16PerkInp1" class="inp" maxlength="80" style="margin-bottom:8px;" placeholder="Ghi chú Unit hoặc lời nhắn tặng bạn...">' +
      '<label style="display:flex;align-items:center;gap:6px;font-weight:900;font-size:12.5px;cursor:pointer;"><input type="checkbox" id="s16PerkAnon" style="width:17px;height:17px;"> 🕵️ Ẩn thông tin người cứu bồ (Hiện "1 bạn X ẩn danh → 1 bạn Y bí ẩn")</label>';
  } else {
    var isSeat = pkId === 'PERK_SEAT';
    title = isSeat ? 'CHỌN CHỖ NGỒI VIP 1 TUẦN' : 'GIẢM 50% SỐ DÒNG VIẾT PHẠT (1 UNIT)';
    html = '<div style="font-size:12px;font-weight:800;margin-bottom:8px;">' + (isSeat ? 'Ghi rõ vị trí bàn / bạn muốn ngồi cạnh (giới hạn 2 suất/tuần/lớp):' : 'Ghi rõ Unit bạn muốn áp dụng giảm 50% dòng chép phạt (tối đa 1 lần/tháng):') + '</div>' +
      '<input id="s16PerkInp1" class="inp" maxlength="100" placeholder="' + (isSeat ? 'VD: Bàn 2 dãy giữa cạnh Minh Anh...' : 'VD: Áp dụng cho Unit 7...') + '">';
  }
  AppUI.openModal(title, html, '#7c3aed', '#fff', '<button class="btn btn-green" style="width:100%;" data-act="submitPerkForm" data-pk="' + pkId + '">XÁC NHẬN ĐỔI ĐẶC QUYỀN</button>');
}

async function openAdminPerksModal() {
  AppUI.openModal('DUYỆT ĐẶC QUYỀN & ĐẤU GIÁ KÍN (KHỐI ' + AppState.grade + ')', '<div style="text-align:center;padding:20px;font-weight:800;">Đang tải danh sách phiếu Đặc Quyền &amp; Đấu Giá...</div>', '#7c3aed', '#fff', '');
  var r = await ApiClient.get('adminAction', { cmd: 'getAdminPerks' }, 20000);
  if (!r || r.status !== 'ok') { AppUI.toast((r && r.message) || 'Lỗi tải dữ liệu!'); return; }
  var vRows = (r.vouchers || []).map(function (v) {
    var done = v.state === 'APPROVED';
    return '<tr style="background:' + (done ? '#f0fdf4' : '#fffbeb') + ';">' +
      '<td style="font-size:11px;">' + escapeHtml(v.time.substring(0, 16)) + '</td>' +
      '<td style="text-align:left;"><b>' + escapeHtml(v.studentId + ' - ' + v.studentName) + '</b></td>' +
      '<td style="text-align:left;"><b>' + escapeHtml(v.title) + '</b>' + (v.targetName ? (' → ' + escapeHtml(v.targetName)) : '') + (v.note ? ('<br><small>' + escapeHtml(v.note) + '</small>') : '') + '</td>' +
      '<td><b>' + fmtGold(v.cost) + 'V</b></td>' +
      '<td>' + (done ? '<span class="pill" style="background:#dcfce7;color:#166534;">ĐÃ TRAO</span>' : '<button class="btn btn-sm btn-green" data-act="admApprovePerk" data-ev="' + escapeHtml(v.eventId) + '">DUYỆT ĐÃ TRAO</button>') + '</td></tr>';
  }).join('') || '<tr><td colspan="5" style="padding:12px;color:var(--muted);">Chưa có phiếu Đặc Quyền nào.</td></tr>';
  var bRows = (r.bids || []).map(function (b, idx) {
    return '<tr><td>#' + (idx + 1) + '</td><td style="text-align:left;"><b>' + escapeHtml(b.studentId + ' - ' + b.studentName) + '</b></td><td><b style="color:#dc2626;">' + fmtGold(b.amount) + 'V</b></td><td style="font-size:11px;">' + escapeHtml(b.time.substring(0, 16)) + '</td></tr>';
  }).join('') || '<tr><td colspan="4" style="padding:10px;color:var(--muted);">Chưa có phiếu Đấu Giá Kín nào.</td></tr>';
  var body = '<div class="neo-card"><b>1. PHIẾU ĐẶC QUYỀN LỚP HỌC CHỜ DUYỆT</b><div class="tbl-wrap" style="margin-top:6px;max-height:240px;overflow-y:auto;"><table class="s16-tbl"><thead><tr><th>Thời Gian</th><th>Học Sinh</th><th>Đặc Quyền</th><th>Giá</th><th>Trạng Thái</th></tr></thead><tbody>' + vRows + '</tbody></table></div></div>' +
    '<div class="neo-card" style="background:#fffbeb;border-color:#d97706;"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;"><b>2. ĐẤU GIÁ KÍN CUỐI THÁNG (' + (r.bids || []).length + ' PHIẾU ĐANG MỞ)</b>' + ((r.bids && r.bids.length) ? '<button class="btn btn-sm btn-red" data-act="admSettleAuction">CHỐT ĐẤU GIÁ &amp; HOÀN 90% NGƯỜI THUA</button>' : '') + '</div>' +
    '<div class="tbl-wrap"><table class="s16-tbl"><thead><tr><th>Hạng</th><th>Học Sinh</th><th>Mức Đấu Kín</th><th>Lúc</th></tr></thead><tbody>' + bRows + '</tbody></table></div></div>';
  AppUI.openModal('DUYỆT ĐẶC QUYỀN & ĐẤU GIÁ KÍN (KHỐI ' + AppState.grade + ')', body, '#7c3aed', '#fff', '');
}

async function handleEconomyClick(act, el) {
  var E_WRITES = { buyVip: 1, buyExtraItem: 1, submitAuctionBid: 1, submitPerkForm: 1, submitNickSwap: 1, examHotUpsale: 1, sellBaloItem: 1 };
  if (AppState.impersonating && AppState.impReadOnly && E_WRITES[act]) { AppUI.toast('Đang khóa CHỈ ĐỌC! Bấm nút [CHỈ ĐỌC] trên thanh vàng để mở Test.'); return true; }

  if (act === 'buyVip') {
    var tid = el.getAttribute('data-tier'), costV = getRuleNum(tid + '_COST', 12000);
    if (!(await AppUI.confirm('KÍCH HOẠT ' + tid, 'Đầu tư ' + fmtGold(costV) + ' Vàng để mở khóa đặc quyền giảm giá toàn Chợ Đen ngay lập tức?', 'KÍCH HOẠT NGAY', 'ĐỂ SAU'))) return true;
    el.disabled = true; el.textContent = '✨ ĐANG KÍCH HOẠT...';
    try {
      var rV = await ApiClient.post({ mode: 'economyAction', action: 'buyVip', studentId: AppState.studentId, tierId: tid });
      if (rV && rV.status === 'ok') { syncGoldAndInvFromRes(rV); AppUI.closeModal(); renderCurrentScreen(); showVipCelebrateOverlay(tid, rV.message); refreshPvpFromServer(true); }
      else AppUI.toast((rV && rV.message) || 'Không đủ Vàng!');
    } finally { el.disabled = false; el.textContent = 'KÍCH HOẠT'; }
    return true;
  }
  if (act === 'buyExtraItem') {
    var eid = el.getAttribute('data-id');
    if (eid === 'SP_DAIXA') {
      var bbCnt = (AppState.profile && AppState.profile.blackbook && AppState.profile.blackbook.errors) ? AppState.profile.blackbook.errors.length : 0;
      var dayTax = bbCnt * getRuleNum('TAX_PER_WORD_DAY', 50);
      var okDx = await AppUI.confirm('SẮC LỆNH ĐẠI XÁ HÌNH BỘ', 'Sổ Đen hiện có ' + bbCnt + ' từ (mất ' + fmtGold(dayTax) + 'V/ngày, ' + fmtGold(dayTax * 30) + 'V/tháng).\nQuét sạch 100% sang Sổ Thù Vặt và ngưng thu thuế ngay?', 'DÙNG ĐẠI XÁ', 'THÔI');
      if (!okDx) return true;
    }
    if (eid === 'SP_DAIXA') {
      var oldTxtE = el.textContent; el.disabled = true; el.textContent = '⏳ ĐANG XỬ LÝ...';
      try {
        var rE = await ApiClient.post({ mode: 'economyAction', action: 'buyExtraItem', studentId: AppState.studentId, itemId: eid });
        if (rE && rE.status === 'ok') { syncGoldAndInvFromRes(rE); spawnBuyWowFx(el, rE.goldDelta, ''); AppUI.toast(rE.message); renderMarketBody(); renderCurrentScreen(); }
        else AppUI.toast((rE && rE.message) || 'Không mua được!');
      } finally { el.disabled = false; el.textContent = oldTxtE; }
      return true;
    }
    var exCostK = eid === 'LOUPE' ? 'LOUPE_COST' : 'STREAK_FIX_COST';
    runOptimisticShopBuy(el, eid, exCostK, eid === 'LOUPE' ? 800 : 1500, { mode: 'economyAction', action: 'buyExtraItem', studentId: AppState.studentId, itemId: eid }, true);
    return true;
  }
  if (act === 'sellBaloItem') {
    var sId = el.getAttribute('data-id'), sName = el.getAttribute('data-name') || sId, sVal = parseInt(el.getAttribute('data-val'), 10) || 0;
    if (!(await AppUI.confirm('BÁN LẠI VẬT PHẨM', 'Bán lại 1 [' + sName + '] khỏi Balo để nhận ngay +' + fmtGold(sVal) + ' Vàng về ví?\n(Thu hồi ~28% giá gốc — chống mua lúc giảm giá rồi bán lại kiếm lời)', 'BÁN NGAY (+' + fmtGold(sVal) + 'V)', 'GIỮ LẠI'))) return true;
    el.disabled = true; el.textContent = '⏳ ĐANG BÁN...';
    var rSl = await ApiClient.post({ mode: 'economyAction', action: 'sellBaloItem', studentId: AppState.studentId, itemId: sId, qty: 1 });
    if (rSl && rSl.status === 'ok') { syncGoldAndInvFromRes(rSl); spawnBuyWowFx(el, rSl.goldDelta, ''); AppUI.toast(rSl.message); openBaloModal(); renderCurrentScreen(); }
    else { el.disabled = false; AppUI.toast((rSl && rSl.message) || 'Không bán được!'); }
    return true;
  }
  if (act === 'openAuctionBid') { openAuctionBidModal(); return true; }
  if (act === 'submitAuctionBid') {
    var bAmt = parseInt((document.getElementById('s16AucBidInp') || {}).value, 10) || 0;
    var rAu = await ApiClient.post({ mode: 'economyAction', action: 'placeAuctionBid', studentId: AppState.studentId, bidAmount: bAmt });
    if (rAu && rAu.status === 'ok') { syncGoldAndInvFromRes(rAu); AppUI.closeModal(); await AppUI.alert('ĐẤU GIÁ KÍN THÀNH CÔNG', rAu.message); renderCurrentScreen(); }
    else AppUI.toast((rAu && rAu.message) || 'Lỗi đặt đấu giá!');
    return true;
  }
  if (act === 'buyPerk') { openPerkFormModal_(el.getAttribute('data-pk')); return true; }
  if (act === 'submitPerkForm') {
    var pk = el.getAttribute('data-pk'), inp1 = String((document.getElementById('s16PerkInp1') || {}).value || '').trim();
    var tgEl = document.getElementById('s16PerkTarget'), tgId = tgEl ? tgEl.value : '';
    var anP = document.getElementById('s16PerkAnon'), payload = { mode: 'economyAction', action: 'buyPerk', studentId: AppState.studentId, perkId: pk, nickname: inp1, note: inp1, targetId: tgId, anonymous: !!(anP && anP.checked) };
    var rPk = await ApiClient.post(payload);
    if (rPk && rPk.status === 'ok') {
      syncGoldAndInvFromRes(rPk);
      if (rPk.swapRequired) { _nickSwapCart = {}; await AppUI.alert('BIỆT DANH ĐÃ CÓ CHỦ', rPk.message, 'ĐỔI VẬT PHẨM NGAY'); openNickSwapModal(); }
      else { AppUI.closeModal(); await AppUI.alert('ĐỔI ĐẶC QUYỀN THÀNH CÔNG', rPk.message); await refreshPvpFromServer(true); renderCurrentScreen(); }
    } else AppUI.toast((rPk && rPk.message) || 'Không đổi được đặc quyền!');
    return true;
  }
  if (act === 'openGiftModal') { if (typeof isStudentPreviewMode === 'function' && isStudentPreviewMode()) { showPreviewLockedNotice('Mua Đồ Tặng Bạn Thân'); return true; } openGiftItemModal(); return true; }
  if (act === 'submitGiftItem') {
    var gTg = (document.getElementById('s16GiftTarget') || {}).value || '', gIt = (document.getElementById('s16GiftItem') || {}).value || '', gNt = (document.getElementById('s16GiftNote') || {}).value || '', gAn = !!(document.getElementById('s16GiftAnon') && document.getElementById('s16GiftAnon').checked);
    el.disabled = true; el.textContent = '🎁 ĐANG GỬI QUÀ...';
    try { var rGf = await ApiClient.post({ mode: 'economyAction', action: 'giftItemToFriend', studentId: AppState.studentId, targetId: gTg, itemId: gIt, note: gNt, anonymous: gAn }); if (rGf && rGf.status === 'ok') { syncGoldAndInvFromRes(rGf); AppUI.closeModal(); await AppUI.alert('🎁 TẶNG QUÀ THÀNH CÔNG!', rGf.message); renderCurrentScreen(); } else AppUI.toast((rGf && rGf.message) || 'Không tặng được!'); } finally { el.disabled = false; el.textContent = '🎁 GÓI QUÀ & GỬI NGAY!'; }
    return true;
  }
  if (act === 'openNickSwap') { _nickSwapCart = {}; openNickSwapModal(); return true; }
  if (act === 'swapAdd' || act === 'swapSub') {
    var swId = el.getAttribute('data-id'), curQ = parseInt(_nickSwapCart[swId], 10) || 0;
    _nickSwapCart[swId] = Math.max(0, curQ + (act === 'swapAdd' ? 1 : -1));
    openNickSwapModal(); return true;
  }
  if (act === 'submitNickSwap') {
    var arrSw = Object.keys(_nickSwapCart).filter(function (k) { return _nickSwapCart[k] > 0; }).map(function (k) { return { id: k, qty: _nickSwapCart[k] }; });
    var rSw = await ApiClient.post({ mode: 'economyAction', action: 'claimNickSwap', studentId: AppState.studentId, items: arrSw });
    if (rSw && rSw.status === 'ok') { syncGoldAndInvFromRes(rSw); _nickSwapCart = {}; AppUI.closeModal(); await AppUI.alert('ĐỔI NGANG THÀNH CÔNG', rSw.message); renderCurrentScreen(); }
    else AppUI.toast((rSw && rSw.message) || 'Lỗi đổi vật phẩm!');
    return true;
  }
  if (act === 'useLoupe') {
    var exL = AppState.exam, invL = (AppState.profile && AppState.profile.inventory) || {};
    if (!exL || exL.isOfficial || exL.checking || ((parseInt(invL.LOUPE, 10) || 0) <= (exL.loupeUsed || 0))) { AppUI.toast('Hết Kính Lúp trong Balo!'); return true; }
    exL.loupeUsed = (exL.loupeUsed || 0) + 1;
    var qL = exL.qs[exL.idx], rawEn = String(qL.en || '').replace(/[\*~]/g, '').split('/')[0].trim();
    var hEl = document.getElementById('s16SubHint');
    if (hEl) hEl.innerHTML = '<b style="color:#0f766e;">🔍 Kính Lúp: Bắt đầu bằng "' + escapeHtml(rawEn.substring(0, 2)) + '..." (' + rawEn.length + ' ký tự)</b>';
    speakText(rawEn, 'US'); el.remove(); return true;
  }
  if (act === 'examHotUpsale') {
    var exU = AppState.exam, uid = el.getAttribute('data-uid'), pU = AppState.profile;
    if (!exU || !pU) return true;
    var uCostK = uid === 'UPSALE_TIME' ? 'UPSALE_TIME_COST' : (uid === 'UPSALE_COMBO' ? 'UPSALE_COMBO_COST' : 'UPSALE_SHIELD_COST');
    var uPr = getEffectivePriceFE(getRuleNum(uCostK, 2500), true, false, uid).finalPrice;
    if ((pU.gold || 0) < uPr) { AppUI.toast('Không đủ ' + fmtGold(uPr) + ' Vàng!'); return true; }
    pU.gold -= uPr; spawnBuyWowFx(el, -uPr, '');
    if (uid === 'UPSALE_TIME') { var addS = getRuleNum('SP_THO3_ADD_SEC', 45); exU.timeLeft += addS; var tE = document.getElementById('s16Timer'); if (tE) { tE.textContent = exU.timeLeft + 's'; tE.classList.remove('urgent'); } el.remove(); AppUI.toast('⏱️ Đã cộng ngay +' + addS + ' giây (Trừ -' + fmtGold(uPr) + 'V)!'); }
    else if (uid === 'UPSALE_COMBO') { exU.combo = exU.lostCombo || exU.combo; if (exU.combo > exU.maxCombo) exU.maxCombo = exU.combo; exU.lostCombo = 0; el.outerHTML = '<div class="pill" style="background:#dcfce7;color:#166534;">✅ ĐÃ CỨU NGUYÊN CHUỖI COMBO ' + exU.combo + '!</div>'; AppUI.toast('🔥 Đã cứu nguyên chuỗi Combo (Trừ -' + fmtGold(uPr) + 'V)!'); }
    else if (uid === 'UPSALE_SHIELD') { exU.useKimChung = true; el.outerHTML = '<div class="pill" style="background:#dcfce7;color:#166534;">🛡️ ĐÃ BẬT KIM CHUNG KHẨN CẤP (ĐỠ 3 ĐÒN)!</div>'; AppUI.toast('🛡️ Đã bật Kim Chung đỡ 3 đòn (Trừ -' + fmtGold(uPr) + 'V)!'); }
    ApiClient.post({ mode: 'economyAction', action: 'hotUpsale', studentId: AppState.studentId, upsaleId: uid, assessmentId: exU.assessmentId || '' }).then(function (rUp) { if (rUp && rUp.status === 'ok') syncGoldAndInvFromRes(rUp); }).catch(function () {});
    return true;
  }
  if (act === 'admOpenPerks') { openAdminPerksModal(); return true; }
  if (act === 'admApprovePerk') {
    var rAp = await ApiClient.post({ mode: 'adminAction', cmd: 'approvePerk', eventId: el.getAttribute('data-ev') });
    AppUI.toast((rAp && rAp.message) || 'Xong!'); openAdminPerksModal(); return true;
  }
  if (act === 'admSettleAuction') {
    if (!(await AppUI.confirm('CHỐT ĐẤU GIÁ KÍN', 'Xác nhận chọn người đặt cao nhất thắng giải và tự động hoàn 90% Vàng cho các bạn còn lại?'))) return true;
    var rSt = await ApiClient.post({ mode: 'adminAction', cmd: 'settleAuction' });
    await AppUI.alert('KẾT QUẢ CHỐT ĐẤU GIÁ', (rSt && rSt.message) || 'Lỗi!'); openAdminPerksModal(); return true;
  }
  return false;
}
