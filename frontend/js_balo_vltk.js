// =========================================================================
// FILE: js_balo_vltk.js | DU AN: TRA BAI CHUA LANH S16 (V16.15.8-HOANG-CUNG)
// MO TA: Balo Hanh Trang 2 Ngan chuan Hoang Cung (Icon WebP trong suot):
//        - Ngan 1: 3 Sieu Vat Pham Ghep Combo 3 + 100% phap bao co mo ta
//          sieu de hieu (be 6 tuoi nghe cung hieu) + nut [⚡ SU DUNG].
//        - Ngan 2: Du 4 loai Ruong + Mua Ruong ngay trong Balo + Nut nhay
//          thang sang Tab 5 Ruong & Quy + 3 Thanh Tien Do!
//        - Mini-Balo trang bi nhanh truoc cua Phong Thi L1 & Hinh Bo.
// =========================================================================

var ITEM_ICON_MAP_S16 = {
  COMBO_TEN: { img: 'it_combo_ten', el: 'super', elLbl: '👑 Siêu Ghép 3', useKind: 'SIT', fb: '👑', combo: 'C_TEN' },
  COMBO_REV: { img: 'it_combo_rev', el: 'super', elLbl: '⚖️ Siêu Ghép 3', useKind: 'SIT', fb: '⚖️', combo: 'C_REV' },
  COMBO_PVP: { img: 'it_combo_pvp', el: 'super', elLbl: '⚔️ Siêu Ghép 3', useKind: 'NOW', fb: '⚔️', combo: 'C_PVP' },
  ITM1: { img: 'it_itm1', el: 'study', elLbl: 'Học Tập', useKind: 'SIT', fb: '🔮', combo: 'C_TEN' },
  ITM2: { img: 'it_itm2', el: 'study', elLbl: 'Học Tập', useKind: 'NOW', fb: '🍵', combo: '' },
  ITM3: { img: 'it_itm3', el: 'study', elLbl: 'Học Tập', useKind: 'SIT', fb: '🛡️', combo: 'C_REV' },
  ITM4: { img: 'it_itm4', el: 'thuy', elLbl: 'Học Tập', useKind: 'SIT', fb: '❄️', combo: '' },
  ITM5: { img: 'it_itm5', el: 'royal', elLbl: 'Hoàng Gia', useKind: 'NOW', fb: '📜', combo: '' },
  LOUPE: { img: 'it_loupe', el: 'study', elLbl: 'Học Tập', useKind: 'SIT', fb: '🔍', combo: 'C_REV' },
  STREAK: { img: 'it_streak', el: 'hoa', elLbl: 'Chuyên Cần', useKind: 'SIT', fb: '🩹', combo: '' },
  KEY_ROYAL: { img: 'it_key_royal', el: 'kim', elLbl: 'Hoàng Gia', useKind: 'CHEST', fb: '🗝️', combo: '' },
  SP_KIM1: { img: 'it_sp_kim1', el: 'kim', elLbl: 'Hành KIM', useKind: 'NOW', fb: '🗡️', combo: '' },
  SP_KIM2: { img: 'it_sp_kim2', el: 'kim', elLbl: 'Hành KIM', useKind: 'SIT', fb: '⚡', combo: 'C_PVP' },
  SP_KIM3: { img: 'it_sp_kim3', el: 'kim', elLbl: 'Hành KIM', useKind: 'SIT', fb: '🏅', combo: 'C_TEN' },
  SP_MOC1: { img: 'it_sp_moc1', el: 'moc', elLbl: 'Hành MỘC', useKind: 'NOW', fb: '🌿', combo: '' },
  SP_MOC2: { img: 'it_sp_moc2', el: 'moc', elLbl: 'Hành MỘC', useKind: 'NOW', fb: '💚', combo: '' },
  SP_MOC3: { img: 'it_sp_moc3', el: 'moc', elLbl: 'Hành MỘC', useKind: 'NOW', fb: '🔓', combo: '' },
  SP_THUY1: { img: 'it_sp_thuy1', el: 'thuy', elLbl: 'Hành THỦY', useKind: 'NOW', fb: '🪞', combo: '' },
  SP_THUY2: { img: 'it_sp_thuy2', el: 'thuy', elLbl: 'Hành THỦY', useKind: 'SIT', fb: '👁️', combo: 'C_REV' },
  SP_THUY3: { img: 'it_sp_thuy3', el: 'thuy', elLbl: 'Hành THỦY', useKind: 'NOW', fb: '❄️', combo: 'C_PVP' },
  SP_HOA1: { img: 'it_sp_hoa1', el: 'hoa', elLbl: 'Hành HỎA', useKind: 'NOW', fb: '⚔️', combo: '' },
  SP_HOA2: { img: 'it_sp_hoa2', el: 'hoa', elLbl: 'Hành HỎA', useKind: 'SIT', fb: '🔥', combo: 'C_TEN' },
  SP_HOA3: { img: 'it_sp_hoa3', el: 'hoa', elLbl: 'Hành HỎA', useKind: 'NOW', fb: '📢', combo: '' },
  SP_THO1: { img: 'it_sp_tho1', el: 'tho', elLbl: 'Hành THỔ', useKind: 'NOW', fb: '🪨', combo: 'C_PVP' },
  SP_THO2: { img: 'it_sp_tho2', el: 'tho', elLbl: 'Hành THỔ', useKind: 'NOW', fb: '🎭', combo: '' },
  SP_THO3: { img: 'it_sp_tho3', el: 'tho', elLbl: 'Hành THỔ', useKind: 'SIT', fb: '⏳', combo: '' },
  PEACE_1D: { img: 'it_peace_1d', el: 'tho', elLbl: 'Hộ Mệnh 24h', useKind: 'NOW', fb: '🧿', combo: 'C_PVP' },
  PEACE_3D: { img: 'it_peace_3d', el: 'moc', elLbl: 'Hộ Mệnh 3N', useKind: 'NOW', fb: '🧿', combo: 'C_PVP' },
  PEACE_7D: { img: 'it_peace_7d', el: 'royal', elLbl: 'Hộ Mệnh 7N', useKind: 'NOW', fb: '🧿', combo: 'C_PVP' },
  PEACE_14D: { img: 'it_peace_14d', el: 'kim', elLbl: 'Chí Tôn 14N', useKind: 'NOW', fb: '👑', combo: '' },
  SP_DAIXA: { img: 'it_sp_daixa', el: 'hoa', elLbl: 'Hoàng Gia', useKind: 'NOW', fb: '📜', combo: '' },
  SP_REFLECT7D: { img: 'it_sp_reflect7d', el: 'royal', elLbl: 'Phản Chấn 7N', useKind: 'NOW', fb: '⚡', combo: 'C_PVP' },
  SP_BREAK: { img: 'it_sp_break', el: 'hoa', elLbl: 'Phá Giáp', useKind: 'NOW', fb: '🚀', combo: '' },
  SP_SPY_CHECK: { img: 'it_sp_spy_check', el: 'tho', elLbl: 'Cẩm Y Vệ', useKind: 'NOW', fb: '🕵️', combo: '' },
  VIP1: { img: 'it_vip1', el: 'tho', elLbl: 'VIP 1 Đồng', useKind: 'ROYAL', fb: '🥉', combo: '' },
  VIP2: { img: 'it_vip2', el: 'thuy', elLbl: 'VIP 2 Bạc', useKind: 'ROYAL', fb: '🥈', combo: '' },
  VIP3: { img: 'it_vip3', el: 'kim', elLbl: 'VIP 3 Vàng', useKind: 'ROYAL', fb: '👑', combo: '' },
  AUCTION: { img: 'it_auction', el: 'kim', elLbl: 'Đấu Giá', useKind: 'ROYAL', fb: '🔨', combo: '' },
  PERK_NICK: { img: 'it_perk_nick', el: 'hoa', elLbl: 'Biệt Danh', useKind: 'ROYAL', fb: '🏷️', combo: '' },
  PERK_SEAT: { img: 'it_perk_seat', el: 'kim', elLbl: 'Chỗ Ngồi VIP', useKind: 'ROYAL', fb: '💺', combo: '' },
  PERK_HALF: { img: 'it_perk_half', el: 'hoa', elLbl: 'Giảm Phạt', useKind: 'ROYAL', fb: '📝', combo: '' },
  PERK_ALLY: { img: 'it_perk_ally', el: 'moc', elLbl: 'Cứu Bồ', useKind: 'ROYAL', fb: '🤝', combo: '' },
  TET_PA: { img: 'it_tet_pa', el: 'hoa', elLbl: 'Tết Limited', useKind: 'NOW', fb: '🛡️', combo: '' },
  TET_FW: { img: 'it_tet_fw', el: 'hoa', elLbl: 'Tết Limited', useKind: 'NOW', fb: '🧨', combo: '' },
  TET_LX: { img: 'it_tet_lx', el: 'hoa', elLbl: 'Tết Limited', useKind: 'NOW', fb: '🧧', combo: '' },
  UPSALE_TIME: { img: 'it_upsale_time', el: 'hoa', elLbl: 'Upsale Thi', useKind: 'SIT', fb: '⏱️', combo: '' },
  UPSALE_COMBO: { img: 'it_upsale_combo', el: 'hoa', elLbl: 'Upsale Thi', useKind: 'SIT', fb: '🔥', combo: '' },
  UPSALE_SHIELD: { img: 'it_upsale_shield', el: 'kim', elLbl: 'Upsale Thi', useKind: 'SIT', fb: '🛡️', combo: '' }
};

function s16ItemIconHtml(itemId, cls) {
  var m = ITEM_ICON_MAP_S16[String(itemId || '').toUpperCase()];
  if (!m) return '';
  return (typeof s16ArtImg === 'function')
    ? s16ArtImg(m.img, cls || 'mkt-ic-img', itemId, m.fb)
    : ('<span>' + m.fb + '</span>');
}

var BaloVltkState = { tab: 'items', filter: 'ALL', selectedId: '', justBoughtId: '' };

function getBaloCatalog_() {
  return [
    { id: 'COMBO_TEN', noSell: true, comboTag: '🔥 Siêu Ghép 3 • Thi L1', name: 'Ấn Thiên Đỉnh Trạng Nguyên (Ghép 3)', costKey: 'ITM1_COST', fbCost: 5500, desc: 'Siêu Ấn gộp 3 món Thi L1: +25% Vàng, cứu sai 2 câu không đứt Combo & đạt >=9.5đ tặng cả Rương Nhiệm Vụ + Chìa Khóa!' },
    { id: 'COMBO_REV', noSell: true, comboTag: '⚖️ Siêu Ghép 3 • Hình Bộ', name: 'Pháp Đỉnh Thanh Tẩy Sổ Đen (Ghép 3)', costKey: 'ITM3_COST', fbCost: 3000, desc: 'Siêu Đỉnh gộp 3 món Hình Bộ: Đỡ 5 đòn sai 0 mất Vàng, 5 lượt soi gợi ý, thưởng +300V/từ & +1 lượt Phục Thù miễn phí!' },
    { id: 'COMBO_PVP', noSell: true, comboTag: '⚔️ Siêu Ghép 3 • Phòng Thủ', name: 'Thần Giáp Bất Bại Võ Lâm (Ghép 3)', costKey: 'PEACE_3D_COST', fbCost: 12000, desc: 'Thần Giáp gộp 3 món Thủ: 5 Giáp Chí Tôn (85%) + Miễn Thuế 7 Ngày + Phản Chấn hút +2.500V/lần & tự hồi +1 Giáp!' }
  ].concat(typeof BASIC_ITEMS_S16 !== 'undefined' ? BASIC_ITEMS_S16 : [])
    .concat(typeof SPELLS_15_S16 !== 'undefined' ? SPELLS_15_S16 : [])
    .concat([
      { id: 'LOUPE', comboTag: '⚖️ Bộ Khắc Tinh', name: 'Kính Lúp Học Giả', costKey: 'LOUPE_COST', desc: 'Mở gợi ý 2 chữ cái đầu + loa trong Tự Luyện & Hình Bộ.' },
      { id: 'STREAK', name: 'Bùa Vá Chuỗi Ngày', costKey: 'STREAK_FIX_COST', desc: 'Tự động cứu chuỗi chuyên cần khi lỡ quên học 1 ngày.' },
      { id: 'SP_DAIXA', name: 'Sắc Lệnh Đại Xá Hình Bộ', costKey: 'SP_DAIXA_COST', fbCost: 25000, desc: 'Quét sạch 100% từ Sổ Đen sang Sổ Thù Vặt — cắt đứt thuế ngay lập tức!' },
      { id: 'PEACE_1D', comboTag: '⚔️ Bộ Bất Bại', name: 'Bùa Bình An 24 Giờ (2 Giáp)', costKey: 'PEACE_1D_COST', fbCost: 3500, desc: '2 Lớp Giáp chặn 70% đòn đánh lén + Đóng băng Thuế 24 giờ.' },
      { id: 'PEACE_3D', comboTag: '⚔️ Bộ Bất Bại', name: 'Bùa Bình An 3 Ngày (3 Giáp)', costKey: 'PEACE_3D_COST', fbCost: 8500, desc: '3 Lớp Giáp chặn 75% đòn đánh lén + Đóng băng Thuế 72 giờ.' },
      { id: 'PEACE_7D', comboTag: '⚔️ Bộ Bất Bại', name: 'Bùa Bình An 7 Ngày (4 Giáp)', costKey: 'PEACE_7D_COST', fbCost: 16000, desc: '4 Lớp Giáp kiên cố (chặn 80%) + Miễn Thuế trọn tuần.' },
      { id: 'PEACE_14D', name: 'Chiến Giáp Đế Vương 14 Ngày', costKey: 'PEACE_14D_COST', fbCost: 35000, desc: '6 Lớp Giáp (85% chặn) + Miễn Thuế 14 ngày + Phản Chấn hút ngược +2.000V/lần!' },
      { id: 'SP_REFLECT7D', comboTag: '⚔️ Bộ Bất Bại', name: 'Phản Chấn Kim Cang 7 Ngày', costKey: 'SP_REFLECT7D_COST', fbCost: 18000, desc: 'Phản đòn KHÔNG GIỚI HẠN 7 ngày, hút ngược +2.000V/lần & lật mặt thủ phạm!' },
      { id: 'SP_BREAK', name: 'Phá Giáp Hỏa Tiễn (60% Xuyên)', costKey: 'SP_BREAK_COST', fbCost: 5500, desc: '60% xuyên thẳng Bùa Bình An Phú Hào & luôn bào rụng -2 Lớp Giáp!' },
      { id: 'SP_SPY_CHECK', name: 'Lệnh Mật Thám 2 Chiều', costKey: 'SP_SPY_CHECK_COST', fbCost: 1200, desc: 'Kiểm tra nạn nhân 72h qua đã soi mặt bạn chưa (có tùy chọn Xóa Dấu 24h).' }
    ]);
}

function getBaloUseBtnLabel_(id, useKind) {
  if (id === 'COMBO_TEN') return '👑 CÁCH MANG SIÊU ẤN VÀO THI L1';
  if (id === 'COMBO_REV') return '⚖️ CÁCH MANG PHÁP ĐỈNH VÀO HÌNH BỘ';
  if (id === 'COMBO_PVP') return '⚔️ KÍCH HOẠT THẦN GIÁP 7 NGÀY NGAY!';
  if (useKind === 'SIT') return '📖 XEM CÁCH DÙNG & NHẢY TỚI NƠI DÙNG';
  var map = {
    ITM2: '⚡ SỬ DỤNG — BẬT LINH ĐAN (25 PHÚT)',
    ITM5: '⚡ SỬ DỤNG — RÚT 3 TỪ SỔ ĐEN',
    SP_DAIXA: '⚡ SỬ DỤNG — QUÉT SẠCH 100% SỔ ĐEN',
    SP_MOC3: '⚡ SỬ DỤNG — MỞ KHÓA PHỤC THÙ LẦN 2',
    SP_THUY3: '⚡ SỬ DỤNG — BẬT HOÃN THUẾ 72H',
    SP_THO1: '⚡ SỬ DỤNG — BẬT KHIÊN MIỄN CHIẾN 48H',
    SP_THUY1: '⚡ SỬ DỤNG — SOI MẶT THỦ PHẠM 72H',
    SP_SPY_CHECK: '⚡ SỬ DỤNG — GỌI MẬT THÁM 2 CHIỀU',
    PEACE_1D: '⚡ SỬ DỤNG — BẬT BÙA BÌNH AN 24H',
    PEACE_3D: '⚡ SỬ DỤNG — BẬT BÙA BÌNH AN 3 NGÀY',
    PEACE_7D: '⚡ SỬ DỤNG — BẬT BÙA BÌNH AN 7 NGÀY',
    PEACE_14D: '⚡ SỬ DỤNG — KHOÁC CHIẾN GIÁP 14 NGÀY',
    SP_REFLECT7D: '⚡ SỬ DỤNG — BẬT PHẢN CHẤN 7 NGÀY',
    SP_HOA3: '⚡ SỬ DỤNG — PHÁT LOA PHƯỜNG TOÀN LỚP',
    SP_KIM1: '⚡ SỬ DỤNG — CHỌN BẠN TRÍCH LỘC',
    SP_BREAK: '⚡ SỬ DỤNG — CHỌN BẠN PHÓNG PHÁ GIÁP',
    SP_MOC1: '⚡ SỬ DỤNG — CHỌN BẠN KẾT ĐÔI SONG TU',
    SP_MOC2: '⚡ SỬ DỤNG — CHỌN BẠN CỨU VIỆN SỔ ĐEN',
    SP_HOA1: '⚡ SỬ DỤNG — CHỌN BẠN GỬI CHIẾN THƯ 1V1',
    SP_THO2: '⚡ SỬ DỤNG — CHỌN BẠN HÓA PHÉP PET'
  };
  return map[id] || '⚡ SỬ DỤNG VẬT PHẨM NÀY';
}

function openBaloVltkModal(optTab) {
  AppState.inMarketModal = false;
  if (typeof isStudentPreviewMode === 'function' && isStudentPreviewMode()) { renderPreviewLockedBaloModal(); return; }
  if (optTab) BaloVltkState.tab = optTab;
  var inv = (AppState.profile && AppState.profile.inventory) || {}, pv = AppState.pvpState || {};
  var cSt = (typeof getChestStateFE_ === 'function') ? getChestStateFE_(pv) : { daily: 0, dailyCap: 5, quest: 0, questCap: 3, vip2Bag: 0, vip3Bag: 0, keys: 0, streak: 0, l1HighStreak: 0, revFixWk: 0, vip2Used: 0, vip2Max: 2, vip3Used: 0, vip3Max: 1 };
  var allMeta = getBaloCatalog_(), ownedList = [], totItems = 0;
  allMeta.forEach(function (it) {
    var qty = parseInt(inv[it.id], 10) || 0;
    if (qty > 0) {
      totItems += qty;
      var ic = ITEM_ICON_MAP_S16[it.id] || { img: 'it_itm1', el: 'study', elLbl: 'Vật Phẩm', useKind: 'NOW', fb: '✨', combo: '' };
      ownedList.push(Object.assign({}, it, { qty: qty, ic: ic }));
    }
  });
  var totalChests = (cSt.daily || 0) + (cSt.quest || 0) + (cSt.vip2Bag || 0) + (cSt.vip3Bag || 0);
  var tab = BaloVltkState.tab || 'items';

  if (BaloVltkState.justBoughtId && ownedList.some(function (x) { return x.id === BaloVltkState.justBoughtId; })) {
    BaloVltkState.selectedId = BaloVltkState.justBoughtId;
  }

  var vipB = (typeof getClientVipInfo === 'function') ? getClientVipInfo() : { active: false, tier: 0 };
  var baloSm = (typeof s16ArtImg === 'function') ? s16ArtImg('ic_balo', 'sub-ic-sm', 'Balo', '') : '';
  var topStrip = (vipB.active ? ('<div class="neo-card" style="background:#fef08a;color:#111;padding:8px 11px;font-size:12px;font-weight:900;margin-bottom:8px;">' + vipB.label + ' • Giảm -' + vipB.discPct + '% Chợ Đen (Còn ' + vipB.daysLeft + ' ngày)</div>') : '') +
    ((parseInt(inv._nickSwapCredit, 10) || 0) > 0 ? '<div class="neo-card" style="background:#fef2f2;border-color:#dc2626;padding:8px 11px;display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;"><b style="font-size:12px;color:#991b1b;">🔄 Phiếu Đổi Ngang: ' + fmtGold(inv._nickSwapCredit) + 'V</b><button class="btn btn-sm btn-red" data-act="openNickSwap">ĐỔI NGAY</button></div>' : '');

  var tabsHtml = '<div class="vltk-tabs">' +
    '<button class="btn btn-sm ' + (tab === 'items' ? 'btn-purple' : 'btn-dark') + '" data-act="baloTab" data-tab="items">' + baloSm + ' NGĂN 1: PHÁP BẢO &amp; BÙA (' + totItems + ')</button>' +
    '<button class="btn btn-sm ' + (tab === 'chests' ? 'btn-yellow' : 'btn-dark') + '" data-act="baloTab" data-tab="chests">🎁 NGĂN 2: RƯƠNG (' + totalChests + ') &amp; CHÌA (' + (cSt.keys || 0) + ')</button>' +
  '</div>';

  var bodyHtml = '';
  if (tab === 'items') {
    var filt = BaloVltkState.filter || 'ALL';
    var fBar = '<div class="vltk-filters">' +
      [['ALL', 'Tất cả (' + ownedList.length + ')'], ['NOW', '⚡ Dùng Ngay Được'], ['SIT', '⚔️ Dùng Trong Thi / Hình Bộ'], ['COMBO', '🔥 Bộ Combo & Siêu Ghép 3']].map(function (f) {
        return '<button class="btn btn-sm ' + (filt === f[0] ? 'btn-yellow' : '') + '" data-act="baloFilt" data-f="' + f[0] + '">' + f[1] + '</button>';
      }).join('') + '</div>';

    var shown = ownedList.filter(function (x) {
      if (filt === 'NOW') return x.ic.useKind === 'NOW';
      if (filt === 'SIT') return x.ic.useKind === 'SIT';
      if (filt === 'COMBO') return !!x.ic.combo;
      return true;
    });
    var selObj = shown.find(function (x) { return x.id === BaloVltkState.selectedId; }) || shown[0] || null;
    if (selObj) BaloVltkState.selectedId = selObj.id;
    var activeCombo = selObj && selObj.ic.combo ? selObj.ic.combo : '';

    if (!shown.length) {
      bodyHtml = fBar + '<div class="neo-card" style="text-align:center;padding:24px;font-weight:800;color:var(--muted);">Ngăn này chưa có vật phẩm nào! Ghé <b>Chợ Đen</b> bấm <b>🛒 MUA</b> để cất đồ vào Balo nhé.</div>' +
        '<div style="margin-top:10px;">' + (typeof renderComboNudgeHtml === 'function' ? renderComboNudgeHtml('balo') : '') + '</div>';
    } else {
      var slotsHtml = shown.map(function (x) {
        var isSel = selObj && selObj.id === x.id, isNew = BaloVltkState.justBoughtId === x.id;
        var isMate = !isSel && activeCombo && x.ic.combo === activeCombo;
        return '<div class="vltk-slot el-' + x.ic.el + (isSel ? ' sel' : '') + (isMate ? ' combo-lit' : '') + '" data-act="baloSel" data-id="' + x.id + '" title="' + escapeHtml(x.name) + '">' +
          (x.ic.el === 'super' ? '<span class="vltk-cb-dot" style="background:#dc2626;" title="Siêu Vật Phẩm Ghép 3">👑</span>' : (x.ic.combo ? '<span class="vltk-cb-dot" title="Thuộc Bộ Combo">★</span>' : '')) +
          (isNew ? '<span class="vltk-new-tag">MỚI</span>' : '') +
          s16ItemIconHtml(x.id, 'vltk-slot-img') +
          '<span class="vltk-qty">x' + x.qty + '</span></div>';
      }).join('');
      for (var pad = shown.length; pad < 8; pad++) {
        slotsHtml += '<div class="vltk-slot" style="opacity:0.32;cursor:default;border-style:dashed;background:#fff;"></div>';
      }

      var baseC = getRuleNum(selObj.costKey, selObj.fbCost || 1000);
      var sellP = (typeof calcSellBackPriceFE === 'function') ? calcSellBackPriceFE(baseC) : Math.floor(baseC * 0.28);
      var useCls = selObj.ic.useKind === 'SIT' ? 'btn-blue' : 'btn-red';
      var useBtn = '<button class="btn ' + useCls + '" style="width:100%;padding:11px;" data-act="useBaloAnyItem" data-id="' + selObj.id + '">' + getBaloUseBtnLabel_(selObj.id, selObj.ic.useKind) + '</button>';
      var guideHtml = (typeof renderKidGuideBoxHtml_ === 'function' && KID_GUIDES_S16[selObj.id])
        ? renderKidGuideBoxHtml_(selObj.id, true)
        : ('<div style="font-size:13px;font-weight:700;color:#334155;line-height:1.5;">' + escapeHtml(selObj.desc) + '</div>');
      var sellRow = selObj.noSell ? '<div style="font-size:11.5px;font-weight:900;color:#c2410c;">👑 Siêu Vật Phẩm Ghép 3 quý hiếm — giữ lại dùng cực mạnh!</div>'
        : ('<div class="vltk-sell-sep"><span style="font-size:11px;font-weight:800;color:#64748b;">Dư không dùng hết? Bán lại Chợ Đen (~28% giá gốc):</span>' +
          '<button class="btn btn-sm btn-yellow" data-act="sellBaloItem" data-id="' + selObj.id + '" data-name="' + escapeHtml(selObj.name) + '" data-val="' + sellP + '">💰 BÁN 1 CÁI (+' + fmtGold(sellP) + 'V)</button></div>');

      var inspHtml = '<div class="vltk-insp">' +
        '<div class="vltk-insp-head">' +
          '<div class="vltk-insp-art">' + s16ItemIconHtml(selObj.id, 'vltk-insp-img') + '</div>' +
          '<div style="flex:1;min-width:0;">' +
            '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:4px;">' +
              '<span class="pill" style="background:' + (selObj.ic.el === 'super' ? '#dc2626;color:#fef08a;' : '#111;color:#facc15;') + 'font-size:10.5px;">' + escapeHtml(selObj.ic.elLbl) + '</span>' +
              '<span class="pill" style="background:#dcfce7;color:#166534;font-size:10.5px;">Đang có x' + selObj.qty + '</span>' +
              (BaloVltkState.justBoughtId === selObj.id ? '<span class="pill" style="background:#dc2626;color:#fef08a;font-size:10.5px;">✨ MỚI</span>' : '') +
              (selObj.comboTag ? '<span class="pill" style="background:#ffedd5;color:#c2410c;font-size:10.5px;">' + escapeHtml(selObj.comboTag) + '</span>' : '') +
            '</div>' +
            '<div style="font-size:15.5px;font-weight:900;color:#111;line-height:1.25;">' + escapeHtml(selObj.name) + '</div>' +
          '</div></div>' +
        guideHtml + useBtn + sellRow + '</div>';

      bodyHtml = fBar + '<div class="vltk-wrap"><div class="vltk-grid">' + slotsHtml + '</div>' + inspHtml + '</div>' +
        '<div style="margin-top:10px;">' + (typeof renderComboNudgeHtml === 'function' ? renderComboNudgeHtml('balo') : '') + '</div>';
    }
  } else {
    var gold = (AppState.profile && AppState.profile.gold) || 0;
    var keyBase = getRuleNum('KEY_ROYAL_COST', 2000), cashV = getRuleNum('CHEST_QUEST_CASH', 200);
    var keyPr = (typeof getEffectivePriceFE === 'function') ? getEffectivePriceFE(keyBase, true, true, 'KEY_ROYAL').finalPrice : keyBase;
    var qBuyBase = getRuleNum('CHEST_QUEST_BUY_COST', 1500);
    var qBuyPr = (typeof getEffectivePriceFE === 'function') ? getEffectivePriceFE(qBuyBase, true, true, 'CHEST_QUEST').finalPrice : qBuyBase;
    var cV2 = getRuleNum('CHEST_VIP2_COST', 6500), cV3 = getRuleNum('CHEST_VIP3_COST', 15000);
    var v2Bag = cSt.vip2Bag || 0, v3Bag = cSt.vip3Bag || 0;
    var v2Rem = Math.max(0, (cSt.vip2Max || 2) - (cSt.vip2Used || 0) - v2Bag), v3Rem = Math.max(0, (cSt.vip3Max || 1) - (cSt.vip3Used || 0) - v3Bag);
    var qFull = (cSt.quest || 0) >= (cSt.questCap || 3);
    var pStreak = Math.min(100, Math.round(((cSt.streak % 3) / 3) * 100));
    var pL1 = Math.min(100, Math.round((Math.min(3, cSt.l1HighStreak || 0) / 3) * 100));
    var pRev = Math.min(100, Math.round((Math.min(5, cSt.revFixWk || 0) / 5) * 100));

    var keyStrip = '<div class="neo-card" style="background:#faf5ff;border-color:#7c3aed;padding:9px 11px;margin-bottom:9px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '<div style="display:flex;align-items:center;gap:8px;">' + s16ItemIconHtml('KEY_ROYAL', 'mkt-ic-img') +
        '<div><b style="font-size:13.5px;color:#581c87;">🗝️ CHÌA KHÓA HOÀNG GIA (Đang giữ: x' + (cSt.keys || 0) + ')</b><div style="font-size:11.5px;font-weight:700;color:#475569;">Dùng 1 Chìa để mở Rương Nhiệm Vụ săn đồ 2.500V–16.000V!</div></div></div>' +
      '<button class="btn btn-sm ' + (gold < keyPr ? 'btn-disabled' : 'btn-purple') + '" data-act="buyRoyalKey">🛒 MUA CHÌA (' + fmtGold(keyPr) + 'V)</button></div>';

    var cDailyCard = '<div class="neo-card" style="margin:0;background:#f0fdf4;border-color:#16a34a;text-align:center;">' +
      (typeof s16ArtImg === 'function' ? s16ArtImg('chest_daily', 'chest-balo-img', 'Rương Chuyên Cần', '🟢') : '🟢') +
      '<div style="font-weight:900;font-size:13.5px;color:#166534;margin-top:4px;">🟢 RƯƠNG CHUYÊN CẦN</div>' +
      '<div class="pill" style="background:#16a34a;color:#fff;margin:5px 0;">Đang có: ' + (cSt.daily || 0) + '/' + (cSt.dailyCap || 5) + ' (Mở 0V)</div>' +
      '<button class="btn btn-sm ' + (cSt.daily > 0 ? 'btn-green' : 'btn-disabled') + '" style="width:100%;" ' + (cSt.daily > 0 ? 'data-act="openDailyChest"' : 'disabled') + '>' + (cSt.daily > 0 ? '🎁 MỞ MIỄN PHÍ NGAY' : 'HỌC >=1 BÀI/NGÀY ĐỂ NHẬN') + '</button></div>';

    var cQuestCard = '<div class="neo-card" style="margin:0;background:#fefce8;border-color:#d97706;text-align:center;">' +
      (typeof s16ArtImg === 'function' ? s16ArtImg('chest_quest', 'chest-balo-img', 'Rương Nhiệm Vụ', '🟡') : '🟡') +
      '<div style="font-weight:900;font-size:13.5px;color:#9a3412;margin-top:4px;">🟡 RƯƠNG NHIỆM VỤ</div>' +
      '<div class="pill" style="background:#eab308;color:#111;margin:5px 0;">Đang có: ' + (cSt.quest || 0) + '/' + (cSt.questCap || 3) + ' (Cần 1 Chìa)</div>' +
      (cSt.quest > 0 ? '<button class="btn btn-sm btn-yellow" style="width:100%;margin-bottom:5px;" data-act="openQuestChestKey">' + (cSt.keys > 0 ? '🗝️ DÙNG 1 CHÌA MỞ' : ('🗝️ MUA CHÌA (' + fmtGold(keyPr) + 'V) & MỞ')) + '</button>' : '') +
      (!qFull ? '<button class="btn btn-sm ' + (gold < qBuyPr ? 'btn-disabled' : 'btn-blue') + '" style="width:100%;margin-bottom:4px;" data-act="buyQuestChest">🛒 MUA THÊM RƯƠNG (' + fmtGold(qBuyPr) + 'V)</button>' : '') +
      (cSt.quest > 0 ? '<button class="btn btn-sm" style="width:100%;font-size:11px;padding:4px;background:#fff;" data-act="openQuestChestCash">♻️ Bán lại Rương không dùng Chìa (+' + fmtGold(cashV) + 'V)</button>' : '') + '</div>';

    var cVip2Card = '<div class="neo-card chest-vip2-card" style="margin:0;text-align:center;">' +
      (typeof s16ArtImg === 'function' ? s16ArtImg('chest_vip2', 'chest-balo-img', 'Rương Phú Hào Sapphire VIP 2', '💎') : '💎') +
      '<div style="font-weight:900;font-size:13.5px;color:#581c87;margin-top:4px;">💎 RƯƠNG PHÚ HÀO (VIP 2)</div>' +
      '<div class="pill" style="background:#7c3aed;color:#fef08a;margin:5px 0;">Đang có trong Balo: x' + v2Bag + '</div>' +
      (v2Bag > 0 ? '<button class="btn btn-sm btn-purple" style="width:100%;margin-bottom:5px;" data-act="openVipChestFromBalo" data-tier="VIP2">👑 MỞ RƯƠNG PHÚ HÀO (0 CHÌA)</button>' : '') +
      (vipB.tier >= 2 && v2Rem > 0 ? '<button class="btn btn-sm ' + (gold < cV2 ? 'btn-disabled' : 'btn-blue') + '" style="width:100%;" data-act="buyVipChest" data-tier="VIP2">🛒 MUA NGAY (' + fmtGold(cV2) + 'V)</button>'
        : '<button class="btn btn-sm btn-dark" style="width:100%;" data-act="openMarketTab" data-tab="lottery">' + (vipB.tier < 2 ? '🔒 CẦN VIP 2 (XEM TAB 5)' : 'HẾT SUẤT HÔM NAY') + '</button>') + '</div>';

    var cVip3Card = '<div class="neo-card chest-vip3-card" style="margin:0;text-align:center;">' +
      (typeof s16ArtImg === 'function' ? s16ArtImg('chest_vip', 'chest-balo-img', 'Siêu Rương Đế Vương Hoàng Kim VIP 3', '👑') : '👑') +
      '<div style="font-weight:900;font-size:13.5px;color:#9a3412;margin-top:4px;">👑 SIÊU RƯƠNG ĐẾ VƯƠNG (VIP 3)</div>' +
      '<div class="pill" style="background:#b91c1c;color:#fef08a;margin:5px 0;">Đang có trong Balo: x' + v3Bag + '</div>' +
      (v3Bag > 0 ? '<button class="btn btn-sm btn-red" style="width:100%;margin-bottom:5px;" data-act="openVipChestFromBalo" data-tier="VIP3">👑 MỞ SIÊU RƯƠNG (0 CHÌA)</button>' : '') +
      (vipB.tier >= 3 && v3Rem > 0 ? '<button class="btn btn-sm ' + (gold < cV3 ? 'btn-disabled' : 'btn-yellow') + '" style="width:100%;" data-act="buyVipChest" data-tier="VIP3">🛒 MUA NGAY (' + fmtGold(cV3) + 'V)</button>'
        : '<button class="btn btn-sm btn-dark" style="width:100%;" data-act="openMarketTab" data-tab="lottery">' + (vipB.tier < 3 ? '🔒 ĐỘC QUYỀN VIP 3 (XEM TAB 5)' : 'HẾT SUẤT HÔM NAY') + '</button>') + '</div>';

    var progHtml = '<div class="neo-card" style="background:#eff6ff;border-color:#2563eb;margin-bottom:0;">' +
      '<div style="font-weight:900;font-size:13px;color:#1e3a8a;margin-bottom:7px;">📊 3 THANH TIẾN ĐỘ KIẾM RƯƠNG MIỄN PHÍ</div>' +
      '<div class="vltk-prog-row"><div style="display:flex;justify-content:space-between;font-size:12px;font-weight:900;"><span>🟢 1. Rương Chuyên Cần (Hôm nay: ' + (cSt.dailyGot ? '✅ Đã nhận' : 'Chưa học') + ')</span><span>Chuỗi: ' + (cSt.streak || 0) + ' ngày</span></div><div class="vltk-prog-track"><div class="vltk-prog-fill" style="width:' + (cSt.dailyGot ? Math.max(34, pStreak) : pStreak) + '%;"></div></div></div>' +
      '<div class="vltk-prog-row"><div style="display:flex;justify-content:space-between;font-size:12px;font-weight:900;"><span>🟡 2. Rương Nhiệm Vụ — 3 bài Thi L1 đạt &ge; 9.0đ</span><span>' + (cSt.l1HighStreak || 0) + '/3 bài</span></div><div class="vltk-prog-track"><div class="vltk-prog-fill" style="width:' + pL1 + '%;background:linear-gradient(90deg,#d97706,#facc15);"></div></div></div>' +
      '<div class="vltk-prog-row" style="margin-bottom:0;"><div style="display:flex;justify-content:space-between;font-size:12px;font-weight:900;"><span>🟡 3. Rương Nhiệm Vụ — Diệt 5 từ Hình Bộ trong tuần</span><span>' + (cSt.revFixWk || 0) + '/5 từ</span></div><div class="vltk-prog-track"><div class="vltk-prog-fill" style="width:' + pRev + '%;background:linear-gradient(90deg,#7c3aed,#c084fc);"></div></div></div>' +
    '</div>';
    var bagExpandH = (typeof renderChestBagExpandCardHtml_ === 'function') ? renderChestBagExpandCardHtml_(cSt, gold) : '';
    bodyHtml = bagExpandH + keyStrip + '<div class="vltk-chest-grid">' + (cSt.daily > 0 ? cDailyCard : '') + cQuestCard + cVip2Card + cVip3Card + '</div>' + progHtml;
  }

  var footBtn = (tab === 'chests')
    ? '<button class="btn btn-sm btn-yellow" data-act="openMarketTab" data-tab="lottery">🎁 SANG GIAN RƯƠNG &amp; QUỸ (TAB 5 CHỢ ĐEN)</button>'
    : '<button class="btn btn-sm btn-yellow" data-act="openMarket">🏪 SANG CHỢ ĐEN MUA THÊM</button>';
  AppUI.openModal('BALO HÀNH TRANG (' + totItems + ' PHÁP BẢO · ' + totalChests + ' RƯƠNG)', topStrip + tabsHtml + bodyHtml, '#581c87', '#fef08a', footBtn, 'ic_balo');
  BaloVltkState.justBoughtId = '';
}

function renderMiniBaloStripHtml_(ctx) {
  if (typeof isStudentPreviewMode === 'function' && isStudentPreviewMode()) return '';
  var inv = (AppState.profile && AppState.profile.inventory) || {};
  var defs = ctx === 'l1_lobby'
    ? [
        { id: 'COMBO_TEN', n: '👑 Siêu Ấn Ghép 3', tip: 'Tick bật bên dưới!' },
        { id: 'ITM1', n: 'Gương Soi Đề', tip: 'Bấm nút Gương bên dưới' },
        { id: 'ITM2', n: 'Linh Đan', tip: 'Bấm kích hoạt 25p' },
        { id: 'SP_KIM3', n: 'Kim Bài', tip: 'Tick bật bên dưới' },
        { id: 'SP_HOA2', n: 'Phụng Liên', tip: 'Tick bật bên dưới' },
        { id: 'SP_THO3', n: 'Định Thời +45s', tip: 'Tự hiện trong thi' }
      ]
    : [
        { id: 'COMBO_REV', n: '⚖️ Pháp Đỉnh Ghép 3', tip: 'Tick bật bên dưới!' },
        { id: 'ITM3', n: 'Kim Chung', tip: 'Đỡ 3 đòn sai' },
        { id: 'SP_THUY2', n: 'Thiên Nhãn', tip: 'Soi chữ trong thi' },
        { id: 'LOUPE', n: 'Kính Lúp', tip: 'Gợi ý 2 chữ đầu' },
        { id: 'ITM5', n: 'Thánh Chỉ', tip: 'Rút 3 từ ngay' },
        { id: 'SP_DAIXA', n: 'Đại Xá 100%', tip: 'Quét sạch Sổ Đen' },
        { id: 'SP_THUY3', n: 'Hoãn Thuế 72h', tip: 'Đóng băng thuế' }
      ];
  var owned = defs.filter(function (d) { return (parseInt(inv[d.id], 10) || 0) > 0; });
  if (!owned.length) return '';
  var chips = owned.map(function (d) {
    return '<div class="mini-balo-chip" data-act="useBaloAnyItem" data-id="' + d.id + '">' + s16ItemIconHtml(d.id, '') +
      '<div><div>' + escapeHtml(d.n) + ' <span style="color:#dc2626;">x' + inv[d.id] + '</span></div><div style="font-size:10px;color:#475569;font-weight:700;">' + escapeHtml(d.tip) + '</div></div></div>';
  }).join('');
  var bIc = (typeof s16ArtImg === 'function') ? s16ArtImg('ic_balo', 'sub-ic-sm', 'Balo', '') + ' ' : '';
  return '<div class="mini-balo-bar"><div style="font-size:11.5px;font-weight:900;color:#581c87;margin-bottom:5px;display:flex;align-items:center;gap:5px;">' + bIc + '<span>MINI-BALO ĐANG MANG THEO (BẤM ĐỂ DÙNG HOẶC XEM HƯỚNG DẪN):</span></div><div class="mini-balo-row">' + chips + '</div></div>';
}

function handleBaloVltkClick(act, el) {
  if (act === 'baloTab') { BaloVltkState.tab = el.getAttribute('data-tab') || 'items'; openBaloVltkModal(); return true; }
  if (act === 'baloFilt') { BaloVltkState.filter = el.getAttribute('data-f') || 'ALL'; BaloVltkState.selectedId = ''; openBaloVltkModal(); return true; }
  if (act === 'baloSel') { BaloVltkState.selectedId = el.getAttribute('data-id') || ''; openBaloVltkModal(); return true; }
  return false;
}
