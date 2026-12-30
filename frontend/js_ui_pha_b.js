// =========================================================================
// FILE: js_ui_pha_b.js | S16 VER4 (PHA B: BXH 5 TAB + IELTS, CHEST GRID 30 O 0 SCROLL, CAI DAT & FULL RUONG FREE)
// =========================================================================

var S16PhaBState = { bxhTab: 'gold', chestSelKind: '', bxhMobOpen: false };

function renderBxh5TabAndIeltsHtml_(isPrev, allStu, dc, p, vst) {
  var tab = S16PhaBState.bxhTab || 'gold';
  var tabs = [
    ['gold', '💰 Phú Hào'],
    ['bxh1', '🎓 Học Bá'],
    ['bxh2', '🧠 10/10'],
    ['bxh3', '🔥 Kiên Trì'],
    ['bxh4', '💚 Sổ Đen']
  ];
  var tabBar = '<div class="bxh-5tab-bar">' + tabs.map(function (t) {
    return '<button type="button" class="bxh-5tab-btn' + (tab === t[0] ? ' active' : '') + '" data-act="bxhDashTab" data-tab="' + t[0] + '">' + t[1] + '</button>';
  }).join('') + '</div>';

  var rowsHtml = '';
  if (isPrev) {
    rowsHtml = '<div style="padding:18px 10px;text-align:center;font-size:14px;font-weight:800;color:#9f1239;">🔒 5 Bảng Vinh Danh (Phú Hào · Học Bá · 10/10 · Kiên Trì · Chữa Lành) sẽ mở công khai vào ngày Khai Trương chính thức!</div>';
  } else {
    var list = [], fmt = null, myVal = '';
    if (tab === 'gold') {
      list = (allStu && allStu.length) ? allStu : (dc.topGold || []);
      fmt = function (u) { return fmtGold(u.gold) + 'V'; };
      myVal = fmtGold((p && p.gold) || 0) + 'V';
    } else if (tab === 'bxh1') {
      list = dc.bxh1 || []; fmt = function (u) { return (u.l1Sum || 0) + 'đ'; };
    } else if (tab === 'bxh2') {
      list = dc.bxh2 || []; fmt = function (u) { return (u.perfCnt || 0) + ' bài 10đ'; };
    } else if (tab === 'bxh3') {
      list = dc.bxh3 || []; fmt = function (u) { return (u.sessions || 0) + ' lượt'; };
    } else {
      list = dc.bxh4 || []; fmt = function (u) { return (u.fixedCnt || 0) + ' từ'; };
    }
    var top5 = list.slice(0, 5);
    var medals = ['👑', '🥈', '🥉', '4️⃣', '5️⃣'];
    rowsHtml = top5.map(function (u, idx) {
      var isMe = u.id === AppState.studentId;
      var pId = parseInt(u.petId, 10) || ((idx % 24) + 1), pLv = Math.max(1, Math.min(5, parseInt(u.petLv, 10) || 1));
      var pIc = (typeof s16ArtImg === 'function') ? s16ArtImg('v3_ava_' + String(pId).padStart(2, '0') + '_lv' + pLv, 'bxh-pet-mini', 'Linh Vệ Sĩ', '🐉') : '';
      return '<div class="bxh-row-pro bxh-has-pet' + (idx === 0 ? ' top1' : '') + (isMe ? ' me' : '') + (idx >= 3 ? ' bxh-mob-extra' : '') + '" data-act="openPetShowcase" data-sid="' + escapeHtml(u.id || '') + '" title="Bấm xem Tủ Kính Vinh Quang của ' + escapeHtml(u.name || u.id) + '"><span class="bxh-name-wrap">' + (medals[idx] || ('#' + (idx + 1))) + pIc + '<span>' + escapeHtml(u.name || u.id) + (isMe ? ' (BẠN)' : '') + '</span></span><span style="color:#b91c1c;white-space:nowrap;">' + escapeHtml(fmt(u)) + '</span></div>';
    }).join('') || '<div style="padding:14px;text-align:center;font-size:13.5px;color:#64748b;font-weight:800;">Chưa có dữ liệu ở bảng này — hãy là người đầu tiên ghi danh nhé!</div>';
    if (top5.length > 3) {
      rowsHtml += '<button type="button" class="btn btn-sm bxh-more-mob" data-act="bxhToggleMore">' + (S16PhaBState.bxhMobOpen ? '▲ Thu gọn Top 3' : '▼ Xem đủ Top 5') + '</button>';
    }

    var myIdx = list.findIndex(function (u) { return u.id === AppState.studentId; });
    if (tab === 'gold' && (myIdx < 0 || myIdx >= 5)) {
      rowsHtml += '<div style="border-top:2px dashed #111;margin:7px 0;"></div><div class="bxh-row-pro me"><span>🎯 ' + (myIdx >= 0 ? ('Hạng ' + (myIdx + 1) + ': ') : '') + escapeHtml(AppState.studentName) + ' (BẠN)</span><span>' + escapeHtml(myVal) + '</span></div>';
    }
  }

  var bxhCol = '<div class="neo-card bxh-5tab-card' + (S16PhaBState.bxhMobOpen ? ' bxh-expanded' : '') + '">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;border-bottom:1px solid var(--ds-border);padding-bottom:7px;margin-bottom:8px;">' +
      '<b style="font-size:15px;color:var(--ds-ink);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">🏆 BẢNG VÀNG VINH DANH</b>' +
      '<button class="btn btn-sm" style="background:#fff;padding:4px 8px !important;font-size:11.5px !important;" data-act="openLB">XEM ĐẦY ĐỦ</button>' +
    '</div>' + tabBar + '<div style="flex:1;">' + rowsHtml + '</div></div>';

  var totV = vst.total || 0;
  var totalLbl = totV > 0 ? (totV + ' TỪ VỰNG') : (AppState._bankPromise ? '⏳ ĐANG NẠP KHO TỪ...' : '0 TỪ VỰNG');
  var ieltsCol = '<div class="neo-card ielts-card-pro">' +
    '<div><div style="display:flex;align-items:center;gap:6px;border-bottom:1px solid var(--ds-border);padding-bottom:7px;margin-bottom:8px;">' +
      (typeof s16ArtImg === 'function' ? s16ArtImg('ic_ielts_tower', 'ev-mini-ic', 'IELTS', '📊') : '📊') +
      '<b style="font-size:15px;color:var(--ds-ink);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">TIẾN ĐỘ TRI THỨC IELTS</b></div>' +
      '<div style="font-size:13px;font-weight:800;color:var(--ds-ink-sub);margin-bottom:7px;">Tính đến <b style="color:#B91C1C;">Unit ' + AppState.maxUnit + '</b>, thầy đã truyền thụ cho bạn:</div>' +
      '<div class="ielts-total-box">' + totalLbl + '</div>' +
      '<div class="ielts-prog-row" style="color:var(--ds-ink);"><span>🛡️ IELTS &le; 5.0 (A1–B1)</span><b style="font-size:14.5px;">' + (vst.b1 || 0) + '</b></div>' +
      '<div class="ielts-prog-row" style="border-color:#93C5FD;color:#1E40AF;"><span>📘 IELTS 5.5–6.5 (B2)</span><b style="font-size:14.5px;">' + (vst.b2 || 0) + '</b></div>' +
      '<div class="ielts-prog-row" style="border-color:#FCD34D;color:#9A3412;"><span>👑 IELTS &ge; 7.0+ (C Level)</span><b style="font-size:14.5px;">' + (vst.c || 0) + '</b></div>' +
    '</div>' +
    '<div><div class="grid-2" style="margin-top:8px;">' +
      '<button class="btn btn-sm btn-yellow" data-act="openCefr">' + (typeof s16ArtImg === 'function' ? s16ArtImg('ic_dict_b2c1', 'sub-ic-sm', 'B2-C1', '') : '') + ' B2 - C LEVEL</button>' +
      '<button class="btn btn-sm btn-blue" data-act="openPhrasal">' + (typeof s16ArtImg === 'function' ? s16ArtImg('ic_dict_phrasal', 'sub-ic-sm', 'Phrasal', '') : '') + ' PHRASAL VERB</button>' +
    '</div>' +
    '<div style="margin-top:7px;padding:6px 8px;border:1px solid var(--ds-border);border-radius:8px;background:var(--ds-recessed);font-size:12.5px;font-weight:800;color:var(--ds-ink-sub);text-align:center;">Học nghiêm chỉnh mỗi ngày thì toàn bộ <b style="color:var(--ds-ink);">' + totV + ' từ vựng</b> này chắc chắn nằm gọn trong đầu bạn!</div></div>' +
  '</div>';

  return '<div class="bxh-ielts-grid">' + bxhCol + ieltsCol + '</div>';
}

function openFreeChestGuideModal_() {
  var rows = [
    ['🟢 1. Rương Chuyên Cần (Mở 0 Chìa)', 'Rơi tự động theo chuỗi ngày học thật chuyên cần (tối đa tích 5 Rương).'],
    ['🟡 2. Học thật mỗi ngày', 'Hoàn thành >= 1 bài học hoặc thi thật trong ngày sau khi điểm danh nhận ngay +1 Rương Nhiệm Vụ.'],
    ['🟡 3. Lật thẻ Flashcard lần đầu', 'Hoàn thành trọn bộ Flashcard lần đầu của mỗi phần nhận +1 Rương Nhiệm Vụ.'],
    ['🟡 4. Thi Lần 1 đạt tuyệt đối 10/10', 'Thưởng +2.000V kèm +1 Rương Nhiệm Vụ.'],
    ['🟡 5. Bộ Săn Điểm 10 (Combo 3/3 >= 9.5đ)', 'Hoàn thành chuỗi điểm cao nhận thêm +1 Rương Nhiệm Vụ.'],
    ['🟡 6. Học Chung 48h (Bùa Mộc SP_MOC1)', 'Cả 2 bạn ghép đôi cùng đạt >= 8.5đ nhận +1 Rương Nhiệm Vụ.'],
    ['🟡 7. Chiến dịch Ôn thi TS10 (Khối 9)', 'Luyện đạt yêu cầu cụm đề TS10 nhận +1 Rương Nhiệm Vụ/ngày.'],
    ['🟡 8. Phá vỡ Phong Ấn Hũ Lộc (20.000 điểm)', 'Bạn đóng góp cao nhất nhận +2 Rương, đòn phá ấn cuối cùng nhận +2 Rương (cùng 1 bạn nhận +4 Rương).'],
    ['👑 9. Rương Đại Gia (Mở 0 Chìa)', 'Tự tặng khi chi tiêu 30 ngày đạt mốc 60k / 120k / 200kV — rơi Phiếu Co-Pay giảm 40–50% & mảnh Combo!']
  ];
  var html = '<div style="font-size:13.5px;font-weight:800;color:#14532d;background:#dcfce7;border:2.5px solid #16a34a;border-radius:10px;padding:9px 11px;margin-bottom:9px;">Rương Nhiệm Vụ KHÔNG bán bằng tiền — chỉ rơi khi bạn học thật &amp; tham gia sự kiện (có thể bán nhanh +600V nếu không muốn mua Chìa)!</div>' +
    rows.map(function (r) {
      return '<div style="padding:8px 10px;border:2px solid #111;border-radius:9px;margin-bottom:6px;background:#fff;"><b style="font-size:14px;color:#1e3a8a;">' + r[0] + '</b><div style="font-size:13px;font-weight:700;color:#334155;margin-top:2px;">' + r[1] + '</div></div>';
    }).join('');
  AppUI.openModal('🎁 9 CÁCH NHẬN RƯƠNG MIỄN PHÍ TRONG S16', html, '#16a34a', '#fff', '<button class="btn btn-sm btn-yellow" data-act="openBaloChests">QUAY LẠI KHO RƯƠNG</button>');
}

function renderChestGrid30Html_(cSt, gold, vipB) {
  var bi = (typeof getChestBagInfoFE_ === 'function') ? getChestBagInfoFE_(cSt) : { used: 0, cap: 5, baseCap: 5, extra: 0, vipBonus: 0, nextExpand: { step: 1, add: 2, cost: 8000 } };
  var keyBase = getRuleNum('KEY_ROYAL_COST', 2400), cashV = getRuleNum('CHEST_QUEST_CASH', 600);
  var keyPr = (typeof getEffectivePriceFE === 'function') ? getEffectivePriceFE(keyBase, true, true, 'KEY_ROYAL').finalPrice : keyBase;
  var cV2 = getRuleNum('CHEST_VIP2_COST', 9000), cV3 = getRuleNum('CHEST_VIP3_COST', 20000);
  var v2Bag = cSt.vip2Bag || 0, v3Bag = cSt.vip3Bag || 0, tyBag = cSt.tycoon || 0;
  var v2Rem = Math.max(0, (cSt.vip2Max || 2) - (cSt.vip2Used || 0) - v2Bag), v3Rem = Math.max(0, (cSt.vip3Max || 1) - (cSt.vip3Used || 0) - v3Bag);

  // Build individual chest items for the 30-slot grid (1 chest = 1 visual slot!)
  var items = [];
  var pushN = function (n, kind, img, cls, tag) { for (var i = 0; i < (n || 0); i++) items.push({ kind: kind, img: img, cls: cls, tag: tag }); };
  pushN(tyBag, 'tycoon', 'chest_vip', 'filled-tycoon', 'ĐG');
  pushN(v3Bag, 'vip3', 'chest_vip', 'filled-vip3', 'V3');
  pushN(v2Bag, 'vip2', 'chest_vip2', 'filled-vip2', 'V2');
  pushN(cSt.quest || 0, 'quest', 'chest_quest', 'filled-quest', 'NV');
  pushN(cSt.daily || 0, 'daily', 'chest_daily', 'filled-daily', 'CC');

  if (!S16PhaBState.chestSelKind || !items.some(function (x) { return x.kind === S16PhaBState.chestSelKind; })) {
    S16PhaBState.chestSelKind = items.length ? items[0].kind : 'quest';
  }
  var selK = S16PhaBState.chestSelKind;

  // Map 25 base+expand slots + 5 VIP display slots = 30 clean grid cells (6x5 PC / 5x6 Mobile)
  var totalGrid = 30, unlocked = Math.min(totalGrid, Math.max(items.length, bi.cap || 5));
  var stepLabels = [];
  [2, 2, 2, 3, 3, 3, 5].forEach(function (cnt, idx) { for (var k = 0; k < cnt; k++) stepLabels.push('N' + (idx + 1)); });
  var cells = [];
  for (var idx = 0; idx < totalGrid; idx++) {
    if (idx < items.length) {
      var it = items[idx], isSel = it.kind === selK;
      var imgH = (typeof s16ArtImg === 'function') ? s16ArtImg(it.img, '', it.tag, '🎁') : '🎁';
      cells.push('<div class="cg-slot ' + it.cls + (isSel ? ' sel' : '') + '" data-act="chestSlotPick" data-kind="' + it.kind + '" title="Bấm để mở hoặc bán rương">' + imgH + '<span class="cg-slot-tag">' + it.tag + '</span></div>');
    } else if (idx < unlocked) {
      cells.push('<div class="cg-slot empty"><span>Trống</span></div>');
    } else {
      var lockPos = idx - unlocked;
      var expRem = Math.max(0, 20 - (bi.extra || 0));
      if (lockPos < expRem) {
        var nLbl = stepLabels[(bi.extra || 0) + lockPos] || 'Mở';
        cells.push('<div class="cg-slot locked" data-act="expandChestBag" title="Bấm để mở rộng thêm ô Kho Rương"><span>🔒</span><span>' + nLbl + '</span></div>');
      } else {
        var vTag = (idx >= 28) ? 'VIP3' : ((idx >= 26) ? 'VIP2' : 'VIP1');
        cells.push('<div class="cg-slot locked-vip" data-act="openMarketTab" data-tab="vip" title="Tự mở rộng khi kích hoạt ' + vTag + '"><span>👑</span><span>' + vTag + '</span></div>');
      }
    }
  }

  var nxt = bi.nextExpand;
  var expBtn = nxt ? ('<button class="btn btn-sm ' + (gold < (nxt.finalCost || nxt.cost) ? 'btn-disabled' : 'btn-yellow') + '" data-act="expandChestBag">🔓 MỞ NẤC ' + nxt.step + '/7 (+' + nxt.add + ' ô · ' + fmtGold(nxt.finalCost || nxt.cost) + 'V)</button>') : '<span class="pill" style="background:#16a34a;color:#fff;">✅ MAX 7/7 NẤC</span>';

  var topBar = '<div class="cg-top-bar">' +
    '<div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;font-size:13.5px;font-weight:900;">' +
      '<span>📦 KHO RƯƠNG: <b style="color:#dc2626;">' + items.length + '/' + bi.cap + ' Ô</b></span>' +
      '<span class="pill" style="background:#581c87;color:#fef08a;">🗝️ Chìa: x' + (cSt.keys || 0) + '</span>' +
    '</div>' +
    '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
      '<button class="btn btn-sm ' + (gold < keyPr ? 'btn-disabled' : 'btn-purple') + '" data-act="buyRoyalKey">🛒 MUA CHÌA (' + fmtGold(keyPr) + 'V)</button>' +
      '<button class="btn btn-sm btn-green" data-act="openFreeChestGuide">🎁 CÁCH NHẬN RƯƠNG FREE</button>' +
    '</div></div>';

  var actBtns = '';
  if (selK === 'tycoon' && tyBag > 0) actBtns = '<button class="btn btn-sm btn-red" data-act="openTycoonChest">👑 MỞ RƯƠNG ĐẠI GIA (x' + tyBag + ' · 0 CHÌA)</button>';
  else if (selK === 'vip3' && v3Bag > 0) actBtns = '<button class="btn btn-sm btn-red" data-act="openVipChestFromBalo" data-tier="VIP3">👑 MỞ SIÊU RƯƠNG VIP 3 (x' + v3Bag + ')</button>';
  else if (selK === 'vip2' && v2Bag > 0) actBtns = '<button class="btn btn-sm btn-purple" data-act="openVipChestFromBalo" data-tier="VIP2">💎 MỞ RƯƠNG PHÚ HÀO VIP 2 (x' + v2Bag + ')</button>';
  else if (selK === 'daily' && (cSt.daily || 0) > 0) actBtns = '<button class="btn btn-sm btn-green" data-act="openDailyChest">🟢 MỞ RƯƠNG CHUYÊN CẦN (x' + cSt.daily + ' · 0 CHÌA)</button>';
  else if ((cSt.quest || 0) > 0) actBtns = '<button class="btn btn-sm btn-yellow" data-act="openQuestChestKey">🗝️ MỞ RƯƠNG NHIỆM VỤ (x' + cSt.quest + ')</button><button class="btn btn-sm" style="background:#fff;" data-act="openQuestChestCash">♻️ Bán nhanh (+' + fmtGold(cashV) + 'V)</button>';
  else actBtns = '<span style="font-size:13px;font-weight:800;color:#78350f;">Kho đang trống rương — học >=1 bài/ngày để nhận Rương miễn phí!</span>';

  var vipBuy = '';
  if (vipB && vipB.tier >= 2 && v2Rem > 0) vipBuy += '<button class="btn btn-sm ' + (gold < cV2 ? 'btn-disabled' : 'btn-blue') + '" data-act="buyVipChest" data-tier="VIP2">💎 MUA VIP 2 (' + fmtGold(cV2) + 'V)</button>';
  if (vipB && vipB.tier >= 3 && v3Rem > 0) vipBuy += '<button class="btn btn-sm ' + (gold < cV3 ? 'btn-disabled' : 'btn-red') + '" data-act="buyVipChest" data-tier="VIP3">👑 MUA VIP 3 (' + fmtGold(cV3) + 'V)</button>';

  var actBar = '<div class="cg-act-bar"><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' + actBtns + '</div><div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">' + expBtn + vipBuy + '</div></div>';
  return topBar + '<div class="chest-grid-30">' + cells.join('') + '</div>' + actBar;
}

function openSettingsModal_() {
  var muted = S16Local.getItem('s16_mute_sos') === '1';
  var html =
    '<div class="set-row"><div><div class="set-row-title">⚡ Chế Độ Máy Yếu (LITE)</div><div class="set-row-sub">Tắt hiệu ứng động cho điện thoại RAM 2GB mượt hơn.</div></div><button class="btn btn-sm ' + (AppState.liteMode ? 'btn-green' : 'btn-blue') + '" data-act="toggleLite">' + (AppState.liteMode ? 'ĐANG BẬT (TẮT)' : 'ĐANG TẮT (BẬT)') + '</button></div>' +
    '<div class="set-row"><div><div class="set-row-title">🔔 Thông Báo Khẩn (SOS PvP)</div><div class="set-row-sub">Tắt hoặc bật thông báo khi có bạn tương tác PvP.</div></div><button class="btn btn-sm ' + (muted ? 'btn-dark' : 'btn-green') + '" data-act="toggleSosMute">' + (muted ? 'ĐANG TẮT (BẬT LẠI)' : 'ĐANG BẬT (TẮT)') + '</button></div>' +
    '<div class="set-row"><div><div class="set-row-title">🐞 Báo Lỗi 1 Chạm (Thợ Săn Lỗi)</div><div class="set-row-sub">Gửi lỗi cho thầy để nhận thưởng Vàng nếu phát hiện lỗi thật.</div></div><button class="btn btn-sm btn-yellow" data-act="openBugReport">GỬI BÁO LỖI</button></div>' +
    '<div class="set-row"><div><div class="set-row-title">🛡️ Hiến Chương Nhân Văn (10 Cam Kết)</div><div class="set-row-sub">Xem trọn bộ 10 cam kết bảo vệ &amp; công bằng học sinh.</div></div><button class="btn btn-sm btn-green" data-act="openCharter">ĐỌC 10 CAM KẾT</button></div>' +
    '<div class="set-row" style="background:#FFF5F5;border-color:#FCA5A5;"><div><div class="set-row-title" style="color:#991B1B;">🚪 Đăng Xuất Tài Khoản</div><div class="set-row-sub" style="color:#7F1D1D;">Phiên bản hiện hành: <b>' + escapeHtml(S16_CONFIG.CLIENT_VERSION) + '</b></div></div><button class="btn btn-sm btn-red" data-act="logout">ĐĂNG XUẤT</button></div>';
  AppUI.openModal('⚙️ CÀI ĐẶT & TIỆN ÍCH', '<div class="set-compact-wrap">' + html + '</div>', '#0f172a', '#facc15', '');
}

function handlePhaBUiClick(act, el) {
  if (act === 'openSettings') { openSettingsModal_(); return true; }
  if (act === 'bxhDashTab') { S16PhaBState.bxhTab = el.getAttribute('data-tab') || 'gold'; renderCurrentScreen(); return true; }
  if (act === 'bxhToggleMore') { S16PhaBState.bxhMobOpen = !S16PhaBState.bxhMobOpen; renderCurrentScreen(); return true; }
  if (act === 'chestSlotPick') { S16PhaBState.chestSelKind = el.getAttribute('data-kind') || 'quest'; if (typeof openBaloVltkModal === 'function') openBaloVltkModal('chests'); return true; }
  if (act === 'openFreeChestGuide') { openFreeChestGuideModal_(); return true; }
  if (act === 'toggleSosMute') { var m = S16Local.getItem('s16_mute_sos') === '1'; S16Local.setItem('s16_mute_sos', m ? '0' : '1'); AppUI.toast(m ? '🔔 Đã bật lại thông báo SOS!' : '🔕 Đã tắt thông báo SOS!'); openSettingsModal_(); return true; }
  return false;
}
