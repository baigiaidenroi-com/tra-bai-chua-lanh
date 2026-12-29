// =========================================================================
// FILE: 04E_BossWorld_And_ChestBag.gs | S16 V16.16 (World Boss + Chest Bag + Anon Gift)
// MO TA: 1. Boss The Gioi Tu Bao Bon (10.000 HP): don sat thuong toan khoi,
//           no Boss tu chia 80% Hu theo % cong lao + thuong Last-Hit & MVP!
//        2. Suc chua Kho Ruong (5 o co ban + VIP + Goi mo rong +3/+5 o;
//           Ngan 1 Vat Pham KHONG GIOI HAN suc chua!).
//        3. Ho tro Quyen An Thong Tin khi Tang Qua / Cuu Bo / Cuu Vien / Li Xi.
// =========================================================================

var BossWorldChestS16 = (function () {
  function readCfg_(gSS, key, fb) {
    var sh = gSS.getSheetByName('Config_LichHoc'); if (!sh || sh.getLastRow() < 2) return fb;
    var vs = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues();
    for (var i = 0; i < vs.length; i++) if (String(vs[i][0] || '').trim() === key) { var n = parseFloat(vs[i][1]); return isNaN(n) ? fb : n; }
    return fb;
  }
  function writeCfg_(gSS, key, val) {
    var sh = gSS.getSheetByName('Config_LichHoc'); if (!sh) return;
    var lr = sh.getLastRow(), vs = lr > 1 ? sh.getRange(2, 1, lr - 1, 2).getValues() : [];
    for (var i = 0; i < vs.length; i++) if (String(vs[i][0] || '').trim() === key) { sh.getRange(i + 2, 2).setValue(val); return; }
    sh.getRange(lr + 1, 1, 1, 2).setValues([[key, val]]);
  }

  // 1. SUC CHUA KHO RUONG (CHI GIOI HAN RUONG — VAT PHAM NGAN 1 KHONG GIOI HAN!)
  function getChestBagInfo(inv, vipTier, rules) {
    var o = inv || {}, t = parseInt(vipTier, 10) || 0;
    var baseCap = parseInt((rules && rules.CHEST_BAG_BASE) || 5, 10) || 5;
    var extra = Math.max(0, Math.min(15, parseInt(o._cBagExtra, 10) || 0));
    var vipBonus = t >= 3 ? 6 : (t === 2 ? 4 : (t === 1 ? 2 : 0));
    var totalCap = baseCap + extra + vipBonus;
    var used = (parseInt(o._cQuest, 10) || 0) + (parseInt(o._cDaily, 10) || 0) + (parseInt(o._freeChest, 10) || 0) + (parseInt(o._cVip2, 10) || 0) + (parseInt(o._cVip3, 10) || 0);
    return { used: used, cap: totalCap, baseCap: baseCap, extra: extra, extraMax: 15, vipBonus: vipBonus, free: Math.max(0, totalCap - used) };
  }

  function buyChestBagExpand(gSS, stuSh, f, sid, inv, bal, packId, rules, nowMs) {
    var pk = String(packId || 'PACK_3').toUpperCase();
    var cfg = pk === 'PACK_5' ? { add: 5, cost: parseInt((rules && rules.CHEST_BAG_PACK5_COST) || 6500, 10), name: 'Gói Mở Rộng +5 Ô Rương' }
      : { add: 3, cost: parseInt((rules && rules.CHEST_BAG_PACK3_COST) || 4000, 10), name: 'Gói Mở Rộng +3 Ô Rương' };
    var curEx = Math.max(0, parseInt(inv._cBagExtra, 10) || 0);
    if (curEx >= 15) return { status: 'error', message: 'Kho Rương đã mở rộng tối đa (+15 ô mua thêm)! Hãy mở bớt Rương bằng Chìa Khóa nhé.' };
    var vip = (typeof EconomyS16 !== 'undefined') ? EconomyS16.getVipInfo(inv, rules) : { tier: 0 };
    var pr = (typeof EconomyS16 !== 'undefined') ? EconomyS16.calcShopPrice(cfg.cost, rules, inv, { allowVip: true, allowFlash: false }) : { finalPrice: cfg.cost, discPct: 0 };
    if (bal < pr.finalPrice) return { status: 'error', message: 'Không đủ ' + pr.finalPrice.toLocaleString('vi-VN') + ' Vàng để mở rộng Kho Rương!' };
    var rEx = Ledger.commitInternal_(gSS, { txId: 'BAGEX_' + pk + '_' + sid + '_' + nowMs, studentId: sid, category: 'SHOP', description: cfg.name + (pr.discPct ? (' (-' + pr.discPct + '%)') : ''), deltaGold: -pr.finalPrice });
    inv._cBagExtra = Math.min(15, curEx + cfg.add);
    CoreHub.safeWriteVault(stuSh, f.row, COL_MAP.STUDENTS.INV_JSON + 1, JSON.stringify(inv), sid + '_INV');
    var bi = getChestBagInfo(inv, vip.tier, rules);
    return { status: 'ok', balance: rEx.balance, goldDelta: rEx.delta, inventory: inv, bagInfo: bi, message: '🎒 Đã mở rộng thành công! Sức chứa Kho Rương hiện tại: ' + bi.used + '/' + bi.cap + ' ô (Ngăn Vật Phẩm luôn không giới hạn)!' };
  }

  // 2. BOSS THE GIOI TU BAO BON (DON SAT THUONG TOAN KHOI — CHIA 80% HU THEO % CONG LAO!)
  function getWorldBossState(gSS, rules, events, sid) {
    var maxHp = Math.max(2000, parseInt((rules && rules.BOSS_WORLD_MAX_HP) || 10000, 10));
    var cycle = Math.max(1, Math.round(readCfg_(gSS, 'BOSS_WORLD_CYCLE', 1)));
    var hp = Math.max(0, Math.min(maxHp, Math.round(readCfg_(gSS, 'BOSS_WORLD_HP', maxHp))));
    var dmgMap = {}, nameMap = {}, totalDmg = 0;
    (events || []).forEach(function (e) {
      if (e.type !== 'BOSS_DMG' || !e.payload || parseInt(e.payload.cycle, 10) !== cycle) return;
      var d = Math.max(0, parseInt(e.payload.dmg, 10) || 0); if (!d) return;
      dmgMap[e.sender] = (dmgMap[e.sender] || 0) + d;
      nameMap[e.sender] = e.payload.name || nameMap[e.sender] || e.sender;
      totalDmg += d;
    });
    var list = Object.keys(dmgMap).map(function (id) {
      return { id: id, name: nameMap[id] || id, dmg: dmgMap[id], pct: totalDmg > 0 ? Math.round((dmgMap[id] * 1000) / totalDmg) / 10 : 0 };
    }).sort(function (a, b) { return b.dmg - a.dmg; });
    var myDmg = sid ? (dmgMap[sid] || 0) : 0;
    return {
      cycle: cycle, hp: hp, maxHp: maxHp, hpPct: Math.round((hp * 100) / maxHp),
      totalDmg: totalDmg, myDmg: myDmg, myPct: totalDmg > 0 ? Math.round((myDmg * 1000) / totalDmg) / 10 : 0,
      topContributors: list.slice(0, 5), contributorCount: list.length
    };
  }

  function processWorldBossRaid(gSS, sid, me, rules, events, evR, okCnt, totalW, aborted, nowMs) {
    var wb = getWorldBossState(gSS, rules, events, sid), feeR = parseInt(evR.payload.fee, 10) || 3000, isVipR = evR.payload.tier === 'VIP';
    var poolAfterFee = BossTetPvpS16.addTreasury(gSS, feeR, me.name, 'Vé Đột Kích Boss Thế Giới #' + wb.cycle);
    var dmgPerWord = isVipR ? 400 : 250;
    var dmg = aborted ? 0 : (okCnt * dmgPerWord);
    var isFull = (!aborted && totalW > 0 && okCnt === totalW), isCrit = false;
    if (isFull) {
      dmg += isVipR ? 200 : 250;
      if (isVipR && Math.random() < 0.30) { dmg = dmg * 2; isCrit = true; }
    }
    var newHp = Math.max(0, wb.hp - dmg);
    writeCfg_(gSS, 'BOSS_WORLD_HP', newHp);
    if (dmg > 0) {
      PvPS16.appendEvent(gSS, 'BOSS_DMG', sid, 'POOL', 'CONG_KHAI', 'DONE', nowMs + 30 * 86400000, { cycle: wb.cycle, dmg: dmg, name: me.name, crit: isCrit });
    }
    if (dmg <= 0) {
      var hnFail = PvPS16.appendEvent(gSS, 'HOT_NEWS', sid, 'ALL', 'CONG_KHAI', 'ACTIVE', nowMs + 48 * 3600000, { tag: '🚨 BẮT SỐNG', msg: me.name + ' Đột Kích Boss Thế Giới #' + wb.cycle + ' chưa gây sát thương — tiền vé +' + feeR.toLocaleString('vi-VN') + 'V làm Hũ phình to (' + poolAfterFee.toLocaleString('vi-VN') + 'V)!' });
      PvPS16.updateEvent(gSS, evR.rowNum, 'CAUGHT', null, Object.assign(evR.payload, { okCnt: okCnt, dmg: 0, hnId: hnFail }));
      return { status: 'ok', won: false, caught: true, dmg: 0, okCnt: okCnt, total: totalW, balance: me.gold, poolAfter: poolAfterFee, hpAfter: newHp, maxHp: wb.maxHp, canHush: true, hushCost: Math.round(feeR * 0.2), raidId: evR.id, message: 'CẨM Y VỆ BẮT SỐNG (0 sát thương)! Tiền vé +' + feeR.toLocaleString('vi-VN') + 'V đã góp vào làm Hũ Tụ Bảo Bồn phình to!' };
    }

    // BOSS CHUA CHET -> GHI NHAN SAT THUONG & CONG LAO
    if (newHp > 0) {
      var totNow = wb.totalDmg + dmg, myNow = wb.myDmg + dmg, pctNow = Math.round((myNow * 1000) / Math.max(1, totNow)) / 10;
      var critTag = isCrit ? ' 💥 CHÍ MẠNG X2!' : '';
      PvPS16.updateEvent(gSS, evR.rowNum, 'HIT', null, Object.assign(evR.payload, { okCnt: okCnt, dmg: dmg, crit: isCrit }));
      PvPS16.appendEvent(gSS, 'HOT_NEWS', sid, 'ALL', 'CONG_KHAI', 'ACTIVE', nowMs + 48 * 3600000, { tag: '⚔️ ĐỘT KÍCH BOSS', msg: me.name + ' vừa chém Boss Tụ Bảo Bồn -' + dmg.toLocaleString('vi-VN') + ' HP' + critTag + ' (Còn ' + newHp.toLocaleString('vi-VN') + '/' + wb.maxHp.toLocaleString('vi-VN') + ' HP · Công lao: ' + pctNow + '%)' });
      return { status: 'ok', won: false, hitBoss: true, dmg: dmg, crit: isCrit, okCnt: okCnt, total: totalW, myPct: pctNow, balance: me.gold, poolAfter: poolAfterFee, hpAfter: newHp, maxHp: wb.maxHp, message: '⚔️ CHÉM TRÚNG BOSS -' + dmg.toLocaleString('vi-VN') + ' HP' + critTag + ' (Đúng ' + okCnt + '/' + totalW + ' từ)!\n• Tổng công lao của bạn: ' + myNow.toLocaleString('vi-VN') + ' HP (' + pctNow + '% Quỹ khi Boss nổ)!\n• Máu Boss còn lại: ' + newHp.toLocaleString('vi-VN') + '/' + wb.maxHp.toLocaleString('vi-VN') + ' HP.' };
    }

    // BOSS NO TUNG (0 HP) -> CHIA TU DONG 80% HU THEO % CONG LAO + LAST HIT + MVP!
    var dmgAll = {}, nmAll = {}, sumDmg = dmg;
    dmgAll[sid] = dmg; nmAll[sid] = me.name;
    (events || []).forEach(function (e) {
      if (e.type !== 'BOSS_DMG' || !e.payload || parseInt(e.payload.cycle, 10) !== wb.cycle) return;
      var d2 = Math.max(0, parseInt(e.payload.dmg, 10) || 0); if (!d2) return;
      dmgAll[e.sender] = (dmgAll[e.sender] || 0) + d2;
      nmAll[e.sender] = e.payload.name || nmAll[e.sender] || e.sender;
      sumDmg += d2;
    });
    var splitPool = Math.round(poolAfterFee * 0.80), lastHitBonus = Math.min(8000, Math.round(poolAfterFee * 0.10));
    var seedKeep = Math.max(5000, poolAfterFee - splitPool - lastHitBonus);
    var ids = Object.keys(dmgAll).sort(function (a, b) { return dmgAll[b] - dmgAll[a]; });
    var mvpId = ids[0] || sid, myReward = 0, topLines = [], stuSh = gSS.getSheetByName('Students');
    ids.forEach(function (cid) {
      var share = Math.max(300, Math.round(splitPool * (dmgAll[cid] / Math.max(1, sumDmg))));
      var bonus = (cid === sid ? lastHitBonus : 0), totalG = share + bonus;
      var rC = Ledger.commitInternal_(gSS, { txId: 'BOSSWIN_C' + wb.cycle + '_' + cid, studentId: cid, category: 'LOTTERY', description: 'Chia Boss Thế Giới #' + wb.cycle + ' (' + Math.round(dmgAll[cid] * 100 / sumDmg) + '% công lao' + (cid === sid ? ' + Last-Hit' : '') + ')', deltaGold: totalG });
      if (cid === sid) myReward = totalG;
      var chestAdd = (cid === sid ? 2 : 0) + (cid === mvpId ? 2 : 0);
      if (chestAdd > 0 && stuSh) {
        var fC = Ledger.findStudentRow_(stuSh, cid);
        if (fC) {
          var invC = CoreHub.safeJsonParse(CoreHub.safeReadVault(fC.data[COL_MAP.STUDENTS.INV_JSON]), {});
          invC._cQuest = (parseInt(invC._cQuest, 10) || 0) + chestAdd;
          CoreHub.safeWriteVault(stuSh, fC.row, COL_MAP.STUDENTS.INV_JSON + 1, JSON.stringify(invC), cid + '_INV');
        }
      }
      BossTetPvpS16.pushAlert_(gSS, cid, '💥 BOSS TỤ BẢO BỒN ĐÃ NỔ TUNG!', 'Bạn nhận +' + totalG.toLocaleString('vi-VN') + ' Vàng (' + Math.round(dmgAll[cid] * 100 / sumDmg) + '% công lao)' + (chestAdd ? (' + ' + chestAdd + ' 🟡 Rương Nhiệm Vụ!') : '!'), 'WIN');
      if (topLines.length < 3) topLines.push((nmAll[cid] || cid) + ' (+' + totalG.toLocaleString('vi-VN') + 'V)');
    });
    writeCfg_(gSS, 'TREASURY_POOL', seedKeep);
    writeCfg_(gSS, 'BOSS_WORLD_CYCLE', wb.cycle + 1);
    writeCfg_(gSS, 'BOSS_WORLD_HP', wb.maxHp);
    PvPS16.appendEvent(gSS, 'TREASURY_LOG', 'SYS', 'POOL', 'CONG_KHAI', 'DONE', nowMs + 30 * 86400000, { actor: me.name, delta: -(poolAfterFee - seedKeep), balAfter: seedKeep, reason: '💥 BOSS #' + wb.cycle + ' NỔ TUNG! Chia ' + ids.length + ' đại hiệp (giữ ' + seedKeep.toLocaleString('vi-VN') + 'V mồi Boss #' + (wb.cycle + 1) + ')' });
    PvPS16.appendEvent(gSS, 'HOT_NEWS', sid, 'ALL', 'CONG_KHAI', 'ACTIVE', nowMs + 72 * 3600000, { tag: '💥 BOSS NỔ TUNG!', msg: me.name + ' tung đòn KẾT LIỄU Boss Thế Giới #' + wb.cycle + '! Chia ' + (poolAfterFee - seedKeep).toLocaleString('vi-VN') + 'V cho ' + ids.length + ' đại hiệp: ' + topLines.join(', ') + '!' });
    PvPS16.updateEvent(gSS, evR.rowNum, 'WON', null, Object.assign(evR.payload, { okCnt: okCnt, dmg: dmg, loot: myReward, winnerName: me.name }));
    var fMeNow = Ledger.findStudentRow_(stuSh, sid);
    var balEnd = fMeNow ? (parseFloat(fMeNow.data[COL_MAP.STUDENTS.GOLD]) || me.gold) : (me.gold + myReward);
    return { status: 'ok', won: true, bossExploded: true, dmg: dmg, loot: myReward, balance: balEnd, goldDelta: myReward, poolAfter: seedKeep, hpAfter: wb.maxHp, maxHp: wb.maxHp, message: '💥 ĐÒN KẾT LIỄU! BOSS THẾ GIỚI #' + wb.cycle + ' ĐÃ NỔ TUNG!\n• Bạn nhận ngay +' + myReward.toLocaleString('vi-VN') + ' VÀNG + 2 🟡 Rương Nhiệm Vụ (Last-Hit)!\n• Toàn bộ ' + ids.length + ' bạn có công Đột Kích đã được tự động chia thưởng theo % sát thương!' };
  }

// 3. NHAT KY SU KIEN TIENG VIET TRUC QUAN (NHU TAB LEDGER — AI LAM GI, AI BI/DUOC GI!)
  function getNameMapQuick_(gSS) {
    var sh = gSS.getSheetByName('Students'), map = { SYS: '🏛️ Hệ Thống', ALL: '🌍 Cả Khối', POOL: '🏺 Tụ Bảo Bồn', T11: '👑 Thầy Tiến (Admin)' };
    if (!sh || sh.getLastRow() < 2) return map;
    var vs = sh.getRange(2, 1, Math.min(sh.getLastRow() - 1, 250), 2).getValues();
    for (var i = 0; i < vs.length; i++) {
      var id = String(vs[i][0] || '').trim().toUpperCase(), nm = String(vs[i][1] || '').trim();
      if (id) map[id] = nm ? (id + ' — ' + nm) : id;
    }
    return map;
  }

  function ensureHumanLogSheet_(gSS) {
    var sh = gSS.getSheetByName('Nhat_Ky_Su_Kien');
    if (sh) return sh;
    sh = gSS.insertSheet('Nhat_Ky_Su_Kien');
    var hdrs = [['Thời Gian', 'Loại Sự Kiện', 'Người Thực Hiện', 'Người Nhận / Tác Động', 'Chế Độ', 'Diễn Giải Chi Tiết (Ai làm gì · Ai bị / được gì)', 'Trạng Thái', 'Hiệu Lực Đến']];
    sh.getRange(1, 1, 1, 8).setValues(hdrs).setFontFamily('Segoe UI').setFontSize(10).setFontWeight('bold')
      .setBackground('#1e3a8a').setFontColor('#fef08a').setHorizontalAlignment('center').setVerticalAlignment('middle');
    sh.setRowHeight(1, 32); sh.setFrozenRows(1);
    [135, 165, 175, 175, 95, 420, 105, 135].forEach(function (w, idx) { sh.setColumnWidth(idx + 1, w); });
    try { sh.setTabColor('#0284c7'); } catch (eT) {}
    return sh;
  }

  function describeEventVN_(type, sLbl, tLbl, anon, state, pl) {
    var p = pl || {}, tp = String(type || '').toUpperCase();
    var typeMap = {
      PEACE_SHIELD: '🛡️ Bật Khiên Bình An', REFLECT_7D: '⚡ Bật Phản Chấn 7N', HARD_PROTECT: '✨ Kim Thân Hộ Pháp 12h',
      SP_THUY3: '❄️ Đóng Băng Thuế', SP_THO1: '🪨 Miễn Chiến 48h', SP_KIM1: '🗡️ Kim Châm Trích Lộc',
      SP_BREAK: '🚀 Phá Giáp Hỏa Tiễn', SP_THO2: '🎭 Biến Hình Pet 24h', SP_MOC1: '🌿 Mộc Liên Song Tu',
      SP_MOC2: '💚 Mộc Diệp Cứu Viện', SP_HOA3: '📣 Loa Phường / Pháo Hoa', DUEL_1V1: '⚔️ Lôi Đài 1v1',
      RAIN_LIXI: '🧧 Mưa Lì Xì Kiến Thức', SOS_CALL: '🆘 Cầu Cứu Hình Bộ', CRAFT_COMBO: '🔥 Rèn Siêu Combo 3',
      PERK_VOUCHER: '🌟 Đổi Đặc Quyền VIP', AUCTION_BID: '🔨 Đặt Đấu Giá Kín', LOTTO_TICKET: '🎫 Mua Phiếu Thiên Cơ',
      BOSS_RAID: '🐉 Đột Kích Boss TG', BOSS_DMG: '⚔️ Chém Máu Boss TG', TREASURY_LOG: '🏺 Biến Động Tụ Bảo Bồn',
      TET_HAILOC: '🌸 Hái Lộc Đầu Xuân', MAIL_INBOX: '✉️ Hòm Thư / Quà Tặng', PVP_ALERT: '🚨 Thông Báo Trực Tiếp',
      SP_THUY1_REVEAL: '👁️ Thủy Kính Vạch Mặt', SP_WIPE_TRACE: '💨 Xóa Dấu Vết 24h', PVP_REFLECT: '⚡ Phản Chấn Hút Ngược', HOT_NEWS: '🌍 Bản Tin Thế Giới', BUG_REPORT: '🐞 Báo Lỗi 1 Chạm'
    };
    var vnType = typeMap[tp] || ('📌 ' + tp);
    var desc = '';
    if (tp === 'PEACE_SHIELD') desc = sLbl + ' bật Khiên (' + (p.hp || 2) + '/' + (p.maxHp || p.hp || 2) + ' Lớp Giáp · chặn ' + (p.blockPct || 70) + '% đòn)';
    else if (tp === 'REFLECT_7D') desc = sLbl + ' bật Phản Chấn 7 Ngày (ai đánh lén bị lật mặt & hút ngược +' + (p.superBonus || 2000).toLocaleString('vi-VN') + 'V!)';
    else if (tp === 'HARD_PROTECT') desc = tLbl + ' đã chịu đủ đòn trong ngày -> Triều Đình bật Kim Thân Hộ Pháp 100% (12h)!';
    else if (tp === 'SP_THUY3') desc = sLbl + ' đóng băng 100% Thuế Sổ Đen Hình Bộ!';
    else if (tp === 'SP_THO1') desc = sLbl + ' bật Thổ Độn Miễn Chiến 48h (tránh mọi đòn PvP)';
    else if (tp === 'SP_KIM1' || tp === 'SP_BREAK') desc = sLbl + ' tấn công ' + tLbl + ': ' + (p.victimMsg || ('Rút ' + (p.drained || 0) + 'V'));
    else if (tp === 'SP_THUY1_REVEAL') desc = sLbl + ' dùng Thủy Kính Chiếu Yêu VẠCH MẶT thủ phạm là ' + (p.revealedName || tLbl) + ' (vụ ' + (p.origType || 'PvP') + ')!';
    else if (tp === 'SP_WIPE_TRACE') desc = sLbl + ' chi ' + (p.cost || 3000).toLocaleString('vi-VN') + 'V XÓA SẠCH DẤU VẾT 24h vụ đánh lén ' + tLbl + ' (Thủy Kính không thể soi ra!)';
    else if (tp === 'PVP_REFLECT') desc = (p.defenderName || sLbl) + ' kích nổ PHẢN CHẤN bẻ gãy đòn của ' + (p.attackerName || tLbl) + ' & hút ngược +' + (p.refG || 2000).toLocaleString('vi-VN') + 'V!';
    else if (tp === 'SP_MOC2') desc = sLbl + ' gửi Mộc Diệp Cứu Viện cho ' + tLbl + ' (Phục Thù 0 mất máu + 1 Thiên Nhãn)';
    else if (tp === 'SP_MOC1') desc = sLbl + ' kết đôi Song Tu 48h cùng ' + tLbl + ' (cả 2 >= 8.5đ nhận thưởng)';
    else if (tp === 'SP_THO2') desc = sLbl + ' hóa phép biến hình Linh Vệ Sĩ của ' + tLbl + ' thành [' + (p.title || 'Hình lầy') + '] 24h';
    else if (tp === 'SP_HOA3') desc = sLbl + ' phát tin toàn khối: "' + (p.msg || '') + '"';
    else if (tp === 'CRAFT_COMBO') desc = sLbl + ' rèn thành công [' + (p.craftedName || p.craftedId) + '] từ 3 mảnh: ' + (p.consumed || []).join(' + ');
    else if (tp === 'PERK_VOUCHER') desc = sLbl + ' đổi Đặc Quyền [' + (p.title || p.perkId) + ']' + (p.targetName ? (' tặng ' + p.targetName) : '') + ' (-' + (parseInt(p.cost, 10) || 0).toLocaleString('vi-VN') + 'V)' + (p.note ? (' · Ghi chú: ' + p.note) : '');
    else if (tp === 'AUCTION_BID') desc = sLbl + ' đặt phiếu Đấu Giá Kín: ' + (parseInt(p.amount, 10) || 0).toLocaleString('vi-VN') + ' Vàng';
    else if (tp === 'LOTTO_TICKET') desc = sLbl + ' chốt Phiếu Thiên Cơ số [' + (p.num || '?') + '] (-' + (p.cost || 1500) + 'V)';
    else if (tp === 'BOSS_DMG') desc = sLbl + ' chém Boss Thế Giới #' + (p.cycle || 1) + ' gây -' + (p.dmg || 0) + ' HP' + (p.crit ? ' (💥 CHÍ MẠNG x2!)' : '');
    else if (tp === 'BOSS_RAID') desc = sLbl + ' mở lượt Đột Kích Boss (' + (p.tier === 'VIP' ? 'Cao Cấp' : 'Thường') + ' · phí ' + (p.fee || 3000) + 'V)';
    else if (tp === 'TREASURY_LOG') desc = (p.actor || sLbl) + ': ' + ((p.delta || 0) >= 0 ? '+' : '') + (p.delta || 0).toLocaleString('vi-VN') + 'V (' + (p.reason || '') + ') -> Hũ còn ' + (p.balAfter || 0).toLocaleString('vi-VN') + 'V';
    else if (tp === 'DUEL_1V1') desc = sLbl + ' thách đấu Lôi Đài 1v1 với ' + tLbl + ' (Thưởng +' + (p.prize || 3400) + 'V)';
    else if (tp === 'RAIN_LIXI') desc = sLbl + ' khao lớp Mưa Lì Xì (' + ((p.packs || []).length || 8) + ' bao)';
    else if (tp === 'MAIL_INBOX') desc = (p.msg || 'Thư') + ': ' + (p.reply || '');
    else if (tp === 'PVP_ALERT') desc = (p.title || '') + ' — ' + (p.body || '');
    else if (tp === 'BUG_REPORT') desc = sLbl + ' gửi Báo Lỗi [' + (p.category || 'Chung') + ']: ' + (p.desc || '');
    else desc = p.msg || p.victimMsg || p.reason || p.reply || JSON.stringify(p).slice(0, 140);

    var stMap = { ACTIVE: 'Đang hiệu lực', DONE: 'Hoàn thành', UNREAD: 'Chưa đọc', READ: 'Đã xem', PENDING: 'Chờ duyệt', PENDING_TEACHER: 'Chờ Thầy duyệt', PLAYING: 'Đang thi đấu', WON: 'Chiến thắng', CAUGHT: 'Bị bắt sống', HIT: 'Trúng đích', BROKEN: 'Đã vỡ khiên', REPLACED: 'Đã nâng cấp' };
    var anLbl = String(anon || '').toUpperCase() === 'AN_DANH' ? '🕵️ Ẩn danh' : (String(anon || '').toUpperCase() === 'DA_LO_MAT' ? '👁️ Đã lộ mặt' : (String(anon || '').toUpperCase() === 'WIPED_24H' ? '💨 Xóa dấu 24h' : 'Công khai'));
    return { vnType: vnType, anLbl: anLbl, desc: desc, vnState: stMap[String(state || '').toUpperCase()] || String(state || '') };
  }

  function appendHumanEventLog(gSS, type, sender, target, anon, state, expVal, payloadObj) {
    try {
      var tp = String(type || '').toUpperCase();
      if (!tp || tp.indexOf('AUDIT_') === 0 || tp === 'HOT_NEWS') return;
      var sh = ensureHumanLogSheet_(gSS), nmMap = getNameMapQuick_(gSS);
      var sId = String(sender || '').toUpperCase(), tId = String(target || '').toUpperCase();
      var sLbl = nmMap[sId] || sId || 'Hệ thống', tLbl = nmMap[tId] || tId || '—';
      var info = describeEventVN_(tp, sLbl, tLbl, anon, state, payloadObj);
      var rIdx = sh.getLastRow() + 1;
      sh.getRange(rIdx, 1, 1, 8).setValues([[CoreHub.nowVN(), info.vnType, sLbl, tLbl, info.anLbl, info.desc, info.vnState, expVal || '—']]);
      sh.getRange(rIdx, 1).setNumberFormat('dd/MM/yyyy HH:mm:ss');
      if (expVal) sh.getRange(rIdx, 8).setNumberFormat('dd/MM/yyyy HH:mm:ss');
      sh.getRange(rIdx, 6).setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);
    } catch (eLog) {}
  }

  return { getChestBagInfo: getChestBagInfo, buyChestBagExpand: buyChestBagExpand, getWorldBossState: getWorldBossState, processWorldBossRaid: processWorldBossRaid, appendHumanEventLog: appendHumanEventLog };
})();
