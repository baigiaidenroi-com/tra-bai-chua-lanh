// FILE: js_roi_and_hud.js | S16 V16.16 (Thin Top HUD, Defense Center, 30-Day ROI Calc, Chest Bag Expand)
var RoiCalcState = { key: 'VIP2', bbWords: 10, l1PerMo: 10, pvpHitsWk: 4 };

function renderTopUnifiedStatusBarHtml_(p, pv, bf, vipD, isPrev) {
  if (isPrev) return '';
  var inv = (p && p.inventory) || {}, now = Date.now();
  var fCd = typeof fmtCountdownFE_ === 'function' ? fmtCountdownFE_ : function () { return ''; };
  var chips = [];
  if (vipD && vipD.active) {
    chips.push('<button type="button" class="hud-chip hud-vip" data-act="openRoiCalc" data-k="VIP' + vipD.tier + '">👑 VIP ' + vipD.tier + ' (-' + vipD.discPct + '% · ' + vipD.daysLeft + 'N)</button>');
  }
  var ps = bf.peaceShield, hasPeace = !!(ps && ps.hp > 0 && ps.expMs > now);
  chips.push(hasPeace
    ? '<button type="button" class="hud-chip hud-shield" data-act="openDefenseCenter" data-exp="' + ps.expMs + '">🛡️ Khiên ' + ps.hp + '/' + ps.maxHp + ' (' + (ps.blockPct || 75) + '% · <b class="s16-cd">' + fCd(ps.expMs) + '</b>)</button>'
    : '<button type="button" class="hud-chip hud-danger" data-act="openDefenseCenter">⚠️ Khiên 0/0 (Trần trụi)</button>');

  var hitsT = parseInt(bf.hitsToday, 10) || 0, maxH = parseInt(bf.maxHitsProtect, 10) || 2;
  if (bf.hardProtectUntil && bf.hardProtectUntil > now) {
    chips.push('<button type="button" class="hud-chip hud-gold" data-act="openDefenseCenter" data-exp="' + bf.hardProtectUntil + '">✨ KIM THÂN 100% · <b class="s16-cd">' + fCd(bf.hardProtectUntil) + '</b></button>');
  } else {
    chips.push('<button type="button" class="hud-chip hud-neutral" data-act="openDefenseCenter">💥 Chịu đòn: ' + hitsT + '/' + maxH + '</button>');
  }
  if (bf.reflect7dUntil && bf.reflect7dUntil > now) chips.push('<span class="hud-chip hud-purple" data-exp="' + bf.reflect7dUntil + '">⚡ Phản Chấn · <b class="s16-cd">' + fCd(bf.reflect7dUntil) + '</b></span>');
  if ((parseInt(inv.SP_KIM2, 10) || 0) > 0) chips.push('<span class="hud-chip hud-orange">⚡ Bẫy Phản Phệ x' + inv.SP_KIM2 + '</span>');
  var elixExp = (p.farmState && (parseInt(p.farmState.elixirUntil, 10) || 0) > now) ? parseInt(p.farmState.elixirUntil, 10) : 0;
  if (elixExp) chips.push('<span class="hud-chip hud-green" data-exp="' + elixExp + '">🍵 Tụ Khí · <b class="s16-cd">' + fCd(elixExp) + '</b></span>');
  if (bf.taxFreezeUntil && bf.taxFreezeUntil > now) chips.push('<span class="hud-chip hud-cyan" data-exp="' + bf.taxFreezeUntil + '">❄️ Hoãn Thuế · <b class="s16-cd">' + fCd(bf.taxFreezeUntil) + '</b></span>');
  if (bf.shieldUntil && bf.shieldUntil > now) chips.push('<span class="hud-chip hud-slate" data-exp="' + bf.shieldUntil + '">🪨 Miễn Chiến · <b class="s16-cd">' + fCd(bf.shieldUntil) + '</b></span>');
  if (bf.songTu && bf.songTu.expMs > now) chips.push('<span class="hud-chip hud-green" data-exp="' + bf.songTu.expMs + '">🌿 Song Tu (' + escapeHtml(bf.songTu.partnerName || '') + ') · <b class="s16-cd">' + fCd(bf.songTu.expMs) + '</b></span>');
  if (bf.rescueBuff) chips.push('<span class="hud-chip hud-green">💚 Cứu Viện 0 mất máu (' + escapeHtml(bf.rescueBuff.fromName || '') + ')</span>');
  if ((parseInt(inv.COMBO_TEN, 10) || 0) > 0) chips.push('<button type="button" class="hud-chip hud-gold" data-act="openBalo">👑 Ấn Thiên Đỉnh x' + inv.COMBO_TEN + '</button>');
  if ((parseInt(inv.COMBO_REV, 10) || 0) > 0) chips.push('<button type="button" class="hud-chip hud-purple" data-act="openBalo">⚖️ Pháp Đỉnh x' + inv.COMBO_REV + '</button>');
  if ((parseInt(inv.COMBO_PVP, 10) || 0) > 0) chips.push('<button type="button" class="hud-chip hud-orange" data-act="openBalo">⚔️ Thần Giáp x' + inv.COMBO_PVP + '</button>');
  if (bf.prankPet && bf.prankPet.expMs > now) chips.push('<span class="hud-chip hud-danger" data-exp="' + bf.prankPet.expMs + '">🎭 Biến Hình · <b class="s16-cd">' + fCd(bf.prankPet.expMs) + '</b></span>');
  var bbLen = (p.blackbook && p.blackbook.errors) ? p.blackbook.errors.length : 0;
  chips.push(bbLen === 0
    ? '<button type="button" class="hud-chip hud-clean" data-act="openBB">📜 Sổ Đen: 0 từ (Sạch!)</button>'
    : '<button type="button" class="hud-chip hud-danger" data-act="openBB">⚖️ Sổ Đen: ' + bbLen + ' từ</button>');
  return '<div class="s16-top-hud-strip" id="s16TopHudStrip">' + chips.join('') + '</div>';
}

function renderChestBagExpandCardHtml_(cSt, gold) {
  var used = cSt.bagUsed !== undefined ? cSt.bagUsed : ((cSt.daily || 0) + (cSt.quest || 0) + (cSt.vip2Bag || 0) + (cSt.vip3Bag || 0));
  var cap = cSt.bagCap || 5, extra = cSt.bagExtra || 0, extraMax = cSt.bagExtraMax || 15, vipB = cSt.vipBagBonus || 0;
  var pct = Math.min(100, Math.round((used * 100) / Math.max(1, cap))), full = used >= cap;
  var p3 = (typeof getEffectivePriceFE === 'function') ? getEffectivePriceFE(getRuleNum('CHEST_BAG_PACK3_COST', 4000), true, false).finalPrice : 4000;
  var p5 = (typeof getEffectivePriceFE === 'function') ? getEffectivePriceFE(getRuleNum('CHEST_BAG_PACK5_COST', 6500), true, false).finalPrice : 6500;
  var maxed = extra >= extraMax;
  return '<div class="neo-card" style="background:' + (full ? '#fef2f2;border-color:#dc2626;' : '#f0fdf4;border-color:#16a34a;') + 'padding:9px 11px;margin-bottom:9px;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">' +
      '<b style="font-size:13px;color:' + (full ? '#b91c1c' : '#166534') + ';">📦 SỨC CHỨA KHO RƯƠNG: ' + used + '/' + cap + ' Ô' + (full ? ' (ĐẦY!)' : '') + '</b>' +
      '<span class="pill" style="background:#1e3a8a;color:#fff;">Ngăn 1 Vật Phẩm: ∞ KHÔNG GIỚI HẠN</span></div>' +
    '<div style="font-size:11.5px;font-weight:700;color:#334155;margin:4px 0;">Mặc định 5 ô' + (vipB ? (' + VIP tặng ' + vipB + ' ô') : '') + (extra ? (' + Đã mở thêm ' + extra + '/' + extraMax + ' ô') : '') + '. Vượt ô sẽ không nhận thêm Rương rơi!</div>' +
    '<div class="vltk-prog-track" style="margin-bottom:7px;"><div class="vltk-prog-fill" style="width:' + pct + '%;background:' + (full ? '#dc2626' : '#16a34a') + ';"></div></div>' +
    (maxed ? '<div style="font-size:12px;font-weight:900;color:#15803d;">👑 Đã nâng cấp Kho Rương tối đa (+15 ô)!</div>'
      : '<div class="grid-2"><button class="btn btn-sm ' + (gold < p3 ? 'btn-disabled' : 'btn-blue') + '" data-act="expandChestBag" data-pack="PACK_3">➕ MỞ +3 Ô RƯƠNG (' + fmtGold(p3) + 'V)</button>' +
        '<button class="btn btn-sm ' + (gold < p5 ? 'btn-disabled' : 'btn-yellow') + '" data-act="expandChestBag" data-pack="PACK_5">🔥 MỞ +5 Ô RƯƠNG (' + fmtGold(p5) + 'V)</button></div>') + '</div>';
}

function openDefenseCenterModal() {
  var p = AppState.profile || { gold: 0, inventory: {} }, pv = AppState.pvpState || {}, bf = pv.activeBuffs || {}, inv = p.inventory || {}, now = Date.now();
  var ps = bf.peaceShield, hasP = !!(ps && ps.hp > 0 && ps.expMs > now);
  var fCd = typeof fmtCountdownFE_ === 'function' ? fmtCountdownFE_ : function () { return ''; };
  var hitsT = parseInt(bf.hitsToday, 10) || 0, maxH = parseInt(bf.maxHitsProtect, 10) || 2;
  var html =
    '<div class="neo-card" style="background:' + (hasP ? '#eff6ff;border-color:#2563eb;' : '#fef2f2;border-color:#dc2626;') + '">' +
      '<div style="font-size:15px;font-weight:900;color:' + (hasP ? '#1d4ed8' : '#b91c1c') + ';margin-bottom:4px;">' + (hasP ? ('🛡️ KHIÊN BÌNH AN ĐANG BẢO VỆ: ' + ps.hp + '/' + ps.maxHp + ' LỚP GIÁP') : '⚠️ BẠN CHƯA BẬT KHIÊN BẢO VỆ!') + '</div>' +
      '<div style="font-size:13px;font-weight:700;line-height:1.5;">' + (hasP ? ('• Xác suất chặn đòn: <b>' + (ps.blockPct || 75) + '%</b> · Còn hiệu lực: <b>' + fCd(ps.expMs) + '</b>.<br>• Đánh thường bào -1 Lớp Giáp; Phá Giáp Hỏa Tiễn bào -2 Lớp Giáp.') : 'Ví bạn đang không có lớp giáp! Bật ngay Bùa Bình An hoặc Phản Chấn Kim Cang để chống đánh lén.') + '</div></div>' +
    '<div class="neo-card" style="background:#fefce8;border-color:#ca8a04;font-size:13px;font-weight:700;line-height:1.55;">' +
      '<b>💥 CƠ CHẾ CHỐNG ĐÁNH HỘI ĐỒNG (CHỊU ĐÒN HÔM NAY: ' + hitsT + '/' + maxH + '):</b><br>' +
      (bf.hardProtectUntil > now ? ('✨ <b style="color:#15803d;">ĐANG BẬT KIM THÂN HỘ PHÁP TUYỆT ĐỐI 100%</b> (còn ' + fCd(bf.hardProtectUntil) + ') — mọi đòn đánh đều bị chặn từ cửa!') : ('Dù có 20 bạn cùng đánh trong 1 ngày, hễ bạn chịu đủ <b>' + maxH + ' đòn trúng đích</b>, Triều Đình tự bật ngay <b>✨ Kim Thân Hộ Pháp 12 giờ</b> bảo vệ tuyệt đối 100%!')) + '</div>' +
    '<div class="neo-card" style="background:#f5f3ff;border-color:#7c3aed;font-size:13px;font-weight:700;line-height:1.55;">' +
      '<b>⚡ TRẠNG THÁI PHẢN ĐÒN &amp; BỔ TRỢ HIỆN TẠI:</b><br>' +
      '• Phản Chấn 7 Ngày: <b>' + (bf.reflect7dUntil > now ? ('ĐANG BẬT (' + fCd(bf.reflect7dUntil) + ') — hút ngược +2.000V→+2.500V!') : 'Chưa bật') + '</b><br>' +
      '• Bẫy Phản Phệ Balo: <b>x' + (parseInt(inv.SP_KIM2, 10) || 0) + '</b> · Hoãn Thuế 72h: <b>' + (bf.taxFreezeUntil > now ? fCd(bf.taxFreezeUntil) : 'Không') + '</b> · Miễn Chiến: <b>' + (bf.shieldUntil > now ? fCd(bf.shieldUntil) : 'Không') + '</b></div>';
  AppUI.openModal('🛡️ TRUNG TÂM PHÒNG THỦ & HIỆU ỨNG', html, '#0369a1', '#fff',
    '<button class="btn btn-sm btn-yellow" data-act="openMarketTab" data-tab="spells">🏪 MUA KHIÊN / PHẢN CHẤN</button><button class="btn btn-sm btn-purple" data-act="openVoLamHub">⚔️ XEM LỊCH SỬ PVP</button>');
}

function buildVip30DayRoiHtml_(vipKey) {
  var t = vipKey === 'VIP3' ? 3 : (vipKey === 'VIP2' ? 2 : 1);
  var cost = getRuleNum('VIP' + t + '_COST', t === 3 ? 65000 : (t === 2 ? 28000 : 12000));
  var disc = getRuleNum('VIP' + t + '_DISC_PCT', t === 3 ? 35 : (t === 2 ? 25 : 15));
  var days = t === 3 ? 90 : 30, cost30 = Math.round(cost / (days / 30));
  var basket = [
    { n: '🔮 Gương Tiền Tri (8 cái/tháng)', base: getRuleNum('ITM1_COST', 2000) * 8 },
    { n: '🍵 Linh Đan Tụ Khí (6 cái/tháng)', base: getRuleNum('ITM2_COST', 4500) * 6 },
    { n: '🏅 Kim Bài Trạng Nguyên (6 cái)', base: getRuleNum('SP_KIM3_COST', 1500) * 6 },
    { n: '🔥 Phụng Liên Trảm (6 cái)', base: getRuleNum('SP_HOA2_COST', 2000) * 6 },
    { n: '🛡️ Hộ Thể Kim Chung (6 cái)', base: getRuleNum('ITM3_COST', 1000) * 6 },
    { n: '🗝️ Chìa Khóa Mở Rương (8 cái)', base: getRuleNum('KEY_ROYAL_COST', 2000) * 8 },
    { n: '🛡️ Bùa Bình An 7 Ngày (4 cái)', base: getRuleNum('PEACE_7D_COST', 16000) * 4 },
    { n: '⚡ Phản Chấn 7 Ngày (2 cái)', base: getRuleNum('SP_REFLECT7D_COST', 18000) * 2 }
  ];
  var totOrig = 0;
  var rows = basket.map(function (b) {
    totOrig += b.base;
    var saved = Math.round(b.base * disc / 100);
    return '<tr><td>' + b.n + '</td><td style="text-align:right;">' + fmtGold(b.base) + 'V</td><td style="text-align:right;color:#15803d;font-weight:900;">-' + fmtGold(saved) + 'V</td></tr>';
  }).join('');
  var giftVal = t === 3 ? 19000 : (t === 2 ? 4000 : 2000);
  var bagFree = t === 3 ? '+6 ô Rương' : (t === 2 ? '+4 ô Rương' : '+2 ô Rương');
  var save30 = Math.round(totOrig * disc / 100) + Math.round(giftVal / (days / 30));
  var net30 = save30 - cost30, roi30 = Math.round((net30 / Math.max(1, cost30)) * 100);
  var netFull = (Math.round(totOrig * disc / 100) * (days / 30)) + giftVal - cost, roiFull = Math.round((netFull / Math.max(1, cost)) * 100);
  return '<div class="neo-card" style="background:#fefce8;border-color:#ca8a04;font-size:13px;font-weight:800;">' +
      '👑 <b>BẢNG TÍNH LỜI / LỖ 30 NGÀY — GÓI VIP ' + t + ' (GIẢM -' + disc + '% · TẶNG ' + bagFree + ')</b><br>' +
      'Giỏ 8 vật phẩm thiết yếu trong <b>30 ngày</b> (tổng giá gốc: <b>' + fmtGold(totOrig) + 'V</b>):</div>' +
    '<div class="tbl-wrap"><table class="s16-tbl"><thead><tr><th>Vật phẩm dùng trong 30 ngày</th><th>Giá gốc</th><th>VIP ' + t + ' tiết kiệm</th></tr></thead><tbody>' + rows +
      '<tr style="background:#f0fdf4;font-weight:900;"><td>🎁 Quà tặng kèm + ' + bagFree + ' miễn phí</td><td>—</td><td style="text-align:right;color:#15803d;">+' + fmtGold(giftVal) + 'V</td></tr></tbody></table></div>' +
    '<div class="grid-2" style="margin-top:10px;">' +
      '<div class="neo-card" style="margin:0;background:#fef2f2;border-color:#dc2626;"><div style="font-size:11.5px;font-weight:900;color:#991b1b;">❌ NẾU KHÔNG MUA VIP (30 NGÀY)</div><div style="font-size:20px;font-weight:900;color:#dc2626;margin:4px 0;">Chi ' + fmtGold(totOrig) + 'V</div><div style="font-size:12px;font-weight:700;">Trả nguyên 100% giá niêm yết, 0 quà tặng &amp; bị khóa Rương VIP!</div></div>' +
      '<div class="neo-card" style="margin:0;background:#f0fdf4;border-color:#16a34a;"><div style="font-size:11.5px;font-weight:900;color:#166534;">✅ NẾU MUA VIP ' + t + ' (30 NGÀY)</div><div style="font-size:20px;font-weight:900;color:#15803d;margin:4px 0;">LÃI +' + fmtGold(net30) + 'V (ROI ' + roi30 + '%)</div><div style="font-size:12px;font-weight:700;">Bỏ ra <b>' + fmtGold(cost30) + 'V/tháng</b> → Thu về <b>' + fmtGold(save30) + 'V</b>!' + (t === 3 ? ('<br>🏆 <b>Trọn 90 ngày VIP 3: Lãi +' + fmtGold(netFull) + 'V (ROI ' + roiFull + '%)!</b>') : '') + '</div></div></div>';
}

function calcItem30DayRoi_(key) {
  var p = AppState.profile || { gold: 50000, blackbook: { errors: [] } };
  var myGold = Math.max(15000, p.gold || 50000), bb = Math.max(5, RoiCalcState.bbWords || 10), l1 = Math.max(4, RoiCalcState.l1PerMo || 10), hits = Math.max(2, RoiCalcState.pvpHitsWk || 4);
  var vipD = (typeof getClientVipInfo === 'function') ? getClientVipInfo() : { active: false, discPct: 0 };
  var disc = vipD.active ? vipD.discPct : 0;
  var eff = function (base) { return Math.round(base * (100 - disc) / 100); };
  var taxDay = bb * getRuleNum('TAX_PER_WORD_DAY', 50), drainOne = Math.min(4500, Math.max(1500, Math.round(myGold * 0.04)));

  if (/^(SP_THUY3|ITM3|ITM5|SP_DAIXA|SP_THUY2|LOUPE|COMBO_REV)$/.test(key)) {
    var bCost = { SP_THUY3: 1500, ITM3: 1000, ITM5: 5000, SP_DAIXA: 15000, SP_THUY2: 1200, LOUPE: 800, COMBO_REV: 3000 }[key] || 1500;
    var uses = key === 'SP_DAIXA' ? 1 : (key === 'ITM5' ? 2 : 4);
    var spend = eff(bCost) * uses, noBuyLoss = taxDay * 30 + (bb * 300);
    var saved = Math.round(noBuyLoss * (key === 'SP_DAIXA' ? 0.95 : 0.72));
    return { cat: 'HÌNH BỘ & CHỐNG THUẾ (30 NGÀY)', slider: 'bb', spend: spend, noBuyLoss: noBuyLoss, gain: saved,
      noBuyDesc: 'Với ' + bb + ' từ Sổ Đen, 30 ngày bị thu thuế ' + fmtGold(taxDay * 30) + 'V + nguy cơ gõ sai mất ' + fmtGold(bb * 300) + 'V!',
      buyDesc: 'Mua ' + uses + ' lượt trong 30 ngày (đã giảm VIP -' + disc + '%) cắt gần sạch thuế & phạt Sổ Đen!' };
  }
  if (/^(PEACE_1D|PEACE_3D|PEACE_7D|PEACE_14D|SP_KIM2|SP_REFLECT7D|SP_THO1|COMBO_PVP|TET_PA)$/.test(key)) {
    var pMap = { PEACE_1D: [3500, 10], PEACE_3D: [8500, 5], PEACE_7D: [16000, 4], PEACE_14D: [35000, 2], SP_KIM2: [1800, 6], SP_REFLECT7D: [18000, 3], SP_THO1: [3000, 6], COMBO_PVP: [12000, 3], TET_PA: [5000, 4] };
    var cfg = pMap[key] || [8500, 4], spendP = eff(cfg[0]) * cfg[1], hits30 = hits * 4;
    var noBuyP = hits30 * drainOne;
    var reflectBonus = /^(SP_KIM2|SP_REFLECT7D|COMBO_PVP)$/.test(key) ? (hits30 * 2000) : 0;
    var gainP = Math.round(noBuyP * 0.8) + reflectBonus;
    return { cat: 'PHÒNG THỦ & PHẢN CHẤN (30 NGÀY)', slider: 'pvp', spend: spendP, noBuyLoss: noBuyP, gain: gainP,
      noBuyDesc: 'Ví ' + fmtGold(myGold) + 'V bị săn ' + hits + ' lần/tuần (' + hits30 + ' lần/30N × ~' + fmtGold(drainOne) + 'V) bay sạch ' + fmtGold(noBuyP) + 'V!',
      buyDesc: 'Giữ nguyên ' + fmtGold(Math.round(noBuyP * 0.8)) + 'V' + (reflectBonus ? (' + hút ngược Phản Chấn +' + fmtGold(reflectBonus) + 'V!') : ' an toàn suốt 30 ngày!') };
  }
  var eMap = { ITM1: 2000, ITM2: 4500, SP_KIM3: 1500, SP_HOA2: 2000, SP_THO3: 1500, SP_KIM1: 2500, SP_BREAK: 5500, SP_HOA1: 2000, COMBO_TEN: 5500 };
  var unitC = eff(eMap[key] || 2000), spendE = unitC * Math.min(l1, 8);
  var noBuyE = l1 * 1800, gainE = l1 * 3800;
  return { cat: 'BỨT PHÁ ĐIỂM SỐ & SĂN RƯƠNG (30 NGÀY)', slider: 'l1', spend: spendE, noBuyLoss: noBuyE, gain: gainE,
    noBuyDesc: 'Thi ' + l1 + ' bài L1/tháng trượt 9–10đ, đứt Combo & mất Rương Nhiệm Vụ thiệt ~' + fmtGold(noBuyE) + 'V!',
    buyDesc: 'Dùng hỗ trợ 8 bài trọng tâm → ăn trọn điểm 10 + x2 Combo + Rương Nhiệm Vụ thu về ~' + fmtGold(gainE) + 'V!' };
}

function openRoiCalcModal(itemKey) {
  RoiCalcState.key = itemKey || 'VIP2';
  var isVip = /^VIP[123]$/.test(RoiCalcState.key), body = '';
  if (isVip) {
    body = '<div style="display:flex;gap:6px;margin-bottom:8px;">' +
      ['VIP1', 'VIP2', 'VIP3'].map(function (v) { return '<button class="btn btn-sm ' + (RoiCalcState.key === v ? 'btn-yellow' : '') + '" style="flex:1;" data-act="openRoiCalc" data-k="' + v + '">👑 ' + v + '</button>'; }).join('') +
      '</div>' + buildVip30DayRoiHtml_(RoiCalcState.key);
  } else {
    var m = (typeof ITEM_ICON_MAP_S16 !== 'undefined' && ITEM_ICON_MAP_S16[RoiCalcState.key]) || { lbl: RoiCalcState.key };
    var r = calcItem30DayRoi_(RoiCalcState.key);
    var net = r.gain - r.spend, roi = Math.round((net / Math.max(1, r.spend)) * 100);
    var slLbl = r.slider === 'bb' ? ('Số từ Sổ Đen giả định: <b>' + RoiCalcState.bbWords + ' từ</b>') : (r.slider === 'pvp' ? ('Số lần bị săn PvP / tuần: <b>' + RoiCalcState.pvpHitsWk + ' lần</b>') : ('Số bài Thi L1 / 30 ngày: <b>' + RoiCalcState.l1PerMo + ' bài</b>'));
    body = '<div class="neo-card" style="background:#eff6ff;border-color:#2563eb;font-size:13px;font-weight:800;">🧮 <b>MÁY TÍNH LỜI / LỖ 30 NGÀY — ' + escapeHtml(m.lbl || RoiCalcState.key) + '</b><br><span style="color:#1e40af;">Nhóm: ' + r.cat + '</span>' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;padding-top:6px;border-top:2px dashed #93c5fd;"><span>' + slLbl + '</span><div style="display:flex;gap:5px;"><button class="btn btn-sm" data-act="roiAdj" data-sl="' + r.slider + '" data-d="-2">➖ Giảm</button><button class="btn btn-sm btn-yellow" data-act="roiAdj" data-sl="' + r.slider + '" data-d="2">➕ Tăng</button></div></div></div>' +
      '<div class="grid-2">' +
        '<div class="neo-card" style="margin:0;background:#fef2f2;border-color:#dc2626;"><div style="font-size:12px;font-weight:900;color:#991b1b;">❌ NẾU KHÔNG MUA (30 NGÀY)</div><div style="font-size:22px;font-weight:900;color:#dc2626;margin:5px 0;">-' + fmtGold(r.noBuyLoss) + ' VÀNG</div><div style="font-size:12.5px;font-weight:700;line-height:1.45;">' + r.noBuyDesc + '</div></div>' +
        '<div class="neo-card" style="margin:0;background:#f0fdf4;border-color:#16a34a;"><div style="font-size:12px;font-weight:900;color:#166534;">✅ NẾU MUA (30 NGÀY)</div><div style="font-size:22px;font-weight:900;color:#15803d;margin:5px 0;">LÃI ' + (net >= 0 ? '+' : '') + fmtGold(net) + 'V (ROI ' + roi + '%)</div><div style="font-size:12.5px;font-weight:700;line-height:1.45;">Bỏ ra <b>' + fmtGold(r.spend) + 'V</b> → Giữ &amp; thu về <b>+' + fmtGold(r.gain) + 'V</b>!<br>' + r.buyDesc + '</div></div></div>' +
      '<div style="margin-top:8px;text-align:center;"><button class="btn btn-sm btn-yellow" data-act="openRoiCalc" data-k="VIP2">👑 SO SÁNH BẢNG ROI 30 NGÀY GÓI VIP 1–2–3</button></div>';
  }
  AppUI.openModal('🧮 MÁY TÍNH LỜI / LỖ 30 NGÀY (ROI)', body, '#0f172a', '#facc15',
    '<button class="btn btn-sm btn-yellow" data-act="openMarket">← QUAY LẠI CHỢ ĐEN</button>');
}

async function handleRoiAndHudClick(act, el) {
  if (act === 'openDefenseCenter') { openDefenseCenterModal(); return true; }
  if (act === 'openRoiCalc') { openRoiCalcModal(el.getAttribute('data-k') || 'VIP2'); return true; }
  if (act === 'roiAdj') {
    var sl = el.getAttribute('data-sl'), d = parseInt(el.getAttribute('data-d'), 10) || 0;
    if (sl === 'bb') RoiCalcState.bbWords = Math.max(4, Math.min(40, RoiCalcState.bbWords + d));
    else if (sl === 'pvp') RoiCalcState.pvpHitsWk = Math.max(2, Math.min(14, RoiCalcState.pvpHitsWk + d));
    else RoiCalcState.l1PerMo = Math.max(4, Math.min(30, RoiCalcState.l1PerMo + d));
    openRoiCalcModal(RoiCalcState.key);
    return true;
  }
  if (act === 'expandChestBag') {
    if (AppState.impersonating && AppState.impReadOnly) { AppUI.toast('Đang khóa CHỈ ĐỌC!'); return true; }
    var pk = el.getAttribute('data-pack') || 'PACK_3';
    if (!(await AppUI.confirm('MỞ RỘNG SỨC CHỨA KHO RƯƠNG', 'Mua ' + (pk === 'PACK_5' ? '+5 Ô Rương' : '+3 Ô Rương') + ' vĩnh viễn suốt học kỳ? (Ngăn 1 Vật Phẩm luôn không giới hạn!)', 'MỞ RỘNG NGAY', 'THÔI'))) return true;
    el.disabled = true;
    try {
      var rE = await ApiClient.post({ mode: 'chestAction', action: 'expandChestBag', studentId: AppState.studentId, packId: pk });
      if (rE && rE.status === 'ok') {
        syncGoldAndInvFromRes(rE);
        if (rE.chestState && AppState.pvpState) AppState.pvpState.chestState = rE.chestState;
        AppUI.toast(rE.message || 'Đã mở rộng Kho Rương!');
        renderCurrentScreen();
        if (document.getElementById('s16ModalOv').classList.contains('show')) {
          if (AppState.inMarketModal) renderMarketBody();
          else if (typeof openBaloVltkModal === 'function') openBaloVltkModal('chests');
        }
      } else AppUI.toast((rE && rE.message) || 'Không mở rộng được Kho Rương!');
    } finally { el.disabled = false; }
    return true;
  }
  return false;
}
