// =========================================================================
// FILE: js_chest_ui.js | DU AN: TRA BAI CHUA LANH S16 (V16.13.0-P1)
// MO TA: Giao dien Tab 5 "3 Ruong · 1 Chia Khoa" + Bang Xac Suat Minh Bach
//        theo hang VIP + San khau mo Ruong rung lac 0ms (Xanh/Tim/Vang) +
//        Khoa khat So Tay Thu Vat toi da 1 lan duy nhat.
// =========================================================================

var CHEST_PROB_FALLBACK_S16 = {
  daily: [
    { pct: 45, tier: 'Thường', rarity: 'COMMON', desc: 'Quà Vàng Chuyên Cần (+150V đến +300V)' },
    { pct: 40, tier: 'Học Tập', rarity: 'COMMON', desc: '1 món cơ bản (Kính Lúp / Thiên Nhãn / Định Thời +45s / Kim Chung)' },
    { pct: 15, tier: 'Hiếm', rarity: 'RARE', desc: 'Mồi Combo (Kim — Bài Trạng Nguyên / Hỏa — Phụng Liên Trảm) hoặc 🗝️ 1 Chìa Khóa dùng thử!' }
  ],
  quest: [
    { name: 'Bậc 1 — Cơ Bản', rarity: 'COMMON', v0: 45, v1: 35, v2: 22, v3: 0, desc: 'Kim — Bài Trạng Nguyên / Hỏa — Phụng Liên Trảm / Hoãn Thuế / +1.000V' },
    { name: 'Bậc 2 — Cao Cấp', rarity: 'COMMON', v0: 40, v1: 43, v2: 48, v3: 55, desc: 'Gương Tiền Tri / Kim — Cang Phản Phệ / Linh Đan Tụ Khí / Bình An 24h' },
    { name: 'Bậc 3 — Hiếm', rarity: 'RARE', v0: 12, v1: 17, v2: 23, v3: 33, desc: 'Bình An 3 Ngày / Thánh Chỉ Ân Xá / Cặp 2 món Combo Thi L1!' },
    { name: 'Bậc 4 — Siêu Hiếm', rarity: 'EPIC', v0: 3, v1: 5, v2: 7, v3: 12, desc: 'Bình An 7 Ngày (16kV) / Cặp 2 món Học Bá VIP / 👑 Kim Nguyên Bảo +6.000V!' }
  ],
  vip2: [
    { pct: 55, tier: 'Bộ Đôi Cao Cấp', rarity: 'RARE', desc: '2 món xịn: Gương Tiền Tri + Linh Đan Tụ Khí (~7.500V–10.000V)' },
    { pct: 30, tier: 'Bộ Đôi Hộ Mệnh', rarity: 'RARE', desc: 'Bùa Bình An 3 Ngày + Thánh Chỉ Ân Xá (~13.500V)' },
    { pct: 15, tier: '👑 Siêu Phẩm Phú Hào', rarity: 'EPIC', desc: 'Bùa Bình An 7 Ngày (16.000V) + 1 Gương Tiền Tri (~18.000V)!' }
  ],
  vip3: [
    { pct: 50, tier: 'Gói 3 Món Đế Vương', rarity: 'RARE', desc: '2 Gương Tiền Tri + 1 Linh Đan Tụ Khí + 1 Thánh Chỉ (~18.000V–21.000V)' },
    { pct: 35, tier: '👑 Siêu Phẩm Hoàng Kim', rarity: 'EPIC', desc: 'Phản Chấn + Bình An 7 Ngày + 1 Gương Tiền Tri (~25.000V)' },
    { pct: 15, tier: '👑 ĐẠI BẠO NỔ CHÍ TÔN', rarity: 'LEGEND', desc: 'Chiến Giáp Đế Vương 14 Ngày (35.000V) + Cặp Combo Săn Điểm 10!' }
  ]
};

function getChestStateFE_(pv) {
  var st = pv && pv.chestState;
  if (st) return st;
  var inv = (AppState.profile && AppState.profile.inventory) || {};
  return {
    daily: (parseInt(inv._cDaily, 10) || 0) + (parseInt(inv._freeChest, 10) || 0),
    dailyCap: getRuleNum('CHEST_DAILY_CAP', 5),
    quest: parseInt(inv._cQuest, 10) || 0, questCap: getRuleNum('CHEST_QUEST_CAP', 3),
    vip2Bag: parseInt(inv._cVip2, 10) || 0, vip3Bag: parseInt(inv._cVip3, 10) || 0,
    keys: parseInt(inv._keys, 10) || 0,
    vip2Used: 0, vip2Max: getRuleNum('CHEST_VIP2_MAX_DAY', 2),
    vip3Used: 0, vip3Max: getRuleNum('CHEST_VIP3_MAX_DAY', 1),
    dailyGot: false, streak: 0, l1HighStreak: 0, revFixWk: 0, probTables: CHEST_PROB_FALLBACK_S16
  };
}

function buildNewChestAndLottoHtml(pv) {
  if (typeof isStudentPreviewMode === 'function' && isStudentPreviewMode()) {
    return '<div class="grid-3">' +
      '<div class="neo-card" style="margin:0;background:#f0fdf4;border-color:#16a34a;border-left:7px solid #16a34a;">' +
        '<div class="chest-card-head"><div><b style="font-size:14.5px;color:#166534;">🟢 1. RƯƠNG CHUYÊN CẦN</b><div class="pill" style="background:#16a34a;color:#fff;margin-top:3px;">MIỄN PHÍ</div></div>' + (typeof s16ArtImg === 'function' ? s16ArtImg('chest_daily', 'chest-art-img', 'Rương Chuyên Cần', '🟢') : '') + '</div><div style="font-size:12.5px;color:#334155;font-weight:700;margin:6px 0;">Mở 100% Miễn Phí mỗi ngày khi chăm học &amp; giữ chuỗi!</div>' +
        '<div style="display:flex;gap:5px;"><button class="btn btn-sm" style="background:#fff;" data-act="openChestProb" data-kind="daily">XEM %</button><button class="btn btn-sm btn-disabled" style="flex:1;" data-act="previewLockTip" data-feat="Rương Chuyên Cần">🔒 SẮP KHAI MỞ</button></div></div>' +
      '<div class="neo-card" style="margin:0;background:#fefce8;border-color:#d97706;border-left:7px solid #d97706;">' +
        '<div class="chest-card-head"><div><b style="font-size:14.5px;color:#9a3412;">🟡 2. RƯƠNG NHIỆM VỤ</b><div class="pill" style="background:#111;color:#facc15;margin-top:3px;">VIP TĂNG %</div></div>' + (typeof s16ArtImg === 'function' ? s16ArtImg('chest_quest', 'chest-art-img', 'Rương Nhiệm Vụ', '🟡') : '') + '</div><div style="font-size:12.5px;color:#334155;font-weight:700;margin:6px 0;">Nhận khi hoàn thành trọn môn / chuỗi điểm cao / diệt Sổ Đen. Mở bằng 🗝️ Chìa Khóa Hoàng Gia (VIP càng cao % đồ Hiếm càng lớn!).</div>' +
        '<div style="display:flex;gap:5px;"><button class="btn btn-sm" style="background:#fff;" data-act="openChestProb" data-kind="quest">XEM % VIP</button><button class="btn btn-sm btn-disabled" style="flex:1;" data-act="previewLockTip" data-feat="Rương Nhiệm Vụ">🔒 SẮP KHAI MỞ</button></div></div>' +
      '<div class="neo-card" style="margin:0;background:linear-gradient(155deg,#faf5ff,#fef08a);border-color:#7c3aed;border-left:7px solid #7c3aed;">' +
        '<div class="chest-card-head"><div><b style="font-size:14.5px;color:#581c87;">👑 3. RƯƠNG HOÀNG GIA VIP</b><div class="pill" style="background:#7c3aed;color:#fef08a;margin-top:3px;">0 CẦN CHÌA</div></div>' + (typeof s16ArtImg === 'function' ? '<div class="chest-vip-duo">' + s16ArtImg('chest_vip2', 'chest-art-img', 'Rương Phú Hào VIP 2', '💎') + s16ArtImg('chest_vip', 'chest-art-img', 'Siêu Rương Đế Vương VIP 3', '👑') + '</div>' : '') + '</div><div style="font-size:12.5px;color:#334155;font-weight:700;margin:6px 0;">Đặc quyền Phú Hào VIP 2 &amp; Đế Vương VIP 3 — không cần Chìa Khóa, luôn nổ 2–3 siêu phẩm!</div>' +
        '<div style="display:flex;gap:5px;"><button class="btn btn-sm" style="background:#fff;" data-act="openChestProb" data-kind="vip">XEM %</button><button class="btn btn-sm btn-disabled" style="flex:1;" data-act="previewLockTip" data-feat="Rương Hoàng Gia VIP">🔒 SẮP KHAI MỞ</button></div></div>' +
    '</div>' +
    '<div class="neo-card" style="border-color:#2563eb;background:#fff;margin-top:10px;"><b style="font-size:15px;display:inline-flex;align-items:center;gap:6px;">' + (typeof s16ArtImg === 'function' ? s16ArtImg('ev_lotto', 'ev-card-ic', 'Kim Bảng Thiên Cơ', '🎫') : '🎫') + 'KIM BẢNG THIÊN CƠ TUẦN (00–99)</b> <span class="pill" style="background:#f1f5f9;color:#475569;">🔒 SẮP KHAI MỞ</span><div style="font-size:13px;color:#475569;font-weight:700;margin-top:5px;">Chọn cặp số may mắn 00–99 cuối tuần Thầy Tiến quay số chia Quỹ thưởng toàn khối!</div></div>';
  }
  var st = getChestStateFE_(pv), vip = (typeof getClientVipInfo === 'function') ? getClientVipInfo() : { tier: 0, discPct: 0 };
  var gold = (AppState.profile && AppState.profile.gold) || 0;
  var keyBase = getRuleNum('KEY_ROYAL_COST', 2000);
  var keyPr = (typeof getEffectivePriceFE === 'function') ? getEffectivePriceFE(keyBase, true, true, 'KEY_ROYAL') : { finalPrice: keyBase, usedFlash: false, discPct: 0 };
  var keyTag = (typeof fmtPriceTagFE === 'function') ? fmtPriceTagFE(keyBase, true, true, 'KEY_ROYAL') : ('<b>' + fmtGold(keyBase) + 'V</b>');
  var cashV = getRuleNum('CHEST_QUEST_CASH', 200), qBuyBase = getRuleNum('CHEST_QUEST_BUY_COST', 1500);
  var qBuyPr = (typeof getEffectivePriceFE === 'function') ? getEffectivePriceFE(qBuyBase, true, true, 'CHEST_QUEST').finalPrice : qBuyBase;
  var cV2 = getRuleNum('CHEST_VIP2_COST', 6500), cV3 = getRuleNum('CHEST_VIP3_COST', 15000);
  var v2Bag = st.vip2Bag || 0, v3Bag = st.vip3Bag || 0;
  var v2Rem = Math.max(0, st.vip2Max - st.vip2Used - v2Bag), v3Rem = Math.max(0, st.vip3Max - st.vip3Used - v3Bag);
  var totChests = (st.daily || 0) + (st.quest || 0) + v2Bag + v3Bag;

  // 1. THANH TUI DO RUONG NGAY TREN DINH
  var bagBar = '<div class="neo-card" style="background:#0f172a;color:#fff;padding:10px 12px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
      '<span class="pill" style="background:#16a34a;color:#fff;">🟢 Chuyên Cần: ' + st.daily + '/' + st.dailyCap + '</span>' +
      '<span class="pill" style="background:#eab308;color:#111;">🟡 Nhiệm Vụ: ' + st.quest + '/' + st.questCap + '</span>' +
      '<span class="pill" style="background:#9333ea;color:#fef08a;">👑 VIP trong Balo: ' + (v2Bag + v3Bag) + '</span>' +
      '<span class="pill" style="background:#1e40af;color:#fef08a;">🗝️ Chìa: ' + st.keys + '</span>' +
    '</div>' +
    '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
      '<span style="font-size:12px;">' + keyTag + '</span>' +
      '<button class="btn btn-sm ' + (gold < keyPr.finalPrice ? 'btn-disabled' : 'btn-yellow') + '" data-act="buyRoyalKey">🛒 MUA CHÌA</button>' +
      '<button class="btn btn-sm btn-purple" data-act="openBaloChests">' + (typeof s16ArtImg === 'function' ? s16ArtImg('ic_balo', 'sub-ic-sm', 'Balo', '') + ' ' : '') + 'BALO RƯƠNG (' + totChests + ')</button>' +
    '</div></div>';

  // 2. KHU 4 LOAI RUONG DOC LAP (2x2 SIEU TO — VIP 2 SAPPHIRE BAC vs VIP 3 HOANG KIM RONG RUBY!)
  var chImg = function (nm, mega, alt, fb) { return typeof s16ArtImg === 'function' ? s16ArtImg(nm, 'chest-hero-img' + (mega ? ' mega' : ''), alt, fb) : ('<div style="font-size:56px;">' + fb + '</div>'); };
  var card1 = '<div class="neo-card" style="margin:0;background:linear-gradient(155deg,#f0fdf4,#dcfce7);border-color:#16a34a;border-left:7px solid #16a34a;display:flex;flex-direction:column;justify-content:space-between;">' +
    '<div><div style="display:flex;justify-content:space-between;align-items:center;gap:5px;flex-wrap:wrap;"><b style="font-size:14.5px;color:#166534;">🟢 1. RƯƠNG CHUYÊN CẦN</b><span class="pill" style="background:#16a34a;color:#fff;">MIỄN PHÍ 0V</span></div>' +
    '<div class="chest-hero-wrap">' + chImg('chest_daily', false, 'Rương Chuyên Cần', '🟢') + '</div>' +
    '<div style="font-size:12px;color:#334155;font-weight:700;line-height:1.45;"><b>🎯 Kiếm:</b> Học &ge;1 bài/ngày (+1) · Chuỗi 3 ngày (+1)<br><b>🔑 Đang giữ trong Balo:</b> <b style="color:#166534;">' + st.daily + '/' + st.dailyCap + ' Rương</b> (mở 0V)<br><b>🎁 Quà:</b> Vàng +150–300V, Kính Lúp, Thiên Nhãn hoặc 🗝️ Chìa thử!</div></div>' +
    '<div style="margin-top:9px;display:flex;gap:5px;">' +
      '<button class="btn btn-sm" style="background:#fff;" data-act="openChestProb" data-kind="daily">XEM %</button>' +
      '<button class="btn btn-sm ' + (st.daily > 0 ? 'btn-green' : 'btn-disabled') + '" style="flex:1;" ' + (st.daily > 0 ? 'data-act="openBaloChests"' : 'disabled') + '>' + (st.daily > 0 ? ('🎒 VÀO BALO MỞ (' + st.daily + ')') : 'CHƯA CÓ RƯƠNG') + '</button>' +
    '</div></div>';

  var qFull = st.quest >= st.questCap;
  var card2 = '<div class="neo-card' + (keyPr.usedFlash ? ' flash-hot-card' : '') + '" style="margin:0;background:linear-gradient(155deg,#fff7ed,#fef3c7);border-color:#c2410c;border-left:7px solid #c2410c;display:flex;flex-direction:column;justify-content:space-between;">' +
    '<div><div style="display:flex;justify-content:space-between;align-items:center;gap:5px;flex-wrap:wrap;"><b style="font-size:14.5px;color:#9a3412;">🔴 2. RƯƠNG NHIỆM VỤ</b><span class="pill" style="background:#111;color:#facc15;">VIP TĂNG % HIẾM</span></div>' +
    '<div class="chest-hero-wrap">' + chImg('chest_quest', false, 'Rương Nhiệm Vụ Khóa Xích', '🟡') + '</div>' +
    '<div style="font-size:12px;color:#334155;font-weight:700;line-height:1.45;"><b>🎯 Kiếm:</b> Thưởng học tập HOẶC mua cất Balo (<b>' + st.quest + '/' + st.questCap + '</b>)<br><b>🔑 Mở trong Balo:</b> Dùng <b>1 Chìa</b> (hoặc bán lại +' + fmtGold(cashV) + 'V)<br><b>🎁 Quà:</b> Gương, Bình An 3–7N, Cặp Combo (VIP 3: <b>0% ô thấp!</b>)</div></div>' +
    '<div style="margin-top:9px;display:flex;flex-direction:column;gap:5px;">' +
      '<div style="display:flex;gap:5px;"><button class="btn btn-sm" style="background:#fff;" data-act="openChestProb" data-kind="quest">XEM %</button>' +
      '<button class="btn btn-sm ' + (qFull || gold < qBuyPr ? 'btn-disabled' : 'btn-yellow') + '" style="flex:1;" ' + (qFull ? 'disabled' : 'data-act="buyQuestChest"') + '>' + (qFull ? ('ĐẦY TÚI (' + st.quest + '/' + st.questCap + ')') : ('🛒 MUA (' + fmtGold(qBuyPr) + 'V)')) + '</button></div>' +
      (st.quest > 0 ? '<button class="btn btn-sm btn-purple" style="width:100%;" data-act="openBaloChests">' + (typeof s16ArtImg === 'function' ? s16ArtImg('ic_balo', 'sub-ic-sm', 'Balo', '') + ' ' : '') + 'VÀO BALO MỞ (' + st.quest + ' RƯƠNG)</button>' : '') +
    '</div></div>';

  var v2Lock = vip.tier < 2, v3Lock = vip.tier < 3;
  var card3 = '<div class="neo-card chest-vip2-card" style="margin:0;display:flex;flex-direction:column;justify-content:space-between;">' +
    '<div><div style="display:flex;justify-content:space-between;align-items:center;gap:5px;flex-wrap:wrap;"><b style="font-size:15px;color:#0369a1;">💎 3. RƯƠNG PHÚ HÀO (VIP 2)</b><span class="pill" style="background:#0284c7;color:#fff;">BĂNG NGỌC · 0 CHÌA</span></div>' +
    '<div class="chest-hero-wrap">' + chImg('chest_vip2', true, 'Rương Phú Hào Sapphire VIP 2', '💎') + '</div>' +
    '<div style="font-size:12px;color:#0c4a6e;font-weight:800;line-height:1.45;"><b>🎯 Đặc quyền VIP 2+:</b> Hôm nay còn <b>' + v2Rem + '/' + st.vip2Max + ' suất</b> · Đang giữ: <b>x' + v2Bag + '</b><br><b>💎 Quà Băng Ngọc:</b> Chắc chắn nổ 2 món siêu phẩm (~7.500V–18.000V) hoặc Bình An 7 Ngày!</div></div>' +
    '<div style="margin-top:9px;display:flex;flex-direction:column;gap:5px;">' +
      '<div style="display:flex;gap:5px;"><button class="btn btn-sm" style="background:#fff;" data-act="openChestProb" data-kind="vip">XEM %</button>' +
      '<button class="btn btn-sm ' + (v2Lock || !v2Rem || gold < cV2 ? 'btn-disabled' : 'btn-blue') + '" style="flex:1;" ' + (v2Lock || !v2Rem ? 'disabled' : 'data-act="buyVipChest" data-tier="VIP2"') + '>' + (v2Lock ? '🔒 CẦN VIP 2' : (!v2Rem ? 'HẾT SUẤT HÔM NAY' : ('🛒 MUA (' + fmtGold(cV2) + 'V)'))) + '</button></div>' +
      (v2Bag > 0 ? '<button class="btn btn-sm btn-purple" style="width:100%;" data-act="openBaloChests">' + (typeof s16ArtImg === 'function' ? s16ArtImg('ic_balo', 'sub-ic-sm', 'Balo', '') + ' ' : '') + 'VÀO BALO MỞ NGAY (x' + v2Bag + ')</button>' : '') +
    '</div></div>';

  var card4 = '<div class="neo-card chest-vip3-card" style="margin:0;display:flex;flex-direction:column;justify-content:space-between;">' +
    '<div><div style="display:flex;justify-content:space-between;align-items:center;gap:5px;flex-wrap:wrap;"><b style="font-size:15px;color:#9a3412;">👑 4. SIÊU RƯƠNG ĐẾ VƯƠNG (VIP 3)</b><span class="pill" style="background:#dc2626;color:#fef08a;">SONG LONG · 0 CHÌA</span></div>' +
    '<div class="chest-hero-wrap">' + chImg('chest_vip', true, 'Siêu Rương Đế Vương Hoàng Kim VIP 3', '👑') + '</div>' +
    '<div style="font-size:12px;color:#78350f;font-weight:800;line-height:1.45;"><b>🎯 Độc quyền VIP 3:</b> Hôm nay còn <b>' + v3Rem + '/' + st.vip3Max + ' suất</b> · Đang giữ: <b>x' + v3Bag + '</b><br><b>👑 Đại Bạo Nổ:</b> Nổ chắc chắn 3–4 siêu phẩm hoặc <b>Chiến Giáp Đế Vương 14 Ngày (35.000V)</b>!</div></div>' +
    '<div style="margin-top:9px;display:flex;flex-direction:column;gap:5px;">' +
      '<div style="display:flex;gap:5px;"><button class="btn btn-sm" style="background:#fff;" data-act="openChestProb" data-kind="vip">XEM %</button>' +
      '<button class="btn btn-sm ' + (v3Lock || !v3Rem || gold < cV3 ? 'btn-disabled' : 'btn-red') + '" style="flex:1;" ' + (v3Lock || !v3Rem ? 'disabled' : 'data-act="buyVipChest" data-tier="VIP3"') + '>' + (v3Lock ? '🔒 ĐỘC QUYỀN VIP 3' : (!v3Rem ? 'HẾT SUẤT HÔM NAY' : ('🛒 MUA (' + fmtGold(cV3) + 'V)'))) + '</button></div>' +
      (v3Bag > 0 ? '<button class="btn btn-sm btn-green" style="width:100%;" data-act="openBaloChests">' + (typeof s16ArtImg === 'function' ? s16ArtImg('ic_balo', 'sub-ic-sm', 'Balo', '') + ' ' : '') + 'VÀO BALO MỞ NGAY (x' + v3Bag + ')</button>' : '') +
    '</div></div>';

  // 3. KIM BANG THIEN CO TUAN (00-99)
  var tks = pv.myTickets || [], maxTk = getRuleNum('LOTTO_MAX_WEEK', 3), lastD = pv.lastLottoDraw || null;
  var stubHtml = tks.length ? ('<div style="display:flex;gap:7px;flex-wrap:wrap;margin:8px 0;">' + tks.map(function (t) {
    return '<span class="lotto-stub">🎫 VÉ #' + escapeHtml(t.number) + (t.time ? (' <small style="font-weight:700;color:#78350f;">(' + escapeHtml(String(t.time).slice(0, 5)) + ')</small>') : '') + '</span>';
  }).join('') + '</div>') : '<div style="font-size:12.5px;color:var(--muted);margin:6px 0;">Bạn chưa chốt vé nào tuần này (tối đa ' + maxTk + ' phiếu/tuần).</div>';
  var lastDrawHtml = lastD ? ('<div style="margin-top:8px;padding:7px 10px;background:#eff6ff;border:2px dashed #2563eb;border-radius:8px;font-size:12.5px;font-weight:800;color:#1e3a8a;">📣 <b>KỲ QUAY GẦN NHẤT (' + escapeHtml(String(lastD.time || '').slice(0, 10)) + '):</b> Số trúng <b style="color:#dc2626;font-size:15px;">[' + escapeHtml(lastD.winNum) + ']</b> • Quỹ ' + fmtGold(lastD.pool) + 'V • ' + escapeHtml(lastD.summary || '') + '</div>') : '';
  var lottoBox = '<div class="neo-card" style="border-color:#b45309;background:linear-gradient(155deg,#fffbeb,#eff6ff);margin-top:10px;">' +
    '<div class="lotto-hero-row">' + (typeof s16ArtImg === 'function' ? s16ArtImg('ev_lotto', 'lotto-wheel-img', 'Kim Bảng Thiên Cơ', '🎫') : '') +
      '<div style="flex:1;min-width:180px;"><div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px;"><b style="font-size:15.5px;color:#9a3412;">KIM BẢNG THIÊN CƠ TUẦN (00–99)</b><span class="pill" style="background:#dc2626;color:#fef08a;">QUỸ THƯỞNG: ' + fmtGold(pv.lottoPool || 0) + 'V</span></div>' +
      '<div style="font-size:12.5px;color:#334155;font-weight:700;">Cuối tuần Thầy Tiến quay số 00–99: Trùng cả 2 số chia <b>70% Quỹ</b>, trùng số đuôi chia <b>30% Quỹ</b>!</div></div></div>' +
    '<div style="font-size:12.5px;font-weight:900;margin-top:6px;">Vé của bạn tuần này (' + tks.length + '/' + maxTk + '):</div>' + stubHtml +
    '<div style="display:flex;gap:8px;margin-top:6px;"><input id="s16LottoNum" maxlength="2" class="inp" style="width:95px;text-align:center;" placeholder="00-99"><button class="btn btn-sm" data-act="randLotto">🎲 NGẪU NHIÊN</button><button class="btn btn-blue" style="flex:1;" data-act="buyLotto">CHỐT PHIẾU (' + fmtGold(getRuleNum('LOTTO_COST', 1500)) + 'V)</button></div>' + lastDrawHtml + '</div>';

  return bagBar + '<div class="chest-grid-4">' + card1 + card2 + card3 + card4 + '</div>' + lottoBox;
}

// BANG CONG BO MINH BACH XAC SUAT % THEO HANG VIP (100% UY TIN)
function openChestProbModal(kind) {
  AppState.inMarketModal = false;
  var st = getChestStateFE_(AppState.pvpState || {}), tb = st.probTables || CHEST_PROB_FALLBACK_S16, html = '', title = '';
  if (kind === 'daily') {
    title = '🟢 XÁC SUẤT MINH BẠCH — RƯƠNG CHUYÊN CẦN (MIỄN PHÍ)';
    html = '<div class="tbl-wrap"><table class="s16-tbl"><thead><tr><th>Tỷ Lệ</th><th>Hạng Quà</th><th>Vật Phẩm Rơi Ra</th></tr></thead><tbody>' +
      (tb.daily || []).map(function (r) { return '<tr><td><b style="color:#16a34a;">' + r.pct + '%</b></td><td><b>' + escapeHtml(r.tier) + '</b></td><td style="text-align:left;">' + escapeHtml(typeof scrubPreviewGold_ === 'function' ? scrubPreviewGold_(r.desc) : r.desc) + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
  } else if (kind === 'quest') {
    title = '🟡 XÁC SUẤT MINH BẠCH THEO VIP — RƯƠNG NHIỆM VỤ (1 CHÌA)';
    html = '<div class="neo-card" style="background:#fefce8;border-color:#d97706;font-size:13px;font-weight:800;color:#78350f;">👑 <b>CAM KẾT MINH BẠCH 100%:</b> Hạng VIP càng cao, xác suất nổ đồ Hiếm &amp; Siêu Hiếm càng lớn! Riêng <b>VIP 3 xóa sạch 0% ô cơ bản</b>!</div>' +
      '<div class="tbl-wrap"><table class="s16-tbl"><thead><tr><th>Hạng Quà</th><th>Thường</th><th>VIP 1</th><th>VIP 2</th><th style="background:#b45309;color:#fef08a;">VIP 3</th><th>Quà Bên Trong</th></tr></thead><tbody>' +
      (tb.quest || []).map(function (r) {
        return '<tr><td style="text-align:left;"><b>' + escapeHtml(r.name) + '</b></td><td>' + r.v0 + '%</td><td><b>' + r.v1 + '%</b></td><td><b style="color:#2563eb;">' + r.v2 + '%</b></td><td style="background:#fef9c3;"><b style="color:#dc2626;">' + r.v3 + '%</b></td><td style="text-align:left;font-size:12px;">' + escapeHtml(typeof scrubPreviewGold_ === 'function' ? scrubPreviewGold_(r.desc) : r.desc) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  } else {
    title = '👑 XÁC SUẤT MINH BẠCH — RƯƠNG HOÀNG GIA VIP (0 CẦN CHÌA)';
    html = '<div style="font-weight:900;color:#7c3aed;margin-bottom:5px;">💎 A. RƯƠNG PHÚ HÀO (VIP 2+ • ' + (typeof isStudentPreviewMode === 'function' && isStudentPreviewMode() ? 'Giá công bố Khai Trương' : (fmtGold(getRuleNum('CHEST_VIP2_COST', 6500)) + 'V')) + ' • Max 2/ngày):</div>' +
      '<div class="tbl-wrap" style="margin-bottom:12px;"><table class="s16-tbl"><thead><tr><th>Tỷ Lệ</th><th>Hạng Quà</th><th>Vật Phẩm Rơi Ra</th></tr></thead><tbody>' +
      (tb.vip2 || []).map(function (r) { return '<tr><td><b style="color:#7c3aed;">' + r.pct + '%</b></td><td><b>' + escapeHtml(r.tier) + '</b></td><td style="text-align:left;">' + escapeHtml(typeof scrubPreviewGold_ === 'function' ? scrubPreviewGold_(r.desc) : r.desc) + '</td></tr>'; }).join('') +
      '</tbody></table></div>' +
      '<div style="font-weight:900;color:#b45309;margin-bottom:5px;">👑 B. SIÊU RƯƠNG ĐẾ VƯƠNG (ĐỘC QUYỀN VIP 3 • ' + (typeof isStudentPreviewMode === 'function' && isStudentPreviewMode() ? 'Giá công bố Khai Trương' : (fmtGold(getRuleNum('CHEST_VIP3_COST', 15000)) + 'V')) + ' • Max 1/ngày):</div>' +
      '<div class="tbl-wrap"><table class="s16-tbl"><thead><tr><th>Tỷ Lệ</th><th>Hạng Quà</th><th>Vật Phẩm Rơi Ra</th></tr></thead><tbody>' +
      (tb.vip3 || []).map(function (r) { return '<tr><td><b style="color:#dc2626;">' + r.pct + '%</b></td><td><b>' + escapeHtml(r.tier) + '</b></td><td style="text-align:left;">' + escapeHtml(typeof scrubPreviewGold_ === 'function' ? scrubPreviewGold_(r.desc) : r.desc) + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
  }
  AppUI.openModal(title, html, '#0f172a', '#facc15', '<button class="btn btn-sm btn-yellow" data-act="openMarketTab" data-tab="lottery">← QUAY LẠI KHO RƯƠNG</button>');
}

// SAN KHAU MO RUONG 0MS (RUNG LAC SONG SONG MAY CHU -> BUN CHOP XANH/TIM/VANG)
function runNewChestAnimStage_(reqPayload, titleTxt) {
  var old = document.getElementById('s16ChestOv'); if (old) old.remove();
  var ov = document.createElement('div'); ov.id = 's16ChestOv';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.88);z-index:99998;display:flex;align-items:center;justify-content:center;padding:18px;';
  var cImg = reqPayload.action === 'openDailyChest' ? 'chest_daily' : (reqPayload.action === 'openVipChest' ? (reqPayload.tier === 'VIP2' ? 'chest_vip2' : 'chest_vip') : 'chest_quest');
  var svg = (typeof s16ArtImg === 'function') ? s16ArtImg(cImg, 'chest-stage-img', 'Mở Rương', '🎁') : '<div style="font-size:80px;">🎁</div>';
  ov.innerHTML = '<div id="s16ChestBox" style="max-width:450px;width:100%;background:linear-gradient(160deg,#fefce8,#fde047);border:4px solid #111;border-radius:18px;box-shadow:0 0 34px rgba(250,204,21,0.75),8px 8px 0 #111;padding:24px 18px;text-align:center;">' +
    '<div id="s16ChestIcon" class="chest-shaking">' + svg + '</div>' +
    '<div id="s16ChestTitle" style="font-size:19px;font-weight:900;color:#9a3412;margin-top:8px;">✨ ' + escapeHtml(titleTxt) + '</div>' +
    '<div id="s16ChestDesc" style="font-size:14px;font-weight:800;color:#475569;margin:8px 0 14px 0;">Đang mở khóa kho báu...</div>' +
    '<div id="s16ChestFoot"></div></div>';
  document.body.appendChild(ov);
  var beatIdx = 0, beats = ['🔑 Đang tra Chìa & mở chốt khóa...', '⚡ Hào quang kho báu đang bùng sáng...', '💥 Sắp bung nắp Rương — Hồi hộp nào!'];
  var beatTid = setInterval(function () { var d = document.getElementById('s16ChestDesc'); if (d) d.textContent = beats[(++beatIdx) % beats.length]; }, 420);
  ApiClient.post(reqPayload).then(function (res) {
    clearInterval(beatTid);
    setTimeout(function () {
      var bx = document.getElementById('s16ChestBox'), ic = document.getElementById('s16ChestIcon'), tt = document.getElementById('s16ChestTitle'), ds = document.getElementById('s16ChestDesc'), ft = document.getElementById('s16ChestFoot');
      if (!ic || !tt) return;
      ic.className = '';
      if (res && res.status === 'ok') {
        syncGoldAndInvFromRes(res);
        if (res.chestState && AppState.pvpState) AppState.pvpState.chestState = res.chestState;
        var rKey = res.rarity || 'COMMON';
        var themes = {
          COMMON: { bg: 'linear-gradient(160deg,#eff6ff,#bfdbfe)', glow: '#3b82f6', emo: '🎁', lbl: 'NHẬN QUÀ THÀNH CÔNG!' },
          RARE: { bg: 'linear-gradient(160deg,#faf5ff,#d8b4fe)', glow: '#9333ea', emo: '💎', lbl: '✨ NỔ ĐỒ HIẾM!' },
          EPIC: { bg: 'linear-gradient(160deg,#fefce8,#facc15)', glow: '#eab308', emo: '👑', lbl: '🔥 NỔ SIÊU PHẨM HOÀNG KIM!' },
          LEGEND: { bg: 'linear-gradient(160deg,#fef08a,#fb923c)', glow: '#dc2626', emo: '👑', lbl: '💥 ĐẠI BẠO NỔ CHÍ TÔN!' }
        }[rKey] || { bg: '#fff', glow: '#facc15', emo: '🎁', lbl: 'NHẬN QUÀ THÀNH CÔNG!' };
        if (bx) { bx.style.background = themes.bg; bx.style.boxShadow = '0 0 42px ' + themes.glow + ',8px 8px 0 #111'; }
        ic.innerHTML = '<div style="font-size:80px;line-height:1;">' + themes.emo + '</div>';
        tt.textContent = themes.lbl; tt.style.color = rKey === 'COMMON' ? '#1d4ed8' : (rKey === 'RARE' ? '#6b21a8' : '#b91c1c');
        ds.innerHTML = (res.rewards || [res.message]).map(function (rw) {
          return '<div style="background:#fff;border:2.5px solid #111;border-radius:10px;padding:8px 10px;margin-bottom:6px;font-size:15.5px;font-weight:900;color:#111;">' + escapeHtml(rw) + '</div>';
        }).join('');
        if ((rKey === 'EPIC' || rKey === 'LEGEND' || rKey === 'RARE') && typeof spawnCoinRain === 'function') spawnCoinRain();
        renderCurrentScreen();
        if (document.getElementById('s16ModalOv').classList.contains('show')) { if (AppState.inMarketModal) renderMarketBody(); else if (typeof openBaloVltkModal === 'function' && BaloVltkState.tab === 'chests') openBaloVltkModal('chests'); }
      } else {
        ic.innerHTML = '<div style="font-size:64px;">🔒</div>';
        tt.textContent = 'CHƯA MỞ ĐƯỢC RƯƠNG'; tt.style.color = '#dc2626';
        ds.textContent = (res && res.message) || 'Không đủ điều kiện mở Rương!';
      }
      if (ft) ft.innerHTML = '<button id="s16ChestClose" class="btn btn-red" style="width:100%;padding:12px;">TUYỆT VỜI — CẤT VÀO BALO!</button>';
      var bc = document.getElementById('s16ChestClose');
      if (bc) bc.onclick = function () { if (ov.parentNode) ov.remove(); };
    }, 60);
  }).catch(function () { clearInterval(beatTid); if (ov.parentNode) ov.remove(); AppUI.toast('Mạng yếu — vui lòng mở Rương lại nhé!'); });
}

// SO TAY THU VAT: CHI CHO XIN KHAT TOI DA 1 LAN (LAN SAU BAT BUOC TRA BAI NGAY!)
function openGhostQuestModal() {
  var pv = AppState.pvpState || {}, gws = pv.ghostWords || [];
  if (!gws.length) { AppUI.toast('Sổ Tay Thù Vặt đang sạch sẽ — không có từ nào chờ trả bài!'); return; }
  var qs = gws.map(function (w) { var p = String(w).split('::'); return { vn: p[0] || '', en: p[1] || '', meaning: p[2] || '', type: p[3] || 'vocab' }; }).filter(function (x) { return x.vn && x.en; });
  if (!qs.length) return;
  var mustForce = !!pv.ghostMustTake || !!pv.ghostDeferred;
  var body = '<div style="text-align:center;margin-bottom:6px;">' + (typeof s16ArtImg === 'function' ? s16ArtImg('ev_ghost', 'res-hero-img', 'Sổ Tay Thù Vặt', '👻') : '') + '</div><div class="neo-card" style="background:#fef2f2;border-color:#dc2626;color:#991b1b;font-size:14px;font-weight:800;line-height:1.55;">' +
    'Bạn có <b>' + qs.length + ' từ</b> từng tạm xóa khỏi Sổ Đen bằng Sắc Lệnh Đại Xá / Thánh Chỉ!<br>' +
    '• Gõ <b>ĐÚNG</b>: Xóa vĩnh viễn + thưởng <b>+' + getRuleNum('GHOST_REWARD', 100) + 'V/từ</b>!<br>' +
    '• Gõ <b>SAI</b>: Từ đó lập tức <b>VĂNG NGƯỢC LẠI vào Sổ Đen Hình Bộ</b>!' +
    (mustForce ? '<div style="margin-top:8px;color:#b91c1c;">⛔ <b>ĐÃ HẾT LƯỢT XIN KHẤT!</b> Bắt buộc trả bài ngay để mở khóa lại Chợ Đen &amp; Rương!</div>' : '<div style="margin-top:8px;color:#92400e;">⚠️ Bạn chỉ được phép <b>Xin khất tối đa 1 lần duy nhất</b> (trong lúc đang khất sẽ tạm khóa Chợ Đen &amp; Mở Rương).</div>') + '</div>';
  var foot = '<button class="btn btn-red" style="flex:1;" data-act="startGhostQuizNow">⚔️ VÀO TRẢ BÀI NGAY</button>' +
    (!mustForce ? '<button class="btn btn-sm" style="background:#fff;" data-act="deferGhostOnce">🙏 XIN KHẤT 1 LẦN DUY NHẤT</button>' : '');
  AppUI.openModal('👻 THÁI PHÓ KHẢO BÀI BẤT NGỜ (' + qs.length + ' TỪ)', body, '#b91c1c', '#fef08a', foot);
}

async function handleChestUiClick(act, el) {
  var C_WRITES = { buyRoyalKey: 1, openDailyChest: 1, openQuestChestKey: 1, openQuestChestCash: 1, openVipChest: 1, deferGhostOnce: 1 };
  if (AppState.impersonating && AppState.impReadOnly && C_WRITES[act]) { AppUI.toast('Đang khóa CHỈ ĐỌC! Bấm [CHỈ ĐỌC] trên thanh vàng để mở Test.'); return true; }
  if (act === 'openChestProb') { openChestProbModal(el.getAttribute('data-kind') || 'quest'); return true; }
  if (act === 'buyRoyalKey') {
    var kb = getRuleNum('KEY_ROYAL_COST', 2000), pr = (typeof getEffectivePriceFE === 'function') ? getEffectivePriceFE(kb, true, true, 'KEY_ROYAL').finalPrice : kb;
    var oldK = el.textContent; el.disabled = true; el.textContent = '⏳ ĐANG MUA...'; AppUI.toast('🗝️ Đang mua Chìa Khóa Hoàng Gia...', 5000);
    try {
      var rK = await ApiClient.post({ mode: 'chestAction', action: 'buyKey', studentId: AppState.studentId });
      if (rK && rK.status === 'ok') { syncGoldAndInvFromRes(rK); if (rK.chestState && AppState.pvpState) AppState.pvpState.chestState = rK.chestState; if (typeof spawnBuyWowFx === 'function') spawnBuyWowFx(el, -pr, '🗝️ +1'); AppUI.toast(rK.message); if (AppState.inMarketModal) renderMarketBody(); else if (typeof openBaloVltkModal === 'function') openBaloVltkModal('chests'); renderCurrentScreen(); }
      else AppUI.toast((rK && rK.message) || 'Không mua được Chìa Khóa!');
    } finally { if (el) { el.disabled = false; el.textContent = oldK; } }
    return true;
  }
  if (act === 'openDailyChest') { runNewChestAnimStage_({ mode: 'chestAction', action: 'openDailyChest', studentId: AppState.studentId }, 'ĐANG MỞ RƯƠNG CHUYÊN CẦN (MIỄN PHÍ)...'); return true; }
  if (act === 'openQuestChestKey') { runNewChestAnimStage_({ mode: 'chestAction', action: 'openQuestChest', openMode: 'key', autoBuyKey: true, studentId: AppState.studentId }, 'ĐANG TRA CHÌA MỞ RƯƠNG NHIỆM VỤ...'); return true; }
  if (act === 'openQuestChestCash') {
    var cv = getRuleNum('CHEST_QUEST_CASH', 200);
    if (!(await AppUI.confirm('♻️ BÁN LẠI RƯƠNG NHIỆM VỤ', 'Chưa muốn mua Chìa Khóa để mở? Bán lại 1 Rương Nhiệm Vụ đang khóa này cho Chợ Đen để thu hồi ngay +' + fmtGold(cv) + ' Vàng! (Mở bằng 1 Chìa Khóa sẽ có cơ hội trúng đồ trị giá 2.500V – 16.000V).', 'BÁN NGAY (+' + fmtGold(cv) + 'V)', 'GIỮ LẠI'))) return true;
    runNewChestAnimStage_({ mode: 'chestAction', action: 'openQuestChest', openMode: 'cash', studentId: AppState.studentId }, 'ĐANG BÁN LẠI RƯƠNG NHIỆM VỤ...'); return true;
  }
  if (act === 'openVipChest') {
    var tV = el.getAttribute('data-tier') || 'VIP2', costV = tV === 'VIP3' ? getRuleNum('CHEST_VIP3_COST', 15000) : getRuleNum('CHEST_VIP2_COST', 6500);
    var invV = (AppState.profile && AppState.profile.inventory) || {}, bagV = parseInt(invV[tV === 'VIP3' ? '_cVip3' : '_cVip2'], 10) || 0;
    var qMsg = bagV > 0 ? ('Mở 1 Rương đang có sẵn trong Balo (còn x' + bagV + ', 0 tốn thêm Vàng)?') : ('Dùng ' + fmtGold(costV) + ' Vàng mở ngay không cần Chìa Khóa?');
    var okLbl = bagV > 0 ? 'MỞ TỪ BALO (0V)' : ('MỞ NGAY (-' + fmtGold(costV) + 'V)');
    if (!(await AppUI.confirm('MỞ RƯƠNG ' + (tV === 'VIP3' ? 'ĐẾ VƯƠNG (VIP 3)' : 'PHÚ HÀO (VIP 2)'), qMsg, okLbl, 'THÔI'))) return true;
    runNewChestAnimStage_({ mode: 'chestAction', action: 'openVipChest', tier: tV, fromBalo: bagV > 0, studentId: AppState.studentId }, 'ĐANG KHAI MỞ RƯƠNG ' + (tV === 'VIP3' ? 'ĐẾ VƯƠNG CHÍ TÔN...' : 'PHÚ HÀO...')); return true;
  }
  if (act === 'deferGhostOnce') {
    var rD = await ApiClient.post({ mode: 'chestAction', action: 'deferGhostOnce', studentId: AppState.studentId });
    if (rD && rD.status === 'ok') { if (AppState.pvpState) AppState.pvpState.ghostDeferred = true; AppUI.closeModal(); AppUI.toast(rD.message, 5000); renderCurrentScreen(); }
    else AppUI.toast((rD && rD.message) || 'Đã hết lượt xin khất!');
    return true;
  }
  if (act === 'startGhostQuizNow') {
    var gws = (AppState.pvpState && AppState.pvpState.ghostWords) || [];
    var qs = gws.map(function (w) { var p = String(w).split('::'); return { vn: p[0] || '', en: p[1] || '', meaning: p[2] || '', type: p[3] || 'vocab' }; }).filter(function (x) { return x.vn && x.en; });
    if (!qs.length) return true;
    AppUI.closeModal(); startExamEngine({ mode: 'ghost', subj: 'ghost', unitPart: 'Sổ Tay Thù Vặt', qs: qs }); return true;
  }
  return false;
}
