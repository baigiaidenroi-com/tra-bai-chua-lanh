// =========================================================================
// FILE: 03B_Economy_VIP_Perks.gs
// DU AN: TRA BAI CHUA LANH S16 (BLD-20261223-S16-V10.0-P2)
// MO TA: Dong co Kinh Te Dot Vang HK2: VIP 1-2-3, Flash Sale Gio Vang,
//        Sac Lenh Dai Xa 100% So Den, Kinh Lup, Bua Va Chuoi, 4 Upsale Nong,
//        Hop Qua Bi Mat, Dau Gia Kin & 6 Dac Quyen (Doi Biet Danh khong hoan Vang).
// =========================================================================

var EconomyS16 = (function () {
  var BAD_WORDS = ['dm', 'dcm', 'vcl', 'vl', 'cc', 'ngu', 'chet', 'fuck', 'shit', 'bitch', 'địt', 'đụ', 'lồn', 'cặc', 'chó'];

  function isCleanText_(text) {
    var clean = CoreHub.stripAccents(String(text || '').toLowerCase());
    for (var i = 0; i < BAD_WORDS.length; i++) if (new RegExp('\\b' + BAD_WORDS[i] + '\\b', 'i').test(clean)) return false;
    return true;
  }

  function getInv_(row) { return CoreHub.safeJsonParse(CoreHub.safeReadVault(row[COL_MAP.STUDENTS.INV_JSON]), {}); }
  function writeInv_(stuSh, rowNum, sid, invObj) { CoreHub.safeWriteVault(stuSh, rowNum, COL_MAP.STUDENTS.INV_JSON + 1, JSON.stringify(invObj || {}), sid + '_INV'); }

  function getVipInfo(inv, rules) {
    var tier = parseInt(inv && inv._vipTier, 10) || 0, exp = parseInt(inv && inv._vipExp, 10) || 0;
    if (tier < 1 || tier > 3 || exp <= Date.now()) return { tier: 0, expMs: 0, active: false, discPct: 0 };
    var pct = tier === 3 ? (parseFloat(rules.VIP3_DISC_PCT) || 35) : (tier === 2 ? (parseFloat(rules.VIP2_DISC_PCT) || 25) : (parseFloat(rules.VIP1_DISC_PCT) || 15));
    return { tier: tier, expMs: exp, active: true, discPct: pct };
  }

  function getFlashDealsForSlot_(dKey, slotNum) {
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
  function getFlashSlotNow_() {
    var hm = Utilities.formatDate(CoreHub.nowVN(), S16_META.tz, 'HH:mm').split(':');
    var tot = (parseInt(hm[0], 10) || 0) * 60 + (parseInt(hm[1], 10) || 0), dKey = CoreHub.todayKeyCompact();
    if (tot >= 17 * 60 + 30 && tot <= 19 * 60) return { active: true, slotKey: dKey + '_S1', deals: getFlashDealsForSlot_(dKey, 1) };
    if (tot >= 19 * 60 + 30 && tot <= 21 * 60) return { active: true, slotKey: dKey + '_S2', deals: getFlashDealsForSlot_(dKey, 2) };
    return { active: false, slotKey: '', deals: {} };
  }
  function calcShopPrice(baseCost, rules, inv, opts) {
    var rawBase = Number(baseCost);
    if (!isFinite(rawBase) || rawBase < 0 || rawBase > 1000000000) throw new Error('Giá cơ sở không hợp lệ.');
    var base = Math.round(rawBase);
    var allowVip = !(opts && opts.allowVip === false), allowFlash = !(opts && opts.allowFlash === false), itId = String((opts && opts.itemId) || '').toUpperCase();
    var vip = allowVip ? getVipInfo(inv, rules) : { active: false, discPct: 0, tier: 0 };
    var fs = (allowFlash && Number(rules.FLASH_SALE_ON) !== 0) ? getFlashSlotNow_() : { active: false, slotKey: '', deals: {} };
    var dealPct = (fs.active && itId && fs.deals[itId]) ? fs.deals[itId] : 0;
    var fsKey = itId ? ('_fs_' + fs.slotKey + '_' + itId) : '_fsUsed';
    var fsCan = dealPct > 0 && !(inv && inv[fsKey]);
    var fsPct = fsCan ? Math.max(dealPct, parseFloat(rules.FLASH_SALE_DISC_PCT) || 30) : 0;
    var bestPct = Math.min(80, Math.max(0, Number(vip.discPct) || 0, Number(fsPct) || 0)), usedFlash = fsCan && fsPct >= vip.discPct && fsPct > 0;
    var usedVip = !usedFlash && vip.active && vip.discPct > 0;
    var finalPrice = Math.max(0, Math.round(base * (100 - bestPct) / 100));
    return { base: base, finalPrice: finalPrice, discPct: bestPct, usedFlash: usedFlash, flashSlot: usedFlash ? fs.slotKey : '', flashKey: usedFlash ? fsKey : '', usedVip: usedVip, vipTier: vip.tier };
  }

  function postHotNews_(gSS, sid, tag, msg) {
    try {
      if (typeof PvPS16 !== 'undefined' && PvPS16.appendEvent) {
        PvPS16.appendEvent(gSS, 'HOT_NEWS', sid, 'ALL', 'CONG_KHAI', 'ACTIVE', Date.now() + 48 * 3600000, { tag: tag, msg: msg });
      }
    } catch (e) {}
  }

  function getSwapCatalog_(rules) {
    return {
      ITM1: { n: 'Gương Tiền Tri', c: parseInt(rules.ITM1_COST, 10) || 2000 },
      ITM2: { n: 'Linh Đan Tụ Khí', c: parseInt(rules.ITM2_COST, 10) || 4500 },
      ITM3: { n: 'Hộ Thể Kim Chung', c: parseInt(rules.ITM3_COST, 10) || 1000 },
      ITM4: { n: 'Bùa Ngưng Đọng', c: parseInt(rules.ITM4_COST, 10) || 4000 },
      ITM5: { n: 'Thánh Chỉ Ân Xá', c: parseInt(rules.ITM5_COST, 10) || 5000 },
      LOUPE: { n: 'Kính Lúp Học Giả', c: parseInt(rules.LOUPE_COST, 10) || 800 },
      STREAK: { n: 'Bùa Vá Chuỗi Ngày', c: parseInt(rules.STREAK_FIX_COST, 10) || 1500 },
      SP_KIM2: { n: 'Kim Cang Phản Phệ', c: parseInt(rules.SP_KIM2_COST, 10) || 1800 },
      SP_KIM3: { n: 'Kim Bài Trạng Nguyên', c: parseInt(rules.SP_KIM3_COST, 10) || 1500 },
      SP_HOA2: { n: 'Hỏa Phụng Liên Trảm', c: parseInt(rules.SP_HOA2_COST, 10) || 2000 },
      SP_THO3: { n: 'Thổ Sơn Định Thời', c: parseInt(rules.SP_THO3_COST, 10) || 1500 }
    };
  }

  function handleAction(grade, params) {
    var act = String(params.action || '').trim();
    var sid = String(params.studentId || '').trim().toUpperCase();
    return CoreHub.withGradeLock(grade, function () {
      var gSS = CoreHub.getGradeSS(grade), stuSh = gSS.getSheetByName('Students'), f = Ledger.findStudentRow_(stuSh, sid);
      if (!f) return { status: 'error', message: 'Không tìm thấy tài khoản Học sinh!' };
      var S = COL_MAP.STUDENTS, sName = String(f.data[S.NAME] || sid), bal = Math.round(parseFloat(f.data[S.GOLD]) || 0);
      var rules = SchemaManager.readGlobalRules(false), inv = getInv_(f.data), nowMs = Date.now();

      // 1. KICH HOAT GOI VIP 1 / VIP 2 / VIP 3 (DOT VANG LON 1 LAN)
      if (act === 'buyVip') {
        var tierId = String(params.tierId || '').toUpperCase();
        var metaV = {
          VIP1: { tier: 1, days: 30, name: 'VIP 1 — ẤN TÍN ĐỒNG', cost: parseInt(rules.VIP1_COST, 10) || 12000, giftItm1: 1, giftChest: 0 },
          VIP2: { tier: 2, days: 30, name: 'VIP 2 — KIM BÀI BẠC', cost: parseInt(rules.VIP2_COST, 10) || 28000, giftItm1: 2, giftChest: 0 },
          VIP3: { tier: 3, days: 90, name: 'VIP 3 — HOÀNG KIM ĐẾ VƯƠNG', cost: parseInt(rules.VIP3_COST, 10) || 65000, giftItm1: 2, giftChest: 1 }
        }[tierId];
        if (!metaV) return { status: 'error', message: 'Gói VIP không hợp lệ!' };
        var curV = getVipInfo(inv, rules);
        if (curV.active && curV.tier >= metaV.tier) return { status: 'error', message: curV.tier === metaV.tier ? ('Bạn đang sở hữu sẵn [' + metaV.name + '] rồi — không thể mua trùng!') : ('Bạn đang sở hữu gói VIP ' + curV.tier + ' cao hơn — không thể mua gói thấp hơn!') };
        if (bal < metaV.cost) return { status: 'error', message: 'Không đủ ' + metaV.cost.toLocaleString('vi-VN') + ' Vàng để kích hoạt ' + metaV.name + '!' };
        var rV = Ledger.commitInternal_(gSS, { txId: 'VIP_' + tierId + '_' + sid + '_' + nowMs, studentId: sid, category: 'SHOP', description: 'Kích hoạt ' + metaV.name, deltaGold: -metaV.cost });
        var baseExp = (curV.active && curV.tier === metaV.tier) ? curV.expMs : nowMs;
        inv._vipTier = metaV.tier;
        inv._vipExp = baseExp + metaV.days * 86400000;
        inv.ITM1 = (parseInt(inv.ITM1, 10) || 0) + metaV.giftItm1;
        if (metaV.giftChest > 0) inv._freeChest = (parseInt(inv._freeChest, 10) || 0) + metaV.giftChest;
        writeInv_(stuSh, f.row, sid, inv);
        postHotNews_(gSS, sid, '👑 PHÚ HÀO VIP', sName + ' vừa kích hoạt ' + metaV.name + ' (' + metaV.days + ' ngày)!');
        return { status: 'ok', balance: rV.balance, goldDelta: rV.delta, inventory: inv, message: 'Chúc mừng! Đã kích hoạt [' + metaV.name + '] + tặng ngay ' + metaV.giftItm1 + ' Gương Tiền Tri' + (metaV.giftChest ? ' & 1 Rương miễn phí!' : '!') };
      }

      // 2. MUA VAT PHAM MO RONG: SAC LENH DAI XA (100% SO DEN), KINH LUP, VA CHUOI
      if (act === 'buyExtraItem') {
        var exId = String(params.itemId || '').toUpperCase();
        var exMap = {
          SP_DAIXA: { n: 'Sắc Lệnh Đại Xá Hình Bộ', c: parseInt(rules.SP_DAIXA_COST, 10) || 25000 },
          LOUPE: { n: 'Kính Lúp Học Giả', c: parseInt(rules.LOUPE_COST, 10) || 800 },
          STREAK: { n: 'Bùa Vá Chuỗi Ngày', c: parseInt(rules.STREAK_FIX_COST, 10) || 1500 }
        };
        var exMeta = exMap[exId]; if (!exMeta) return { status: 'error', message: 'Vật phẩm mở rộng không hợp lệ!' };
        var pr = calcShopPrice(exMeta.c, rules, inv, { allowVip: true, allowFlash: true, itemId: exId });
        if (bal < pr.finalPrice) return { status: 'error', message: 'Không đủ ' + pr.finalPrice.toLocaleString('vi-VN') + ' Vàng!' };
        if (exId === 'SP_DAIXA') {
          if (getVipInfo(inv, rules).tier < 1) return { status: 'error', message: '🔒 Sắc Lệnh Đại Xá yêu cầu từ VIP 1 trở lên! Hãy kích hoạt VIP ở Tab 3.' };
          if (params.storeOnly) {
            var rDxB = Ledger.commitInternal_(gSS, { txId: 'DAIXAB_' + sid + '_' + nowMs, studentId: sid, category: 'SHOP', description: 'Mua cất Balo: Sắc Lệnh Đại Xá' + (pr.discPct ? (' (-' + pr.discPct + '%)') : ''), deltaGold: -pr.finalPrice });
            inv.SP_DAIXA = (parseInt(inv.SP_DAIXA, 10) || 0) + 1; if (pr.usedFlash && pr.flashKey) inv[pr.flashKey] = 1; writeInv_(stuSh, f.row, sid, inv);
            return { status: 'ok', balance: rDxB.balance, goldDelta: rDxB.delta, inventory: inv, message: '🎒 Đã mua [Sắc Lệnh Đại Xá] (-' + pr.finalPrice.toLocaleString('vi-VN') + 'V) cất vào Balo! Mở Balo để kích hoạt.' };
          }
          var bb = CoreHub.safeNormalizeBlackbook(f.data[S.BB_JSON]);
          if (!bb.errors.length) return { status: 'error', message: 'Sổ Đen của bạn đang sạch 0 từ, không cần dùng Sắc Lệnh Đại Xá!' };
          var removedAll = bb.errors.slice();
          var rDx = Ledger.commitInternal_(gSS, { txId: 'DAIXA_' + sid + '_' + nowMs, studentId: sid, category: 'SHOP', description: 'Mua Sắc Lệnh Đại Xá (' + removedAll.length + ' từ' + (pr.discPct ? (', -' + pr.discPct + '%') : '') + ')', deltaGold: -pr.finalPrice });
          bb.errors = [];
          CoreHub.safeWriteVault(stuSh, f.row, S.BB_JSON + 1, JSON.stringify(bb), sid + '_BB');
          if (pr.usedFlash && pr.flashKey) inv[pr.flashKey] = 1;
          inv._hasGhost = 1;
          writeInv_(stuSh, f.row, sid, inv);
          PvPS16.appendEvent(gSS, 'GHOST_QUEST', 'SYS', sid, 'CONG_KHAI', 'ACTIVE', nowMs + 30 * 86400000, { words: removedAll, loginCount: 0, triggerAtLogin: 2 + Math.floor(Math.random() * 4) });
          postHotNews_(gSS, sid, '📜 ĐẠI XÁ', sName + ' vừa đốt ' + pr.finalPrice.toLocaleString('vi-VN') + 'V quét sạch ' + removedAll.length + ' từ Sổ Đen!');
          return { status: 'ok', balance: rDx.balance, goldDelta: rDx.delta, inventory: inv, blackbook: bb, message: 'ĐẠI XÁ THÀNH CÔNG! Đã quét sạch ' + removedAll.length + ' từ Sổ Đen (ngưng thu thuế ngay)! Cẩn thận: Thầy Tiến sẽ bất ngờ khảo bài lại sau 2–5 lần đăng nhập tới!' };
        }
        var rEx = Ledger.commitInternal_(gSS, { txId: 'EX_' + exId + '_' + sid + '_' + nowMs, studentId: sid, category: 'SHOP', description: 'Mua ' + exMeta.n + (pr.discPct ? (' (-' + pr.discPct + '%)') : ''), deltaGold: -pr.finalPrice });
        inv[exId] = (parseInt(inv[exId], 10) || 0) + 1;
        if (pr.usedFlash && pr.flashKey) inv[pr.flashKey] = 1;
        writeInv_(stuSh, f.row, sid, inv);
        return { status: 'ok', balance: rEx.balance, goldDelta: rEx.delta, inventory: inv, message: 'Đã mua [' + exMeta.n + '] với giá ' + pr.finalPrice.toLocaleString('vi-VN') + 'V (còn x' + inv[exId] + ')!' };
      }
      if (act === 'useExtraItem') {
        var uEx = String(params.itemId || '').toUpperCase();
        if (uEx !== 'SP_DAIXA') return { status: 'error', message: 'Vật phẩm không hỗ trợ kích hoạt trực tiếp!' };
        if ((parseInt(inv.SP_DAIXA, 10) || 0) < 1) return { status: 'error', message: 'Balo không có Sắc Lệnh Đại Xá!' };
        var bbU = CoreHub.safeNormalizeBlackbook(f.data[S.BB_JSON]);
        if (!bbU.errors.length) return { status: 'error', message: 'Sổ Đen của bạn đang sạch 0 từ, hãy giữ Sắc Lệnh Đại Xá dùng lúc cần nhé!' };
        var remU = bbU.errors.slice(); bbU.errors = [];
        CoreHub.safeWriteVault(stuSh, f.row, S.BB_JSON + 1, JSON.stringify(bbU), sid + '_BB');
        inv.SP_DAIXA = (parseInt(inv.SP_DAIXA, 10) || 1) - 1; if (inv.SP_DAIXA <= 0) delete inv.SP_DAIXA; inv._hasGhost = 1;
        writeInv_(stuSh, f.row, sid, inv);
        PvPS16.appendEvent(gSS, 'GHOST_QUEST', 'SYS', sid, 'CONG_KHAI', 'ACTIVE', nowMs + 30 * 86400000, { words: remU, loginCount: 0, triggerAtLogin: 2 + Math.floor(Math.random() * 4) });
        postHotNews_(gSS, sid, '📜 ĐẠI XÁ', sName + ' vừa kích hoạt Sắc Lệnh Đại Xá quét sạch ' + remU.length + ' từ Sổ Đen!');
        return { status: 'ok', balance: bal, goldDelta: 0, inventory: inv, blackbook: bbU, message: 'ĐẠI XÁ THÀNH CÔNG! Đã quét sạch ' + remU.length + ' từ Sổ Đen (ngưng thu thuế ngay)! Cẩn thận: Thầy Tiến sẽ khảo bài lại sau 2–5 lần đăng nhập tới!' };
      }

      // 3. 3 UPSALE NONG NGAY TRONG PHONG THI / PHUC THU (KHONG CAN THOAT RA CHO DEN)
      if (act === 'hotUpsale') {
        var uId = String(params.upsaleId || '').toUpperCase();
        var uMap = {
          UPSALE_TIME: { n: 'Định Thời Cấp Tốc (+45s)', c: parseInt(rules.UPSALE_TIME_COST, 10) || 2500 },
          UPSALE_COMBO: { n: 'Cấp Cứu Chuỗi Combo', c: parseInt(rules.UPSALE_COMBO_COST, 10) || 3200 },
          UPSALE_SHIELD: { n: 'Kim Chung Khẩn Cấp (3 đòn)', c: parseInt(rules.UPSALE_SHIELD_COST, 10) || 1600 }
        };
        var uMeta = uMap[uId]; if (!uMeta) return { status: 'error', message: 'Lệnh Upsale không hợp lệ!' };
        var prU = calcShopPrice(uMeta.c, rules, inv, { allowVip: true, allowFlash: false });
        if (bal < prU.finalPrice) return { status: 'error', message: 'Không đủ ' + prU.finalPrice.toLocaleString('vi-VN') + ' Vàng!' };
        var rUp = Ledger.commitInternal_(gSS, { txId: 'UPS_' + uId + '_' + sid + '_' + nowMs, studentId: sid, category: 'SHOP', description: 'Upsale phòng thi: ' + uMeta.n + (prU.discPct ? (' (-' + prU.discPct + '%)') : ''), deltaGold: -prU.finalPrice });
        if (uId === 'UPSALE_SHIELD') { inv.ITM3 = (parseInt(inv.ITM3, 10) || 0) + 1; writeInv_(stuSh, f.row, sid, inv); }
        if ((uId === 'UPSALE_COMBO' || uId === 'UPSALE_SHIELD') && typeof S16Assessment !== 'undefined' && S16Assessment.recordUpsale) S16Assessment.recordUpsale(grade, sid, params.assessmentId || '', uId);
        return { status: 'ok', balance: rUp.balance, goldDelta: rUp.delta, inventory: inv, upsaleId: uId, message: 'Kích hoạt ngay [' + uMeta.n + '] (-' + prU.finalPrice.toLocaleString('vi-VN') + 'V)!' };
      }

      // 4. DAU GIA KIN CUOI THANG (1 SUAT DUY NHAT/KHOI — THUA HOAN 90%)
      if (act === 'placeAuctionBid') {
        var minBid = parseInt(rules.AUCTION_MIN_BID, 10) || 20000;
        var amt = Math.round(parseFloat(params.bidAmount) || 0);
        if (amt < minBid) return { status: 'error', message: 'Mức đặt tối thiểu là ' + minBid.toLocaleString('vi-VN') + ' Vàng!' };
        var events = PvPS16.readEvents(gSS);
        var myOld = events.find(function (e) { return e.type === 'AUCTION_BID' && e.sender === sid && e.state === 'ACTIVE'; });
        var oldAmt = myOld ? (parseInt(myOld.payload.amount, 10) || 0) : 0;
        if (amt <= oldAmt) return { status: 'error', message: 'Mức giá mới phải cao hơn mức cũ của bạn (' + oldAmt.toLocaleString('vi-VN') + 'V)!' };
        var diff = amt - oldAmt;
        if (bal < diff) return { status: 'error', message: 'Bạn cần thêm ' + diff.toLocaleString('vi-VN') + ' Vàng để nâng giá đấu!' };
        var rAu = Ledger.commitInternal_(gSS, { txId: 'AUC_' + sid + '_' + nowMs, studentId: sid, category: 'SHOP', description: 'Đặt cọc Đấu Giá Kín cuối tháng (tổng ' + amt + 'V)', deltaGold: -diff });
        if (myOld) { myOld.payload.amount = amt; myOld.payload.updatedAt = CoreHub.formatDateVN(CoreHub.nowVN(), true); PvPS16.updateEvent(gSS, myOld.rowNum, 'ACTIVE', null, myOld.payload); }
        else { PvPS16.appendEvent(gSS, 'AUCTION_BID', sid, 'T11', 'CONG_KHAI', 'ACTIVE', nowMs + 35 * 86400000, { studentName: sName, amount: amt }); }
        return { status: 'ok', balance: rAu.balance, goldDelta: rAu.delta, myBid: amt, message: 'Đã ghi nhận phiếu Đấu Giá Kín mức ' + amt.toLocaleString('vi-VN') + ' Vàng (bí mật 100%, không trúng hoàn 90%)!' };
      }

      // 6. 4 DAC QUYEN LOP HOC (BIET DANH AI TRUOC DUOC TRUOC, CHO NGOI, GIAM PHAT, CUU BO)
      if (act === 'buyPerk') {
        var pkId = String(params.perkId || '').toUpperCase();
        var eventsP = PvPS16.readEvents(gSS);
        if (pkId === 'PERK_NICK') {
          var costN = parseInt(rules.PERK_NICKNAME_COST, 10) || 18000;
          var nick = String(params.nickname || '').trim().substring(0, 24);
          if (nick.length < 2 || !isCleanText_(nick)) return { status: 'error', message: 'Biệt danh dài 2-24 ký tự và phải lịch sự, chuẩn mực!' };
          if (bal < costN) return { status: 'error', message: 'Không đủ ' + costN.toLocaleString('vi-VN') + ' Vàng!' };
          var taken = eventsP.find(function (e) { return e.type === 'PERK_NICK' && e.state === 'ACTIVE' && e.expMs > nowMs && String(e.payload.nickname || '').toLowerCase() === nick.toLowerCase(); });
          var rNk = Ledger.commitInternal_(gSS, { txId: 'NICK_' + sid + '_' + nowMs, studentId: sid, category: 'SHOP', description: 'Mua Phiếu Đổi Biệt Danh: [' + nick + ']', deltaGold: -costN });
          if (taken) {
            inv._nickSwapCredit = (parseInt(inv._nickSwapCredit, 10) || 0) + costN;
            writeInv_(stuSh, f.row, sid, inv);
            return { status: 'ok', swapRequired: true, credit: inv._nickSwapCredit, takenBy: taken.payload.studentName || taken.sender, balance: rNk.balance, goldDelta: rNk.delta, inventory: inv, message: 'Biệt danh [' + nick + '] đã có người khóa độc quyền trước! Phiếu đã chuyển thành Tín Dụng Đổi Ngang Vật Phẩm (' + inv._nickSwapCredit.toLocaleString('vi-VN') + 'V — không hoàn Vàng mặt).' };
          }
          inv._nickname = nick; inv._nickExp = nowMs + 30 * 86400000;
          writeInv_(stuSh, f.row, sid, inv);
          PvPS16.appendEvent(gSS, 'PERK_NICK', sid, 'ALL', 'CONG_KHAI', 'ACTIVE', inv._nickExp, { studentName: sName, nickname: nick });
          postHotNews_(gSS, sid, '🏷️ BIỆT DANH', sName + ' đã khóa độc quyền biệt danh [' + nick + '] suốt 30 ngày!');
          return { status: 'ok', balance: rNk.balance, goldDelta: rNk.delta, inventory: inv, message: 'Chúc mừng! Đã khóa độc quyền Biệt Danh [' + nick + '] trong 30 ngày!' };
        }
        var pkCfg = {
          PERK_SEAT: { title: 'Chọn Chỗ Ngồi VIP 1 Tuần', cost: parseInt(rules.PERK_SEAT_COST, 10) || 35000, minVip: 1 },
          PERK_HALF: { title: 'Giảm 50% Dòng Viết Phạt (1 Unit)', cost: parseInt(rules.PERK_PENALTY_HALF_COST, 10) || 50000, minVip: 2 },
          PERK_ALLY: { title: 'Cứu Bồ Đồng Đội (Giảm 50% Phạt)', cost: parseInt(rules.PERK_RESCUE_ALLY_COST, 10) || 60000, minVip: 3 }
        }[pkId];
        if (!pkCfg) return { status: 'error', message: 'Đặc quyền không hợp lệ!' };
        var myV = getVipInfo(inv, rules).tier;
        if (pkCfg.minVip && myV < pkCfg.minVip) return { status: 'error', message: '🔒 [' + pkCfg.title + '] là đặc quyền dành riêng cho VIP ' + pkCfg.minVip + ' trở lên!' };
        if (pkId === 'PERK_SEAT') {
          var cut7 = nowMs - 7 * 86400000;
          var seatCnt = eventsP.filter(function (e) { return e.type === 'PERK_VOUCHER' && e.payload.perkId === 'PERK_SEAT' && e.timeMs >= cut7; }).length;
          if (seatCnt >= 2) return { status: 'error', message: 'Tuần này lớp đã hết 2/2 suất Chọn Chỗ Ngồi VIP! Hãy chờ tuần sau nhé.' };
        }
        if (pkId === 'PERK_HALF') {
          var cut30 = nowMs - 30 * 86400000;
          if (eventsP.some(function (e) { return e.type === 'PERK_VOUCHER' && e.sender === sid && e.payload.perkId === 'PERK_HALF' && e.timeMs >= cut30; })) return { status: 'error', message: 'Mỗi tháng chỉ được đổi tối đa 1 lần Giảm 50% dòng viết phạt!' };
        }
        var allyId = String(params.targetId || '').trim().toUpperCase(), allyName = '';
        if (pkId === 'PERK_ALLY') {
          var sMap = PvPS16.getStudentMap(gSS);
          if (!allyId || allyId === sid || !sMap[allyId]) return { status: 'error', message: 'Hãy chọn đúng Mã HS người bạn muốn cứu bồ!' };
          allyName = sMap[allyId].name;
        }
        if (bal < pkCfg.cost) return { status: 'error', message: 'Không đủ ' + pkCfg.cost.toLocaleString('vi-VN') + ' Vàng!' };
        var rPk = Ledger.commitInternal_(gSS, { txId: 'PK_' + pkId + '_' + sid + '_' + nowMs, studentId: sid, category: 'SHOP', description: 'Đổi Đặc Quyền: ' + pkCfg.title + (allyName ? (' cho ' + allyName) : ''), deltaGold: -pkCfg.cost });
        var noteP = String(params.note || '').trim().substring(0, 120), isAnonP = !!params.anonymous && pkId === 'PERK_ALLY';
        PvPS16.appendEvent(gSS, 'PERK_VOUCHER', sid, allyId || 'T11', isAnonP ? 'AN_DANH' : 'CONG_KHAI', 'PENDING_TEACHER', nowMs + 45 * 86400000, {
          perkId: pkId, title: pkCfg.title, cost: pkCfg.cost, studentName: sName, targetId: allyId, targetName: allyName, note: noteP, anonymous: isAnonP
        });
        var giverP = isAnonP ? '🕵️ Một ân nhân giấu mặt' : sName;
        if (allyId) {
          PvPS16.appendEvent(gSS, 'MAIL_INBOX', 'T11', allyId, isAnonP ? 'AN_DANH' : 'CONG_KHAI', 'UNREAD', nowMs + 30 * 86400000, { msg: '🤝 CỨU BỒ ĐỒNG ĐỘI', reply: giverP + ' vừa chi ' + pkCfg.cost.toLocaleString('vi-VN') + ' Vàng đổi Phiếu Giảm 50% viết phạt tặng bạn!' + (noteP ? (' Lời nhắn: "' + noteP + '"') : '') });
          if (typeof BossTetPvpS16 !== 'undefined') BossTetPvpS16.pushAlert_(gSS, allyId, '🤝 BẠN VỪA ĐƯỢC CỨU BỒ!', giverP + ' đã chi ' + pkCfg.cost.toLocaleString('vi-VN') + 'V tặng bạn Phiếu Giảm 50% viết phạt!', 'WIN');
        }
        postHotNews_(gSS, sid, '🌟 ĐẶC QUYỀN', isAnonP ? ('🕵️ Một bạn X ẩn danh vừa chi ' + pkCfg.cost.toLocaleString('vi-VN') + 'V Cứu Bồ (-50% phạt) tặng 1 bạn Y bí ẩn trong lớp!') : (sName + ' vừa chi ' + pkCfg.cost.toLocaleString('vi-VN') + 'V đổi [' + pkCfg.title + ']' + (allyName ? (' tặng ' + allyName) : '') + '!'));
        return { status: 'ok', balance: rPk.balance, goldDelta: rPk.delta, message: 'Đổi thành công [' + pkCfg.title + ']! Phiếu điện tử đã gửi về bảng Admin để Thầy duyệt trao.' };
      }

      // 7. DOI NGANG VAT PHAM TU PHIEU BIET DANH TRUNG (KHONG HOAN VANG MAT)
      if (act === 'claimNickSwap') {
        var cred = parseInt(inv._nickSwapCredit, 10) || 0;
        if (cred <= 0) return { status: 'error', message: 'Bạn không có Tín Dụng Đổi Ngang Vật Phẩm nào!' };
        var picks = Array.isArray(params.items) ? params.items : [], cat = getSwapCatalog_(rules), tot = 0, summary = [];
        for (var i = 0; i < picks.length; i++) {
          var id = String(picks[i].id || '').toUpperCase(), qty = Math.max(0, Math.min(20, parseInt(picks[i].qty, 10) || 0));
          if (!cat[id] || qty <= 0) continue;
          tot += cat[id].c * qty;
          summary.push(cat[id].n + ' x' + qty);
        }
        if (tot <= 0) return { status: 'error', message: 'Hãy chọn ít nhất 1 vật phẩm muốn đổi!' };
        if (tot > cred) return { status: 'error', message: 'Tổng giá trị chọn (' + tot.toLocaleString('vi-VN') + 'V) vượt quá hạn mức phiếu (' + cred.toLocaleString('vi-VN') + 'V)!' };
        picks.forEach(function (pk) {
          var id = String(pk.id || '').toUpperCase(), qty = Math.max(0, Math.min(20, parseInt(pk.qty, 10) || 0));
          if (cat[id] && qty > 0) inv[id] = (parseInt(inv[id], 10) || 0) + qty;
        });
        inv._nickSwapCredit = Math.max(0, cred - tot);
        if (inv._nickSwapCredit < 800) delete inv._nickSwapCredit;
        writeInv_(stuSh, f.row, sid, inv);
        return { status: 'ok', inventory: inv, remainingCredit: inv._nickSwapCredit || 0, message: 'Đổi ngang thành công: ' + summary.join(', ') + ' (0 hoàn Vàng mặt)!' };
      }

      // 8. BAN LAI VAT PHAM DU TRONG BALO (CHONG DAU CO TUYET DOI: 50% GIA SAN VIP3/FLASHSALE)
      if (act === 'sellBaloItem') {
        var sellId = String(params.itemId || '').trim().toUpperCase();
        var catS = getSwapCatalog_(rules);
        catS.SP_THUY2 = { n: 'Thủy Nguyệt Thiên Nhãn', c: parseInt(rules.SP_THUY2_COST, 10) || 1200 };
        catS.SP_MOC3 = { n: 'Mộc Linh Khai Ngục', c: parseInt(rules.SP_MOC3_COST, 10) || 1200 };
        var sMeta = catS[sellId];
        if (!sMeta) return { status: 'error', message: 'Vật phẩm này không hỗ trợ bán lại!' };
        var curQty = parseInt(inv[sellId], 10) || 0, qtySell = Math.max(1, Math.min(curQty, parseInt(params.qty, 10) || 1));
        if (curQty < 1) return { status: 'error', message: 'Balo không còn [' + sMeta.n + '] để bán!' };
        var maxDisc = Math.max(45, parseFloat(rules.VIP3_DISC_PCT) || 35, parseFloat(rules.FLASH_SALE_DISC_PCT) || 30);
        var floorBuy = Math.round(sMeta.c * (100 - Math.min(80, maxDisc)) / 100);
        var unitRefund = Math.max(50, Math.floor((floorBuy * 0.50) / 10) * 10), totalRefund = unitRefund * qtySell;
        inv[sellId] = curQty - qtySell; if (inv[sellId] <= 0) delete inv[sellId];
        writeInv_(stuSh, f.row, sid, inv);
        var rSl = Ledger.commitInternal_(gSS, {
          txId: 'SELL_' + sellId + '_' + sid + '_' + nowMs, studentId: sid, category: 'SHOP_SELL',
          description: 'Bán lại Balo: ' + sMeta.n + ' x' + qtySell + ' (50% giá sàn ưu đãi)', deltaGold: totalRefund
        });
        return { status: 'ok', balance: rSl.balance, goldDelta: rSl.delta, inventory: inv, unitRefund: unitRefund, message: 'Đã bán x' + qtySell + ' [' + sMeta.n + '] thu về +' + totalRefund.toLocaleString('vi-VN') + ' Vàng!' };
      }
      // 9. TANG QUA CHO BAN (PHU HAO MUA DO TANG DONG MON +10% PHI DONG GOI DOT VANG)
      if (act === 'giftItemToFriend') {
        var gItem = String(params.itemId || '').trim().toUpperCase(), tgId = String(params.targetId || '').trim().toUpperCase();
        var catG = getSwapCatalog_(rules);
        catG.SP_THUY2 = { n: 'Thủy — Nguyệt Thiên Nhãn', c: parseInt(rules.SP_THUY2_COST, 10) || 1200 };
        var gMeta = catG[gItem];
        if (!gMeta) return { status: 'error', message: 'Vật phẩm này không hỗ trợ tặng bạn!' };
        if (!tgId || tgId === sid || tgId === 'T11') return { status: 'error', message: 'Hãy chọn 1 người bạn hợp lệ trong lớp!' };
        var fTg = Ledger.findStudentRow_(stuSh, tgId);
        if (!fTg) return { status: 'error', message: 'Không tìm thấy Mã HS người nhận!' };
        var tgName = String(fTg.data[S.NAME] || tgId);
        var prG = calcShopPrice(gMeta.c, rules, inv, { allowVip: true, allowFlash: false });
        var wrapFee = Math.max(100, Math.round(prG.finalPrice * 0.10)), totalCost = prG.finalPrice + wrapFee;
        if (bal < totalCost) return { status: 'error', message: 'Không đủ ' + totalCost.toLocaleString('vi-VN') + ' Vàng (gồm +10% phí đóng gói quà)!' };
        var rGf = Ledger.commitInternal_(gSS, { txId: 'GIFT_' + gItem + '_' + sid + '_' + nowMs, studentId: sid, category: 'SHOP', description: 'Tặng [' + gMeta.n + '] cho ' + tgName + ' (+10% gói quà)', deltaGold: -totalCost });
        StudyS16.modifyInvInLock(gSS, tgId, gItem, 1);
        var noteG = String(params.note || 'Chúc bạn học tốt đạt 10 điểm nhé!').trim().substring(0, 80), isAnonG = !!params.anonymous;
        var giverG = isAnonG ? '🕵️ Một ân nhân giấu mặt' : sName;
        PvPS16.appendEvent(gSS, 'MAIL_INBOX', 'T11', tgId, isAnonG ? 'AN_DANH' : 'CONG_KHAI', 'UNREAD', nowMs + 30 * 86400000, { msg: isAnonG ? '🎁 QUÀ TẶNG BÍ ẨN' : ('🎁 QUÀ TẶNG TỪ ' + sName.toUpperCase()), reply: giverG + ' vừa mua tặng 1 [' + gMeta.n + '] cất thẳng vào Balo của bạn! Lời nhắn: "' + noteG + '"' });
        if (typeof BossTetPvpS16 !== 'undefined') BossTetPvpS16.pushAlert_(gSS, tgId, '🎁 NHẬN QUÀ TẶNG!', giverG + ' vừa tặng bạn 1 [' + gMeta.n + '] cất vào Balo! Lời nhắn: "' + noteG + '"', 'WIN');
        postHotNews_(gSS, sid, '🎁 PHÚ HÀO TẶNG QUÀ', isAnonG ? ('🕵️ Một bạn X ẩn danh vừa âm thầm tặng [' + gMeta.n + '] cho 1 bạn Y bí ẩn trong lớp!') : (sName + ' vừa chơi lớn tặng [' + gMeta.n + '] cho ' + tgName + '!'));
        return { status: 'ok', balance: rGf.balance, goldDelta: rGf.delta, message: 'Đã gói & gửi tặng 1 [' + gMeta.n + '] tới Balo của ' + tgName + ' (-' + totalCost.toLocaleString('vi-VN') + 'V)!' };
      }
      return { status: 'error', message: 'Không hỗ trợ economyAction: ' + act };
    }, 12000);
  }

  // 8. ADMIN QUAN LY PHIEU DAC QUYEN & CHOT DAU GIA KIN
  function adminListPerks(grade) {
    var gSS = CoreHub.getGradeSS(grade), events = PvPS16.readEvents(gSS);
    var vouchers = events.filter(function (e) { return e.type === 'PERK_VOUCHER'; }).reverse().slice(0, 40).map(function (e) {
      return { eventId: e.id, time: e.timeStr, studentId: e.sender, studentName: e.payload.studentName || e.sender, perkId: e.payload.perkId, title: e.payload.title, cost: e.payload.cost, targetName: e.payload.targetName || '', note: e.payload.note || '', state: e.state };
    });
    var bids = events.filter(function (e) { return e.type === 'AUCTION_BID' && e.state === 'ACTIVE'; }).map(function (e) {
      return { eventId: e.id, time: e.timeStr, studentId: e.sender, studentName: e.payload.studentName || e.sender, amount: parseInt(e.payload.amount, 10) || 0 };
    }).sort(function (a, b) { return b.amount - a.amount; });
    return { status: 'ok', vouchers: vouchers, bids: bids };
  }

  function adminApprovePerk(grade, eventId) {
    return CoreHub.withGradeLock(grade, function () {
      var gSS = CoreHub.getGradeSS(grade), events = PvPS16.readEvents(gSS);
      var ev = events.find(function (e) { return e.id === eventId && e.type === 'PERK_VOUCHER'; });
      if (!ev) return { status: 'error', message: 'Không tìm thấy phiếu đặc quyền!' };
      PvPS16.updateEvent(gSS, ev.rowNum, 'APPROVED', null, Object.assign(ev.payload, { approvedAt: CoreHub.formatDateVN(CoreHub.nowVN(), true) }));
      PvPS16.appendEvent(gSS, 'MAIL_INBOX', 'T11', ev.sender, 'CONG_KHAI', 'UNREAD', Date.now() + 30 * 86400000, { msg: 'DUYỆT ĐẶC QUYỀN', reply: 'Thầy đã duyệt & xác nhận trao [' + (ev.payload.title || 'Đặc quyền') + '] cho bạn!' });
      return { status: 'ok', message: 'Đã duyệt & gửi thư xác nhận cho ' + (ev.payload.studentName || ev.sender) + '!' };
    }, 10000);
  }

  function adminSettleAuction(grade) {
    return CoreHub.withGradeLock(grade, function () {
      var gSS = CoreHub.getGradeSS(grade), events = PvPS16.readEvents(gSS);
      var bids = events.filter(function (e) { return e.type === 'AUCTION_BID' && e.state === 'ACTIVE'; }).sort(function (a, b) { return (parseInt(b.payload.amount, 10) || 0) - (parseInt(a.payload.amount, 10) || 0); });
      if (!bids.length) return { status: 'error', message: 'Chưa có phiếu Đấu Giá Kín nào đang mở!' };
      var win = bids[0], winAmt = parseInt(win.payload.amount, 10) || 0, winName = win.payload.studentName || win.sender;
      PvPS16.updateEvent(gSS, win.rowNum, 'WON', null, win.payload);
      PvPS16.appendEvent(gSS, 'MAIL_INBOX', 'T11', win.sender, 'CONG_KHAI', 'UNREAD', Date.now() + 30 * 86400000, { msg: 'TRÚNG ĐẤU GIÁ KÍN', reply: 'CHÚC MỪNG! Bạn đã thắng Đấu Giá Kín tháng này với mức ' + winAmt.toLocaleString('vi-VN') + ' Vàng! Hẹn nhận quà đặc biệt tại lớp nhé!' });
      postHotNews_(gSS, win.sender, '🔨 ĐẤU GIÁ', winName + ' vừa thắng Đấu Giá Kín cuối tháng với mức ' + winAmt.toLocaleString('vi-VN') + 'V!');
      var refunded = 0;
      for (var i = 1; i < bids.length; i++) {
        var b = bids[i], bAmt = parseInt(b.payload.amount, 10) || 0, back = Math.round(bAmt * 0.9);
        if (back > 0) Ledger.commitInternal_(gSS, { txId: 'AUCRF_' + b.id, studentId: b.sender, category: 'AUCTION_REFUND', description: 'Hoàn 90% Đấu Giá Kín (đốt 10% phí)', deltaGold: back });
        PvPS16.updateEvent(gSS, b.rowNum, 'REFUNDED_90', null, b.payload);
        refunded++;
      }
      return { status: 'ok', winner: winName, winAmount: winAmt, refundedCount: refunded, message: 'ĐÃ CHỐT ĐẤU GIÁ! Người thắng: ' + winName + ' (' + winAmt.toLocaleString('vi-VN') + 'V) | Đã hoàn 90% cho ' + refunded + ' bạn khác!' };
    }, 15000);
  }

  return {
    getVipInfo: getVipInfo, calcShopPrice: calcShopPrice, handleAction: handleAction,
    adminListPerks: adminListPerks, adminApprovePerk: adminApprovePerk, adminSettleAuction: adminSettleAuction
  };
})();
