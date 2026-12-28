// =========================================================================
// FILE: js_balo_actions.js | DU AN: TRA BAI CHUA LANH S16 (V16.15.8-HOANG-CUNG)
// MO TA: Dieu phoi tron ven luong RPG + 3 Sieu Vat Pham Ghep 3 + Xac nhan
//        & San khau kich hoat 0ms (0 bao gio im lang cho lau!).
// =========================================================================

var SITUATIONAL_GUIDES_S16 = {
  COMBO_TEN: {
    title: '👑 CÁCH DÙNG: ẤN THIÊN ĐỈNH TRẠNG NGUYÊN (SIÊU GHÉP 3)',
    where: 'Trang bị ngay trước cửa Phòng Thi Lần 1 (Lôi Đài Quyết Tử).',
    steps: [
      '1. Bấm nút đỏ bên dưới (hoặc chọn bài Thi L1 ở Sảnh Chính) để mở hộp nhập PIN.',
      '2. Tick chọn ô vàng [👑 Dùng Ấn Thiên Đỉnh Trạng Nguyên (Siêu Ghép 3)].',
      '3. Vào thi: tự cứu sai tới 2 câu không đứt Combo, nhận +25% tổng Vàng, và đạt >= 9.5đ tặng luôn 1 Rương Nhiệm Vụ + 1 Chìa Khóa!'
    ],
    jumpAct: 'jumpToL1Pick', jumpLabel: '⚔️ TỚI CHỌN BÀI THI L1 NGAY'
  },
  COMBO_REV: {
    title: '⚖️ CÁCH DÙNG: PHÁP ĐỈNH THANH TẨY SỔ ĐEN (SIÊU GHÉP 3)',
    where: 'Trang bị ngay trong Hình Bộ trước khi bấm Phục Thù Sổ Đen.',
    steps: [
      '1. Bấm nút đỏ bên dưới để mở [⚖️ HÌNH BỘ].',
      '2. Tick chọn ô xanh [⚖️ Mang Pháp Đỉnh Thanh Tẩy Sổ Đen (Siêu Ghép 3)].',
      '3. Vào Phục Thù: đỡ tới 5 đòn sai (0 mất Vàng), có 5 lượt soi gợi ý miễn phí, thưởng +300V/từ & tặng +1 lượt Phục Thù!'
    ],
    jumpAct: 'openBB', jumpLabel: '⚖️ TỚI HÌNH BỘ NGAY'
  },
  ITM1: {
    title: '🔮 CÁCH DÙNG: GƯƠNG TIỀN TRI SOI ĐỀ',
    where: 'Dùng ngay trước cửa Phòng Thi Lần 1 (Lôi Đài Quyết Tử).',
    steps: [
      '1. Ở Sảnh Chính, chọn môn muốn thi trong khung [⚔️ LÔI ĐÀI QUYẾT TỬ (THI L1)] rồi chọn Unit/Phần.',
      '2. Ở hộp nhập PIN, bấm nút đen [🔮 DÙNG GƯƠNG TIỀN TRI SOI NHÁP] nằm ngay dưới ô PIN.',
      '3. Soi trọn 100% câu hỏi đề thật (0 Vàng, không tính điểm) rồi hãy nhập PIN thi thật để ăn trọn 10/10!'
    ],
    jumpAct: 'jumpToL1Pick', jumpLabel: '⚔️ TỚI CHỌN BÀI THI L1 NGAY'
  },
  ITM3: {
    title: '🛡️ CÁCH DÙNG: HỘ THỂ KIM CHUNG',
    where: 'Dùng trong Phòng Phục Thù Sổ Đen (Hình Bộ) để đỡ 3 đòn phạt -300V.',
    steps: [
      '1. Vào [⚖️ HÌNH BỘ] ôn nhanh các từ Sổ Đen rồi bấm [⚔️ VÀO PHÒNG PHỤC THÙ].',
      '2. Hệ thống tự hỏi mang theo Hộ Thể Kim Chung — bấm [MANG VÀO].',
      '3. Khi vào thi, 3 lần gõ sai đầu tiên sẽ được Kim Chung đỡ trọn (0 bị trừ -300V/lần)!'
    ],
    jumpAct: 'openBB', jumpLabel: '⚖️ TỚI HÌNH BỘ NGAY'
  },
  ITM4: {
    title: '❄️ CÁCH DÙNG: BÙA NGƯNG ĐỌNG',
    where: 'Dùng ngay sau khi vừa soi nháp bằng Gương Tiền Tri.',
    steps: [
      '1. Vào soi nháp đề L1 bằng [🔮 Gương Tiền Tri].',
      '2. Sau khi xem xong thứ tự câu hỏi, bật Bùa Ngưng Đọng để giữ nguyên 100% thứ tự đề lúc thi thật.'
    ],
    jumpAct: 'jumpToL1Pick', jumpLabel: '⚔️ TỚI PHÒNG THI L1 NGAY'
  },
  LOUPE: {
    title: '🔍 CÁCH DÙNG: KÍNH LÚP HỌC GIẢ',
    where: 'Dùng ngay trong lúc làm bài Tự Luyện hoặc Phòng Phục Thù Hình Bộ (không dùng ở Thi L1).',
    steps: [
      '1. Vào Tự Luyện (Lần 2+) hoặc Phòng Phục Thù Sổ Đen.',
      '2. Gặp câu khó nhớ, bấm nút [🔍 KÍNH LÚP] ngay bên dưới ô nhập đáp án.',
      '3. Kính Lúp sẽ hé lộ 2 chữ cái đầu + phát loa đọc mẫu giúp bạn gõ chuẩn xác!'
    ],
    jumpAct: 'openBB', jumpLabel: '⚖️ TỚI HÌNH BỘ NGAY'
  },
  STREAK: {
    title: '🩹 CÁCH DÙNG: BÙA VÁ CHUỖI NGÀY',
    where: 'Tự động kích hoạt bảo vệ chuỗi ngày chuyên cần khi bạn lỡ nghỉ 1 ngày.',
    steps: [
      '1. Chỉ cần giữ sẵn Bùa Vá Chuỗi trong Balo.',
      '2. Nếu lỡ quên vào học đúng 1 ngày, hôm sau đăng nhập chuỗi Chuyên Cần sẽ tự được nối lại để không mất Rương Chuỗi 3 Ngày!'
    ],
    jumpAct: '', jumpLabel: ''
  },
  SP_KIM2: {
    title: '⚡ CÁCH DÙNG: KIM — CANG PHẢN PHỆ (BẪY NGẦM)',
    where: 'Bẫy tự động kích hoạt 24/7 ngay khi nằm trong Balo!',
    steps: [
      '1. Bạn KHÔNG cần bấm kích hoạt — cứ để sẵn trong Balo là bẫy đã gài kín 100%.',
      '2. Ngay khi có ai đánh lén bằng Kim Châm hoặc Phá Giáp, Kim Cang Phản Phệ tự nổ: chặn đòn, lật mặt thủ phạm & hút ngược +2.000V!',
      '3. Có thể ghép chung với Bùa Bình An + Thổ Độn trong Balo để tạo [Thần Giáp Bất Bại Võ Lâm] cực mạnh!'
    ],
    jumpAct: '', jumpLabel: ''
  },
  SP_KIM3: {
    title: '🏅 CÁCH DÙNG: KIM — BÀI TRẠNG NGUYÊN',
    where: 'Trang bị ngay trước khi bấm Mở Phong Ấn Thi Lần 1.',
    steps: [
      '1. Chọn Unit muốn thi Lần 1 ở khung [⚔️ LÔI ĐÀI QUYẾT TỬ].',
      '2. Ở hộp nhập PIN, tick chọn ô [🏅 Dùng Kim — Bài Trạng Nguyên].',
      '3. Đạt >= 9.5đ & 0 rời Tab để nhận x2 toàn bộ thưởng Combo (thêm tới +2.200V)!'
    ],
    jumpAct: 'jumpToL1Pick', jumpLabel: '⚔️ TỚI CHỌN BÀI THI L1 NGAY'
  },
  SP_HOA2: {
    title: '🔥 CÁCH DÙNG: HỎA — PHỤNG LIÊN TRẢM',
    where: 'Trang bị ngay trước khi bấm Mở Phong Ấn Thi Lần 1.',
    steps: [
      '1. Chọn Unit muốn thi Lần 1 ở khung [⚔️ LÔI ĐÀI QUYẾT TỬ].',
      '2. Ở hộp nhập PIN, tick chọn ô [🔥 Dùng Hỏa — Phụng Liên Trảm].',
      '3. Trong lúc thi, nếu lỡ gõ sai 1 câu vẫn được giữ nguyên chuỗi Combo không bị tụt về 0!'
    ],
    jumpAct: 'jumpToL1Pick', jumpLabel: '⚔️ TỚI CHỌN BÀI THI L1 NGAY'
  },
  SP_THO3: {
    title: '⏳ CÁCH DÙNG: THỔ — SƠN ĐỊNH THỜI (+45s)',
    where: 'Bấm trực tiếp ngay bên trong Phòng Thi (áp dụng cho cả Thi L1, Tự Luyện & Hình Bộ).',
    steps: [
      '1. Khi đang ở trong Phòng Thi và gặp câu Word Form dài sắp hết giờ.',
      '2. Bấm nút [⏳ +45s] hiện ngay trên thanh đồng hồ đếm ngược.',
      '3. Hệ thống lập tức bơm thêm +45 giây cho câu đó (dùng tối đa 2 lần/bài thi)!'
    ],
    jumpAct: 'jumpToL1Pick', jumpLabel: '⚔️ TỚI CHỌN BÀI THI L1 NGAY'
  },
  SP_THUY2: {
    title: '👁️ CÁCH DÙNG: THỦY — NGUYỆT THIÊN NHÃN',
    where: 'Dùng ngay bên trong Phòng Phục Thù Hình Bộ hoặc Tự Luyện (cấm dùng ở Thi L1).',
    steps: [
      '1. Vào [⚖️ HÌNH BỘ] bấm Phục Thù (hoặc vào Tự Luyện Lần 2+).',
      '2. Gặp từ khó, bấm nút [👁️ THIÊN NHÃN] ngay trong màn hình thi.',
      '3. Hiện khung chữ đầu–cuối + phát loa đọc chuẩn (mỗi bùa dùng được 3 lượt soi)!'
    ],
    jumpAct: 'openBB', jumpLabel: '⚖️ TỚI HÌNH BỘ NGAY'
  }
};

function openSituationalGuide_(itemId) {
  var g = SITUATIONAL_GUIDES_S16[itemId];
  if (!g) { AppUI.toast('Vật phẩm này tự động phát huy tác dụng đúng tình huống!'); return; }
  var kidExtra = (typeof renderKidGuideBoxHtml_ === 'function') ? renderKidGuideBoxHtml_(itemId, true) : '';
  var body = '<div style="display:flex;gap:12px;align-items:center;margin-bottom:10px;">' +
    s16ItemIconHtml(itemId, 'mkt-ic-lg') +
    '<div><div style="font-size:13px;font-weight:900;color:#1e3a8a;">📍 NƠI SỬ DỤNG:</div><div style="font-size:13.5px;font-weight:800;color:#0f172a;">' + escapeHtml(g.where) + '</div></div></div>' +
    kidExtra +
    '<div class="neo-card" style="margin-top:9px;margin-bottom:0;background:#fffbeb;border-color:#d97706;font-size:13px;font-weight:800;line-height:1.65;color:#111;">' +
      '<div style="color:#9a3412;margin-bottom:4px;">✅ LÀM THEO ĐÚNG 3 BƯỚC SAU:</div>' +
      g.steps.map(function (s) { return '<div>' + escapeHtml(s) + '</div>'; }).join('') +
    '</div>';
  var jBtn = g.jumpAct === 'openBB' ? ('<button class="btn btn-red" style="flex:1;" data-act="openBB">' + g.jumpLabel + '</button>')
    : (g.jumpAct === 'jumpToL1Pick' ? ('<button class="btn btn-red" style="flex:1;" data-act="jumpToL1Pick">' + g.jumpLabel + '</button>') : '');
  var foot = jBtn + '<button class="btn btn-sm" style="background:#fff;" data-act="openBalo">← QUAY LẠI BALO</button>';
  AppUI.openModal(g.title, body, '#1e3a8a', '#fef08a', foot);
}

function getShopPayloadForItem_(itemId) {
  if (itemId === 'ITM1' || itemId === 'ITM2' || itemId === 'ITM3' || itemId === 'ITM5') {
    return { mode: 'studyAction', action: 'buyBasicItem', studentId: AppState.studentId, itemId: itemId };
  }
  if (itemId === 'LOUPE' || itemId === 'STREAK' || itemId === 'SP_DAIXA') {
    return { mode: 'economyAction', action: 'buyExtraItem', studentId: AppState.studentId, itemId: itemId, storeOnly: true };
  }
  if (itemId.indexOf('PEACE_') === 0 || itemId === 'SP_REFLECT7D' || itemId === 'SP_BREAK' || itemId === 'SP_SPY_CHECK') {
    return { mode: 'bossTetAction', action: 'buyBaloItem', studentId: AppState.studentId, itemId: itemId };
  }
  return { mode: 'pvpAction', action: 'buySpell', studentId: AppState.studentId, spellId: itemId };
}

function buildDirectBaloUsePromise_(uid) {
  if (uid === 'COMBO_PVP') return ApiClient.post({ mode: 'bossTetAction', action: 'useSuperComboPvp', studentId: AppState.studentId });
  if (uid === 'ITM2' || uid === 'ITM5') return ApiClient.post({ mode: 'studyAction', action: 'useBasicItem', studentId: AppState.studentId, itemId: uid });
  if (uid === 'SP_DAIXA') return ApiClient.post({ mode: 'economyAction', action: 'useExtraItem', studentId: AppState.studentId, itemId: 'SP_DAIXA' });
  if (uid === 'SP_MOC3') return ApiClient.post({ mode: 'pvpAction', action: 'useSpellFromBalo', studentId: AppState.studentId, spellId: 'SP_MOC3' });
  if (uid === 'SP_THUY3' || uid === 'SP_THO1' || uid === 'SP_THUY1') return ApiClient.post({ mode: 'pvpAction', action: 'castSpell', studentId: AppState.studentId, spellId: uid, fromBalo: true });
  if (uid.indexOf('PEACE_') === 0) return ApiClient.post({ mode: 'bossTetAction', action: 'buyPeace', studentId: AppState.studentId, tierId: uid, fromBalo: true });
  if (uid === 'SP_REFLECT7D') return ApiClient.post({ mode: 'bossTetAction', action: 'buyReflect7d', studentId: AppState.studentId, fromBalo: true });
  if (uid === 'SP_SPY_CHECK') return ApiClient.post({ mode: 'bossTetAction', action: 'spyCheck', studentId: AppState.studentId, fromBalo: true });
  return Promise.resolve({ status: 'error', message: 'Không hỗ trợ vật phẩm: ' + uid });
}

async function handleBaloActionClick(act, el) {
  var WRITES = { buyShopToBalo: 1, useBaloAnyItem: 1, confirmExecBaloUse: 1, buyQuestChest: 1, buyVipChest: 1, openVipChestFromBalo: 1 };
  if (AppState.impersonating && AppState.impReadOnly && WRITES[act]) { AppUI.toast('Đang khóa CHỈ ĐỌC! Bấm [CHỈ ĐỌC] trên thanh vàng để mở Test.'); return true; }

  if (act === 'jumpToL1Pick') {
    AppUI.closeModal();
    AppState.arenaStep = 'units'; AppState.arenaMode = 'test'; AppState.arenaSubj = 'vocab';
    goScreen('arena');
    AppUI.toast('Chọn Unit/Phần muốn Thi L1 để mang Pháp Bảo từ Balo vào nhé!');
    return true;
  }

  if (act === 'buyShopToBalo') {
    var bId = el.getAttribute('data-id'), ck = el.getAttribute('data-ck') || '', fb = parseInt(el.getAttribute('data-fb'), 10) || 1500;
    if (!bId) return true;
    BaloVltkState.justBoughtId = bId;
    runOptimisticShopBuy(el, bId, ck, fb, getShopPayloadForItem_(bId), true);
    return true;
  }

  if (act === 'buyQuestChest') {
    var oldQ = el.textContent; el.disabled = true; el.textContent = '⏳ ĐANG MUA...'; AppUI.toast('🟡 Đang mua Rương Nhiệm Vụ cất vào Balo...', 5000);
    try {
      var rQ = await ApiClient.post({ mode: 'chestAction', action: 'buyQuestChest', studentId: AppState.studentId });
      if (rQ && rQ.status === 'ok') {
        syncGoldAndInvFromRes(rQ);
        if (rQ.chestState && AppState.pvpState) AppState.pvpState.chestState = rQ.chestState;
        if (typeof spawnBuyWowFx === 'function') spawnBuyWowFx(el, rQ.goldDelta, '🟡 +1 RƯƠNG');
        AppUI.toast(rQ.message);
        if (AppState.inMarketModal) renderMarketBody(); else if (typeof openBaloVltkModal === 'function') openBaloVltkModal('chests');
        renderCurrentScreen();
      } else AppUI.toast((rQ && rQ.message) || 'Không mua được Rương!');
    } finally { if (el) { el.disabled = false; el.textContent = oldQ; } }
    return true;
  }
  if (act === 'buyVipChest') {
    var tv = el.getAttribute('data-tier') || 'VIP2', oldV = el.textContent; el.disabled = true; el.textContent = '⏳ ĐANG MUA...'; AppUI.toast('👑 Đang mua Rương Hoàng Gia VIP cất vào Balo...', 5000);
    try {
      var rV = await ApiClient.post({ mode: 'chestAction', action: 'buyVipChest', tier: tv, studentId: AppState.studentId });
      if (rV && rV.status === 'ok') {
        syncGoldAndInvFromRes(rV);
        if (rV.chestState && AppState.pvpState) AppState.pvpState.chestState = rV.chestState;
        if (typeof spawnBuyWowFx === 'function') spawnBuyWowFx(el, rV.goldDelta, '👑 +1 RƯƠNG');
        AppUI.toast(rV.message);
        if (AppState.inMarketModal) renderMarketBody(); else if (typeof openBaloVltkModal === 'function') openBaloVltkModal('chests');
        renderCurrentScreen();
      } else AppUI.toast((rV && rV.message) || 'Không mua được Rương VIP!');
    } finally { if (el) { el.disabled = false; el.textContent = oldV; } }
    return true;
  }
  if (act === 'openVipChestFromBalo') {
    var tv2 = el.getAttribute('data-tier') || 'VIP2';
    runNewChestAnimStage_({ mode: 'chestAction', action: 'openVipChest', tier: tv2, fromBalo: true, studentId: AppState.studentId }, 'ĐANG KHAI MỞ RƯƠNG ' + (tv2 === 'VIP3' ? 'ĐẾ VƯƠNG CHÍ TÔN...' : 'PHÚ HÀO...'));
    return true;
  }

  if (act === 'useBaloAnyItem') {
    var uid = el.getAttribute('data-id'), inv = (AppState.profile && AppState.profile.inventory) || {};
    var qty = parseInt(inv[uid], 10) || 0;
    if (qty < 1) { AppUI.toast('Balo không còn vật phẩm này!'); return true; }
    if (SITUATIONAL_GUIDES_S16[uid]) { openSituationalGuide_(uid); return true; }

    if (uid === 'SP_KIM1' || uid === 'SP_MOC1' || uid === 'SP_MOC2' || uid === 'SP_HOA1' || uid === 'SP_THO2') {
      AppState.usingFromBalo = true; openTargetPickerModal(uid); return true;
    }
    if (uid === 'SP_BREAK') { AppState.usingFromBalo = true; openArmorBreakPicker_(); return true; }
    if (uid === 'SP_HOA3') {
      AppState.usingFromBalo = true;
      AppUI.openModal('📢 HỎA LONG CHIẾU THƯ (DÙNG TỪ BALO • 0V)', '<textarea id="s16ShoutTxt" maxlength="80" class="inp" style="height:84px;" placeholder="Nhập lời chúc hoặc khẩu hiệu <= 80 ký tự..."></textarea>', '#ea580c', '#fff', '<button class="btn btn-red" style="width:100%;" data-act="sendShout">📢 PHÁT LOA PHƯỜNG NGAY</button>');
      return true;
    }

    var meta = (typeof getBaloCatalog_ === 'function') ? getBaloCatalog_().find(function (x) { return x.id === uid; }) : null;
    var nm = (meta && meta.name) || uid;
    if (typeof openRichUseConfirmModal_ === 'function') {
      openRichUseConfirmModal_(uid, nm, qty, (typeof getBaloUseBtnLabel_ === 'function') ? getBaloUseBtnLabel_(uid, 'NOW') : '⚡ KÍCH HOẠT NGAY!');
      return true;
    }
  }

  if (act === 'confirmExecBaloUse') {
    var uid2 = el.getAttribute('data-id'), meta2 = (typeof getBaloCatalog_ === 'function') ? getBaloCatalog_().find(function (x) { return x.id === uid2; }) : null;
    var nm2 = (meta2 && meta2.name) || uid2;
    AppUI.closeModal();
    if (uid2 === 'SP_SPY_CHECK') {
      AppUI.toast('🕵️ Đang triệu hồi Mật Thám kiểm tra hồ sơ 72h...', 6000);
      var rSpy = await buildDirectBaloUsePromise_('SP_SPY_CHECK');
      if (rSpy && rSpy.status === 'ok') { syncGoldAndInvFromRes(rSpy); renderSpyCheckReportModal_(rSpy); renderCurrentScreen(); }
      else AppUI.toast((rSpy && rSpy.message) || 'Không gọi được Mật Thám!');
      return true;
    }
    openRichUseStageAndResult_(uid2, nm2, function () { return buildDirectBaloUsePromise_(uid2); }, null);
    return true;
  }
  return false;
}
