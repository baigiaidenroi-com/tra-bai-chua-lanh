// =========================================================================
// FILE: 04C_PvP_Boss_Tet.gs
// DU AN: TRA BAI CHUA LANH S16 (BLD-20261223-S16-V10.0-P3)
// MO TA: 1. Boss The Gioi Tu Bao Bon (So Quy Cong Khai + Dot Kich 2 Cap).
//        2. Cong-Thu PvP Nang Cao (Bua Binh An 3 Goi co HP, Pha Giap Hoa Tien,
//           Phan Chan 7 Ngay, Kim Than Ho Phap 2 don/ngay, Mat Tham 2 Chieu).
//        3. Su Kien Don Tet (Hai Loc Dau Xuan + 3 Vat Pham Tet) & Alert SOS.
// =========================================================================
var BossTetPvpS16 = (function () {
  var TET_WISHES = [
    'Chúc bạn năm mới từ vựng nạp vèo vèo, bài nào cũng trọn 10 điểm!',
    'Khai xuân rực rỡ — Sổ Đen sạch bong, Vàng đầy ngập ví!',
    'Năm mới học nhanh nhớ lâu, vượt mặt Phú Hào lên đỉnh Phong Thần!',
    'Vạn sự như ý — Early Bird đều tay, không bao giờ dính rời Tab!'
  ];
  function readCfgNum_(gSS, key, fb) {
    var cfg = SchemaManager.readGradeConfig(gSS);
    var v = parseFloat(cfg[key]);
    return isNaN(v) ? fb : v;
  }
  function writeCfgKey_(gSS, key, val) {
    var sh = gSS.getSheetByName('Config_LichHoc'); if (!sh) return;
    var vals = sh.getDataRange().getValues();
    for (var i = 1; i < vals.length; i++) {
      if (String(vals[i][0] || '').trim() === key) { sh.getRange(i + 1, 2).setValue(val); return; }
    }
    sh.getRange(Math.max(2, sh.getLastRow() + 1), 1, 1, 2).setValues([[key, val]]);
  }
  function postHotNews_(gSS, sid, tag, msg) {
    try { PvPS16.appendEvent(gSS, 'HOT_NEWS', sid, 'ALL', 'CONG_KHAI', 'ACTIVE', Date.now() + 48 * 3600000, { tag: tag, msg: msg }); } catch (e) {}
  }
  function pushAlert_(gSS, targetSid, title, body, kind) {
    if (!targetSid || targetSid === 'T11') return;
    try { PvPS16.appendEvent(gSS, 'PVP_ALERT', 'SYS', targetSid, 'CONG_KHAI', 'UNREAD', Date.now() + 72 * 3600000, { title: title, body: body, kind: kind || 'SOS' }); CacheService.getScriptCache().put('S16_ALFLAG_' + gSS.getId() + '_' + String(targetSid).toUpperCase(), '1', 21600); } catch (e) {}
  }
  function getTreasuryState(gSS, rules) {
    var maxHp = Math.max(2, parseInt((rules && rules.BOSS_LOCK_MAX_HP) || 5, 10));
    var pool = Math.max(0, Math.round(readCfgNum_(gSS, 'TREASURY_POOL', 15000)));
    var hp = Math.max(0, Math.min(maxHp, Math.round(readCfgNum_(gSS, 'BOSS_LOCK_HP', maxHp))));
    return { pool: pool, hp: hp, maxHp: maxHp, weakened: hp <= 0 };
  }
  function addTreasury(gSS, delta, actorName, reason) {
    var d = Math.round(parseFloat(delta) || 0); if (!d) return 0;
    var cur = Math.max(0, Math.round(readCfgNum_(gSS, 'TREASURY_POOL', 15000)));
    var next = Math.max(0, cur + d);
    writeCfgKey_(gSS, 'TREASURY_POOL', next);
    try {
      PvPS16.appendEvent(gSS, 'TREASURY_LOG', 'SYS', 'POOL', 'CONG_KHAI', 'DONE', Date.now() + 30 * 86400000, {
        actor: String(actorName || 'Hệ thống'), delta: d, balAfter: next, reason: String(reason || '')
      });
    } catch (e) { throw e; }
    return next;
  }
  function onLedgerExpense(gSS, sid, stuName, category, absAmt, desc) {
    try {
      var amt = Math.round(parseFloat(absAmt) || 0);
      if (amt <= 0 || String(desc || '').indexOf('Đột Kích') > -1 || String(desc || '').indexOf('Phiếu Thiên Cơ') > -1) return;
      var cat = String(category || '').toUpperCase();
      var pct = (cat === 'TAX' || cat === 'PENALTY') ? 0.45 : (cat === 'SHOP' ? 0.30 : 0);
      var share = Math.round(amt * pct);
      if (share >= 50) addTreasury(gSS, share, stuName || sid, (cat === 'SHOP' ? '30% doanh thu Chợ Đen' : '45% Thuế/Phạt kỷ luật'));
    } catch (e) { throw e; }
  }
  function onStudyMilestone(gSS) {
    try {
      var cnt = Math.round(readCfgNum_(gSS, 'BOSS_MILESTONE_CNT', 0)) + 1;
      if (cnt >= 15) {
        writeCfgKey_(gSS, 'BOSS_MILESTONE_CNT', 0);
        var nextP = addTreasury(gSS, 5000, 'Triều Đình', 'Cả lớp đạt mốc 15 bài Unit HK2 đúng hạn!');
        postHotNews_(gSS, 'SYS', '🏺 TỤ BẢO BỒN', 'Cả lớp vừa chạm mốc 15 bài HK2! Triều Đình bơm thêm +5.000V làm Tụ Bảo Bồn phình to (' + nextP.toLocaleString('vi-VN') + 'V)!');
      } else { writeCfgKey_(gSS, 'BOSS_MILESTONE_CNT', cnt); }
    } catch (e) {}
  }
  function pickHk2Words_(gSS, grade, count) {
    var sh = gSS.getSheetByName('VocabBank'), B = COL_MAP.BANK;
    var cfg = SchemaManager.readGradeConfig(gSS), semStart = parseInt(cfg.SEMESTER_START_UNIT, 10) || 7;
    var hk2 = [], all = [], fb = [];
    if (sh && sh.getLastRow() >= 2) {
      var vals = sh.getDataRange().getValues();
      for (var i = 1; i < vals.length; i++) {
        var tp = String(vals[i][B.TYPE] || 'vocab').trim().toLowerCase();
        var uN = parseInt(vals[i][B.UNIT], 10) || 1;
        var vn = String(vals[i][B.VN] || '').replace(/[\*~]/g, '').trim();
        var enRaw = String(vals[i][B.EN] || '').replace(/[\*~]/g, '').trim();
        if (!vn || !enRaw) continue;
        var enClean = enRaw.split('|')[0].replace(/^[a-z]+:\s*/i, '').trim();
        var item = { vn: vn, en: enClean, meaning: String(vals[i][B.MEANING] || '').trim(), unit: uN };
        if ((tp === 'vocab' || tp === 'tv' || tp.indexOf('voc') > -1) && enRaw.indexOf('|') === -1) {
          all.push(item); if (uN >= semStart) hk2.push(item);
        } else if (enClean) { fb.push(item); }
      }
    }
    var src = hk2.length >= count ? hk2 : (all.length >= count ? all : (fb.length >= count ? fb : all.concat(fb)));
    if (!src.length) src = [{ vn: 'Nghệ nhân', en: 'artisan', meaning: 'Thợ thủ công', unit: 1 }, { vn: 'Di sản', en: 'heritage', meaning: 'Di sản văn hóa', unit: 1 }, { vn: 'Cộng đồng', en: 'community', meaning: 'Cộng đồng', unit: 1 }, { vn: 'Lễ hội', en: 'festival', meaning: 'Lễ hội', unit: 1 }];
    var out = [], used = {};
    for (var k = 0; k < count && Object.keys(used).length < src.length; k++) {
      var idx = Math.floor(Math.random() * src.length);
      if (!used[idx]) { used[idx] = true; out.push(src[idx]); }
    }
    return out;
  }
  function studiedHk2ThisWeek_(gSS, grade, sid) {
    if (CoreHub.normalizeGrade(grade) === 'SANDBOX') return true;
    var sh = gSS.getSheetByName('Logs'), L = COL_MAP.LOGS;
    if (!sh || sh.getLastRow() < 2) return false;
    var cfg = SchemaManager.readGradeConfig(gSS), semStart = parseInt(cfg.SEMESTER_START_UNIT, 10) || 7;
    var cut = Date.now() - 7 * 86400000, vals = sh.getDataRange().getValues();
    for (var i = vals.length - 1; i > 0; i--) {
      if (String(vals[i][L.SID] || '').trim().toUpperCase() !== sid) continue;
      if (CoreHub.parseDateMs(vals[i][L.TIME]) < cut) break;
      var um = String(vals[i][L.UNIT_PART] || '').match(/Unit\s*(\d+)/i);
      if (um && (parseInt(um[1], 10) || 0) >= semStart && CoreHub.secCode(vals[i][L.SEC_STATUS]) === 'OK') return true;
    }
    return false;
  }
  function calcHardProtectExp_(rules, nowMs) {
    var hrs = Math.max(12, parseInt(rules.PVP_SHIELD_AUTO_HOURS, 10) || 12);
    var t1 = nowMs + hrs * 3600000;
    var d = new Date(nowMs + 86400000);
    var t6am = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 6, 0, 0).getTime();
    return Math.max(t1, t6am);
  }
  function getDefenseInfo(events, sid, nowMs) {
    var todayVN = CoreHub.todayVN(), peace = null, reflect7d = null, hardUntil = 0, hitsToday = 0;
    events.forEach(function (e) {
      var alive = (!e.expMs || e.expMs > nowMs);
      if (e.target === sid && e.state === 'ACTIVE' && alive) {
        if (e.type === 'PEACE_SHIELD' && (parseInt(e.payload.hp, 10) || 0) > 0) peace = e;
        if (e.type === 'REFLECT_7D') reflect7d = e;
        if (e.type === 'HARD_PROTECT' && e.expMs > hardUntil) hardUntil = e.expMs;
      }
      if (e.target === sid && e.state === 'DONE' && (e.type === 'SP_KIM1' || e.type === 'SP_BREAK') && e.timeMs) {
        if (Utilities.formatDate(new Date(e.timeMs), S16_META.tz, 'yyyy-MM-dd') === todayVN) hitsToday++;
      }
    });
    return { peace: peace, reflect7d: reflect7d, hardUntil: hardUntil, hitsToday: hitsToday };
  }
  function getUnreadAlerts(grade, rawSid) {
    var sid = String(rawSid || '').trim().toUpperCase();
    if (!sid || sid === 'T11') return [];
    var gSS = CoreHub.getGradeSS(grade), events = PvPS16.readEvents(gSS), nowMs = Date.now(), out = [];
    events.forEach(function (e) {
      if (e.type === 'PVP_ALERT' && e.target === sid && e.state === 'UNREAD' && (!e.expMs || e.expMs > nowMs)) {
        out.push({ eventId: e.id, time: e.timeStr, title: e.payload.title || 'CẤP BÁO HOÀNG CUNG', body: e.payload.body || '', kind: e.payload.kind || 'SOS' });
      }
    });
    if (!out.length) { try { CacheService.getScriptCache().remove('S16_ALFLAG_' + gSS.getId() + '_' + sid); } catch (e) {} }
    return out.slice(-5);
  }
  function getTreasuryLogs(grade) {
    var gSS = CoreHub.getGradeSS(grade), rules = SchemaManager.readGlobalRules(false);
    var st = getTreasuryState(gSS, rules), events = PvPS16.readEvents(gSS);
    var logs = events.filter(function (e) { return e.type === 'TREASURY_LOG'; }).reverse().slice(0, 20).map(function (e) {
      return { time: e.timeStr, actor: e.payload.actor || 'Hệ thống', delta: parseInt(e.payload.delta, 10) || 0, balAfter: parseInt(e.payload.balAfter, 10) || 0, reason: e.payload.reason || '' };
    });
    return { status: 'ok', treasury: st, logs: logs };
  }
  function handleAction(grade, params) {
    var act = String(params.action || params.cmd || '').trim();
    if (act === 'getTreasuryLogs') return getTreasuryLogs(grade);
    var sid = String(params.studentId || '').trim().toUpperCase();
    return CoreHub.withGradeLock(grade, function () {
      var gSS = CoreHub.getGradeSS(grade), rules = SchemaManager.readGlobalRules(false);
      var stuMap = PvPS16.getStudentMap(gSS), me = stuMap[sid];
      if (!me) return { status: 'error', message: 'Tài khoản Học sinh không hợp lệ!' };
      var events = PvPS16.readEvents(gSS), nowMs = Date.now(), todayVN = CoreHub.todayVN();
      if (act === 'buyBaloItem') return BaloShopS16.buyIntoBalo(gSS, sid, me, rules, params.itemId);
      if (act === 'craftCombo') return BaloShopS16.craftComboItem(gSS, sid, me, rules, params.comboId);
      if (act === 'useSuperComboPvp') return BaloShopS16.useSuperComboPvp(gSS, sid, me, events, rules);
      var fromBalo = !!params.fromBalo;
      if (act === 'markAlertsRead') {
        events.forEach(function (e) { if (e.type === 'PVP_ALERT' && e.target === sid && e.state === 'UNREAD') PvPS16.updateEvent(gSS, e.rowNum, 'READ', null, null); });
        try { CacheService.getScriptCache().remove('S16_ALFLAG_' + gSS.getId() + '_' + sid); } catch (e) {}
        return { status: 'ok' };
      }
      // 1. MUA BUA BINH AN 3 GOI (CO DO BEN HP + DONG BANG THUE)
      if (act === 'buyPeace') {
        var tier = String(params.tierId || '').toUpperCase();
        var pCfg = {
          PEACE_1D: { n: 'Bùa Bình An 24h', hrs: 24, hp: 2, blk: 70, c: parseInt(rules.PEACE_1D_COST, 10) || 3500, minVip: 0 },
          PEACE_3D: { n: 'Bùa Bình An 3 Ngày', hrs: 72, hp: 3, blk: 75, c: parseInt(rules.PEACE_3D_COST, 10) || 8500, minVip: 0 },
          PEACE_7D: { n: 'Bùa Bình An 7 Ngày', hrs: 168, hp: 4, blk: 80, c: parseInt(rules.PEACE_7D_COST, 10) || 16000, minVip: 1 },
          PEACE_14D: { n: 'Chiến Giáp Đế Vương 14 Ngày', hrs: 336, hp: 6, blk: 85, c: 35000, minVip: 3, withReflect: true }
        }[tier];
        if (!pCfg) return { status: 'error', message: 'Gói Bùa Bình An không hợp lệ!' };
        var myVp = (typeof EconomyS16 !== 'undefined') ? EconomyS16.getVipInfo(me.inv, rules).tier : 0;
        if (pCfg.minVip && myVp < pCfg.minVip) return { status: 'error', message: '🔒 [' + pCfg.n + '] chỉ dành cho VIP ' + pCfg.minVip + ' trở lên!' };
        var pr = (typeof EconomyS16 !== 'undefined') ? EconomyS16.calcShopPrice(pCfg.c, rules, me.inv, { allowVip: true, allowFlash: true, itemId: tier }) : { finalPrice: pCfg.c, discPct: 0 };
        var rP = BaloShopS16.consumeOrCharge(gSS, sid, me, tier, pr.finalPrice, 'PEACE_' + tier + '_' + sid + '_' + nowMs, 'Mua ' + pCfg.n + (pr.discPct ? (' (-' + pr.discPct + '%)') : ''), fromBalo);
        if (!rP.ok) return { status: 'error', message: rP.message };
        events.forEach(function (e) { if (e.type === 'PEACE_SHIELD' && e.target === sid && e.state === 'ACTIVE') PvPS16.updateEvent(gSS, e.rowNum, 'REPLACED', null, e.payload); });
        PvPS16.appendEvent(gSS, 'PEACE_SHIELD', sid, sid, 'CONG_KHAI', 'ACTIVE', nowMs + pCfg.hrs * 3600000, { tier: tier, hp: pCfg.hp, maxHp: pCfg.hp, blockPct: pCfg.blk });
        PvPS16.appendEvent(gSS, 'SP_THUY3', sid, sid, 'CONG_KHAI', 'ACTIVE', nowMs + pCfg.hrs * 3600000, { fromPeace: true });
        if (pCfg.withReflect) { PvPS16.appendEvent(gSS, 'REFLECT_7D', sid, sid, 'CONG_KHAI', 'ACTIVE', nowMs + pCfg.hrs * 3600000, { studentName: me.name }); postHotNews_(gSS, sid, '👑 CHÍ TÔN VIP 3', me.name + ' vừa khoác [Chiến Giáp Đế Vương 14 Ngày] — 6 Lớp Giáp + Phản Đòn Tuyệt Đối!'); }
        return { status: 'ok', balance: rP.balance, goldDelta: rP.delta, inventory: rP.inventory, message: 'Đã bật [' + pCfg.n + ']: ' + pCfg.hp + ' Lớp Giáp (' + pCfg.blk + '% chặn) + Đóng băng Thuế ' + pCfg.hrs + 'h!' };
      }
      // 2. MUA PHAN CHAN KIM CANG 7 NGAY (PHU HAO)
      if (act === 'buyReflect7d') {
        var rCost = parseInt(rules.SP_REFLECT7D_COST, 10) || 18000;
        var prR = (typeof EconomyS16 !== 'undefined') ? EconomyS16.calcShopPrice(rCost, rules, me.inv, { allowVip: true, allowFlash: true, itemId: 'SP_REFLECT7D' }) : { finalPrice: rCost, discPct: 0 };
        var rR = BaloShopS16.consumeOrCharge(gSS, sid, me, 'SP_REFLECT7D', prR.finalPrice, 'REF7D_' + sid + '_' + nowMs, 'Mua Phản Chấn Kim Cang 7 Ngày', fromBalo);
        if (!rR.ok) return { status: 'error', message: rR.message };
        PvPS16.appendEvent(gSS, 'REFLECT_7D', sid, sid, 'CONG_KHAI', 'ACTIVE', nowMs + 168 * 3600000, { studentName: me.name });
        postHotNews_(gSS, sid, '👑 PHẢN CHẤN', me.name + ' vừa khoác Phản Chấn Kim Cang 7 Ngày — ai đánh lén sẽ bị lật mặt & hút ngược!');
        return { status: 'ok', balance: rR.balance, goldDelta: rR.delta, inventory: rR.inventory, message: 'Đã kích hoạt Phản Chấn Kim Cang 7 Ngày (phản đòn không giới hạn)!' };
      }
      // 3. PHA GIAP HOA TIEN (SP_BREAK — XUYEN 60% BINH AN + BAO -2 HP)
      if (act === 'castArmorBreak') {
        if (!Number(rules.PVP_MASTER_ON) || PvPS16.isExamLocked(grade)) return { status: 'error', message: 'PvP đang tạm khóa!' };
        var isSbB = (CoreHub.normalizeGrade(grade) === 'SANDBOX' && (sid === 'T1' || sid === 'T2')); if (!isSbB && PvPS16.hasOverdueDeadline(gSS, sid, rules)) return { status: 'error', message: 'Hoàn thành bài quá hạn trước khi dùng Bùa!' };
        var tid = String(params.targetId || '').trim().toUpperCase(), tg = stuMap[tid];
        if (!tg || tid === sid) return { status: 'error', message: 'Chọn 1 đối thủ hợp lệ!' };
        var cToday = events.filter(function (e) { return e.sender === sid && (e.type === 'SP_KIM1' || e.type === 'SP_BREAK') && e.timeMs && Utilities.formatDate(new Date(e.timeMs), S16_META.tz, 'yyyy-MM-dd') === todayVN; }).length;
        if (!isSbB && cToday >= (parseInt(rules.PVP_MAX_CAST_DAY, 10) || 5)) return { status: 'error', message: 'Đã đạt trần ' + (rules.PVP_MAX_CAST_DAY || 5) + ' lượt tấn công hôm nay!' };
        var minProt = parseInt(rules.PVP_PROTECT_MIN_GOLD, 10) || 10000;
        if (tg.gold < minProt) return { status: 'error', message: tg.name + ' đang ở Ví Bảo Hộ (< ' + minProt.toLocaleString('vi-VN') + 'V)!' };
        var def = getDefenseInfo(events, tid, nowMs);
        if (def.hardUntil > nowMs) return { status: 'error', message: tg.name + ' đang có KIM THÂN HỘ PHÁP TUYỆT ĐỐI (đã chịu đủ đòn hôm nay)!' };
        var bCost = parseInt(rules.SP_BREAK_COST, 10) || 5500;
        var prB = (typeof EconomyS16 !== 'undefined') ? EconomyS16.calcShopPrice(bCost, rules, me.inv, { allowVip: true, allowFlash: true }) : { finalPrice: bCost, discPct: 0 };
        var rCast = BaloShopS16.consumeOrCharge(gSS, sid, me, 'SP_BREAK', prB.finalPrice, 'BRKC_' + sid + '_' + nowMs, 'Phóng Phá Giáp Hỏa Tiễn', fromBalo);
        if (!rCast.ok) return { status: 'error', message: rCast.message };
        if (def.reflect7d || (Number(rules.SP_KIM2_ON) && StudyS16.modifyInvInLock(gSS, tid, 'SP_KIM2', -1).ok)) {
          var refG = (def.reflect7d && def.reflect7d.payload && def.reflect7d.payload.superBonus) ? parseInt(def.reflect7d.payload.superBonus, 10) : (parseInt(rules.SP_KIM2_REFLECT, 10) || 2000);
          var rRA = Ledger.commitInternal_(gSS, { txId: 'BRKRA_' + sid + '_' + nowMs, studentId: sid, category: 'PVP_OUT', description: 'Bị Phản Chấn của ' + tg.name + ' phản đòn', deltaGold: -refG });
          Ledger.commitInternal_(gSS, { txId: 'BRKRB_' + tid + '_' + nowMs, studentId: tid, category: 'PVP_IN', description: 'Phản Chấn bắt quả tang ' + me.name, deltaGold: refG });
          var cbB = (typeof ChestS16 !== 'undefined' && def.peace) ? ChestS16.onPvpReflectCombo(gSS, def.peace) : '';
          postHotNews_(gSS, tid, '🛡️ PHẢN ĐÒN', tg.name + ' vừa dùng Phản Chấn bẻ gãy Phá Giáp của ' + me.name + ' & hút ngược +' + refG.toLocaleString('vi-VN') + 'V!' + cbB);
          pushAlert_(gSS, tid, 'PHẢN CHẤN THÀNH CÔNG!', 'Bạn vừa chặn Phá Giáp Hỏa Tiễn của ' + me.name + ' và thu ngược +' + refG.toLocaleString('vi-VN') + 'V!' + cbB, 'WIN'); if (typeof BossWorldChestS16 !== 'undefined' && BossWorldChestS16.appendHumanEventLog) BossWorldChestS16.appendHumanEventLog(gSS, 'PVP_REFLECT', tid, sid, 'DA_LO_MAT', 'DONE', '', { refG: refG, attackerName: me.name, defenderName: tg.name });
          return { status: 'ok', reflected: true, balance: rRA.balance, goldDelta: (rCast.delta || 0) - refG, inventory: rCast.inventory, message: tg.name + ' có PHẢN CHẤN! Bạn bị lộ mặt và phản đòn -' + refG.toLocaleString('vi-VN') + 'V!' + cbB };
        }
        var pierced = true, shieldMsg = '';
        if (def.peace) {
          var newHp = Math.max(0, (parseInt(def.peace.payload.hp, 10) || 1) - 2);
          def.peace.payload.hp = newHp;
          PvPS16.updateEvent(gSS, def.peace.rowNum, newHp <= 0 ? 'BROKEN' : 'ACTIVE', null, def.peace.payload);
          var pierceRate = 60 + (me.gold >= tg.gold * 2 ? 10 : 0);
          pierced = (isSbB && params.demoRoll === 'PIERCE') ? true : ((isSbB && params.demoRoll === 'BLOCK') ? false : ((Math.random() * 100) < pierceRate));
          if (newHp <= 0) {
            shieldMsg = ' Bùa Bình An của ' + tg.name + ' đã VỠ VỤN!';
            postHotNews_(gSS, sid, '💥 THỦNG KHIÊN', 'Kẻ Giấu Mặt vừa dùng Phá Giáp Hỏa Tiễn đánh vỡ vụn Bùa Bình An của ' + tg.name + '!');
            pushAlert_(gSS, tid, 'ÉC ÉC ÉC! BÙA BÌNH AN ĐÃ VỠ VỤN!', 'Kẻ Giấu Mặt vừa ném Phá Giáp Hỏa Tiễn làm vỡ tan Bùa Bình An của bạn!', 'SOS');
          } else {
            shieldMsg = ' Bào -2 Lớp Giáp (còn ' + newHp + ' lớp).';
            pushAlert_(gSS, tid, 'CẢNH BÁO RẠN KHIÊN!', 'Kẻ Giấu Mặt vừa ném Phá Giáp Hỏa Tiễn làm Bùa Bình An của bạn tụt xuống còn ' + newHp + ' Lớp Giáp!', 'SOS');
          }
          if (!pierced) { PvPS16.appendEvent(gSS, 'SP_BREAK', sid, tid, 'AN_DANH', 'BLOCKED', nowMs + 72 * 3600000, { drained: 0, victimMsg: 'Kẻ Giấu Mặt phóng Phá Giáp Hỏa Tiễn bào -2 Lớp Giáp của bạn' + shieldMsg + ' (Khiên đã chắn được sát thương Vàng)!' }); return { status: 'ok', blocked: true, balance: rCast.balance, goldDelta: rCast.delta, inventory: rCast.inventory, message: 'Bùa Bình An của ' + tg.name + ' đỡ được sát thương Vàng, nhưng đã bị bào -2 Lớp Giáp!' + shieldMsg }; }
        }
        var rawD = Math.round(tg.gold * (parseFloat(rules.SP_KIM1_PCT) || 4) / 100);
        var drain = Math.max(parseInt(rules.SP_KIM1_MIN, 10) || 1500, Math.min(parseInt(rules.SP_KIM1_MAX, 10) || 4500, rawD));
        var netGain = Math.round(drain * (100 - (parseFloat(rules.PVP_TAX_BURN_PCT) || 20)) / 100);
        Ledger.commitInternal_(gSS, { txId: 'BRKT_' + tid + '_' + nowMs, studentId: tid, category: 'PVP_OUT', description: 'Bị Kẻ Giấu Mặt phóng Phá Giáp Hỏa Tiễn', deltaGold: -drain });
        var rGain = Ledger.commitInternal_(gSS, { txId: 'BRKS_' + sid + '_' + nowMs, studentId: sid, category: 'PVP_IN', description: 'Phá Giáp Hỏa Tiễn trúng đích (đã đốt thuế)', deltaGold: netGain });
        PvPS16.appendEvent(gSS, 'SP_BREAK', sid, tid, 'AN_DANH', 'DONE', nowMs + 72 * 3600000, { drained: drain, victimMsg: 'Kẻ Giấu Mặt phóng Phá Giáp Hỏa Tiễn xuyên giáp rút ' + drain.toLocaleString('vi-VN') + 'V!' });
        pushAlert_(gSS, tid, 'ÉC ÉC ÉC SOS! BỊ ĐÁNH XUYÊN GIÁP!', 'Kẻ Giấu Mặt vừa phóng Phá Giáp Hỏa Tiễn rút mất ' + drain.toLocaleString('vi-VN') + ' Vàng! Bấm Soi Mặt bằng Thủy Kính ngay!', 'SOS');
        if (def.hitsToday + 1 >= (parseInt(rules.PVP_MAX_HITS_PROTECT, 10) || 2)) {
          PvPS16.appendEvent(gSS, 'HARD_PROTECT', 'SYS', tid, 'CONG_KHAI', 'ACTIVE', calcHardProtectExp_(rules, nowMs), {});
        }
        return { status: 'ok', balance: rGain.balance, goldDelta: netGain + (rCast.delta || 0), inventory: rCast.inventory, drained: drain, gained: netGain, message: 'XUYÊN GIÁP THÀNH CÔNG! ' + tg.name + ' mất ' + drain.toLocaleString('vi-VN') + 'V, bạn thu +' + netGain.toLocaleString('vi-VN') + 'V!' + shieldMsg };
      }
      // 4. MAT THAM 2 CHIEU (SP_SPY_CHECK & SP_WIPE_TRACE)
      if (act === 'spyCheck') {
        var sCost = parseInt(rules.SP_SPY_CHECK_COST, 10) || 1200;
        var prS = (typeof EconomyS16 !== 'undefined') ? EconomyS16.calcShopPrice(sCost, rules, me.inv, { allowVip: true, allowFlash: false }) : { finalPrice: sCost };
        var cut72 = nowMs - 72 * 3600000, mine = events.filter(function (e) { return e.sender === sid && (e.type === 'SP_KIM1' || e.type === 'SP_BREAK') && e.timeMs >= cut72; }).reverse().slice(0, 8);
        if (!mine.length) return { status: 'error', message: '72 giờ qua bạn chưa đánh lén ai — không tốn Lệnh/Vàng!' };
        var rSp = BaloShopS16.consumeOrCharge(gSS, sid, me, 'SP_SPY_CHECK', prS.finalPrice, 'SPY_' + sid + '_' + nowMs, 'Thuê Mật Thám kiểm tra trạng thái lộ mặt', fromBalo);
        if (!rSp.ok) return { status: 'error', message: rSp.message };
        var report = mine.map(function (e) {
          return { eventId: e.id, time: e.timeStr, targetName: (stuMap[e.target] && stuMap[e.target].name) || e.target, status: e.anon, revealed: e.anon === 'DA_LO_MAT', wiped: e.anon === 'WIPED_24H' };
        });
        return { status: 'ok', balance: rSp.balance, goldDelta: rSp.delta, inventory: rSp.inventory, report: report, wipeCost: parseInt(rules.SP_WIPE_TRACE_COST, 10) || 3000, message: 'Mật Thám đã báo cáo tình trạng ' + report.length + ' phi vụ gần nhất!' };
      }
      if (act === 'wipeTrace') {
        var wCost = parseInt(rules.SP_WIPE_TRACE_COST, 10) || 3000;
        var evW = events.find(function (e) { return e.id === params.eventId && e.sender === sid && e.anon === 'AN_DANH'; });
        if (!evW) return { status: 'error', message: 'Mật án đã bị lật mặt hoặc đã xóa dấu vết rồi!' };
        if (me.gold < wCost) return { status: 'error', message: 'Không đủ ' + wCost.toLocaleString('vi-VN') + ' Vàng!' };
        var rW = Ledger.commitInternal_(gSS, { txId: 'WIPE_' + evW.id, studentId: sid, category: 'SHOP', description: 'Xóa dấu vết mật án 24h', deltaGold: -wCost });
        PvPS16.updateEvent(gSS, evW.rowNum, null, 'WIPED_24H', Object.assign(evW.payload, { wipedUntil: nowMs + 24 * 3600000 })); if (typeof BossWorldChestS16 !== 'undefined' && BossWorldChestS16.appendHumanEventLog) BossWorldChestS16.appendHumanEventLog(gSS, 'SP_WIPE_TRACE', sid, evW.target, 'WIPED_24H', 'DONE', '', { origType: evW.type, cost: wCost });
        return { status: 'ok', balance: rW.balance, goldDelta: rW.delta, message: 'ĐÃ XÓA SẠCH DẤU VẾT 24H! Thủy Kính Chiếu Yêu không thể soi ra phi vụ này!' };
      }
      // 5. BOSS THE GIOI TU BAO BON: DOT KICH 2 CAP + PHI BIT MIENG 20%
      if (act === 'startBossRaid') {
        if (PvPS16.isExamLocked(grade)) return { status: 'error', message: 'Đang khóa Tuần Thi — Tạm dừng Đột Kích Ngân Khố!' };
        if (!studiedHk2ThisWeek_(gSS, grade, sid)) return { status: 'error', message: 'Cần hoàn thành >= 1 bài Unit HK2 trong tuần mới được Đột Kích Tụ Bảo Bồn!' };
        var raidedCnt = events.filter(function (e) { return e.type === 'BOSS_RAID' && e.sender === sid && e.timeMs && Utilities.formatDate(new Date(e.timeMs), S16_META.tz, 'yyyy-MM-dd') === todayVN; }).length;
        if (raidedCnt >= 2 && CoreHub.normalizeGrade(grade) !== 'SANDBOX') return { status: 'error', message: 'Hôm nay bạn đã Đột Kích đủ 2/2 lượt rồi! Hẹn quay lại ngày mai nhé.' };
        var isVipR = String(params.tier || 'STD').toUpperCase() === 'VIP';
        var baseC = isVipR ? (parseInt(rules.BOSS_RAID_VIP_COST, 10) || 6000) : (parseInt(rules.BOSS_RAID_STD_COST, 10) || 3000);
        var vipInfo = (typeof EconomyS16 !== 'undefined') ? EconomyS16.getVipInfo(me.inv, rules) : { tier: 0 };
        var discR = vipInfo.tier === 3 ? 25 : (vipInfo.tier === 2 ? 15 : 0);
        var fee = Math.round(baseC * (100 - discR) / 100);
        if (me.gold < fee) return { status: 'error', message: 'Không đủ ' + fee.toLocaleString('vi-VN') + ' Vàng để nộp phí Đột Kích!' };
        var words = pickHk2Words_(gSS, grade, isVipR ? 4 : 3);
        if (!words.length) return { status: 'error', message: 'Kho từ vựng chưa sẵn sàng!' };
        var rF = Ledger.commitInternal_(gSS, { txId: 'RAID_' + sid + '_' + nowMs, studentId: sid, category: 'SHOP', description: 'Phí Đột Kích Tụ Bảo Bồn (' + (isVipR ? 'Cao Cấp' : 'Thường') + ')', deltaGold: -fee });
        var raidId = PvPS16.appendEvent(gSS, 'BOSS_RAID', sid, 'POOL', 'CONG_KHAI', 'PLAYING', nowMs + ((isVipR ? 30 : 25) + 5) * 1000, { tier: isVipR ? 'VIP' : 'STD', fee: fee, words: words, transportGraceSec: 5 });
        return { status: 'ok', raidId: raidId, fee: fee, timeSec: isVipR ? 30 : 25, balance: rF.balance, goldDelta: rF.delta, words: words.map(function (w) { return { vn: w.vn, meaning: w.meaning }; }) };
      }
      if (act === 'submitBossRaid') {
        var evR = events.find(function (e) { return e.id === params.raidId && e.sender === sid && e.type === 'BOSS_RAID' && e.state === 'PLAYING'; });
        if (!evR) return { status: 'error', message: 'Phiên Đột Kích đã kết thúc hoặc hết giờ!' };
        var ans = Array.isArray(params.answers) ? params.answers : [], ws = evR.payload.words || [], okCnt = 0;
        ws.forEach(function (w, i) { if (StudyS16.matchSmartAnswer(ans[i], w.en)) okCnt++; });
        var aborted = params.aborted === true || !evR.expMs || nowMs > evR.expMs, allRight = !aborted && ws.length > 0 && ans.length === ws.length && okCnt === ws.length;
        if (typeof BossWorldChestS16 !== 'undefined') return BossWorldChestS16.processWorldBossRaid(gSS, sid, me, rules, events, evR, okCnt, ws.length, aborted, nowMs);
        var stB = getTreasuryState(gSS, rules), feeR = parseInt(evR.payload.fee, 10) || 3000, isVip2 = evR.payload.tier === 'VIP';
        var newHp = Math.max(0, stB.hp - 1); writeCfgKey_(gSS, 'BOSS_LOCK_HP', newHp);
        var balNow = me.gold;
        if (!allRight) {
          var newPoolF = addTreasury(gSS, feeR, me.name, 'Bị Cẩm Y Vệ bắt sống khi Đột Kích (' + (aborted ? 'Rời Tab/Hết giờ' : (okCnt + '/' + ws.length + ' câu')) + ')');
          var hnId1 = PvPS16.appendEvent(gSS, 'HOT_NEWS', sid, 'ALL', 'CONG_KHAI', 'ACTIVE', nowMs + 48 * 3600000, { tag: '🚨 BẮT SỐNG', msg: me.name + ' vừa Đột Kích Tụ Bảo Bồn bất thành — nộp trọn +' + feeR.toLocaleString('vi-VN') + 'V làm Hũ phình to (' + newPoolF.toLocaleString('vi-VN') + 'V)!' });
          PvPS16.updateEvent(gSS, evR.rowNum, 'CAUGHT', null, Object.assign(evR.payload, { okCnt: okCnt, hnId: hnId1 }));
          return { status: 'ok', won: false, caught: true, okCnt: okCnt, total: ws.length, balance: balNow, poolAfter: newPoolF, hpAfter: newHp, canHush: true, hushCost: Math.round(feeR * 0.2), raidId: evR.id, message: 'CẨM Y VỆ TÓM SỐNG! (' + (aborted ? 'Phát hiện rời màn hình/hết giờ' : ('Đúng ' + okCnt + '/' + ws.length + ' câu')) + '). Toàn bộ ' + feeR.toLocaleString('vi-VN') + 'V chảy thẳng vào Tụ Bảo Bồn!' };
        }
        var winRate = stB.weakened ? 50 : 25;
        if (Math.random() * 100 < winRate) {
          var pctLoot = isVip2 ? 0.18 : 0.10, capLoot = isVip2 ? 28000 : 15000;
          var loot = Math.min(stB.pool, Math.min(capLoot, Math.max(1000, Math.round(stB.pool * pctLoot))));
          var poolAfterW = addTreasury(gSS, -loot, me.name, 'Phá khóa Tụ Bảo Bồn thành công (' + (isVip2 ? '18%' : '10%') + ' Hũ)');
          writeCfgKey_(gSS, 'BOSS_LOCK_HP', stB.maxHp);
          var rWin = Ledger.commitInternal_(gSS, { txId: 'RAIDW_' + evR.id, studentId: sid, category: 'LOTTERY', description: 'Đột Kích Tụ Bảo Bồn thành công!', deltaGold: loot });
          balNow = rWin.balance;
          postHotNews_(gSS, sid, '🏆 VINH DANH PHÁ KHO', me.name + ' vừa giải 100% từ vựng & PHÁ KHÓA Tụ Bảo Bồn Hoàng Gia rinh ngay +' + loot.toLocaleString('vi-VN') + 'V!');
          PvPS16.updateEvent(gSS, evR.rowNum, 'WON', null, Object.assign(evR.payload, { loot: loot, winnerName: me.name }));
          return { status: 'ok', won: true, loot: loot, balance: balNow, goldDelta: loot, poolAfter: poolAfterW, hpAfter: stB.maxHp, message: 'PHÁ KHÓA NGÂN KHỐ THÀNH CÔNG! Bạn rút ngay +' + loot.toLocaleString('vi-VN') + ' VÀNG từ Tụ Bảo Bồn!' };
        }
        var poolAfterC = addTreasury(gSS, feeR, me.name, 'Đột Kích đúng 100% nhưng bị Cẩm Y Vệ phát hiện ở cổng');
        var rCons = Ledger.commitInternal_(gSS, { txId: 'RAIDC_' + evR.id, studentId: sid, category: 'STUDY', description: 'Khuyến khích thuộc 100% từ vựng Đột Kích', deltaGold: 500 });
        balNow = rCons.balance;
        var hnId2 = PvPS16.appendEvent(gSS, 'HOT_NEWS', sid, 'ALL', 'CONG_KHAI', 'ACTIVE', nowMs + 48 * 3600000, { tag: '🏺 PHÌNH HŨ', msg: me.name + ' vừa bào mòn Lớp Khóa Tụ Bảo Bồn (còn ' + newHp + '/' + stB.maxHp + ') và đóng góp +' + feeR.toLocaleString('vi-VN') + 'V vào Hũ!' });
        PvPS16.updateEvent(gSS, evR.rowNum, 'BLOCKED_GATE', null, Object.assign(evR.payload, { okCnt: okCnt, hnId: hnId2 }));
        return { status: 'ok', won: false, caught: false, balance: balNow, goldDelta: 500, poolAfter: poolAfterC, hpAfter: newHp, canHush: true, hushCost: Math.round(feeR * 0.2), raidId: evR.id, message: 'Thuộc 100% từ vựng (+500V khích lệ) & bào -1 Lớp Khóa Boss! Nhưng Cẩm Y Vệ kịp phát hiện ở cổng — tiền cọc sung vào Tụ Bảo Bồn.' };
      }
      if (act === 'hushRaid') {
        var evH = events.find(function (e) { return e.id === params.raidId && e.sender === sid && e.type === 'BOSS_RAID' && e.payload.hnId && !e.payload.hushed; });
        if (!evH) return { status: 'error', message: 'Không thể ẩn danh tin này nữa!' };
        var hCost = Math.max(200, Math.round((parseInt(evH.payload.fee, 10) || 3000) * 0.2));
        if (me.gold < hCost) return { status: 'error', message: 'Không đủ ' + hCost.toLocaleString('vi-VN') + ' Vàng phí bịt miệng!' };
        var rHu = Ledger.commitInternal_(gSS, { txId: 'HUSH_' + evH.id, studentId: sid, category: 'SHOP', description: 'Phí bịt miệng giấu tên Đột Kích', deltaGold: -hCost });
        addTreasury(gSS, hCost, 'Đại hiệp giấu tên', 'Phí bịt miệng 20%');
        var hnEv = events.find(function (x) { return x.id === evH.payload.hnId; });
        if (hnEv) PvPS16.updateEvent(gSS, hnEv.rowNum, null, null, Object.assign(hnEv.payload, { msg: String(hnEv.payload.msg || '').split(me.name).join('Một đại hiệp giấu tên') }));
        evH.payload.hushed = true; PvPS16.updateEvent(gSS, evH.rowNum, null, null, evH.payload);
        return { status: 'ok', balance: rHu.balance, goldDelta: rHu.delta, message: 'Đã giấu tên thành công thành [Một đại hiệp giấu tên] trên Bản Tin Hóng Hớt!' };
      }
      // 6. SU KIEN DON TET (HAI LOC DAU XUAN 1 LAN/NGAY + 3 VAT PHAM TET LIMITED)
      if (act === 'startTetHaiLoc') {
        if (Number(rules.TET_EVENT_ON) === 0) return { status: 'error', message: 'Sự kiện Đón Tết hiện đang tắt!' };
        var doneLoc = events.some(function (e) { return e.type === 'TET_HAILOC' && e.sender === sid && (e.state === 'DONE' || e.state === 'FAIL') && e.timeMs && Utilities.formatDate(new Date(e.timeMs), S16_META.tz, 'yyyy-MM-dd') === todayVN; });
        if (doneLoc) return { status: 'error', message: 'Hôm nay bạn đã dùng lượt Hái Lộc Đầu Xuân (1 lần/ngày) rồi! Hẹn sáng mai nhé.' };
        var actLoc = events.find(function (e) { return e.type === 'TET_HAILOC' && e.sender === sid && e.state === 'ACTIVE' && e.expMs > nowMs && e.payload && e.payload.word; });
        if (actLoc) return { status: 'ok', locId: actLoc.id, vn: actLoc.payload.word.vn, meaning: actLoc.payload.word.meaning, reused: true };
        var wT = pickHk2Words_(gSS, grade, 1)[0];
        if (!wT) return { status: 'error', message: 'Chưa có dữ liệu từ vựng!' };
        var locId = PvPS16.appendEvent(gSS, 'TET_HAILOC', sid, sid, 'CONG_KHAI', 'ACTIVE', nowMs + 600000, { word: wT });
        return { status: 'ok', locId: locId, vn: wT.vn, meaning: wT.meaning };
      }
      if (act === 'submitTetHaiLoc') {
        var ansRaw = String(params.answer || '').trim();
        if (!ansRaw) return { status: 'error', keepOpen: true, message: 'Hãy nhập đáp án Tiếng Anh trước khi bấm Rút Quẻ!' };
        var evL = events.find(function (e) { return e.id === params.locId && e.sender === sid && e.type === 'TET_HAILOC' && e.state === 'ACTIVE' && e.expMs > nowMs; });
        if (!evL) return { status: 'error', message: 'Lượt Hái Lộc đã hết hạn! Hãy mở lại để nhận câu mới.' };
        var wL = evL.payload.word;
        if (!wL || !StudyS16.matchSmartAnswer(params.answer, wL.en)) {
          PvPS16.updateEvent(gSS, evL.rowNum, 'FAIL', null, evL.payload);
          return { status: 'ok', won: false, balance: me.gold, message: 'Tiếc quá! Đáp án đúng là [' + (wL ? wL.en : '') + ']. Hôm nay đã hết 1 lượt Hái Lộc — hẹn sáng mai nhận Lì Xì tiếp nhé!' };
        }
        var gifts = [500, 800, 1000, 1500, 2000, 3000];
        var luckyG = gifts[Math.floor(Math.random() * gifts.length)];
        var wish = TET_WISHES[Math.floor(Math.random() * TET_WISHES.length)];
        var rLoc = Ledger.commitInternal_(gSS, { txId: 'TETLOC_' + sid + '_' + CoreHub.todayKeyCompact(), studentId: sid, category: 'TET_EVENT', description: 'Hái Lộc Đầu Xuân (' + wL.en + ')', deltaGold: luckyG });
        PvPS16.updateEvent(gSS, evL.rowNum, 'DONE', null, Object.assign(evL.payload, { gold: luckyG }));
        return { status: 'ok', won: true, goldDelta: rLoc.delta, balance: rLoc.balance, wish: wish, message: '🧧 KHAI XUÂN ĐẠI CÁT! Nhận ngay +' + rLoc.delta.toLocaleString('vi-VN') + ' Vàng!\n"' + wish + '"' };
      }
      if (act === 'buyTetItem') {
        if (Number(rules.TET_EVENT_ON) === 0) return { status: 'error', message: 'Quà Tết Limited hiện đã đóng!' };
        var tId = String(params.itemId || '').toUpperCase();
        if (tId === 'TET_FW') {
          var fwC = parseInt(rules.TET_FIREWORK_COST, 10) || 4000, msgT = String(params.message || '').trim().substring(0, 80);
          if (!msgT) return { status: 'error', message: 'Hãy nhập lời chúc Tết <= 80 ký tự!' };
          if (me.gold < fwC) return { status: 'error', message: 'Không đủ ' + fwC.toLocaleString('vi-VN') + ' Vàng!' };
          var rFw = Ledger.commitInternal_(gSS, { txId: 'TETFW_' + sid + '_' + nowMs, studentId: sid, category: 'SHOP', description: 'Pháo Hoa Khai Xuân 24h', deltaGold: -fwC });
          PvPS16.appendEvent(gSS, 'SP_HOA3', sid, 'ALL', 'CONG_KHAI', 'ACTIVE', nowMs + 24 * 3600000, { msg: '🧨 [CHÚC TẾT] ' + msgT });
          postHotNews_(gSS, sid, '🧨 PHÁO HOA', me.name + ' vừa bắn Pháo Hoa Khai Xuân: "' + msgT + '"');
          return { status: 'ok', balance: rFw.balance, goldDelta: rFw.delta, message: 'Đã bắn Pháo Hoa Khai Xuân chúc Tết toàn khối 24h!' };
        }
        if (tId === 'TET_LX') {
          var lxC = parseInt(rules.TET_LIXI_COST, 10) || 3000, tgId = String(params.targetId || '').trim().toUpperCase(), tgL = stuMap[tgId];
          if (!tgL || tgId === sid) return { status: 'error', message: 'Chọn 1 bạn hợp lệ trong lớp để lì xì!' };
          if (me.gold < lxC) return { status: 'error', message: 'Không đủ ' + lxC.toLocaleString('vi-VN') + ' Vàng!' };
          var giftV = 1500 + Math.floor(Math.random() * 11) * 100;
          var rLx = Ledger.commitInternal_(gSS, { txId: 'TETLXS_' + sid + '_' + nowMs, studentId: sid, category: 'SHOP', description: 'Gửi Bao Lì Xì Tết cho ' + tgL.name, deltaGold: -lxC });
          Ledger.commitInternal_(gSS, { txId: 'TETLXR_' + tgId + '_' + nowMs, studentId: tgId, category: 'TET_EVENT', description: 'Nhận Bao Lì Xì Tết từ ' + (params.anonymous ? 'Người Bí Ẩn' : me.name), deltaGold: giftV });
          var senderLbl = params.anonymous ? 'Người Bí Ẩn' : me.name, noteLx = String(params.message || 'Chúc bạn năm mới học giỏi 10 điểm!').trim().substring(0, 80);
          PvPS16.appendEvent(gSS, 'MAIL_INBOX', 'T11', tgId, 'CONG_KHAI', 'UNREAD', nowMs + 30 * 86400000, { msg: '🧧 BAO LÌ XÌ TẾT (+' + giftV + 'V)', reply: senderLbl + ' vừa lì xì bạn +' + giftV.toLocaleString('vi-VN') + ' Vàng! Lời chúc: "' + noteLx + '"' });
          pushAlert_(gSS, tgId, '🧧 NHẬN BAO LÌ XÌ TẾT!', senderLbl + ' vừa gửi tặng bạn +' + giftV.toLocaleString('vi-VN') + ' Vàng kèm lời chúc: "' + noteLx + '"', 'WIN');
          postHotNews_(gSS, sid, '🧧 LÌ XÌ TẾT', params.anonymous ? ('🕵️ Một bạn X ẩn danh vừa gửi Bao Lì Xì Tết (+' + giftV.toLocaleString('vi-VN') + 'V) cho 1 bạn Y bí ẩn!') : (me.name + ' vừa gửi Bao Lì Xì Tết (+' + giftV.toLocaleString('vi-VN') + 'V) tới ' + tgL.name + '!'));
          return { status: 'ok', balance: rLx.balance, goldDelta: rLx.delta, message: 'Đã gửi Bao Lì Xì +' + giftV.toLocaleString('vi-VN') + 'V tới ' + tgL.name + '!' };
        }
        if (tId === 'TET_PA') {
          var paC = parseInt(rules.TET_PEACE_COST, 10) || 5000;
          if (me.gold < paC) return { status: 'error', message: 'Không đủ ' + paC.toLocaleString('vi-VN') + ' Vàng!' };
          var rPa = Ledger.commitInternal_(gSS, { txId: 'TETPA_' + sid + '_' + nowMs, studentId: sid, category: 'SHOP', description: 'Mua Bùa Bình An Đầu Năm (Tết Limited)', deltaGold: -paC });
          PvPS16.appendEvent(gSS, 'PEACE_SHIELD', sid, sid, 'CONG_KHAI', 'ACTIVE', nowMs + 72 * 3600000, { tier: 'TET_PA', hp: 3, maxHp: 3, blockPct: 75 });
          PvPS16.appendEvent(gSS, 'SP_THUY3', sid, sid, 'CONG_KHAI', 'ACTIVE', nowMs + 72 * 3600000, { fromTet: true });
          var invRes = StudyS16.modifyInvInLock(gSS, sid, 'SP_THUY2', 1);
          return { status: 'ok', balance: rPa.balance, goldDelta: rPa.delta, inventory: invRes.inv, message: 'Đã bật Combo Bùa Bình An Đầu Năm: 3 Lớp Giáp 72h + Hoãn Thuế 72h + Tặng 1 Thiên Nhãn!' };
        }
      }
      return { status: 'error', message: 'Không hỗ trợ bossTetAction: ' + act };
    }, 15000);
  }
  return {
    getTreasuryState: getTreasuryState, addTreasury: addTreasury, onLedgerExpense: onLedgerExpense,
    onStudyMilestone: onStudyMilestone, getDefenseInfo: getDefenseInfo, calcHardProtectExp_: calcHardProtectExp_,
    getUnreadAlerts: getUnreadAlerts, getTreasuryLogs: getTreasuryLogs, handleAction: handleAction, pushAlert_: pushAlert_
  };
})();
