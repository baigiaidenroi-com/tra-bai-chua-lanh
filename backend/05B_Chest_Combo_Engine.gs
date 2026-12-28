// =========================================================================
// FILE: 05B_Chest_Combo_Engine.gs | DU AN: TRA BAI CHUA LANH S16 (V16.13.0-P1)
// MO TA: He thong "3 Ruong · 1 Chia Khoa" minh bach % theo hang VIP:
//        1. Ruong Chuyen Can (Mien phi, tran 5) - tu cap khi hoc >=1 bai/ngay, chuoi 3 ngay, full deadline.
//        2. Ruong Nhiem Vu (Khoa xich, tran 3) - mo bang Chia Khoa Hoang Gia (2.000V) hoac doi nhanh +200V.
//        3. Ruong Hoang Gia VIP (VIP 2: 6.500V max 2/ngay | VIP 3: 15.000V max 1/ngay - khong can Chia).
//        4. Khoa khat So Tay Thu Vat toi da 1 lan duy nhat (deferGhostOnce).
// =========================================================================

var ChestS16 = (function () {
  var ITEM_NAMES = {
    ITM1: '🔮 Gương Tiền Tri', ITM2: '🍵 Linh Đan Tụ Khí', ITM3: '🛡️ Hộ Thể Kim Chung',
    ITM5: '📜 Thánh Chỉ Ân Xá', LOUPE: '🔍 Kính Lúp Học Giả', STREAK: '🩹 Bùa Vá Chuỗi',
    SP_KIM2: '⚡ Kim — Cang Phản Phệ', SP_KIM3: '🏅 Kim — Bài Trạng Nguyên',
    SP_HOA2: '🔥 Hỏa — Phụng Liên Trảm', SP_THO3: '⏳ Thổ — Sơn Định Thời (+45s)',
    SP_THUY2: '👁️ Thủy — Nguyệt Thiên Nhãn', SP_THUY3: '❄️ Thủy — Băng Hoãn Thuế',
    KEY_ROYAL: '🗝️ Chìa Khóa Hoàng Gia'
  };

  function getInv_(row) { return CoreHub.safeJsonParse(CoreHub.safeReadVault(row[COL_MAP.STUDENTS.INV_JSON]), {}); }
  function writeInv_(stuSh, rowNum, sid, inv) { CoreHub.safeWriteVault(stuSh, rowNum, COL_MAP.STUDENTS.INV_JSON + 1, JSON.stringify(inv || {}), sid + '_INV'); }
  function weekKeyVN_() { return Utilities.formatDate(CoreHub.nowVN(), S16_META.tz, "yyyy'W'ww"); }
  function yestKeyVN_() { return Utilities.formatDate(new Date(Date.now() - 86400000), S16_META.tz, 'yyyyMMdd'); }
  function pick_(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function addInv_(inv, k, n) { inv[k] = (parseInt(inv[k], 10) || 0) + (parseInt(n, 10) || 1); }

  // BANG XAC SUAT CONG BO MINH BACH 100% (TONG MOI COT DUNG 100%)
  function getQuestRates_(vipTier) {
    var t = parseInt(vipTier, 10) || 0;
    if (t >= 3) return [0, 55, 33, 12];   // VIP 3: 0% o thap nhat! 45% Hiem + Sieu Hiem!
    if (t === 2) return [22, 48, 23, 7];  // VIP 2: 30% Hiem + Sieu Hiem
    if (t === 1) return [35, 43, 17, 5];  // VIP 1: 22% Hiem + Sieu Hiem
    return [45, 40, 12, 3];               // Thuong: 15% Hiem + Sieu Hiem
  }

  function getProbTables() {
    return {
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
        { pct: 55, tier: 'Bộ Đôi Cao Cấp', rarity: 'RARE', desc: '2 món xịn (Gương Tiền Tri + Linh Đan Tụ Khí HOẶC Gương + Kim — Cang Phản Phệ + Định Thời) ~7.500V–10.000V' },
        { pct: 30, tier: 'Bộ Đôi Hộ Mệnh', rarity: 'RARE', desc: 'Bùa Bình An 3 Ngày + Thánh Chỉ Ân Xá HOẶC Cặp 2 món Combo Săn Điểm 10 + 1 Chìa Khóa (~11.500V–13.500V)' },
        { pct: 15, tier: '👑 Siêu Phẩm Phú Hào', rarity: 'EPIC', desc: 'Bùa Bình An 7 Ngày (16.000V) + 1 Gương Tiền Tri HOẶC 2 Gương + 2 Linh Đan Tụ Khí (~16.000V–18.000V)!' }
      ],
      vip3: [
        { pct: 50, tier: 'Gói 3 Món Đế Vương', rarity: 'RARE', desc: '2 Gương Tiền Tri + 1 Linh Đan Tụ Khí + 1 Thánh Chỉ Ân Xá HOẶC Bình An 3 Ngày + 2 Kim — Cang Phản Phệ (~18.000V–21.000V)' },
        { pct: 35, tier: '👑 Siêu Phẩm Hoàng Kim', rarity: 'EPIC', desc: 'Phản Chấn Kim Cang 7 Ngày (18.000V) + 1 Gương HOẶC Bình An 7 Ngày + 1 Linh Đan Tụ Khí (~20.000V–25.000V)' },
        { pct: 15, tier: '👑 ĐẠI BẠO NỔ CHÍ TÔN', rarity: 'LEGEND', desc: 'Chiến Giáp Đế Vương 14 Ngày (35.000V) HOẶC Trọn Bộ 3 món Săn Điểm 10 + Bình An 7 Ngày (~28.000V–35.000V)!' }
      ]
    };
  }

  function getStudentChestState(inv, rules, events, sid) {
    var o = inv || {}, tr = (o._cTrack && typeof o._cTrack === 'object') ? o._cTrack : {};
    var todayC = CoreHub.todayKeyCompact(), todayVN = CoreHub.todayVN(), wk = weekKeyVN_();
    var vip2Used = 0, vip3Used = 0;
    (events || []).forEach(function (e) {
      if (e.sender === sid && e.type === 'CHEST_VIP_OPEN' && e.timeMs && Utilities.formatDate(new Date(e.timeMs), S16_META.tz, 'yyyy-MM-dd') === todayVN) {
        if (e.payload && e.payload.tier === 'VIP3') vip3Used++; else vip2Used++;
      }
    });
    var dailyCnt = (parseInt(o._cDaily, 10) || 0) + (parseInt(o._freeChest, 10) || 0);
    var vipT = (typeof EconomyS16 !== 'undefined') ? EconomyS16.getVipInfo(o, rules).tier : 0;
    var bi = (typeof BossWorldChestS16 !== 'undefined') ? BossWorldChestS16.getChestBagInfo(o, vipT, rules) : { used: dailyCnt + (parseInt(o._cQuest, 10) || 0), cap: 5, extra: 0, extraMax: 15, vipBonus: 0, free: 5 };
    return {
      daily: dailyCnt, dailyCap: parseInt(rules.CHEST_DAILY_CAP, 10) || 5,
      quest: parseInt(o._cQuest, 10) || 0, questCap: bi.cap,
      bagUsed: bi.used, bagCap: bi.cap, bagExtra: bi.extra, bagExtraMax: bi.extraMax, vipBagBonus: bi.vipBonus,
      keys: parseInt(o._keys, 10) || 0,
      vip2Bag: parseInt(o._cVip2, 10) || 0, vip3Bag: parseInt(o._cVip3, 10) || 0,
      vip2Used: vip2Used, vip2Max: parseInt(rules.CHEST_VIP2_MAX_DAY, 10) || 2,
      vip3Used: vip3Used, vip3Max: parseInt(rules.CHEST_VIP3_MAX_DAY, 10) || 1,
      dailyGot: tr.day === todayC, streak: parseInt(tr.streak, 10) || 0,
      l1HighStreak: parseInt(tr.l1High, 10) || 0,
      revFixWk: tr.wk === wk ? (parseInt(tr.revFix, 10) || 0) : 0,
      probTables: getProbTables()
    };
  }

  // TU DONG CAP RUONG CHUYEN CAN & RUONG NHIEM VU SAU MOI BAI HOC HOP LE
  function onStudyAwardChests(gSS, stuSh, rowNum, sid, actType, subj, unitPart, score, secStatus, fixedCount) {
    if (!sid || sid === 'T11' || secStatus !== 'OK') return [];
    var rules = SchemaManager.readGlobalRules(false), f = Ledger.findStudentRow_(stuSh, sid);
    if (!f) return [];
    var inv = getInv_(f.data), tr = (inv._cTrack && typeof inv._cTrack === 'object') ? inv._cTrack : {};
    var todayC = CoreHub.todayKeyCompact(), yestC = yestKeyVN_(), wk = weekKeyVN_();
    var vipT0 = (typeof EconomyS16 !== 'undefined') ? EconomyS16.getVipInfo(inv, rules).tier : 0;
    var bi0 = (typeof BossWorldChestS16 !== 'undefined') ? BossWorldChestS16.getChestBagInfo(inv, vipT0, rules) : { used: parseInt(inv._cQuest, 10) || 0, cap: 5 };
    var bagUsed = bi0.used, qCap = bi0.cap, msgs = [], changed = false;
    var giveQuest = function (reason) {
      if (bagUsed < qCap) { addInv_(inv, '_cQuest', 1); bagUsed++; changed = true; msgs.push('🟡 +1 Rương Nhiệm Vụ (' + reason + ')!'); }
      else { msgs.push('⚠️ Kho Rương đã đầy (' + bagUsed + '/' + qCap + ') — mở bớt bằng Chìa hoặc mở rộng Kho Rương!'); }
    };
    if (tr.day !== todayC) {
      tr.streak = (tr.day === yestC) ? ((parseInt(tr.streak, 10) || 0) + 1) : 1; tr.day = todayC; changed = true;
      giveQuest('Chăm học hằng ngày');
      if (tr.streak > 0 && tr.streak % 3 === 0) giveQuest('Chuỗi chuyên cần ' + tr.streak + ' ngày');
    }
    if (tr.wk !== wk) { tr.wk = wk; tr.revFix = 0; tr.revAwarded = false; changed = true; }
    tr.cl = (tr.cl && typeof tr.cl === 'object') ? tr.cl : {};
    var curQ = bagUsed;
    if (actType === 'FLASHCARD' && unitPart) {
      var fcK = 'FC_' + subj + '_' + unitPart;
      if (!tr.cl[fcK]) { tr.cl[fcK] = 1; giveQuest('Hoàn thành Flashcard lần đầu'); }
    }
    if (actType === 'TEST_L1') {
      if (score >= 10) giveQuest('Đạt điểm tuyệt đối 10/10');
      if (score >= 9.0) {
        tr.l1High = (parseInt(tr.l1High, 10) || 0) + 1; changed = true;
        if (tr.l1High >= 3) { tr.l1High = 0; giveQuest('Chuỗi 3 bài L1 >= 9.0đ'); }
      } else if (tr.l1High) { tr.l1High = 0; changed = true; }
      var um = String(unitPart || '').match(/Unit\s*(\d+)/i), semU = parseInt(SchemaManager.readGradeConfig(gSS).SEMESTER_START_UNIT, 10) || 7;
      if (um && parseInt(um[1], 10) >= semU && score >= 7.5) {
        var uNum = parseInt(um[1], 10), mKey = 'U' + uNum + '_' + subj;
        if (!tr.cl[mKey]) {
          var logSh = gSS.getSheetByName('Logs'), lr = logSh ? logSh.getLastRow() : 0, hasP1 = false, hasP2 = false;
          if (logSh && lr > 1) {
            var cLogs = logSh.getRange(2, 3, lr - 1, 15).getValues();
            for (var i = 0; i < cLogs.length; i++) {
              if (String(cLogs[i][0] || '').trim().toUpperCase() !== sid || String(cLogs[i][2] || '') !== 'TEST_L1' || String(cLogs[i][3] || '') !== subj) continue;
              var axL = (cLogs[i][14] === true || String(cLogs[i][14]).toUpperCase() === 'TRUE');
              if (!axL && CoreHub.secCode(cLogs[i][12]) !== 'OK') continue;
              var up = String(cLogs[i][4] || '').trim();
              if (up === 'Unit ' + uNum + ' - P1' || up === 'Unit ' + uNum) hasP1 = true;
              if (up === 'Unit ' + uNum + ' - P2' || subj === 'grammar') hasP2 = true;
            }
          }
          if (hasP1 && hasP2) {
            tr.cl[mKey] = 1; changed = true;
            if (curQ < qCap) { addInv_(inv, '_cQuest', 1); curQ++; msgs.push('🟡 Hoàn thành trọn môn ' + subj.toUpperCase() + ' Unit ' + uNum + ': +1 Rương Nhiệm Vụ!'); }
          }
        }
      }
    }
    if (actType === 'REVENGE' && fixedCount > 0) {
      tr.revFix = (parseInt(tr.revFix, 10) || 0) + fixedCount; changed = true;
      if (tr.revFix >= 5 && !tr.revAwarded) {
        tr.revAwarded = true;
        if (curQ < qCap) { addInv_(inv, '_cQuest', 1); msgs.push('🟡 Diệt >= 5 từ Hình Bộ tuần này: +1 Rương Nhiệm Vụ!'); }
      }
    }
    if (changed) { inv._cTrack = tr; writeInv_(stuSh, f.row, sid, inv); }
    return msgs;
  }

  function grantPeaceOrReflect_(gSS, sid, stuName, hours, hp, blk, withRef) {
    var nowMs = Date.now(), exp = nowMs + hours * 3600000;
    PvPS16.appendEvent(gSS, 'PEACE_SHIELD', sid, sid, 'CONG_KHAI', 'ACTIVE', exp, { tier: 'CHEST', hp: hp, maxHp: hp, blockPct: blk });
    PvPS16.appendEvent(gSS, 'SP_THUY3', sid, sid, 'CONG_KHAI', 'ACTIVE', exp, { fromChest: true });
    if (withRef) PvPS16.appendEvent(gSS, 'REFLECT_7D', sid, sid, 'CONG_KHAI', 'ACTIVE', exp, { studentName: stuName });
  }

  function handleAction(grade, params) {
    var act = String(params.action || '').trim(), sid = String(params.studentId || '').trim().toUpperCase();
    return CoreHub.withGradeLock(grade, function () {
      var gSS = CoreHub.getGradeSS(grade), stuSh = gSS.getSheetByName('Students'), f = Ledger.findStudentRow_(stuSh, sid);
      if (!f) return { status: 'error', message: 'Không tìm thấy Mã HS!' };
      var S = COL_MAP.STUDENTS, sName = String(f.data[S.NAME] || sid), bal = Math.round(parseFloat(f.data[S.GOLD]) || 0);
      var rules = SchemaManager.readGlobalRules(false), inv = getInv_(f.data), nowMs = Date.now();
      var vip = (typeof EconomyS16 !== 'undefined') ? EconomyS16.getVipInfo(inv, rules) : { tier: 0, discPct: 0 };
      var events = PvPS16.readEvents(gSS);

      // 0. KHOA KHAT SO TAY THU VAT 1 LAN DUY NHAT
      if (act === 'deferGhostOnce') {
        var foundG = false, alreadyDef = false;
        events.forEach(function (e) {
          if (e.type === 'GHOST_QUEST' && e.target === sid && e.state === 'ACTIVE' && (!e.expMs || e.expMs > nowMs)) {
            foundG = true;
            if (e.payload.deferredOnce) alreadyDef = true;
            else { e.payload.deferredOnce = true; e.payload.deferredAt = nowMs; PvPS16.updateEvent(gSS, e.rowNum, null, null, e.payload); }
          }
        });
        if (!foundG) return { status: 'ok', message: 'Không có bài khảo Sổ Tay Thù Vặt nào!' };
        if (alreadyDef) return { status: 'error', message: 'Bạn đã hết lượt xin khất! Bắt buộc phải trả bài ngay bây giờ.' };
        return { status: 'ok', message: 'Đã chấp thuận cho bạn xin khất 1 lần duy nhất! (Chợ Đen & Mở Rương tạm khóa cho tới khi bạn trả bài xong).' };
      }

      // 1. MUA CHIA KHOA HOANG GIA (CO GIAM VIP & FLASH SALE!)
      if (act === 'buyKey') {
        var kBase = parseInt(rules.KEY_ROYAL_COST, 10) || 2000;
        var prK = (typeof EconomyS16 !== 'undefined') ? EconomyS16.calcShopPrice(kBase, rules, inv, { allowVip: true, allowFlash: true, itemId: 'KEY_ROYAL' }) : { finalPrice: kBase, discPct: 0 };
        if (bal < prK.finalPrice) return { status: 'error', message: 'Không đủ ' + prK.finalPrice.toLocaleString('vi-VN') + ' Vàng để mua Chìa Khóa!' };
        var rK = Ledger.commitInternal_(gSS, { txId: 'KEY_' + sid + '_' + nowMs, studentId: sid, category: 'SHOP', description: 'Mua Chìa Khóa Hoàng Gia' + (prK.discPct ? (' (-' + prK.discPct + '%)') : ''), deltaGold: -prK.finalPrice });
        addInv_(inv, '_keys', 1);
        if (prK.usedFlash && prK.flashKey) inv[prK.flashKey] = 1;
        writeInv_(stuSh, f.row, sid, inv);
        return { status: 'ok', balance: rK.balance, goldDelta: rK.delta, inventory: inv, chestState: getStudentChestState(inv, rules, events, sid), message: '🎒 Đã mua 🗝️ 1 Chìa Khóa Hoàng Gia (-' + prK.finalPrice.toLocaleString('vi-VN') + 'V) cất vào Balo!' };
      }
      // 1B. MUA RUONG NHIEM VU & RUONG VIP CAT BALO
      if (act === 'expandChestBag' && typeof BossWorldChestS16 !== 'undefined') {
        var rEx = BossWorldChestS16.buyChestBagExpand(gSS, stuSh, f, sid, inv, bal, params.packId, rules, nowMs);
        if (rEx.status === 'ok') rEx.chestState = getStudentChestState(rEx.inventory, rules, events, sid);
        return rEx;
      }
      if (act === 'buyQuestChest') {
        var biQ = (typeof BossWorldChestS16 !== 'undefined') ? BossWorldChestS16.getChestBagInfo(inv, vip.tier, rules) : { used: parseInt(inv._cQuest, 10) || 0, cap: 5 };
        if (biQ.used >= biQ.cap) return { status: 'error', message: 'Kho Rương đã đầy (' + biQ.used + '/' + biQ.cap + ' ô)! Hãy mở bớt bằng Chìa hoặc mua Gói Mở Rộng Kho Rương!' };
        var qBase = parseInt(rules.CHEST_QUEST_BUY_COST, 10) || 1500;
        var prQ = (typeof EconomyS16 !== 'undefined') ? EconomyS16.calcShopPrice(qBase, rules, inv, { allowVip: true, allowFlash: true, itemId: 'CHEST_QUEST' }) : { finalPrice: qBase, discPct: 0 };
        if (bal < prQ.finalPrice) return { status: 'error', message: 'Không đủ ' + prQ.finalPrice.toLocaleString('vi-VN') + ' Vàng để mua Rương Nhiệm Vụ!' };
        var rQb = Ledger.commitInternal_(gSS, { txId: 'BUYQC_' + sid + '_' + nowMs, studentId: sid, category: 'SHOP', description: 'Mua cất Balo: Rương Nhiệm Vụ' + (prQ.discPct ? (' (-' + prQ.discPct + '%)') : ''), deltaGold: -prQ.finalPrice });
        addInv_(inv, '_cQuest', 1); if (prQ.usedFlash && prQ.flashKey) inv[prQ.flashKey] = 1; writeInv_(stuSh, f.row, sid, inv);
        return { status: 'ok', balance: rQb.balance, goldDelta: rQb.delta, inventory: inv, chestState: getStudentChestState(inv, rules, events, sid), message: '🎒 Đã mua 🟡 1 Rương Nhiệm Vụ (-' + prQ.finalPrice.toLocaleString('vi-VN') + 'V) cất vào Balo Ngăn 2!' };
      }
      if (act === 'buyVipChest') {
        var tVb = String(params.tier || 'VIP2').toUpperCase(), isV3b = tVb === 'VIP3', needVb = isV3b ? 3 : 2, bagK = isV3b ? '_cVip3' : '_cVip2';
        if (vip.tier < needVb) return { status: 'error', message: '🔒 Rương ' + (isV3b ? 'Đế Vương' : 'Phú Hào') + ' chỉ dành riêng cho VIP ' + needVb + ' trở lên!' };
        var stB = getStudentChestState(inv, rules, events, sid), usedB = isV3b ? stB.vip3Used : stB.vip2Used, maxB = isV3b ? stB.vip3Max : stB.vip2Max, inBag = parseInt(inv[bagK], 10) || 0;
        if (usedB + inBag >= maxB) return { status: 'error', message: 'Bạn đã mua/mở đủ ' + maxB + '/' + maxB + ' Rương ' + (isV3b ? 'Đế Vương' : 'Phú Hào') + ' hôm nay! Vào Balo Ngăn 2 mở rương đang giữ nhé.' };
        var costVb = isV3b ? (parseInt(rules.CHEST_VIP3_COST, 10) || 15000) : (parseInt(rules.CHEST_VIP2_COST, 10) || 6500);
        if (bal < costVb) return { status: 'error', message: 'Không đủ ' + costVb.toLocaleString('vi-VN') + ' Vàng!' };
        var rVb = Ledger.commitInternal_(gSS, { txId: 'BUYVC_' + tVb + '_' + sid + '_' + nowMs, studentId: sid, category: 'SHOP', description: 'Mua cất Balo: Rương ' + (isV3b ? 'Đế Vương (VIP 3)' : 'Phú Hào (VIP 2)'), deltaGold: -costVb });
        addInv_(inv, bagK, 1); writeInv_(stuSh, f.row, sid, inv);
        return { status: 'ok', balance: rVb.balance, goldDelta: rVb.delta, inventory: inv, chestState: getStudentChestState(inv, rules, events, sid), message: '🎒 Đã mua 👑 1 Rương ' + (isV3b ? 'Đế Vương' : 'Phú Hào') + ' (-' + costVb.toLocaleString('vi-VN') + 'V) cất vào Balo Ngăn 2!' };
      }

      // 2. MO RUONG CHUYEN CAN (100% MIEN PHI)
      if (act === 'openDailyChest') {
        var cD = parseInt(inv._cDaily, 10) || 0, cF = parseInt(inv._freeChest, 10) || 0;
        if (cD + cF < 1) return { status: 'error', message: 'Bạn chưa có Rương Chuyên Cần nào! Hãy học xong >= 1 bài hôm nay để nhận miễn phí nhé.' };
        if (cD > 0) inv._cDaily = cD - 1; else inv._freeChest = cF - 1;
        var r1 = Math.random() * 100, rar = 'COMMON', rewards = [], gWin = 0;
        if (r1 < 45) {
          gWin = pick_([150, 200, 250, 300]);
          var rG1 = Ledger.commitInternal_(gSS, { txId: 'CHD_' + sid + '_' + nowMs, studentId: sid, category: 'LOTTERY', description: 'Mở Rương Chuyên Cần (+' + gWin + 'V)', deltaGold: gWin });
          bal = rG1.balance; rewards.push('💰 +' + gWin + ' Vàng Chuyên Cần');
        } else if (r1 < 85) {
          var it1 = pick_(['LOUPE', 'SP_THUY2', 'SP_THO3', 'ITM3']);
          addInv_(inv, it1, 1); rewards.push(ITEM_NAMES[it1]);
        } else {
          rar = 'RARE';
          var itR = pick_(['SP_KIM3', 'SP_HOA2', 'KEY_ROYAL']);
          if (itR === 'KEY_ROYAL') addInv_(inv, '_keys', 1); else addInv_(inv, itR, 1);
          rewards.push('✨ ' + ITEM_NAMES[itR]);
        }
        writeInv_(stuSh, f.row, sid, inv);
        return { status: 'ok', chestType: 'DAILY', rarity: rar, rewards: rewards, balance: bal, goldDelta: gWin, inventory: inv, chestState: getStudentChestState(inv, rules, events, sid), message: 'Mở Rương Chuyên Cần nhận: ' + rewards.join(' + ') };
      }

      // 3. MO RUONG NHIEM VU (DUNG CHIA KHOA HOAC DOI NHANH +200V KHONG UC CHE)
      if (act === 'openQuestChest') {
        var cQ = parseInt(inv._cQuest, 10) || 0;
        if (cQ < 1) return { status: 'error', message: 'Bạn chưa có Rương Nhiệm Vụ nào! Hãy hoàn thành trọn 1 môn Unit HK2 hoặc diệt 5 từ Hình Bộ nhé.' };
        var modeQ = String(params.openMode || 'key').toLowerCase();
        if (modeQ === 'cash') {
          var cashV = parseInt(rules.CHEST_QUEST_CASH, 10) || 200;
          var rCs = Ledger.commitInternal_(gSS, { txId: 'CHQC_' + sid + '_' + (params.txId || params.requestId || nowMs), studentId: sid, category: 'LOTTERY', description: 'Bán lại Rương Nhiệm Vụ không dùng Chìa', deltaGold: cashV });
          if (!rCs.duplicate) { inv._cQuest = cQ - 1; writeInv_(stuSh, f.row, sid, inv); }
          return { status: 'ok', chestType: 'QUEST', rarity: 'COMMON', rewards: ['💰 +' + cashV + ' Vàng (Bán lại Rương)'], balance: rCs.balance, goldDelta: rCs.delta, inventory: inv, chestState: getStudentChestState(inv, rules, events, sid), message: 'Đã bán lại Rương Nhiệm Vụ nhận +' + cashV + ' Vàng!' };
        }
        var curK = parseInt(inv._keys, 10) || 0, spentG = 0;
        if (curK > 0) { inv._keys = curK - 1; }
        else if (params.autoBuyKey) {
          var kb2 = parseInt(rules.KEY_ROYAL_COST, 10) || 2000;
          var pr2 = (typeof EconomyS16 !== 'undefined') ? EconomyS16.calcShopPrice(kb2, rules, inv, { allowVip: true, allowFlash: true, itemId: 'KEY_ROYAL' }) : { finalPrice: kb2, discPct: 0 };
          if (bal < pr2.finalPrice) return { status: 'error', message: 'Không đủ ' + pr2.finalPrice.toLocaleString('vi-VN') + ' Vàng mua Chìa Khóa! Bạn có thể bấm Đổi nhanh (+200V).' };
          var rBk = Ledger.commitInternal_(gSS, { txId: 'QKEY_' + sid + '_' + nowMs, studentId: sid, category: 'SHOP', description: 'Mua Chìa Khóa mở Rương Nhiệm Vụ' + (pr2.discPct ? (' (-' + pr2.discPct + '%)') : ''), deltaGold: -pr2.finalPrice });
          bal = rBk.balance; spentG = pr2.finalPrice;
          if (pr2.usedFlash && pr2.flashKey) inv[pr2.flashKey] = 1;
        } else { return { status: 'error', message: 'Bạn chưa có Chìa Khóa Hoàng Gia!' }; }
        inv._cQuest = cQ - 1;
        var rts = getQuestRates_(vip.tier), roll = Math.random() * 100, rarQ = 'COMMON', rewQ = [], gWinQ = 0;
        if (roll < rts[0]) {
          var p1 = pick_(['SP_KIM3', 'SP_HOA2', 'SP_THUY3', 'GOLD1000']);
          if (p1 === 'GOLD1000') { gWinQ = 1000; bal = Ledger.commitInternal_(gSS, { txId: 'CHQW_' + sid + '_' + nowMs, studentId: sid, category: 'LOTTERY', description: 'Rương Nhiệm Vụ: +1.000V', deltaGold: 1000 }).balance; rewQ.push('💰 +1.000 Vàng'); }
          else if (p1 === 'SP_THUY3') { PvPS16.appendEvent(gSS, 'SP_THUY3', sid, sid, 'CONG_KHAI', 'ACTIVE', nowMs + 72 * 3600000, { fromChest: true }); rewQ.push('❄️ Hoãn Thuế 72h (Tự bật)'); }
          else { addInv_(inv, p1, 1); rewQ.push(ITEM_NAMES[p1]); }
        } else if (roll < rts[0] + rts[1]) {
          var p2 = pick_(['ITM1', 'ITM2', 'SP_KIM2', 'PEACE24']);
          if (p2 === 'PEACE24') { grantPeaceOrReflect_(gSS, sid, sName, 24, 2, 70, false); rewQ.push('🧿 Bùa Bình An 24h (2 Giáp)'); }
          else { addInv_(inv, p2, 1); rewQ.push(ITEM_NAMES[p2]); }
        } else if (roll < rts[0] + rts[1] + rts[2]) {
          rarQ = 'RARE';
          var p3 = pick_(['PEACE3D', 'ITM5', 'COMBO2']);
          if (p3 === 'PEACE3D') { grantPeaceOrReflect_(gSS, sid, sName, 72, 3, 75, false); rewQ.push('🧿 Bùa Bình An 3 Ngày (3 Giáp)'); }
          else if (p3 === 'ITM5') { addInv_(inv, 'ITM5', 1); rewQ.push(ITEM_NAMES.ITM5); }
          else { addInv_(inv, 'SP_KIM3', 1); addInv_(inv, 'SP_HOA2', 1); rewQ.push('🔥 CẶP COMBO: ' + ITEM_NAMES.SP_KIM3 + ' + ' + ITEM_NAMES.SP_HOA2); }
        } else {
          rarQ = 'EPIC';
          var p4 = pick_(['PEACE7D', 'COMBO_VIP', 'GOLD6000']);
          if (p4 === 'PEACE7D') { grantPeaceOrReflect_(gSS, sid, sName, 168, 4, 80, false); rewQ.push('👑 Bùa Bình An 7 Ngày (4 Giáp)'); }
          else if (p4 === 'COMBO_VIP') { addInv_(inv, 'ITM1', 1); addInv_(inv, 'ITM2', 1); rewQ.push('👑 CẶP HỌC BÁ: ' + ITEM_NAMES.ITM1 + ' + ' + ITEM_NAMES.ITM2); }
          else { gWinQ = 6000; bal = Ledger.commitInternal_(gSS, { txId: 'CHQJ_' + sid + '_' + nowMs, studentId: sid, category: 'LOTTERY', description: 'Rương Nhiệm Vụ: Kim Nguyên Bảo +6.000V', deltaGold: 6000 }).balance; rewQ.push('👑 KIM NGUYÊN BẢO +6.000 Vàng!'); }
          PvPS16.appendEvent(gSS, 'HOT_NEWS', sid, 'ALL', 'CONG_KHAI', 'ACTIVE', nowMs + 48 * 3600000, { tag: '🎁 NỔ RƯƠNG', msg: sName + ' vừa dùng Chìa Khóa mở Rương Nhiệm Vụ nổ đồ SIÊU HIẾM: ' + rewQ.join(' + ') + '!' });
        }
        writeInv_(stuSh, f.row, sid, inv);
        return { status: 'ok', chestType: 'QUEST', rarity: rarQ, rewards: rewQ, balance: bal, goldDelta: gWinQ - spentG, inventory: inv, chestState: getStudentChestState(inv, rules, events, sid), message: 'Mở Rương Nhiệm Vụ nhận: ' + rewQ.join(' + ') };
      }

      // 4. MO RUONG HOANG GIA VIP (VIP 2: 6.500V max 2/ngay | VIP 3: 15.000V max 1/ngay)
      if (act === 'openVipChest') {
        var tierV = String(params.tier || 'VIP2').toUpperCase(), isV3 = tierV === 'VIP3', needV = isV3 ? 3 : 2;
        if (vip.tier < needV) return { status: 'error', message: '🔒 Rương ' + (isV3 ? 'Đế Vương' : 'Phú Hào') + ' chỉ dành riêng cho VIP ' + needV + ' trở lên!' };
        var stNow = getStudentChestState(inv, rules, events, sid);
        var usedV = isV3 ? stNow.vip3Used : stNow.vip2Used, maxV = isV3 ? stNow.vip3Max : stNow.vip2Max;
        if (usedV >= maxV) return { status: 'error', message: 'Hôm nay bạn đã mở đủ ' + maxV + '/' + maxV + ' Rương ' + (isV3 ? 'Đế Vương' : 'Phú Hào') + '! Hẹn ngày mai nhé.' };
        var bagKeyV = isV3 ? '_cVip3' : '_cVip2', bagCntV = parseInt(inv[bagKeyV], 10) || 0, spentV = 0;
        if (params.fromBalo || bagCntV > 0) {
          if (bagCntV < 1) return { status: 'error', message: 'Balo chưa có Rương ' + (isV3 ? 'Đế Vương' : 'Phú Hào') + '! Hãy ghé Chợ Đen Tab 5 mua nhé.' };
          inv[bagKeyV] = bagCntV - 1; if (inv[bagKeyV] <= 0) delete inv[bagKeyV];
        } else {
          spentV = isV3 ? (parseInt(rules.CHEST_VIP3_COST, 10) || 15000) : (parseInt(rules.CHEST_VIP2_COST, 10) || 6500);
          if (bal < spentV) return { status: 'error', message: 'Không đủ ' + spentV.toLocaleString('vi-VN') + ' Vàng!' };
          bal = Ledger.commitInternal_(gSS, { txId: 'CHV_' + tierV + '_' + sid + '_' + nowMs, studentId: sid, category: 'SHOP', description: 'Mở Rương ' + (isV3 ? 'Đế Vương (VIP 3)' : 'Phú Hào (VIP 2)'), deltaGold: -spentV }).balance;
        }
        var rv = Math.random() * 100, rarV = 'RARE', rewV = [];
        if (!isV3) {
          if (rv < 55) { addInv_(inv, 'ITM1', 1); addInv_(inv, 'ITM2', 1); rewV = [ITEM_NAMES.ITM1, ITEM_NAMES.ITM2]; }
          else if (rv < 85) { grantPeaceOrReflect_(gSS, sid, sName, 72, 3, 75, false); addInv_(inv, 'ITM5', 1); rewV = ['🧿 Bùa Bình An 3 Ngày (3 Giáp)', ITEM_NAMES.ITM5]; }
          else { rarV = 'EPIC'; grantPeaceOrReflect_(gSS, sid, sName, 168, 4, 80, false); addInv_(inv, 'ITM1', 1); rewV = ['👑 Bùa Bình An 7 Ngày (4 Giáp)', ITEM_NAMES.ITM1]; }
        } else {
          if (rv < 50) { addInv_(inv, 'ITM1', 2); addInv_(inv, 'ITM2', 1); addInv_(inv, 'ITM5', 1); rewV = ['2x ' + ITEM_NAMES.ITM1, ITEM_NAMES.ITM2, ITEM_NAMES.ITM5]; }
          else if (rv < 85) { rarV = 'EPIC'; grantPeaceOrReflect_(gSS, sid, sName, 168, 4, 80, true); addInv_(inv, 'ITM1', 1); rewV = ['👑 Phản Chấn + Bình An 7 Ngày', ITEM_NAMES.ITM1]; }
          else { rarV = 'LEGEND'; grantPeaceOrReflect_(gSS, sid, sName, 336, 6, 85, true); addInv_(inv, 'SP_KIM3', 1); addInv_(inv, 'SP_HOA2', 1); rewV = ['👑 CHIẾN GIÁP ĐẾ VƯƠNG 14 NGÀY (6 Giáp + Phản Đòn)', ITEM_NAMES.SP_KIM3, ITEM_NAMES.SP_HOA2]; }
        }
        writeInv_(stuSh, f.row, sid, inv);
        PvPS16.appendEvent(gSS, 'CHEST_VIP_OPEN', sid, sid, 'CONG_KHAI', 'DONE', nowMs + 2 * 86400000, { tier: tierV, rewards: rewV });
        if (rarV === 'EPIC' || rarV === 'LEGEND') {
          PvPS16.appendEvent(gSS, 'HOT_NEWS', sid, 'ALL', 'CONG_KHAI', 'ACTIVE', nowMs + 48 * 3600000, { tag: '👑 NỔ RƯƠNG VIP', msg: sName + ' vừa mở Rương ' + (isV3 ? 'Đế Vương' : 'Phú Hào') + ' nổ siêu phẩm: ' + rewV.join(' + ') + '!' });
        }
        var evsAfter = PvPS16.readEvents(gSS);
        return { status: 'ok', chestType: tierV, rarity: rarV, rewards: rewV, balance: bal, goldDelta: -spentV, inventory: inv, chestState: getStudentChestState(inv, rules, evsAfter, sid), message: 'Mở Rương ' + (isV3 ? 'Đế Vương' : 'Phú Hào') + ' nhận: ' + rewV.join(' + ') };
      }
      return { status: 'error', message: 'Không hỗ trợ chestAction: ' + act };
    }, 12000);
  }


  // =========================================================================
  // 3 BO COMBO KIM CUONG (SAN DIEM 10 · KHAC TINH SO DEN · BAT BAI VO LAM)
  // =========================================================================
  function evalTestL1Combo(gSS, sid, sName, inv, params, score, secStatus, grossG, tnBonus, rules) {
    if (secStatus !== 'OK' || !inv) return { bonusGold: 0, comboMsg: '', invChanged: false };
    if (params && params.useSuperComboTen && (parseInt(inv.COMBO_TEN, 10) || 0) > 0) {
      inv.COMBO_TEN--; if (inv.COMBO_TEN <= 0) delete inv.COMBO_TEN;
      var bonusS = Math.round(grossG * 0.25), gotCh = false;
      if (score >= 9.5) {
        var tnCapS = parseInt(rules.SP_KIM3_MAX_BONUS, 10) || 2200;
        bonusS += Math.round(tnCapS * 0.75);
        var qCapS = parseInt(rules.CHEST_QUEST_CAP, 10) || 3;
        if ((parseInt(inv._cQuest, 10) || 0) < qCapS) { addInv_(inv, '_cQuest', 1); gotCh = true; }
        addInv_(inv, '_keys', 1);
        PvPS16.appendEvent(gSS, 'HOT_NEWS', sid, 'ALL', 'CONG_KHAI', 'ACTIVE', Date.now() + 48 * 3600000, { tag: '👑 SIÊU ẤN L1', msg: sName + ' vừa kích nổ [Ấn Thiên Đỉnh Trạng Nguyên] đạt ' + score + 'đ — nhận +' + bonusS + 'V + 1 Rương Nhiệm Vụ + 1 Chìa Khóa!' });
      }
      return { bonusGold: bonusS, comboMsg: '👑 SIÊU ẤN THIÊN ĐỈNH TRẠNG NGUYÊN (GHÉP 3): +25% Vàng (+' + bonusS + 'V)' + (score >= 9.5 ? (' + Tặng 1 🗝️ Chìa Khóa' + (gotCh ? ' & 1 🟡 Rương Nhiệm Vụ!' : '!')) : '!'), invChanged: true };
    }
    var hasSpy = (parseInt(inv._spiedUntil, 10) || 0) > Date.now();
    var hasTN = !!params.useTrangNguyen;
    var hasCS = !!params.usedComboSave || (!!params.hasComboSave && (parseInt(inv.SP_HOA2, 10) || 0) > 0);
    var cnt = (hasSpy ? 1 : 0) + (hasTN ? 1 : 0) + (hasCS ? 1 : 0);
    if (cnt < 2) return { bonusGold: 0, comboMsg: '', invChanged: false };
    var invChanged = false, bonusG = Math.round(grossG * 0.15), msg = '';
    if (hasSpy) { delete inv._spiedUntil; invChanged = true; }
    if (hasCS && !params.usedComboSave && (parseInt(inv.SP_HOA2, 10) || 0) > 0) {
      inv.SP_HOA2--; if (inv.SP_HOA2 <= 0) delete inv.SP_HOA2; invChanged = true;
    }
    if (cnt >= 3 && score >= 9.5) {
      var extraTn = Math.round((parseInt(tnBonus, 10) || 0) * 0.5);
      bonusG += extraTn;
      var qCap = parseInt(rules.CHEST_QUEST_CAP, 10) || 3, curQ = parseInt(inv._cQuest, 10) || 0, gotChest = false;
      if (curQ < qCap) { addInv_(inv, '_cQuest', 1); invChanged = true; gotChest = true; }
      msg = '🔥 SIÊU BỘ SĂN ĐIỂM 10 (3/3): +15% Vàng & x1.5 Trạng Nguyên (+' + bonusG + 'V)' + (gotChest ? ' + Tặng 1 🟡 Rương Nhiệm Vụ!' : '!');
      PvPS16.appendEvent(gSS, 'HOT_NEWS', sid, 'ALL', 'CONG_KHAI', 'ACTIVE', Date.now() + 48 * 3600000, { tag: '🔥 TRẠNG NGUYÊN', msg: sName + ' vừa kích hoạt đủ 3 món [Bộ Săn Điểm 10] đạt ' + score + 'đ — nhận +' + bonusG + 'V!' });
    } else {
      msg = '🔥 BỘ SĂN ĐIỂM 10 (' + cnt + '/3): Cộng thêm +15% Vàng bài thi (+' + bonusG + 'V)!';
    }
    return { bonusGold: bonusG, comboMsg: msg, invChanged: invChanged };
  }

  function evalRevengeCombo(inv, params, rewPer, usedKC, usedEye, usedLp) {
    if (!inv) return { rewPer: rewPer, comboMsg: '', invChanged: false };
    if (params && params.useSuperComboRev && (parseInt(inv.COMBO_REV, 10) || 0) > 0) {
      inv.COMBO_REV--; if (inv.COMBO_REV <= 0) delete inv.COMBO_REV;
      inv._unlockRevenge = (parseInt(inv._unlockRevenge, 10) || 0) + 1;
      return { rewPer: Math.max(rewPer, 300), extraShieldHits: 5, comboMsg: '⚖️ PHÁP ĐỈNH THANH TẨY SỔ ĐEN (GHÉP 3): Đỡ 5 đòn sai + Thưởng +300V/từ & Tặng +1 lượt Phục Thù miễn phí hôm nay!', invChanged: true };
    }
    var c1 = !!usedKC, c2 = !!usedEye, c3 = (parseInt(usedLp, 10) || 0) > 0, invChanged = false;
    if (params && params.equipComboRev) {
      if (!c1 && (parseInt(inv.ITM3, 10) || 0) > 0) { inv.ITM3--; if (inv.ITM3 <= 0) delete inv.ITM3; c1 = true; invChanged = true; }
      if (!c2 && (parseInt(inv.SP_THUY2, 10) || 0) > 0) { inv.SP_THUY2--; if (inv.SP_THUY2 <= 0) delete inv.SP_THUY2; c2 = true; invChanged = true; }
      if (!c3 && (parseInt(inv.LOUPE, 10) || 0) > 0) { inv.LOUPE--; if (inv.LOUPE <= 0) delete inv.LOUPE; c3 = true; invChanged = true; }
    }
    var cnt = (c1 ? 1 : 0) + (c2 ? 1 : 0) + (c3 ? 1 : 0);
    if (cnt >= 3) {
      inv._unlockRevenge = (parseInt(inv._unlockRevenge, 10) || 0) + 1; invChanged = true;
      return { rewPer: Math.max(rewPer, 250), comboMsg: '⚖️ SIÊU BỘ KHẮC TINH SỔ ĐEN (3/3): Thưởng tăng lên +250V/từ & Tặng +1 lượt Phục Thù miễn phí hôm nay!', invChanged: invChanged };
    }
    if (cnt === 2) {
      return { rewPer: Math.max(rewPer, 200), comboMsg: '⚖️ BỘ KHẮC TINH SỔ ĐEN (2/3): Thưởng sửa đúng nâng lên +200V/từ!', invChanged: invChanged };
    }
    return { rewPer: rewPer, comboMsg: '', invChanged: invChanged };
  }

  function onPvpReflectCombo(gSS, peaceEv) {
    if (!peaceEv || !peaceEv.payload) return '';
    var curHp = parseInt(peaceEv.payload.hp, 10) || 0, maxHp = parseInt(peaceEv.payload.maxHp, 10) || 2;
    var newHp = Math.min(maxHp + 1, curHp + 1);
    peaceEv.payload.hp = newHp;
    PvPS16.updateEvent(gSS, peaceEv.rowNum, 'ACTIVE', null, peaceEv.payload);
    return ' | ⚔️ BỘ BẤT BẠI VÕ LÂM: Tự hồi phục +1 Lớp Giáp Bình An (còn ' + newHp + ' lớp)!';
  }

  return { getProbTables: getProbTables, getStudentChestState: getStudentChestState, onStudyAwardChests: onStudyAwardChests, evalTestL1Combo: evalTestL1Combo, evalRevengeCombo: evalRevengeCombo, onPvpReflectCombo: onPvpReflectCombo, handleAction: handleAction };
})();
