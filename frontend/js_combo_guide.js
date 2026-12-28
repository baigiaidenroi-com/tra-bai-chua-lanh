// =========================================================================
// FILE: js_combo_guide.js | DU AN: TRA BAI CHUA LANH S16 (V16.15.8-HOANG-CUNG)
// MO TA: 3 Bo Combo 3 Mon (San Diem 10 · Khac Tinh So Den · Bat Bai Vo Lam),
//        Nut [🔥 GHEP COMBO 3] tao 3 SIEU VAT PHAM dua vao Balo + Nhac thieu
//        manh [+ MUA NOT] 0ms + Cam Nang Huong Dan Full A-Z.
// =========================================================================

var COMBO_SETS_S16 = [
  {
    id: 'C_TEN', name: '🔥 BỘ SĂN ĐIỂM 10 (THI L1)', bg: '#fff7ed', border: '#ea580c', color: '#9a3412',
    outId: 'COMBO_TEN', outName: 'Ấn Thiên Đỉnh Trạng Nguyên',
    eff2: 'Xài lẻ 2–3 món: +15% Vàng, cứu sai 1 câu, đủ 3/3 (>=9.5đ) tặng 1 Rương.',
    eff3: 'GHÉP 3 THÀNH SIÊU ẤN: +25% Vàng, cứu sai TỚI 2 CÂU, x1.5 Trạng Nguyên & đạt >=9.5đ tặng cả 1 Rương Nhiệm Vụ + 1 Chìa Khóa!',
    pieces: [
      { id: 'ITM1', alts: ['ITM1'], n: '🔮 Gương Tiền Tri', buyKind: 'basic', costK: 'ITM1_COST', fb: 2000 },
      { id: 'SP_KIM3', alts: ['SP_KIM3'], n: '🏅 Kim — Bài Trạng Nguyên', buyKind: 'spell', costK: 'SP_KIM3_COST', fb: 1500 },
      { id: 'SP_HOA2', alts: ['SP_HOA2'], n: '🔥 Hỏa — Phụng Liên Trảm', buyKind: 'spell', costK: 'SP_HOA2_COST', fb: 2000 }
    ]
  },
  {
    id: 'C_REV', name: '⚖️ BỘ KHẮC TINH SỔ ĐEN (HÌNH BỘ)', bg: '#f0fdf4', border: '#16a34a', color: '#166534',
    outId: 'COMBO_REV', outName: 'Pháp Đỉnh Thanh Tẩy Sổ Đen',
    eff2: 'Xài lẻ 2–3 món: Đỡ 3 đòn sai, 3 lượt soi, thưởng +200V→+250V/từ.',
    eff3: 'GHÉP 3 THÀNH PHÁP ĐỈNH: Đỡ tới 5 ĐÒN SAI (0 mất Vàng), 5 lượt soi gợi ý, thưởng +300V/từ & tặng +1 lượt Phục Thù miễn phí!',
    pieces: [
      { id: 'ITM3', alts: ['ITM3'], n: '🛡️ Hộ Thể Kim Chung', buyKind: 'basic', costK: 'ITM3_COST', fb: 1000 },
      { id: 'SP_THUY2', alts: ['SP_THUY2'], n: '👁️ Thủy — Nguyệt Thiên Nhãn', buyKind: 'spell', costK: 'SP_THUY2_COST', fb: 1200 },
      { id: 'LOUPE', alts: ['LOUPE'], n: '🔍 Kính Lúp Học Giả', buyKind: 'extra', costK: 'LOUPE_COST', fb: 800 }
    ]
  },
  {
    id: 'C_PVP', name: '⚔️ BỘ BẤT BẠI VÕ LÂM (PHÒNG THỦ)', bg: '#faf5ff', border: '#7c3aed', color: '#581c87',
    outId: 'COMBO_PVP', outName: 'Thần Giáp Bất Bại Võ Lâm',
    eff2: 'Xài lẻ: 3 Giáp 75% (3 ngày) + phản đòn hút +2.000V.',
    eff3: 'GHÉP 3 THÀNH THẦN GIÁP: 5 Lớp Giáp Chí Tôn (85%) + Miễn Thuế 7 Ngày + Phản Chấn hút +2.500V/lần & tự hồi +1 Giáp (tối đa 6 Giáp)!',
    pieces: [
      { id: 'PEACE_3D', alts: ['PEACE_3D', 'PEACE_7D', 'PEACE_1D'], n: '🧿 Bùa Bình An (Balo)', buyKind: 'balo', costK: 'PEACE_3D_COST', fb: 8500 },
      { id: 'SP_KIM2', alts: ['SP_KIM2'], n: '⚡ Kim — Cang Phản Phệ', buyKind: 'spell', costK: 'SP_KIM2_COST', fb: 1800 },
      { id: 'SP_THO1', alts: ['SP_THO1', 'SP_REFLECT7D', 'SP_THUY3'], n: '🪨 Thổ Độn / Phản Chấn / Hoãn Thuế', buyKind: 'spell', costK: 'SP_THO1_COST', fb: 2000 }
    ]
  }
];

function evalComboOwnershipFE_(setObj) {
  var inv = (AppState.profile && AppState.profile.inventory) || {};
  var bf = (AppState.pvpState && AppState.pvpState.activeBuffs) || {};
  var have = [], miss = [], bagOkCnt = 0;
  setObj.pieces.forEach(function (pc) {
    var ok = false, inBag = false, note = '';
    var alts = pc.alts || [pc.id];
    for (var i = 0; i < alts.length; i++) {
      var k = alts[i], q = parseInt(inv[k], 10) || 0;
      if (q > 0) { ok = true; inBag = true; note = 'x' + q; break; }
    }
    if (!ok && pc.id === 'ITM1' && (parseInt(inv._spiedUntil, 10) || 0) > Date.now()) { ok = true; note = 'Đã soi'; }
    if (!ok && pc.id === 'PEACE_3D' && bf.peaceShield && bf.peaceShield.hp > 0 && bf.peaceShield.expMs > Date.now()) { ok = true; note = bf.peaceShield.hp + ' Giáp đang bật'; }
    if (!ok && pc.id === 'SP_KIM2' && bf.reflect7dUntil && bf.reflect7dUntil > Date.now()) { ok = true; note = 'Đang bật 7N'; }
    if (inBag) bagOkCnt++;
    if (ok) have.push({ pc: pc, note: note, inBag: inBag }); else miss.push(pc);
  });
  var superQty = parseInt(inv[setObj.outId], 10) || 0;
  return { have: have, miss: miss, total: setObj.pieces.length, cnt: have.length, canCraft: bagOkCnt >= setObj.pieces.length, superQty: superQty };
}

function renderOneComboCard_(setObj, ctx) {
  var st = evalComboOwnershipFE_(setObj), gold = (AppState.profile && AppState.profile.gold) || 0;
  var full = st.cnt >= st.total, twoOk = st.cnt >= 2;
  var statusPill = st.canCraft ? '<span class="pill" style="background:#dc2626;color:#fef08a;">🔥 SẴN SÀNG GHÉP 3!</span>'
    : (full ? '<span class="pill" style="background:#16a34a;color:#fff;">✅ ĐỦ BỘ ' + st.cnt + '/' + st.total + '!</span>'
      : (twoOk ? '<span class="pill" style="background:#eab308;color:#111;">⚡ ' + st.cnt + '/' + st.total + ' (THIẾU 1 MẢNH!)</span>'
        : '<span class="pill" style="background:#111;color:#facc15;">' + st.cnt + '/' + st.total + ' MÓN</span>'));
  var haveHtml = st.have.map(function (h) {
    return '<span class="pill" style="background:#dcfce7;color:#166534;font-size:11px;">✓ ' + escapeHtml(h.pc.n) + (h.note ? (' (' + h.note + ')') : '') + '</span>';
  }).join(' ');
  var missHtml = st.miss.map(function (m) {
    var pr = (typeof getEffectivePriceFE === 'function') ? getEffectivePriceFE(getRuleNum(m.costK, m.fb), true, true, m.id).finalPrice : getRuleNum(m.costK, m.fb);
    return '<button class="btn btn-sm ' + (gold < pr ? 'btn-disabled' : 'btn-red') + '" style="padding:4px 8px;font-size:11px;" data-act="comboQuickBuy" data-ctx="' + ctx + '" data-kind="' + m.buyKind + '" data-id="' + m.id + '" data-ck="' + m.costK + '" data-fb="' + m.fb + '">+ MUA NỐT ' + escapeHtml(m.n) + ' (' + fmtGold(pr) + 'V)</button>';
  }).join(' ');

  var craftBtn = st.canCraft
    ? '<div style="margin-top:8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:#fff;border:2.5px solid #ea580c;border-radius:10px;padding:7px 9px;">' +
        (typeof s16ItemIconHtml === 'function' ? s16ItemIconHtml(setObj.outId, 'mkt-ic-img') : '') +
        '<div style="flex:1;min-width:160px;font-size:12px;font-weight:900;color:#9a3412;">Đủ cả 3 món trong Balo! Bấm ghép để tạo Siêu Vật Phẩm <span style="color:#dc2626;">[' + escapeHtml(setObj.outName) + ']</span> (0 Vàng)!</div>' +
        '<button class="btn btn-sm combo-craft-btn" data-act="craftComboItem" data-cid="' + setObj.id + '">🔥 GHÉP COMBO 3 NGAY!</button></div>'
    : (st.superQty > 0 ? '<div style="margin-top:6px;"><span class="pill" style="background:#fef08a;color:#9a3412;border-color:#ea580c;">👑 Đang có x' + st.superQty + ' [' + escapeHtml(setObj.outName) + '] trong Balo!</span></div>' : '');

  var revChk = (ctx === 'blackbook' && st.cnt >= 2 && !st.superQty)
    ? '<label style="display:flex;gap:8px;align-items:center;margin-top:8px;padding:7px 9px;background:#fff;border:2px solid #16a34a;border-radius:8px;font-size:12.5px;font-weight:900;color:#166534;cursor:pointer;"><input type="checkbox" id="chkRevCombo" checked style="width:17px;height:17px;"> ⚖️ KÍCH HOẠT BỘ KHẮC TINH (' + st.cnt + '/3 món → ' + (st.cnt >= 3 ? '+250V/từ & +1 lượt Phục Thù miễn phí!' : '+200V/từ!') + ')</label>'
    : '';

  return '<div class="neo-card" style="background:' + setObj.bg + ';border-color:' + setObj.border + ';padding:10px 12px;margin-bottom:9px;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:5px;">' +
      '<b style="font-size:13.5px;color:' + setObj.color + ';">' + setObj.name + '</b>' + statusPill +
    '</div>' +
    '<div style="font-size:12px;font-weight:800;color:#334155;line-height:1.45;margin-bottom:6px;">• ' + escapeHtml(setObj.eff2) + '<br>• <b style="color:' + setObj.color + ';">' + escapeHtml(setObj.eff3) + '</b></div>' +
    (haveHtml ? '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px;">' + haveHtml + '</div>' : '') +
    (missHtml ? '<div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">' + missHtml + '</div>' : '') +
    craftBtn + revChk + '</div>';
}

function renderComboNudgeHtml(ctx) {
  if (typeof isStudentPreviewMode === 'function' && isStudentPreviewMode()) return '';
  if (ctx === 'l1_lobby') return renderOneComboCard_(COMBO_SETS_S16[0], 'l1_lobby');
  if (ctx === 'blackbook') return renderOneComboCard_(COMBO_SETS_S16[1], 'blackbook');
  var cards = COMBO_SETS_S16.filter(function (s) { var e = evalComboOwnershipFE_(s); return e.cnt > 0 || e.superQty > 0; });
  if (!cards.length) cards = [COMBO_SETS_S16[0]];
  return '<div style="margin-bottom:8px;">' + cards.map(function (s) { return renderOneComboCard_(s, 'balo'); }).join('') + '</div>';
}

function handleComboClick(act, el) {
  if (act === 'craftComboItem') {
    if (AppState.impersonating && AppState.impReadOnly) { AppUI.toast('Đang khóa CHỈ ĐỌC! Bấm [CHỈ ĐỌC] trên thanh vàng để mở Test.'); return true; }
    var cid = el.getAttribute('data-cid') || '';
    var setObj = COMBO_SETS_S16.find(function (s) { return s.id === cid; });
    if (!setObj) return true;
    if (typeof openCraftSuperComboStage_ === 'function') openCraftSuperComboStage_(cid, setObj.outId, setObj.outName, setObj.eff3);
    return true;
  }
  if (act === 'comboQuickBuy') {
    if (AppState.impersonating && AppState.impReadOnly) { AppUI.toast('Đang khóa CHỈ ĐỌC! Bấm [CHỈ ĐỌC] trên thanh vàng để mở Test.'); return true; }
    var id = el.getAttribute('data-id'), kind = el.getAttribute('data-kind'), ck = el.getAttribute('data-ck'), fb = parseInt(el.getAttribute('data-fb'), 10) || 1000, ctx = el.getAttribute('data-ctx') || 'balo';
    var payload = (typeof getShopPayloadForItem_ === 'function') ? getShopPayloadForItem_(id)
      : (kind === 'basic' ? { mode: 'studyAction', action: 'buyBasicItem', studentId: AppState.studentId, itemId: id }
        : (kind === 'extra' ? { mode: 'economyAction', action: 'buyExtraItem', studentId: AppState.studentId, itemId: id, storeOnly: true }
          : { mode: 'pvpAction', action: 'buySpell', studentId: AppState.studentId, spellId: id }));
    if (typeof runOptimisticShopBuy === 'function') runOptimisticShopBuy(el, id, ck, fb, payload, true);
    setTimeout(function () {
      if (ctx === 'balo' && typeof openBaloModal === 'function') openBaloModal();
      else if (ctx === 'blackbook' && typeof openBlackbookModal === 'function') openBlackbookModal();
      else if (ctx === 'l1_lobby' && AppState.lastL1Unit && typeof openPreTestOrFlashcard === 'function') openPreTestOrFlashcard(AppState.lastL1Unit.u, AppState.lastL1Unit.p);
    }, 90);
    return true;
  }
  return false;
}

// CAM NANG HUONG DAN SU DUNG FULL A-Z (6 NHOM QUY TRINH THAO TAC DON GIAN - DE HIEU - SUC TICH)
function renderFullGuideAtoZHtml() {
  var _sc = function (h) { return (typeof scrubPreviewGold_ === 'function') ? scrubPreviewGold_(h) : h; };
  var detStyle = 'margin-top:8px;border:2.5px solid #111;border-radius:10px;padding:9px 11px;background:#fff;';
  var sumStyle = 'font-weight:900;cursor:pointer;font-size:13.5px;color:#0f172a;';
  var bodyStyle = 'margin-top:7px;font-size:13px;font-weight:700;color:#334155;line-height:1.6;';
  return _sc('<div class="neo-card" style="background:#fefce8;border-color:#d97706;">' +
    '<div style="font-size:15.5px;font-weight:900;color:#9a3412;margin-bottom:4px;">📖 CẨM NANG THAO TÁC APP S16 FULL A–Z (6 NHÓM CHÍNH)</div>' +
    '<div style="font-size:12.5px;font-weight:800;color:#78350f;">Bấm mở từng mục để xem nhanh quy trình từng bước — ngắn gọn, đọc 1 lần là làm được ngay:</div>' +

    '<details open style="' + detStyle + '"><summary style="' + sumStyle + '">1. 📚 HỌC FLASHCARD, ❤️ HỘP KÝ ỨC &amp; TỪ ĐIỂN (ĐANG MỞ)</summary>' +
      '<div style="' + bodyStyle + '">' +
      '<b>• Học thẻ mới:</b> Bấm <b>VÀO HỌC FLASHCARD</b> (hoặc <i>Võ Lâm Tranh Bá → Tàng Kinh Các</i>) → chọn môn (<i>Vocab / Word Form / Prep</i>) → chọn Unit.<br>' +
      '<b>• Lật &amp; Nghe:</b> Chạm giữa thẻ để lật mặt sau xem nghĩa chuẩn từng dòng → bấm <b>🇬🇧 UK</b> hoặc <b>🇺🇸 US</b> để luyện phát âm.<br>' +
      '<b>• Lưu từ khó:</b> Bấm nút trái tim <b>❤️</b> góc dưới trái mặt sau → từ tự lưu vào ô <b>❤️ KÝ ỨC</b> ngoài Sảnh Chính để ôn tập trung.<br>' +
      '<b>• Tra từ nâng cao:</b> Bấm <b>B2 - C LEVEL</b> hoặc <b>PHRASAL VERB</b> trong khung Tiến Độ Tri Thức để xem trọn bộ từ hay ra thi.</div></details>' +

    '<details style="' + detStyle + '"><summary style="' + sumStyle + '">2. 📝 THI LẦN 1, BÙA PHÒNG THI &amp; CẨM Y VỆ</summary>' +
      '<div style="' + bodyStyle + '">' +
      '<b>• Ôn HK1 (Unit 1–6, nền trắng):</b> Vào làm tự do (không cần PIN, không phạt vào Sổ Đen).<br>' +
      '<b>• Thi L1 HK2 (Unit 7+, nền đỏ):</b> Vào <i>Lôi Đài Quyết Tử</i> → chọn bài → nhập mã PIN (riêng thầy cấp) → bấm Mở Đề. Nộp sớm &ge; 24h đạt &ge; 8.0đ nhận thưởng <b>Early Bird</b>!<br>' +
      '<b>• Quy trình dùng Bùa Thi:</b> Mua sẵn ở Chợ Đen → <i>Gương Tiền Tri</i> (soi nháp 100% câu trước khi thi thật) · <i>Bùa Ngưng Đọng</i> (giữ nguyên thứ tự câu vừa soi) · tích chọn <i>Kim — Bài Trạng Nguyên</i> (x2 Combo khi &ge; 9.5đ) &amp; <i>Hỏa — Phụng Liên Trảm</i> (sai 1 câu không đứt Combo) ngay tại Sảnh Kiểm Tra · bấm <i>Linh Đan Tụ Khí</i> trong Balo trước khi thi.<br>' +
      '<b>• Trong phòng thi:</b> Dùng <b>Bàn phím ảo Pro</b> (chạm chèn con trỏ vào bất kỳ chữ nào để sửa bằng <b>◀ ▶ ⌫ DEL</b>); bấm <b>+45S</b> nếu câu dài.<br>' +
      '<b>• Luật Cẩm Y Vệ:</b> Không rời màn hình / Alt+Tab quá 3–4 giây (lần 1–2 giảm 50% thưởng, lần 3 thu bài 0đ).</div></details>' +

    '<details style="' + detStyle + '"><summary style="' + sumStyle + '">3. ⚖️ HÌNH BỘ (PHỤC THÙ NGHIÊM KHẮC) &amp; 👻 SỔ TAY THÙ VẶT</summary>' +
      '<div style="' + bodyStyle + '">' +
      '<b>• Khi nào tính Thuế:</b> Từ sai khi Thi L1 HK2 vào ô đỏ <b>⚖️ HÌNH BỘ</b>. Khi tồn &ge; 5 từ sẽ bắt đầu tính Thuế mỗi ngày → diệt xuống dưới 5 từ là ngưng Thuế ngay!<br>' +
      '<b>• Quy trình Phục Thù Sổ Đen (2 bước):</b><br>' +
      '&nbsp;&nbsp;1. Mở <b>⚖️ HÌNH BỘ</b> → chạm từng thẻ từ sai để ôn thật thuộc mặt chữ &amp; nghe loa trước khi vào thi.<br>' +
      '&nbsp;&nbsp;2. Bấm <b>⚔️ VÀO PHÒNG PHỤC THÙ</b>: gõ ĐÚNG được xóa vĩnh viễn + nhận thưởng; <b>gõ SAI BỊ PHẠT TRỪ VÀNG!</b> Muốn đỡ 3 đòn sai đầu tiên, hãy mua sẵn <b>🛡️ Hộ Thể Kim Chung</b> (hoặc dùng thêm <i>🔍 Kính Lúp</i> &amp; <i>👁️ Thiên Nhãn</i>). Chỉ miễn trừ khi ví &le; 0 hoặc được bạn tặng <i>💚 Mộc — Diệp Cứu Viện</i>.<br>' +
      '<b>• Bùa cứu gấp &amp; 👻 Sổ Tay Thù Vặt:</b> Dùng <i>Hoãn Thuế 72h</i> / <i>Thánh Chỉ Ân Xá</i> / <i>Đại Xá</i> để cắt thuế ngay. Lưu ý: từ xóa bằng Thánh Chỉ/Đại Xá sẽ chuyển sang <b>Sổ Tay Thù Vặt</b> — sau <b>2–5 lần đăng nhập</b> Thái Phó sẽ bất ngờ khảo lại (chỉ được xin khất 1 lần; gõ đúng xóa hẳn, gõ sai văng lại Hình Bộ!).</div></details>' +

    '<details style="' + detStyle + '"><summary style="' + sumStyle + '">4. 🏪 CHỢ ĐEN, 3 RƯƠNG · 1 CHÌA, VIP, FLASH SALE &amp; 3 COMBO</summary>' +
      '<div style="' + bodyStyle + '">' +
      '<b>• Săn Flash Sale (17h30–19h00 &amp; 19h30–21h00):</b> Mở <b>🏪 CHỢ ĐEN</b> — mỗi khung giờ giảm sốc 3 món (-35% → -45%, có cả 🗝️ Chìa Khóa); ngoài giờ vàng luôn hé lộ trước 3 món sắp giảm.<br>' +
      '<b>• Quy trình 3 Loại Rương (Tab 5 Rương &amp; Quỹ):</b><br>' +
      '&nbsp;&nbsp;• <b>🟢 Rương Chuyên Cần (Miễn phí, giữ tối đa 5):</b> Học &ge; 1 bài/ngày +1 Rương, chuỗi 3 ngày +1 Rương → vào Tab 5 bấm <b>Mở Miễn Phí</b>.<br>' +
      '&nbsp;&nbsp;• <b>🟡 Rương Nhiệm Vụ (Giữ tối đa 3):</b> Xong trọn 1 môn Unit HK2 / 3 bài L1 &ge; 9.0đ / diệt 5 từ Hình Bộ → mở bằng <b>🗝️ 1 Chìa Khóa Hoàng Gia</b> (VIP càng cao % đồ Hiếm càng lớn, VIP 3 xóa sạch 0% ô cơ bản!) hoặc bấm <i>Đổi nhanh không cần Chìa</i>.<br>' +
      '&nbsp;&nbsp;• <b>👑 Rương Hoàng Gia VIP (0 cần Chìa):</b> Mua mở ngay cho VIP 2 (Phú Hào) &amp; VIP 3 (Đế Vương) — bấm <b>XEM %</b> để xem bảng xác suất minh bạch.<br>' +
      '<b>• 3 Bộ Combo Kim Cương (Dùng lẻ vẫn tốt, đủ Bộ bật Siêu Hiệu Ứng):</b><br>' +
      '&nbsp;&nbsp;• <b>🔥 Bộ Săn Điểm 10 (L1):</b> <i>Gương + Kim — Bài Trạng Nguyên + Hỏa — Phụng Liên Trảm</i> → 2/3 món +15% thưởng; 3/3 món (&ge;9.5đ) x1.5 Trạng Nguyên + tặng 1 🟡 Rương Nhiệm Vụ!<br>' +
      '&nbsp;&nbsp;• <b>⚖️ Bộ Khắc Tinh (Hình Bộ):</b> <i>Kim Chung + Thiên Nhãn + Kính Lúp</i> → 2/3 món tăng thưởng/từ; 3/3 món tăng tối đa + thêm 1 lượt Phục Thù miễn phí trong ngày!<br>' +
      '&nbsp;&nbsp;• <b>⚔️ Bộ Bất Bại (PvP):</b> <i>Bùa Bình An + Kim — Cang Phản Phệ / Phản Chấn</i> → phản đòn thành công tự hồi +1 Lớp Giáp!<br>' +
      '&nbsp;&nbsp;💡 Mở <b>BALO HÀNH TRANG</b> thấy ngay thanh nhắc thiếu mảnh kèm nút <b>[+ MUA NỐT]</b>; đồ dư có thể bấm <b>💰 BÁN</b> thu hồi; muốn tặng bạn bấm <b>🎁 MUA ĐỒ TẶNG BẠN THÂN</b> trên đầu Chợ Đen.</div></details>' +

    '<details style="' + detStyle + '"><summary style="' + sumStyle + '">5. 🏺 TỤ BẢO BỒN, 🎫 THIÊN CƠ, ⚔️ VÕ LÂM &amp; 🧧 SỰ KIỆN TẾT</summary>' +
      '<div style="' + bodyStyle + '">' +
      '<b>• 🏺 Tụ Bảo Bồn Hoàng Gia:</b> Bấm <b>Đột Kích</b> rồi gõ đúng 100% từ vựng để phá khóa rinh giải lớn &amp; ghim tên vào <b>Top 3 Đại Hiệp Phá Kho</b>; bấm <b>📜 Sổ Kê Khai Lộc Khố</b> để xem dòng tiền công khai.<br>' +
      '<b>• 🎫 Kim Bảng Thiên Cơ (00–99):</b> Vào <i>Chợ Đen → Tab 5</i> nhập cặp số 2 chữ số (tối đa 3 vé/tuần) → cuống vé vàng hiện ngay; cuối tuần Thầy quay số chia Quỹ.<br>' +
      '<b>• ⚔️ Võ Lâm &amp; Công–Thủ:</b> Vào <i>Chợ Đen → Tab 2</i> mua khiên thủ (<i>Bình An, Chiến Giáp Đế Vương 14N, Phản Chấn 7N, Phản Phệ</i>) hoặc bùa công/soi (<i>Kim — Châm, Phá Giáp Hỏa Tiễn, Thủy — Kính soi mặt, Mật Thám 2 chiều, Song Tu, Cứu Viện</i>). Bấm nút <b>⚔️ VÕ LÂM</b> ở Bảng 2 Cột để đấu <i>Lôi Đài 1v1</i>, nhặt <i>Mưa Lì Xì</i> &amp; xem <i>Mật Án 72h</i>.<br>' +
      '<b>• 🧧 Sự Kiện Tết:</b> Mỗi ngày bấm <b>🌸 Hái Lộc</b> 1 lần trả lời 1 từ nhận Lì Xì, hoặc gửi <i>Pháo Hoa / Bao Lì Xì Tết</i> cho bạn.</div></details>' +

    '<details style="' + detStyle + '"><summary style="' + sumStyle + '">6. 🎓 CỔNG PHỤ HUYNH (AI CHẤM PHẠT), 🌿 MÁY YẾU &amp; 🐞 BÁO LỖI</summary>' +
      '<div style="' + bodyStyle + '">' +
      '<b>• 🎓 Nút PH (Cổng Phụ Huynh):</b> Bấm nút xanh lá <b>PH</b> góc trên cùng để Ba/Mẹ xem biểu đồ IELTS, Học Bạ chi tiết và vào <b>Sổ Tay Viết Phạt</b> chụp ảnh vở viết tay gửi cho <b>AI chấm tự động</b>.<br>' +
      '<b>• 🌿 Nút LITE (Chế độ Máy Yếu):</b> Điện thoại RAM yếu/lag? Bấm nút xanh dương <b>LITE</b> trên thanh đầu để xem 6 mục tinh giản &amp; bật chế độ siêu mượt (giữ nguyên 100% quyền lợi học).<br>' +
      '<b>• 🐞 Nút LỖI (Báo Lỗi 1 Chạm):</b> Gặp lỗi hiển thị, sai từ vựng hoặc lỗi khác? Bấm nút cam <b>🐞 LỖI</b> → chọn phân loại (hoặc chọn <i>Lỗi khác</i> để tự gõ) → gửi kèm ảnh chụp cho Thầy Tiến xử lý ngay!</div></details>' +
    '</div>');
}
