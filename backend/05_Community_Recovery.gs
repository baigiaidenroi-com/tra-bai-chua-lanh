// =========================================================================
// FILE: 05_Community_Recovery.gs
// DU AN: TRA BAI CHUA LANH S16 (1 Nao Bo Trung Tam - 4 Kho Du Lieu + Sandbox)
// BUILD ID: BLD-20261214-S16-V8.3 | PHASE 2 / 5
// MO TA: 1. Loi Dai Dong De 1v1 (Hoa Tien Chien Thu — cham Smart Matcher).
//        2. Mua Li Xi Kien Thuc, Bang SOS, Hom Thu 2 chieu (trong tab Events).
//        3. Ruong Ky Ngo 100% Server-Side (EV ~83%) & Thien Co Bang 00-99.
//        4. An Xa Hoan Luong (30 ngay/lan) & Smoke Test Phase 2 (10 hang muc).
// =========================================================================

var CommunityS16 = (function () {
  function pickVocabWords_(gSS, count) {
    var sh = gSS.getSheetByName('VocabBank'), B = COL_MAP.BANK, hk2 = [], all = [], fb = [];
    var cfg = SchemaManager.readGradeConfig(gSS), semStart = parseInt(cfg.SEMESTER_START_UNIT, 10) || 7;
    if (sh && sh.getLastRow() >= 2) {
      var vals = sh.getDataRange().getValues();
      for (var i = 1; i < vals.length; i++) {
        var tp = String(vals[i][B.TYPE] || 'vocab').trim().toLowerCase(), uN = parseInt(vals[i][B.UNIT], 10) || 1;
        var vn = String(vals[i][B.VN] || '').replace(/[\*~]/g, '').trim(), enRaw = String(vals[i][B.EN] || '').replace(/[\*~]/g, '').trim();
        if (!vn || !enRaw) continue;
        var enClean = enRaw.split('|')[0].replace(/^[a-z]+:\s*/i, '').trim();
        var it = { vn: vn, en: enClean, meaning: String(vals[i][B.MEANING] || '').trim() };
        if ((tp === 'vocab' || tp === 'tv' || tp.indexOf('voc') > -1) && enRaw.indexOf('|') === -1) {
          all.push(it); if (uN >= semStart) hk2.push(it);
        } else if (enClean) { fb.push(it); }
      }
    }
    var pool = hk2.length >= count ? hk2 : (all.length >= count ? all : (fb.length >= count ? fb : all.concat(fb)));
    if (!pool.length) pool = [{ vn: 'Nghệ nhân', en: 'artisan', meaning: 'Thợ thủ công' }, { vn: 'Di sản', en: 'heritage', meaning: 'Di sản văn hóa' }, { vn: 'Cộng đồng', en: 'community', meaning: 'Cộng đồng' }];
    var out = [], used = {};
    for (var k = 0; k < count && Object.keys(used).length < pool.length; k++) {
      var idx = Math.floor(Math.random() * pool.length);
      if (!used[idx]) { used[idx] = true; out.push(pool[idx]); }
    }
    return out;
  }

  function studiedToday_(gSS, sid) {
    var sh = gSS.getSheetByName('Logs'), L = COL_MAP.LOGS, today = CoreHub.todayVN();
    if (!sh || sh.getLastRow() < 2) return false;
    var vals = sh.getDataRange().getValues();
    for (var i = vals.length - 1; i > 0; i--) {
      if (String(vals[i][L.SID] || '').trim().toUpperCase() === sid) {
        var d = CoreHub.parseDateSafe(vals[i][L.TIME]);
        if (d && Utilities.formatDate(d, S16_META.tz, 'yyyy-MM-dd') === today && CoreHub.secCode(vals[i][L.SEC_STATUS]) === 'OK') return true;
      }
    }
    return false;
  }

  function handleAction(grade, params) {
    var act = String(params.action || '');
    return CoreHub.withGradeLock(grade, function () {
      var gSS = CoreHub.getGradeSS(grade), rules = SchemaManager.readGlobalRules(false);
      var stuMap = PvPS16.getStudentMap(gSS), sid = String(params.studentId || '').trim().toUpperCase(), me = stuMap[sid];
      var events = PvPS16.readEvents(gSS), nowMs = Date.now();
      if (!me) return { status: 'error', message: 'Tài khoản Học sinh không hợp lệ!' };

      // 0. HOM THU 2 CHIEU (LUU TRONG TAB EVENTS, BO TAB MAT_THU_INBOX)
      if (act === 'sendMail') {
        var txt = String(params.message || '').trim().substring(0, 400);
        if (!txt) return { status: 'error', message: 'Nội dung thư đang trống!' };
        PvPS16.appendEvent(gSS, 'MAIL_INBOX', sid, 'T11', 'CONG_KHAI', 'UNREAD', nowMs + 30 * 86400000, { msg: txt, reply: '' });
        return { status: 'ok', message: 'Đã gửi Mật Thư tới Thái Phó!' };
      }
      if (act === 'markMailSeen') {
        events.forEach(function (e) { if (e.type === 'MAIL_INBOX' && e.target === sid && e.state === 'UNREAD') PvPS16.updateEvent(gSS, e.rowNum, 'READ', null, null); });
        return { status: 'ok' };
      }

      if (PvPS16.isExamLocked(grade) && act !== 'startAmnesty' && act !== 'claimAmnesty' && act !== 'postSos') {
        return { status: 'error', message: 'Đang bật Khóa Tuần Thi! Tạm dừng Võ Lâm & Rương Kỳ Ngộ.' };
      }

      // 1. LOI DAI DONG DE 1V1 (HOA TIEN CHIEN THU)
      if (act === 'createDuel') {
        if (!Number(rules.PVP_MASTER_ON) || !Number(rules.SP_HOA1_ON)) return { status: 'error', message: 'Lôi Đài 1v1 đang tạm đóng!' };
        if (PvPS16.hasOverdueDeadline(gSS, sid, rules)) return { status: 'error', message: 'Hoàn thành bài quá hạn Deadline trước khi khiêu chiến!' };
        var tid = String(params.targetId || '').trim().toUpperCase(), tg = stuMap[tid];
        if (!tg || tid === sid) return { status: 'error', message: 'Chọn 1 đối thủ hợp lệ!' };
        if (PvPS16.hasPairLock(events, sid, tid, rules.PVP_PAIR_LOCK_HOURS, nowMs)) return { status: 'error', message: 'Hai bạn đang trong thời gian Khóa Cặp 72h!' };
        var words = pickVocabWords_(gSS, rules.SP_HOA1_WORDS || 5);
        if (!words.length) return { status: 'error', message: 'VocabBank chưa có đủ từ vựng!' };
        var rC = BaloShopS16.consumeOrCharge(gSS, sid, me, 'SP_HOA1', rules.SP_HOA1_COST, 'DUELC_' + sid + '_' + Date.now(), 'Đặt cọc Hỏa Tiễn Chiến Thư 1v1', !!params.fromBalo);
        if (!rC.ok) return { status: 'error', message: rC.message };
        var evId = PvPS16.appendEvent(gSS, 'DUEL_1V1', sid, tid, params.anonymous ? 'AN_DANH' : 'CONG_KHAI', 'ACTIVE', nowMs + 48 * 3600000, {
          stage: 'WAIT_CHALLENGER', words: words, costA: Math.abs(rC.delta || 0), paidItem: rC.usedBalo ? 'SP_HOA1' : '', startedA: nowMs, joinCost: rules.SP_HOA1_JOIN, prize: rules.SP_HOA1_PRIZE,
          victimMsg: (params.anonymous ? 'Kẻ Giấu Mặt' : me.name) + ' gửi Hỏa Tiễn Chiến Thư 1v1 (' + words.length + ' từ)!'
        });
        return { status: 'ok', eventId: evId, balance: rC.balance, goldDelta: rC.delta, inventory: rC.inventory, words: words.map(function (w) { return { vn: w.vn, meaning: w.meaning }; }) };
      }

      if (act === 'submitDuelChallenger') {
        var evC = events.find(function (e) { return e.type === 'DUEL_1V1' && e.expMs > nowMs && e.id === params.eventId && e.sender === sid && e.state === 'ACTIVE' && e.payload.stage === 'WAIT_CHALLENGER'; });
        if (!evC) return { status: 'error', message: 'Không tìm thấy kèo chờ nộp!' };
        var ansA = Array.isArray(params.answers) ? params.answers : [], scA = 0;
        (evC.payload.words || []).forEach(function (w, i) { if (StudyS16.matchSmartAnswer(ansA[i], w.en)) scA++; });
        evC.payload.scoreA = scA; evC.payload.secA = Math.max(1, Math.round((nowMs - (evC.payload.startedA || evC.timeMs)) / 1000)); evC.payload.stage = 'WAIT_VICTIM';
        PvPS16.updateEvent(gSS, evC.rowNum, 'ACTIVE', null, evC.payload);
        return { status: 'ok', score: scA, total: (evC.payload.words || []).length, message: 'Bạn đạt ' + scA + '/' + evC.payload.words.length + ' câu! Chiến Thư đã phóng đi!' };
      }

      if (act === 'acceptDuel') {
        var evV = events.find(function (e) { return e.type === 'DUEL_1V1' && e.expMs > nowMs && e.id === params.eventId && e.target === sid && e.state === 'ACTIVE' && e.payload.stage === 'WAIT_VICTIM'; });
        if (!evV) return { status: 'error', message: 'Chiến Thư đã hết hạn!' };
        var jCost = evV.payload.joinCost || rules.SP_HOA1_JOIN;
        if (me.gold < jCost) return { status: 'error', message: 'Cần ' + jCost + ' Vàng để nhận kèo!' };
        var rJ = Ledger.commitInternal_(gSS, { txId: 'DUELJ_' + sid + '_' + Date.now(), studentId: sid, category: 'SHOP', description: 'Nhận kèo Lôi Đài 1v1', deltaGold: -jCost });
        evV.payload.startedB = nowMs; evV.payload.stage = 'VICTIM_PLAYING'; PvPS16.updateEvent(gSS, evV.rowNum, 'ACTIVE', null, evV.payload);
        return { status: 'ok', eventId: evV.id, balance: rJ.balance, goldDelta: rJ.delta, words: (evV.payload.words || []).map(function (w) { return { vn: w.vn, meaning: w.meaning }; }) };
      }

      if (act === 'submitDuelVictim') {
        var evF = events.find(function (e) { return e.type === 'DUEL_1V1' && e.expMs > nowMs && e.id === params.eventId && e.target === sid && e.state === 'ACTIVE' && e.payload.stage === 'VICTIM_PLAYING'; });
        if (!evF) return { status: 'error', message: 'Không tìm thấy trận Lôi Đài đang thi!' };
        var ansB = Array.isArray(params.answers) ? params.answers : [], scB = 0;
        (evF.payload.words || []).forEach(function (w, i) { if (StudyS16.matchSmartAnswer(ansB[i], w.en)) scB++; });
        var secB = Math.max(1, Math.round((nowMs - (evF.payload.startedB || evF.timeMs)) / 1000)), scA2 = evF.payload.scoreA || 0, secA2 = evF.payload.secA || 60;
        var vWon = (scB > scA2) || (scB === scA2 && secB < secA2), winId = vWon ? sid : evF.sender, prize = evF.payload.prize || rules.SP_HOA1_PRIZE;
        var newBal = me.gold;
        if (stuMap[winId]) {
          var rW = Ledger.commitInternal_(gSS, { txId: 'DUELW_' + evF.id, studentId: winId, category: 'PVP_IN', description: 'Thắng Lôi Đài 1v1 (' + scB + ' vs ' + scA2 + ')', deltaGold: prize });
          if (winId === sid) newBal = rW.balance;
        }
        evF.payload.scoreB = scB; evF.payload.secB = secB; evF.payload.winnerId = winId; evF.payload.stage = 'DONE';
        PvPS16.updateEvent(gSS, evF.rowNum, 'DONE', null, evF.payload);
        return { status: 'ok', won: vWon, scoreB: scB, scoreA: scA2, balance: newBal, goldDelta: vWon ? prize : 0, message: vWon ? ('CHIẾN THẮNG! +' + prize + ' Vàng!') : ('Thua sát nút (' + scB + ' vs ' + scA2 + ' câu).') };
      }

      if (act === 'declineDuel') {
        var evD = events.find(function (e) { return e.type === 'DUEL_1V1' && e.expMs > nowMs && e.id === params.eventId && e.target === sid && e.state === 'ACTIVE' && e.payload.stage === 'WAIT_VICTIM'; });
        if (!evD) return { status: 'error', message: 'Chiến Thư không còn hiệu lực!' };
        var rf = Math.max(0, Number(evD.payload.costA) || 0);
        if (evD.payload.paidItem === 'SP_HOA1' && stuMap[evD.sender]) { var restoreItem = StudyS16.modifyInvInLock(gSS, evD.sender, 'SP_HOA1', 1); if (!restoreItem.ok) throw new Error('Không hoàn được vật phẩm.'); rf = 0; }
        if (stuMap[evD.sender] && rf > 0) Ledger.commitInternal_(gSS, { txId: 'DUELRF_' + evD.id, studentId: evD.sender, category: 'PVP_IN', description: 'Hoàn cọc Chiến Thư (đối thủ từ chối)', deltaGold: rf });
        PvPS16.updateEvent(gSS, evD.rowNum, 'DECLINED', null, evD.payload);
        return { status: 'ok', message: 'Đã từ chối Chiến Thư (không mất Vàng).' };
      }

      // 2. MUA LI XI KIEN THUC & SOS
      if (act === 'launchRain') {
        if (!Number(rules.RAIN_ON) || me.gold < rules.RAIN_COST) return { status: 'error', message: 'Không đủ Vàng hoặc Mưa Lì Xì đang đóng!' };
        var nP = Math.max(3, parseInt(rules.RAIN_PACKS, 10) || 8), pool = parseInt(rules.RAIN_POOL, 10) || 1600, packs = [], rem = pool;
        for (var p = 0; p < nP; p++) {
          var v = (p === nP - 1) ? rem : Math.max(100, Math.min(300, Math.round((rem / (nP - p)) * (0.7 + Math.random() * 0.6) / 10) * 10));
          if (v > rem - (nP - p - 1) * 50) v = Math.max(50, Math.floor(rem / (nP - p)));
          packs.push(v); rem -= v;
        }
        var qList = pickVocabWords_(gSS, nP);
        var rRn = Ledger.commitInternal_(gSS, { txId: 'RAINL_' + sid + '_' + Date.now(), studentId: sid, category: 'SHOP', description: 'Tung Mưa Lì Xì Kiến Thức', deltaGold: -rules.RAIN_COST });
        PvPS16.appendEvent(gSS, 'RAIN_LIXI', sid, 'ALL', 'CONG_KHAI', 'ACTIVE', nowMs + 24 * 3600000, { packs: packs, questions: qList, claimedBy: [] });
        PvPS16.appendEvent(gSS, 'SP_HOA3', sid, 'ALL', 'CONG_KHAI', 'ACTIVE', nowMs + 12 * 3600000, { msg: 'Mưa Lì Xì Kiến Thức (' + nP + ' bao) từ ' + me.name + '! Vào Chợ Đen trả lời 1 từ nhận ngay!' });
        return { status: 'ok', balance: rRn.balance, goldDelta: rRn.delta, message: 'Đã tung ' + nP + ' phong bao Lì Xì Kiến Thức!' };
      }

      if (act === 'getRainQuestion') {
        var evR = events.find(function (e) { return e.id === params.eventId && e.type === 'RAIN_LIXI' && e.state === 'ACTIVE' && e.expMs > nowMs; });
        if (!evR) return { status: 'error', message: 'Mưa Lì Xì đã kết thúc!' };
        var cl = evR.payload.claimedBy || [];
        if (cl.indexOf(sid) > -1 || evR.sender === sid || cl.length >= (evR.payload.packs || []).length) return { status: 'error', message: 'Bạn đã tham gia hoặc hết phong bao!' };
        var q = (evR.payload.questions || [])[cl.length] || (evR.payload.questions || [])[0];
        return { status: 'ok', eventId: evR.id, vn: q ? q.vn : 'Nghệ nhân', meaning: q ? q.meaning : '' };
      }

      if (act === 'claimRain') {
        var evRc = events.find(function (e) { return e.id === params.eventId && e.type === 'RAIN_LIXI' && e.state === 'ACTIVE' && e.expMs > nowMs; });
        if (!evRc) return { status: 'error', message: 'Mưa Lì Xì đã hết!' };
        var cBy = evRc.payload.claimedBy || [], idxP = cBy.length;
        if (cBy.indexOf(sid) > -1 || evRc.sender === sid || idxP >= (evRc.payload.packs || []).length) return { status: 'error', message: 'Không thể nhặt phong bao này!' };
        var qC = (evRc.payload.questions || [])[idxP] || (evRc.payload.questions || [])[0];
        cBy.push(sid); evRc.payload.claimedBy = cBy;
        if (qC && !StudyS16.matchSmartAnswer(params.answer, qC.en)) {
          PvPS16.updateEvent(gSS, evRc.rowNum, null, null, evRc.payload);
          return { status: 'ok', won: false, balance: me.gold, goldDelta: 0, message: 'Tiếc quá! Đáp án đúng: [' + qC.en + '].' };
        }
        var amt = evRc.payload.packs[idxP] || 150;
        var rCl = Ledger.commitInternal_(gSS, { txId: 'RAINC_' + evRc.id + '_' + sid, studentId: sid, category: 'PVP_IN', description: 'Nhặt Lì Xì Kiến Thức thành công', deltaGold: amt });
        PvPS16.updateEvent(gSS, evRc.rowNum, cBy.length >= evRc.payload.packs.length ? 'DONE' : 'ACTIVE', null, evRc.payload);
        return { status: 'ok', won: true, balance: rCl.balance, goldDelta: rCl.delta, message: 'Chuẩn xác! Mở bao nhận +' + amt + ' Vàng!' };
      }

      if (act === 'postSos') {
        if (!Number(rules.SOS_ON)) return { status: 'error', message: 'Bảng SOS đang đóng!' };
        if (me.bbCount < (rules.SOS_MIN_BB || 5) && me.gold >= 0) return { status: 'error', message: 'Chỉ phát SOS khi Hình Bộ >= ' + (rules.SOS_MIN_BB || 5) + ' từ hoặc ví âm!' };
        var cutCd = nowMs - (rules.SOS_COOLDOWN_DAYS || 7) * 86400000;
        if (events.some(function (e) { return e.type === 'SOS_CALL' && e.sender === sid && e.timeMs >= cutCd; })) return { status: 'error', message: 'Mỗi ' + (rules.SOS_COOLDOWN_DAYS || 7) + ' ngày chỉ gọi SOS 1 lần!' };
        PvPS16.appendEvent(gSS, 'SOS_CALL', sid, 'ALL', 'CONG_KHAI', 'ACTIVE', nowMs + 72 * 3600000, {});
        return { status: 'ok', message: 'Đã phát tín hiệu SOS (ẩn số dư ví) lên Võ Lâm Đại Hội!' };
      }

      // 3. THIEN CO BANG 00-99 (He thong 3 Ruong · 1 Chia Khoa nam tron trong 05B_Chest_Combo_Engine.gs)
      if (act === 'buyLotto') {
        if (!Number(rules.LOTTO_ON)) return { status: 'error', message: 'Thiên Cơ Bảng đang đóng!' };
        var num = String(params.number || '').trim();
        if (!/^\d{2}$/.test(num)) return { status: 'error', message: 'Chọn đúng 2 chữ số 00-99!' };
        if (events.filter(function (e) { return e.type === 'LOTTO_TICKET' && e.sender === sid && e.state === 'ACTIVE'; }).length >= (rules.LOTTO_MAX_WEEK || 2)) return { status: 'error', message: 'Đã đăng ký đủ tối đa ' + (rules.LOTTO_MAX_WEEK || 3) + ' Phiếu Thiên Cơ tuần này!' };
        if (me.gold < rules.LOTTO_COST) return { status: 'error', message: 'Không đủ ' + rules.LOTTO_COST + ' Vàng!' };
        var rLt = Ledger.commitInternal_(gSS, { txId: 'LOT_' + sid + '_' + Date.now(), studentId: sid, category: 'SHOP', description: 'Ghi Phiếu Thiên Cơ số [' + num + ']', deltaGold: -rules.LOTTO_COST });
        PvPS16.appendEvent(gSS, 'LOTTO_TICKET', sid, 'POOL', 'CONG_KHAI', 'ACTIVE', nowMs + 8 * 86400000, { num: num, cost: rules.LOTTO_COST });
        if (typeof BossTetPvpS16 !== 'undefined') BossTetPvpS16.addTreasury(gSS, Math.round(rules.LOTTO_COST * (rules.LOTTO_POOL_PCT || 60) / 100), me.name, 'Phiếu Thiên Cơ [' + num + ']');
        return { status: 'ok', balance: rLt.balance, goldDelta: rLt.delta, message: 'Đã chốt Phiếu Thiên Cơ [' + num + ']!' };
      }

      // 4. CUU SINH AN XA HOAN LUONG (1 LAN / 30 NGAY)
      if (act === 'startAmnesty') {
        if (!Number(rules.AMNESTY_ON) || me.gold > (rules.AMNESTY_TRIGGER_GOLD || -500)) return { status: 'error', message: 'Chưa đủ điều kiện nhận Ân Xá!' };
        if (events.some(function (e) { return e.type === 'AMNESTY_QUEST' && e.sender === sid && (e.state === 'ACTIVE' || e.state === 'CLAIMED') && e.expMs > nowMs; })) return { status: 'error', message: 'Đang làm nhiệm vụ hoặc chưa hết chu kỳ 30 ngày!' };
        var need = Math.min(me.bbCount, Math.max(me.bbCount > 0 ? 1 : 0, Math.max(5, Math.ceil(me.bbCount * 0.5))));
        PvPS16.appendEvent(gSS, 'AMNESTY_QUEST', sid, sid, 'CONG_KHAI', 'ACTIVE', nowMs + 72 * 3600000, { fcDone: false, fixedNeed: need, fixedNow: 0 });
        return { status: 'ok', fixedNeed: need, message: 'Đã nhận Nhiệm vụ Ân Xá (72h): 1 Flashcard + diệt ' + need + ' từ Hình Bộ!' };
      }
      if (act === 'claimAmnesty') {
        var evA = events.find(function (e) { return e.type === 'AMNESTY_QUEST' && e.sender === sid && e.state === 'ACTIVE' && e.expMs > nowMs; });
        if (!evA) return { status: 'error', message: 'Chưa có nhiệm vụ Ân Xá đang chạy!' };
        if (!evA.payload.fcDone || (evA.payload.fixedNow || 0) < (evA.payload.fixedNeed || 0)) return { status: 'error', message: 'Chưa hoàn thành đủ Flashcard & Hình Bộ!' };
        var wipe = (me.gold < 0 ? Math.abs(me.gold) : 0) + (rules.AMNESTY_BONUS_GOLD || 500);
        var rAm = Ledger.commitInternal_(gSS, { txId: 'AMN_' + evA.id, studentId: sid, category: 'AMNESTY', description: 'Ân Xá Hoàn Lương (Xóa nợ & tặng vốn)', deltaGold: wipe });
        PvPS16.updateEvent(gSS, evA.rowNum, 'CLAIMED', null, evA.payload);
        gSS.getSheetByName('Events').getRange(evA.rowNum, COL_MAP.EVENTS.EXPIRES + 1).setValue(new Date(nowMs + (rules.AMNESTY_COOLDOWN_DAYS || 30) * 86400000));
        return { status: 'ok', balance: rAm.balance, goldDelta: rAm.delta, message: 'Hoàn lương thành công! Xóa sạch nợ và cộng +' + wipe + ' Vàng!' };
      }
      return { status: 'error', message: 'Không hỗ trợ communityAction: ' + act };
    }, 12000);
  }

  function drawWeeklyLottery(grade) {
    return CoreHub.withGradeLock(grade, function () {
      var gSS = CoreHub.getGradeSS(grade), rules = SchemaManager.readGlobalRules(false), stuMap = PvPS16.getStudentMap(gSS), events = PvPS16.readEvents(gSS);
      var tickets = events.filter(function (e) { return e.type === 'LOTTO_TICKET' && e.state === 'ACTIVE'; });
      if (!tickets.length) return { status: 'error', message: 'Tuần này chưa có vé nào!' };
      var pool = 0;
      tickets.forEach(function (t) { pool += Math.round((t.payload.cost || rules.LOTTO_COST) * (rules.LOTTO_POOL_PCT || 70) / 100); });
      events.filter(function (e) { return e.type === 'LOTTO_ROLLOVER' && e.state === 'ACTIVE'; }).forEach(function (r) { pool += (parseFloat(r.payload.amount) || 0); PvPS16.updateEvent(gSS, r.rowNum, 'USED', null, r.payload); });
      var winNum = String(Math.floor(Math.random() * 100)).padStart(2, '0'), tail = winNum.charAt(1), exactW = [], tailW = [];
      tickets.forEach(function (t) {
        if (t.payload.num === winNum) exactW.push(t); else if (String(t.payload.num || '').charAt(1) === tail) tailW.push(t);
        PvPS16.updateEvent(gSS, t.rowNum, 'DRAWN', null, Object.assign(t.payload, { winNum: winNum }));
      });
      var mainP = Math.round(pool * 0.7), subP = pool - mainP, summary = [];
      if (exactW.length) {
        var e1 = Math.floor(mainP / exactW.length);
        exactW.forEach(function (t) { if (stuMap[t.sender]) { Ledger.commitInternal_(gSS, { txId: 'LOTM_' + t.id, studentId: t.sender, category: 'LOTTERY', description: 'Trạng Nguyên Thiên Cơ [' + winNum + ']', deltaGold: e1 }); summary.push(stuMap[t.sender].name + ' (+' + e1 + 'V)'); } });
      } else if (mainP > 0) {
        PvPS16.appendEvent(gSS, 'LOTTO_ROLLOVER', 'SYS', 'POOL', 'CONG_KHAI', 'ACTIVE', Date.now() + 14 * 86400000, { amount: mainP });
        summary.push('Cộng dồn ' + mainP + 'V sang tuần sau');
      }
      if (tailW.length && subP > 0) {
        var e2 = Math.floor(subP / tailW.length);
        tailW.forEach(function (t) { if (stuMap[t.sender]) { Ledger.commitInternal_(gSS, { txId: 'LOTS_' + t.id, studentId: t.sender, category: 'LOTTERY', description: 'Khuyến khích Thiên Cơ (đuôi ' + tail + ')', deltaGold: e2 }); } });
      }
      PvPS16.appendEvent(gSS, 'LOTTO_DRAW', 'SYS', 'ALL', 'CONG_KHAI', 'DONE', Date.now() + 14 * 86400000, { winNum: winNum, pool: pool, summary: summary.join('; ') });
      return { status: 'ok', winNum: winNum, pool: pool, message: 'Số trúng: [' + winNum + '] | Quỹ: ' + pool + 'V | ' + summary.join('; ') };
    }, 12000);
  }

  return { handleAction: handleAction, drawWeeklyLottery: drawWeeklyLottery };
})();

// =========================================================================
// SMOKE TEST PHASE 2 (10 HANG MUC THUC TE TREN SANDBOX + TU DON SACH 100%)
// =========================================================================
function runPhase2SmokeTest() {
  var checks = [], t0All = Date.now(), sA = 'P2_A', sB = 'P2_B';
  function chk(name, fn) {
    var t0 = Date.now();
    try { checks.push({ name: name, ok: true, ms: Date.now() - t0, detail: String(fn()) }); }
    catch (e) { checks.push({ name: name, ok: false, ms: Date.now() - t0, detail: 'LỖI: ' + e.message }); }
  }
  var sbSS = CoreHub.getGradeSS('SANDBOX'), stuSh = sbSS.getSheetByName('Students'), logSh = sbSS.getSheetByName('Logs'), ledSh = sbSS.getSheetByName('Ledger'), evSh = sbSS.getSheetByName('Events');
  var bbB = JSON.stringify({ errors: ['Nghệ nhân*::artisan::Thợ thủ công::vocab', 'nhớ, ghi nhớ::remember::Ghi nhớ::vocab', 'màu sắc::colour/color::Màu sắc::vocab'], fixed: [] });
  stuSh.appendRow([sA, 'Phú Hào P2', '1234', '9T', '', 1, 'SIM', 0, '', '', '', '{}', '{}', '{"errors":[],"fixed":[]}', '{"vocab":[],"prep":[],"wordform":[]}', '']);
  stuSh.appendRow([sB, 'Sĩ Tử P2', '1234', '9T', '', 1, 'SIM', 0, '', '', '', '{}', '{}', bbB, '{"vocab":[],"prep":[],"wordform":[]}', '']);
  Ledger.commit('SANDBOX', { txId: 'OPEN_' + sA + '_' + t0All, studentId: sA, category: 'OPENING', description: 'Vốn P2 A', deltaGold: 10000 });
  Ledger.commit('SANDBOX', { txId: 'OPEN_' + sB + '_' + t0All, studentId: sB, category: 'OPENING', description: 'Vốn P2 B', deltaGold: 5000 });

  try {
    chk('1. Smart Answer Matcher (đồng nghĩa / & Anh-Mỹ)', function () {
      if (!StudyS16.matchSmartAnswer('color', 'colour') || !StudyS16.matchSmartAnswer('get along with', 'get on with / get along with')) throw new Error('Smart Matcher sai');
      return 'Nhận diện chuẩn Anh-Mỹ (color=colour) & đáp án đồng nghĩa (/).';
    });
    chk('2. 133 Luật Động 7 Ngăn & EV Rương Kỳ Ngộ <= 85%', function () {
      var p = RulesS16.getAdminPayload();
      if (p.groups.length < 7 || p.count < 120 || !p.ev.safe) throw new Error('Sai số luật hoặc EV (' + p.groups.length + '/' + p.count + ')');
      return p.groups.length + ' ngăn (' + p.count + ' thông số) | EV=' + p.ev.evPct + '% (đốt ' + p.ev.houseEdgePct + '%).';
    });
    chk('3. Phục Thù Nguyên Tử Nghiêm Khắc (đúng +150V, sai phạt -300V, 0 Zombie, khóa ngày)', function () {
      var r = StudyS16.handleAction('SANDBOX', { action: 'submitRevenge', studentId: sB, txId: 'P2REV_' + t0All, fixedKeys: ['nhớ, ghi nhớ'], wrongKeys: ['Nghệ nhân*'], durationSec: 20 });
      if (r.status !== 'ok' || r.healNoLoss || r.goldDelta !== -150 || r.blackbook.errors.length !== 2) throw new Error('Sai Phục Thù: ' + JSON.stringify(r));
      var r2 = StudyS16.handleAction('SANDBOX', { action: 'submitRevenge', studentId: sB, txId: 'P2REV2_' + t0All, fixedKeys: ['màu sắc'], wrongKeys: [] });
      if (r2.status === 'ok') throw new Error('Chưa khóa lượt Phục Thù lần 2!');
      return 'Sửa đúng (+150V), gõ sai phạt chuẩn (-300V => ròng -150V), còn 2 từ, chặn chuẩn lượt 2.';
    });
    chk('4. Kim Châm Trích Lộc Ẩn Danh (Chống F12) + Thủy Kính Lật Mặt', function () {
      var r1 = PvPS16.handleAction('SANDBOX', { action: 'castSpell', studentId: sA, spellId: 'SP_KIM1', targetId: sB });
      if (r1.status !== 'ok' || !r1.drained) throw new Error('Trích lộc lỗi: ' + JSON.stringify(r1));
      var stB = PvPS16.getStudentState('SANDBOX', sB);
      var m0 = stB.mysteryInbox[0];
      if (!m0 || m0.senderId !== '' || m0.senderName !== 'Kẻ Giấu Mặt') throw new Error('LỘ SENDERID TRƯỚC KHI SOI!');
      var rSoi = PvPS16.handleAction('SANDBOX', { action: 'castSpell', studentId: sB, spellId: 'SP_THUY1' });
      if (rSoi.status !== 'ok' || !rSoi.revealed.length || rSoi.revealed[0].senderId !== sA) throw new Error('Thủy Kính lỗi');
      return 'Trước soi: senderId="" (Kẻ Giấu Mặt) | Sau Thủy Kính: lộ đích danh ' + sA + '.';
    });
    chk('5. Luật Khóa Cặp 72h & Khiên Tự Động 24h', function () {
      var rBlk = PvPS16.handleAction('SANDBOX', { action: 'castSpell', studentId: sA, spellId: 'SP_THO2', targetId: sB });
      if (rBlk.status === 'ok') throw new Error('Chưa chặn đánh bồi 24h/72h!');
      return 'Chặn chuẩn 100% đòn đánh bồi: ' + rBlk.message;
    });
    chk('6. Mua & Kích hoạt Vật phẩm (Balo Server + Mộc Linh Khai Ngục)', function () {
      var b1 = PvPS16.handleAction('SANDBOX', { action: 'buySpell', studentId: sB, spellId: 'SP_MOC3' });
      var u1 = PvPS16.handleAction('SANDBOX', { action: 'useSpellFromBalo', studentId: sB, spellId: 'SP_MOC3' });
      if (b1.status !== 'ok' || u1.status !== 'ok' || !u1.inventory._unlockRevenge) throw new Error('Mộc Linh Khai Ngục lỗi');
      return 'Mua & mở khóa Phục Thù lần 2 qua Balo Server thành công.';
    });
    chk('7. Mưa Lì Xì Kiến Thức (A tung -> B trả lời đúng nhận Vàng)', function () {
      var lR = CommunityS16.handleAction('SANDBOX', { action: 'launchRain', studentId: sA });
      var stB = PvPS16.getStudentState('SANDBOX', sB);
      if (lR.status !== 'ok' || !stB.activeRains.length) throw new Error('Tung Mưa Lì Xì lỗi');
      var cR = CommunityS16.handleAction('SANDBOX', { action: 'claimRain', studentId: sB, eventId: stB.activeRains[0].eventId, answer: 'artisan' });
      if (cR.status !== 'ok' || !cR.won || cR.goldDelta <= 0) throw new Error('Nhặt Lì Xì lỗi: ' + JSON.stringify(cR));
      return 'B trả lời đúng "artisan" mở phong bao +' + cR.goldDelta + 'V.';
    });
    chk('8. 3 Rương · 1 Chìa Khóa (05B) & Thiên Cơ Bảng 00-99', function () {
      StudyS16.handleAction('SANDBOX', { action: 'submitFlashcard', studentId: sA, txId: 'P2FC_' + t0All, subject: 'vocab', unitPart: 'Unit 7 - P1', totalCount: 3, flippedCount: 3, durationSec: 15 });
      var sp = ChestS16.handleAction('SANDBOX', { action: 'openDailyChest', studentId: sA });
      var lt = CommunityS16.handleAction('SANDBOX', { action: 'buyLotto', studentId: sA, number: '68' });
      if (sp.status !== 'ok' || lt.status !== 'ok') throw new Error('Rương hoặc Thiên Cơ lỗi: ' + JSON.stringify([sp.message, lt.message]));
      return sp.message + ' | Chốt Phiếu Thiên Cơ [68] OK.';
    });
    chk('9. Hòm Thư 2 Chiều trong Tab Events', function () {
      var m = CommunityS16.handleAction('SANDBOX', { action: 'sendMail', studentId: sA, message: 'Test gửi thư S16' });
      if (m.status !== 'ok') throw new Error('Gửi thư lỗi');
      return 'Lưu Mật Thư gọn trong tab Events (0 cần tab riêng).';
    });
    chk('10. Kiểm Toán Song Long P2_A & P2_B (Lệch 0 Vàng)', function () {
      var a1 = Ledger.auditStudentLedger('SANDBOX', sA), a2 = Ledger.auditStudentLedger('SANDBOX', sB);
      if (!a1.matched || !a2.matched) throw new Error('Lệch sổ: ' + JSON.stringify([a1, a2]));
      return sA + ': ' + a1.walletGold + 'V (khớp ' + a1.txCount + ' GD) | ' + sB + ': ' + a2.walletGold + 'V (khớp ' + a2.txCount + ' GD).';
    });
  } finally {
    [[stuSh, 0], [logSh, COL_MAP.LOGS.SID], [ledSh, COL_MAP.LEDGER.SID]].forEach(function (pair) {
      var sh = pair[0], col = pair[1], v = sh.getDataRange().getValues();
      for (var i = v.length - 1; i > 0; i--) { var id = String(v[i][col] || '').trim().toUpperCase(); if (id === sA || id === sB) sh.deleteRow(i + 1); }
    });
    var evV = evSh.getDataRange().getValues(), E = COL_MAP.EVENTS;
    for (var j = evV.length - 1; j > 0; j--) {
      var sd = String(evV[j][E.SENDER] || '').toUpperCase(), tg = String(evV[j][E.TARGET] || '').toUpperCase();
      if (sd === sA || sd === sB || tg === sA || tg === sB) evSh.deleteRow(j + 1);
    }
  }
  var passed = checks.filter(function (c) { return c.ok; }).length;
  return { status: 'ok', buildId: 'BLD-20261214-S16-V8.3', total: checks.length, passed: passed, failed: checks.length - passed, durationMs: Date.now() - t0All, checks: checks };
}

function runPhase2SmokeTestUI() {
  var r = runPhase2SmokeTest();
  var lines = ['KẾT QUẢ SMOKE TEST S16 PHASE 2: ' + r.passed + '/' + r.total + ' ĐẠT (' + r.durationMs + 'ms)', '----------------------------------------'];
  r.checks.forEach(function (c) { lines.push('[' + (c.ok ? 'ĐẠT' : 'LỖI') + '] ' + c.name + ' => ' + c.detail); });
  var text = lines.join('\n');
  Logger.log(text);
  try { SpreadsheetApp.getUi().alert(text); } catch (e) {}
}
