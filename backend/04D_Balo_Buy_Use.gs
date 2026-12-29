// =========================================================================
// FILE: 04D_Balo_Buy_Use.gs | DU AN: TRA BAI CHUA LANH S16 (V16.15.8-HOANG-CUNG)
// MO TA: Cong Mua-Cat-Balo thong nhat cho 100% Vat Pham Cho Den + Dong Co
//        GHEP COMBO 3 -> 3 SIEU VAT PHAM (An Thien Dinh Trang Nguyen,
//        Phap Dinh Thanh Tay So Den, Than Giap Bat Bai Vo Lam).
// =========================================================================

var BaloShopS16 = (function () {
  function getCatalog_(rules) {
    var r = rules || {};
    return {
      SP_KIM1: { n: 'Kim — Châm Trích Lộc', c: parseInt(r.SP_KIM1_COST, 10) || 2500, onKey: 'SP_KIM1_ON' },
      SP_KIM2: { n: 'Kim — Cang Phản Phệ', c: parseInt(r.SP_KIM2_COST, 10) || 1800, onKey: 'SP_KIM2_ON' },
      SP_KIM3: { n: 'Kim — Bài Trạng Nguyên', c: parseInt(r.SP_KIM3_COST, 10) || 1500, onKey: 'SP_KIM3_ON' },
      SP_MOC1: { n: 'Mộc — Liên Song Tu', c: parseInt(r.SP_MOC1_COST, 10) || 1500, onKey: 'SP_MOC1_ON' },
      SP_MOC2: { n: 'Mộc — Diệp Cứu Viện', c: parseInt(r.SP_MOC2_COST, 10) || 1000, onKey: 'SP_MOC2_ON' },
      SP_MOC3: { n: 'Mộc — Linh Khai Ngục', c: parseInt(r.SP_MOC3_COST, 10) || 1200, onKey: 'SP_MOC3_ON' },
      SP_THUY1: { n: 'Thủy — Kính Chiếu Yêu', c: parseInt(r.SP_THUY1_COST, 10) || 1500, onKey: 'SP_THUY1_ON' },
      SP_THUY2: { n: 'Thủy — Nguyệt Thiên Nhãn', c: parseInt(r.SP_THUY2_COST, 10) || 1200, onKey: 'SP_THUY2_ON' },
      SP_THUY3: { n: 'Thủy — Băng Hoãn Thuế 72h', c: parseInt(r.SP_THUY3_COST, 10) || 1500, onKey: 'SP_THUY3_ON' },
      SP_HOA1: { n: 'Hỏa — Tiễn Chiến Thư 1v1', c: parseInt(r.SP_HOA1_COST, 10) || 2000, onKey: 'SP_HOA1_ON' },
      SP_HOA2: { n: 'Hỏa — Phụng Liên Trảm', c: parseInt(r.SP_HOA2_COST, 10) || 2000, onKey: 'SP_HOA2_ON' },
      SP_HOA3: { n: 'Hỏa — Long Chiếu Thư (Loa 48h)', c: parseInt(r.SP_HOA3_COST, 10) || 5000, onKey: 'SP_HOA3_ON' },
      SP_THO1: { n: 'Thổ — Độn Miễn Chiến 48h', c: parseInt(r.SP_THO1_COST, 10) || 2000, onKey: 'SP_THO1_ON' },
      SP_THO2: { n: 'Thổ — Địa Biến Hình 24h', c: parseInt(r.SP_THO2_COST, 10) || 1500, onKey: 'SP_THO2_ON' },
      SP_THO3: { n: 'Thổ — Sơn Định Thời (+45s)', c: parseInt(r.SP_THO3_COST, 10) || 1500, onKey: 'SP_THO3_ON' },
      PEACE_1D: { n: 'Bùa Bình An 24h (2 Giáp)', c: parseInt(r.PEACE_1D_COST, 10) || 3500 },
      PEACE_3D: { n: 'Bùa Bình An 3 Ngày (3 Giáp)', c: parseInt(r.PEACE_3D_COST, 10) || 8500 },
      PEACE_7D: { n: 'Bùa Bình An 7 Ngày (4 Giáp)', c: parseInt(r.PEACE_7D_COST, 10) || 16000, minVip: 1 },
      PEACE_14D: { n: 'Chiến Giáp Đế Vương 14 Ngày', c: 35000, minVip: 3 },
      SP_REFLECT7D: { n: 'Phản Chấn Kim Cang 7 Ngày', c: parseInt(r.SP_REFLECT7D_COST, 10) || 18000 },
      SP_BREAK: { n: 'Phá Giáp Hỏa Tiễn', c: parseInt(r.SP_BREAK_COST, 10) || 5500 },
      SP_SPY_CHECK: { n: 'Lệnh Mật Thám 2 Chiều', c: parseInt(r.SP_SPY_CHECK_COST, 10) || 1200 }
    };
  }

  function buyIntoBalo(gSS, sid, me, rules, rawItemId) {
    var itemId = String(rawItemId || '').trim().toUpperCase();
    var meta = getCatalog_(rules)[itemId];
    if (!meta) return { status: 'error', message: 'Vật phẩm không hợp lệ: ' + itemId };
    if (meta.onKey && !Number(rules[meta.onKey])) return { status: 'error', message: 'Vật phẩm [' + meta.n + '] đang tạm đóng!' };
    var myVip = (typeof EconomyS16 !== 'undefined') ? EconomyS16.getVipInfo(me.inv, rules).tier : 0;
    if (meta.minVip && myVip < meta.minVip) return { status: 'error', message: '🔒 [' + meta.n + '] chỉ dành cho VIP ' + meta.minVip + ' trở lên!' };
    var pr = (typeof EconomyS16 !== 'undefined' && EconomyS16.calcShopPrice)
      ? EconomyS16.calcShopPrice(meta.c, rules, me.inv, { allowVip: true, allowFlash: true, itemId: itemId })
      : { finalPrice: meta.c, discPct: 0, usedFlash: false };
    if (me.gold < pr.finalPrice) return { status: 'error', message: 'Không đủ ' + pr.finalPrice.toLocaleString('vi-VN') + ' Vàng!' };
    var rBuy = Ledger.commitInternal_(gSS, {
      txId: 'BUYB_' + itemId + '_' + sid + '_' + Date.now(),
      studentId: sid, category: 'SHOP',
      description: 'Mua cất Balo: ' + meta.n + (pr.discPct ? (' (-' + pr.discPct + '%)') : ''),
      deltaGold: -pr.finalPrice
    });
    var invRes = StudyS16.modifyInvInLock(gSS, sid, itemId, 1);
    if (pr.usedFlash && pr.flashKey && invRes.inv) {
      invRes.inv[pr.flashKey] = 1;
      CoreHub.safeWriteVault(gSS.getSheetByName('Students'), me.row, COL_MAP.STUDENTS.INV_JSON + 1, JSON.stringify(invRes.inv), sid + '_INV');
    }
    return {
      status: 'ok', balance: rBuy.balance, goldDelta: rBuy.delta, inventory: invRes.inv,
      message: 'Đã mua [' + meta.n + '] (-' + pr.finalPrice.toLocaleString('vi-VN') + 'V) cất vào Balo! Mở Balo để sử dụng.'
    };
  }

  function consumeOrCharge(gSS, sid, me, itemId, cost, txId, desc, fromBalo) {
    if (fromBalo) {
      var used = StudyS16.modifyInvInLock(gSS, sid, itemId, -1);
      if (!used.ok) return { ok: false, message: 'Balo không còn vật phẩm [' + itemId + ']! Hãy ghé Chợ Đen mua thêm nhé.' };
      return { ok: true, balance: me.gold, delta: 0, usedBalo: true, inventory: used.inv };
    }
    var c = Number(cost); if (!isFinite(c) || c < 0 || c > 1000000000) throw new Error('Giá vật phẩm không hợp lệ.'); c = Math.round(c);
    if (me.gold < c) return { ok: false, message: 'Không đủ ' + c.toLocaleString('vi-VN') + ' Vàng!' };
    var r = Ledger.commitInternal_(gSS, { txId: txId, studentId: sid, category: 'SHOP', description: desc, deltaGold: -c });
    return { ok: true, balance: r.balance, delta: r.delta, usedBalo: false, inventory: me.inv };
  }

  function getSuperComboRecipes_() {
    return {
      C_TEN: {
        outId: 'COMBO_TEN',
        outName: 'Ấn Thiên Đỉnh Trạng Nguyên (Siêu Ghép 3)',
        slots: [['ITM1'], ['SP_KIM3'], ['SP_HOA2']],
        powerNote: 'Vượt trội hơn xài lẻ: Thưởng +25% tổng Vàng Thi L1 (xài lẻ chỉ +15%), cứu sai tới 2 câu vẫn giữ Combo (lẻ chỉ 1 câu), x1.5 Trạng Nguyên & đạt >= 9.5đ tặng thẳng 1 Rương Nhiệm Vụ + 1 Chìa Khóa Hoàng Gia!'
      },
      C_REV: {
        outId: 'COMBO_REV',
        outName: 'Pháp Đỉnh Thanh Tẩy Sổ Đen (Siêu Ghép 3)',
        slots: [['ITM3'], ['SP_THUY2'], ['LOUPE']],
        powerNote: 'Vượt trội hơn xài lẻ: Đỡ tới 5 đòn sai 0 mất Vàng (Kim Chung lẻ chỉ đỡ 3), 5 lượt soi gợi ý miễn phí (lẻ chỉ 3), thưởng sửa đúng lên +300V/từ (gấp đôi gốc) & tặng thêm +1 lượt Phục Thù miễn phí trong ngày!'
      },
      C_PVP: {
        outId: 'COMBO_PVP',
        outName: 'Thần Giáp Bất Bại Võ Lâm (Siêu Ghép 3)',
        slots: [['PEACE_3D', 'PEACE_7D', 'PEACE_1D'], ['SP_KIM2'], ['SP_THO1', 'SP_REFLECT7D', 'SP_THUY3']],
        powerNote: 'Vượt trội hơn xài lẻ: Bật 1 lần nhận 5 Lớp Giáp Chí Tôn (chặn 85%) + Đóng băng 100% Thuế suốt 7 ngày + Phản Chấn hút ngược +2.500V/lần (lẻ chỉ 2.000V) & mỗi lần phản đòn tự hồi +1 Lớp Giáp (tối đa 6 Giáp)!'
      }
    };
  }

  function craftComboItem(gSS, sid, me, rules, rawComboId) {
    var cid = String(rawComboId || '').trim().toUpperCase();
    var rec = getSuperComboRecipes_()[cid];
    if (!rec) return { status: 'error', message: 'Mã Bộ Combo ghép không hợp lệ!' };
    var stuSh = gSS.getSheetByName('Students');
    var inv = Object.assign({}, me.inv || {});
    var picked = [];
    for (var i = 0; i < rec.slots.length; i++) {
      var opts = rec.slots[i], foundKey = '';
      for (var j = 0; j < opts.length; j++) {
        if ((parseInt(inv[opts[j]], 10) || 0) >= 1) { foundKey = opts[j]; break; }
      }
      if (!foundKey) {
        return { status: 'error', message: 'Balo chưa đủ cả 3 mảnh nguyên liệu để ghép [' + rec.outName + ']! Hãy mua nốt mảnh còn thiếu nhé.' };
      }
      picked.push(foundKey);
    }
    picked.forEach(function (k) {
      inv[k] = Math.max(0, (parseInt(inv[k], 10) || 0) - 1);
      if (inv[k] <= 0) delete inv[k];
    });
    inv[rec.outId] = (parseInt(inv[rec.outId], 10) || 0) + 1;
    CoreHub.safeWriteVault(stuSh, me.row, COL_MAP.STUDENTS.INV_JSON + 1, JSON.stringify(inv), sid + '_INV');
    var nowC = Date.now();
    try {
      Ledger.commitInternal_(gSS, { txId: 'CRAFT_' + cid + '_' + sid + '_' + nowC, studentId: sid, category: 'CRAFT', description: 'Ghép Siêu Combo: ' + rec.outName + ' (từ ' + picked.join(' + ') + ')', deltaGold: 0 });
      PvPS16.appendEvent(gSS, 'CRAFT_COMBO', sid, sid, 'CONG_KHAI', 'DONE', nowC + 90 * 86400000, { craftedId: rec.outId, craftedName: rec.outName, consumed: picked });
      PvPS16.appendEvent(gSS, 'HOT_NEWS', sid, 'ALL', 'CONG_KHAI', 'ACTIVE', nowC + 48 * 3600000, { tag: '✨ RÈN THẦN KHÍ', msg: me.name + ' vừa ghép thành công Siêu Vật Phẩm [' + rec.outName + '] trong Balo!' });
    } catch (e) {}
    return {
      status: 'ok', craftedId: rec.outId, craftedName: rec.outName, consumed: picked,
      balance: me.gold, inventory: inv,
      message: '🔥 GHÉP THÀNH CÔNG 1 [' + rec.outName + '] ĐƯA VÀO BALO!\n' + rec.powerNote
    };
  }

  function useSuperComboPvp(gSS, sid, me, events, rules) {
    var used = StudyS16.modifyInvInLock(gSS, sid, 'COMBO_PVP', -1);
    if (!used.ok) return { status: 'error', message: 'Balo chưa có [Thần Giáp Bất Bại Võ Lâm]! Hãy bấm Ghép Combo từ 3 món phòng thủ nhé.' };
    var nowMs = Date.now(), hrs = 168;
    events.forEach(function (e) {
      if (e.type === 'PEACE_SHIELD' && e.target === sid && e.state === 'ACTIVE') PvPS16.updateEvent(gSS, e.rowNum, 'REPLACED', null, e.payload);
      if (e.type === 'REFLECT_7D' && e.target === sid && e.state === 'ACTIVE') PvPS16.updateEvent(gSS, e.rowNum, 'REPLACED', null, e.payload);
    });
    PvPS16.appendEvent(gSS, 'PEACE_SHIELD', sid, sid, 'CONG_KHAI', 'ACTIVE', nowMs + hrs * 3600000, { tier: 'COMBO_PVP', hp: 5, maxHp: 6, blockPct: 85 });
    PvPS16.appendEvent(gSS, 'SP_THUY3', sid, sid, 'CONG_KHAI', 'ACTIVE', nowMs + hrs * 3600000, { fromSuperCombo: true });
    PvPS16.appendEvent(gSS, 'REFLECT_7D', sid, sid, 'CONG_KHAI', 'ACTIVE', nowMs + hrs * 3600000, { studentName: me.name, superBonus: 2500 });
    try {
      Ledger.commitInternal_(gSS, { txId: 'USE_CPVP_' + sid + '_' + nowMs, studentId: sid, category: 'CRAFT', description: 'Kích hoạt [Thần Giáp Bất Bại Võ Lâm] (5 Giáp + Miễn Thuế 7N + Phản Chấn +2.500V)', deltaGold: 0 });
      PvPS16.appendEvent(gSS, 'HOT_NEWS', sid, 'ALL', 'CONG_KHAI', 'ACTIVE', nowMs + 48 * 3600000, {
        tag: '⚔️ THẦN GIÁP',
        msg: me.name + ' vừa kích hoạt [Thần Giáp Bất Bại Võ Lâm]: 5 Lớp Giáp Chí Tôn + Miễn Thuế 7 Ngày + Phản Chấn +2.500V/lần!'
      });
    } catch (e) {}
    return {
      status: 'ok', balance: me.gold, goldDelta: 0, inventory: used.inv,
      message: '⚔️ ĐÃ KHOÁC [THẦN GIÁP BẤT BẠI VÕ LÂM] THÀNH CÔNG!\n• 5 Lớp Giáp Chí Tôn (chặn 85% đòn suốt 7 ngày).\n• Đóng băng 100% Thuế Hình Bộ 7 ngày.\n• Phản Chấn hút ngược +2.500V/lần & mỗi lần phản đòn tự hồi +1 Lớp Giáp (tối đa 6 Giáp)!'
    };
  }

  function buildPersonalLog72h(events, stuMap, sid, nowMs, h72) {
    var out = [];
    (events || []).forEach(function (e) {
      if (!e.timeMs || e.timeMs < h72) return;
      var remH = Math.max(1, Math.ceil(((e.timeMs + 72 * 3600000) - nowMs) / 3600000));
      if (e.target === sid && (e.type === 'SP_KIM1' || e.type === 'SP_BREAK' || e.type === 'SP_THO2')) {
        var isHid = (e.anon === 'AN_DANH'), sNmIn = (stuMap[e.sender] && stuMap[e.sender].name) || e.sender;
        var baseMsg = String(e.payload.victimMsg || 'Đã tấn công bạn!');
        if (!isHid) baseMsg = baseMsg.replace(/Kẻ Giấu Mặt/g, sNmIn);
        out.push({ kind: 'ATK_IN', time: e.timeStr, remH: remH, tag: isHid ? '🕵️ BỊ ĐÁNH LÉN (ẨN DANH)' : ('👁️ ĐÃ VẠCH MẶT: ' + sNmIn), txt: baseMsg });
      } else if (e.sender === sid && (e.type === 'SP_KIM1' || e.type === 'SP_BREAK')) {
        var tgNm = (stuMap[e.target] && stuMap[e.target].name) || e.target;
        var stL = e.anon === 'DA_LO_MAT' ? '👁️ ĐÃ LỘ MẶT!' : (e.anon === 'WIPED_24H' ? '💨 Đã Xóa Dấu 24h' : '🕵️ Chưa bị soi');
        out.push({ kind: 'ATK_OUT', time: e.timeStr, remH: remH, tag: '🗡️ PHI VỤ → ' + tgNm, txt: (e.type === 'SP_BREAK' ? 'Phá Giáp Hỏa Tiễn' : 'Kim Châm Trích Lộc') + ' · Trạng thái: ' + stL });
      } else if (e.target === sid && e.type === 'PERK_VOUCHER' && e.payload.perkId === 'PERK_ALLY') {
        var gNm = (e.anon === 'AN_DANH' || e.payload.anonymous) ? '🕵️ Ân nhân giấu mặt' : (e.payload.studentName || 'Đồng môn');
        out.push({ kind: 'GIFT', time: e.timeStr, remH: remH, tag: '🤝 ĐƯỢC CỨU BỒ', txt: gNm + ' đã chi ' + (parseInt(e.payload.cost, 10) || 60000).toLocaleString('vi-VN') + 'V giảm 50% phạt tặng bạn!' });
      } else if (e.target === sid && e.type === 'MAIL_INBOX' && /QUÀ TẶNG|LÌ XÌ|CỨU BỒ|CỨU VIỆN/i.test(String(e.payload.msg || ''))) {
        out.push({ kind: 'GIFT', time: e.timeStr, remH: remH, tag: String(e.payload.msg || '🎁 QUÀ TẶNG').slice(0, 26), txt: String(e.payload.reply || '') });
      } else if (e.target === sid && e.type === 'CRAFT_COMBO') {
        out.push({ kind: 'WIN', time: e.timeStr, remH: remH, tag: '🔥 RÈN SIÊU COMBO', txt: 'Đã ghép [' + (e.payload.craftedName || e.payload.craftedId) + '] từ ' + (e.payload.consumed || []).join(' + ') });
      } else if (e.target === sid && e.type === 'PVP_ALERT') {
        out.push({ kind: e.payload.kind === 'WIN' ? 'WIN' : 'SOS', time: e.timeStr, remH: remH, tag: e.payload.title || '⚡ THÔNG BÁO', txt: e.payload.body || '' });
      }
    });
    return out.reverse().slice(0, 20);
  }
  return { buyIntoBalo: buyIntoBalo, consumeOrCharge: consumeOrCharge, craftComboItem: craftComboItem, useSuperComboPvp: useSuperComboPvp, buildPersonalLog72h: buildPersonalLog72h };
})();
