// =========================================================================
// FILE: 04B_PvP_Engine.gs
// DU AN: TRA BAI CHUA LANH S16 (1 Nao Bo Trung Tam - 4 Kho Du Lieu + Sandbox)
// BUILD ID: BLD-20261214-S16-V8.3 | PHASE 2 / 5
// MO TA: Dong co 15 Bua Ngu Hanh (Kim-Moc-Thuy-Hoa-Tho), An danh chong soi F12
//        ("Ke Giau Mat"), Thuy Kinh Chieu Yeu lat mat thu pham, So Muc Tieu,
//        7 chot chan chong truc loi + Khoa Tuan Thi (EXAM_LOCK) + Hook nop bai.
// =========================================================================

var PvPS16 = (function () {
  var PRANK_PETS = [
    { icon: '🥔', title: 'Củ Khoai Tây Mếu Máu' },
    { icon: '🦆', title: 'Vịt Nhựa Quên Bài' },
    { icon: '🐼', title: 'Gấu Trúc Ngái Ngủ' },
    { icon: '🤡', title: 'Chú Hề Rơi Điểm' },
    { icon: '🐌', title: 'Ốc Sên Chạy Deadline' }
  ];
  var BAD_WORDS = ['dm', 'dcm', 'vcl', 'vl', 'cc', 'ngu', 'chet', 'fuck', 'shit', 'bitch', 'địt', 'đụ', 'lồn', 'cặc', 'chó'];

  function readEvents(gSS) {
    var sh = gSS.getSheetByName('Events'), E = COL_MAP.EVENTS, out = [];
    if (!sh || sh.getLastRow() < 2) return out;
    var vals = sh.getDataRange().getValues();
    for (var i = 1; i < vals.length; i++) {
      var r = vals[i]; if (!r[E.ID] || /^AUDIT_/.test(String(r[E.TYPE] || ''))) continue;
      out.push({
        rowNum: i + 1, id: String(r[E.ID]), timeMs: CoreHub.parseDateMs(r[E.TIME]),
        timeStr: CoreHub.formatDateVN(r[E.TIME], true), type: String(r[E.TYPE] || ''),
        sender: String(r[E.SENDER] || '').trim().toUpperCase(), target: String(r[E.TARGET] || '').trim().toUpperCase(),
        anon: String(r[E.ANON] || 'CONG_KHAI'), state: String(r[E.STATE] || 'ACTIVE'),
        expMs: CoreHub.parseDateMs(r[E.EXPIRES]), payload: CoreHub.safeJsonParse(CoreHub.safeReadVault(r[E.PAYLOAD]), {})
      });
    }
    return out;
  }

  function appendEvent(gSS, type, sender, target, anon, state, expMs, payloadObj) {
    var sh = gSS.getSheetByName('Events');
    var evId = 'EV_' + Date.now().toString(36).toUpperCase() + '_' + Math.random().toString(36).substring(2, 6).toUpperCase();
    var expVal = expMs ? new Date(expMs) : '';
    var rIdx = sh.getLastRow() + 1;
    sh.getRange(rIdx, 1, 1, 9).setValues([[evId, CoreHub.nowVN(), type, String(sender || '').toUpperCase(), String(target || '').toUpperCase(), anon || 'CONG_KHAI', state || 'ACTIVE', expVal, '{}']]);
    CoreHub.safeWriteVault(sh, rIdx, COL_MAP.EVENTS.PAYLOAD + 1, JSON.stringify(payloadObj || {}), 'EVENT_' + evId);
    sh.getRange(rIdx, 2).setNumberFormat('dd/MM/yyyy HH:mm:ss');
    if (expVal) sh.getRange(rIdx, 8).setNumberFormat('dd/MM/yyyy HH:mm:ss');
    if (typeof BossWorldChestS16 !== 'undefined' && BossWorldChestS16.appendHumanEventLog) BossWorldChestS16.appendHumanEventLog(gSS, type, sender, target, anon, state, expVal, payloadObj);
    return evId;
  }

  function updateEvent(gSS, rowNum, newState, newAnon, newPayloadObj) {
    var sh = gSS.getSheetByName('Events'), E = COL_MAP.EVENTS;
    if (newState !== null && newState !== undefined) sh.getRange(rowNum, E.STATE + 1).setValue(newState);
    if (newAnon !== null && newAnon !== undefined) sh.getRange(rowNum, E.ANON + 1).setValue(newAnon);
    if (newPayloadObj !== null && newPayloadObj !== undefined) CoreHub.safeWriteVault(sh, rowNum, E.PAYLOAD + 1, JSON.stringify(newPayloadObj), 'EVENT_UPDATE');
  }

  function getStudentMap(gSS) {
    var sh = gSS.getSheetByName('Students'), S = COL_MAP.STUDENTS, map = {};
    if (!sh || sh.getLastRow() < 2) return map;
    var vals = sh.getDataRange().getValues();
    for (var i = 1; i < vals.length; i++) {
      var r = vals[i], sid = String(r[S.ID] || '').trim().toUpperCase(), st = String(r[S.STATUS] || 'ACTIVE').trim().toUpperCase();
      if (!sid || sid === 'T11' || st === 'PAUSED') continue;
      var bb = CoreHub.safeNormalizeBlackbook(r[S.BB_JSON]), invM = CoreHub.safeJsonParse(CoreHub.safeReadVault(r[S.INV_JSON]), {});
      var nkM = (invM._nickname && (parseInt(invM._nickExp, 10) || 0) > Date.now()) ? (' [' + invM._nickname + ']') : '';
      map[sid] = {
        row: i + 1, id: sid, name: String(r[S.NAME] || sid) + nkM, status: st,
        gold: Math.round(parseFloat(r[S.GOLD]) || 0), bbCount: bb.errors.length,
        inv: CoreHub.safeJsonParse(CoreHub.safeReadVault(r[S.INV_JSON]), {})
      };
    }
    return map;
  }

  function isExamLocked(grade) {
    var fl = CoreHub.getFleetMap(false)[CoreHub.normalizeGrade(grade)];
    return !!(fl && fl.status === 'EXAM_LOCK');
  }

  function hasOverdueDeadline(gSS, sid, rules) {
    if (!Number(rules.LOCK_MARKET_ON_OVERDUE) || sid === 'T11') return false;
    var dls = SchemaManager.readDeadlines(gSS), nowMs = Date.now(), overdue = [];
    for (var i = 0; i < dls.length; i++) {
      var dlMs = CoreHub.parseDateMs(dls[i].deadlineIso);
      if (dlMs > 0 && dlMs < nowMs) overdue.push({ subj: dls[i].type, unitPart: 'Unit ' + dls[i].unit + (dls[i].part !== '0' ? (' - P' + dls[i].part) : '') });
    }
    if (!overdue.length) return false;
    var logSh = gSS.getSheetByName('Logs'), lr = logSh ? logSh.getLastRow() : 0, doneSet = {};
    if (logSh && lr > 1) {
      var c37 = logSh.getRange(2, 3, lr - 1, 5).getValues(), c15 = logSh.getRange(2, 15, lr - 1, 1).getValues(), c17 = logSh.getRange(2, 17, lr - 1, 1).getValues();
      for (var k = 0; k < c37.length; k++) {
        if (String(c37[k][0] || '').trim().toUpperCase() !== sid) continue;
        var act = String(c37[k][2] || ''), sec = CoreHub.secCode(c15[k][0]), ax = (c17[k][0] === true || String(c17[k][0]).toUpperCase() === 'TRUE');
        if ((act === 'TEST_L1' || act === 'TEST_FARM') && (ax || (sec !== 'SURRENDER' && sec !== 'ABORT' && sec !== 'KICKED_2DEV'))) {
          doneSet[String(c37[k][3] || '') + '|' + String(c37[k][4] || '').trim()] = true;
        }
      }
    }
    for (var j = 0; j < overdue.length; j++) if (!doneSet[overdue[j].subj + '|' + overdue[j].unitPart]) return true;
    return false;
  }

  function getLatestHonestL1Score_(gSS, sid) {
    var logSh = gSS.getSheetByName('Logs'), L = COL_MAP.LOGS;
    if (!logSh || logSh.getLastRow() < 2) return 0;
    var vals = logSh.getDataRange().getValues();
    for (var i = vals.length - 1; i > 0; i--) {
      var r = vals[i];
      if (String(r[L.SID] || '').trim().toUpperCase() !== sid || String(r[L.ACT_TYPE] || '') !== 'TEST_L1') continue;
      var ax = (r[L.AN_XA] === true || String(r[L.AN_XA]).toUpperCase() === 'TRUE');
      if (ax || CoreHub.secCode(r[L.SEC_STATUS]) === 'OK') return parseFloat(r[L.SCORE]) || 0;
    }
    return 0;
  }

  function hasPairLock(events, sidA, sidB, hours, nowMs) {
    var cut = nowMs - (hours || 72) * 3600000, pvpTypes = { SP_KIM1: 1, SP_THO2: 1, SP_MOC1: 1, DUEL_1V1: 1 };
    return events.some(function (e) {
      return e.timeMs >= cut && pvpTypes[e.type] && ((e.sender === sidA && e.target === sidB) || (e.sender === sidB && e.target === sidA));
    });
  }

  function getActiveShieldUntil(events, sid, nowMs) {
    var best = 0;
    events.forEach(function (e) {
      if (e.target === sid && (e.type === 'SHIELD_AUTO' || e.type === 'SP_THO1') && e.state === 'ACTIVE' && e.expMs > nowMs && e.expMs > best) best = e.expMs;
    });
    return best;
  }

  function isCleanText_(text) {
    var clean = CoreHub.stripAccents(String(text || '').toLowerCase());
    for (var i = 0; i < BAD_WORDS.length; i++) if (new RegExp('\\b' + BAD_WORDS[i] + '\\b', 'i').test(clean)) return false;
    return true;
  }

  // 1. LAY TRANG THAI PVP AN TOAN (CHE SACH SENDERID KHI AN_DANH -> CHONG SOI F12)
  function getStudentState(grade, rawSid) {
    var sid = String(rawSid || '').trim().toUpperCase(), gSS = CoreHub.getGradeSS(grade);
    var rules = SchemaManager.readGlobalRules(false), events = readEvents(gSS), stuMap = getStudentMap(gSS);
    var nowMs = Date.now(), todayVN = CoreHub.todayVN(), h72 = nowMs - (rules.SP_THUY1_HOURS || 72) * 3600000;
    var me = stuMap[sid] || { id: sid, name: sid, gold: 0, bbCount: 0, inv: {} };

    var activeBuffs = { shieldUntil: 0, taxFreezeUntil: 0, prankPet: null, rescueBuff: null, songTu: null };
    var mysteryInbox = [], pendingDuels = [], activeRains = [], sosList = [], tickerMsgs = [], myTickets = [], inbox = [], ghostWords = [], hotNews = [];
    var lottoPool = 0, chestUsedToday = 0, castsToday = 0, lastLottoDraw = null, ghostDef = false, ghostMust = false, amnesty = { active: null, eligible: false, cooldownUntil: 0 };

    events.forEach(function (e) {
      var alive = (!e.expMs || e.expMs > nowMs);
      var evDay = e.timeMs ? Utilities.formatDate(new Date(e.timeMs), S16_META.tz, 'yyyy-MM-dd') : '';
      if (e.sender === sid && evDay === todayVN) {
        if (e.type === 'SP_KIM1' || e.type === 'SP_THO2' || e.type === 'DUEL_1V1') castsToday++;
        if (e.type === 'CHEST_SPIN' && !e.payload.freeSpin) chestUsedToday++;
      }
      if (e.target === sid && e.state === 'ACTIVE' && alive) {
        if ((e.type === 'SHIELD_AUTO' || e.type === 'SP_THO1') && e.expMs > activeBuffs.shieldUntil) activeBuffs.shieldUntil = e.expMs;
        if ((e.type === 'SP_THUY3' || e.type === 'SP_MOC2') && e.expMs > activeBuffs.taxFreezeUntil) activeBuffs.taxFreezeUntil = e.expMs;
        if (e.type === 'SP_THO2') activeBuffs.prankPet = { icon: e.payload.icon, title: e.payload.title, expMs: e.expMs };
        if (e.type === 'SP_MOC2' && !e.payload.usedNoLoss) activeBuffs.rescueBuff = { eventId: e.id, fromName: e.anon === 'AN_DANH' ? '🕵️ Ân nhân giấu mặt' : ((stuMap[e.sender] && stuMap[e.sender].name) || 'Đồng môn'), expMs: e.expMs };
        if (e.type === 'GHOST_QUEST' && Array.isArray(e.payload.words)) { var gTrig = parseInt(e.payload.triggerAtLogin, 10) || 0, gCnt = parseInt(e.payload.loginCount, 10) || 0; if (!gTrig || gCnt >= gTrig) { ghostWords = ghostWords.concat(e.payload.words); if (e.payload.deferredOnce) ghostDef = true; if (e.payload.mustForceNow) ghostMust = true; } }
        if (e.type === 'DUEL_1V1' && e.payload.stage === 'WAIT_VICTIM') {
          var hideD = (e.anon === 'AN_DANH');
          pendingDuels.push({ eventId: e.id, time: e.timeStr, joinCost: e.payload.joinCost || rules.SP_HOA1_JOIN, prize: e.payload.prize || rules.SP_HOA1_PRIZE, wordCount: (e.payload.words || []).length, senderId: hideD ? '' : e.sender, senderName: hideD ? 'Kẻ Giấu Mặt' : ((stuMap[e.sender] && stuMap[e.sender].name) || e.sender) });
        }
      }
      if (e.type === 'SP_MOC1' && e.state === 'ACTIVE' && alive && (e.sender === sid || e.target === sid)) {
        var pid = (e.sender === sid) ? e.target : e.sender;
        activeBuffs.songTu = { eventId: e.id, partnerId: pid, partnerName: (stuMap[pid] && stuMap[pid].name) || pid, expMs: e.expMs, doneA: !!e.payload.doneA, doneB: !!e.payload.doneB };
      }
      if (e.target === sid && e.timeMs >= h72 && (e.type === 'SP_KIM1' || e.type === 'SP_BREAK' || e.type === 'SP_THO2' || e.type === 'DUEL_1V1')) {
        var hide = (e.anon === 'AN_DANH');
        mysteryInbox.push({ eventId: e.id, time: e.timeStr, type: e.type, revealed: !hide, senderId: hide ? '' : e.sender, senderName: hide ? 'Kẻ Giấu Mặt' : ((stuMap[e.sender] && stuMap[e.sender].name) || e.sender), summary: e.payload.victimMsg || 'Đã thi triển bùa lên bạn!' });
      }
      var hideT = (!CoreHub.isStealthTestId(sid) && CoreHub.isStealthTestId(e.sender));
      if (!hideT && e.type === 'SP_HOA3' && e.state === 'ACTIVE' && alive && e.payload.msg) tickerMsgs.push({ eventId: e.id, senderName: (stuMap[e.sender] && stuMap[e.sender].name) || e.sender, msg: e.payload.msg, expMs: e.expMs });
      if (!hideT && e.type === 'HOT_NEWS' && e.state === 'ACTIVE' && alive && e.payload.msg) hotNews.push({ time: e.timeStr, tag: e.payload.tag || 'TIN NÓNG', txt: e.payload.msg });
      if (e.type === 'RAIN_LIXI' && e.state === 'ACTIVE' && alive) {
        var cl = e.payload.claimedBy || [], rem = (e.payload.packs || []).length - cl.length;
        if (rem > 0) activeRains.push({ eventId: e.id, senderName: (stuMap[e.sender] && stuMap[e.sender].name) || e.sender, remaining: rem, total: (e.payload.packs || []).length, alreadyClaimed: cl.indexOf(sid) > -1 || e.sender === sid });
      }
      if (e.type === 'SOS_CALL' && e.state === 'ACTIVE' && alive && stuMap[e.sender]) sosList.push({ eventId: e.id, studentId: e.sender, name: stuMap[e.sender].name, bbCount: stuMap[e.sender].bbCount, time: e.timeStr });
      if (e.type === 'LOTTO_TICKET' && e.state === 'ACTIVE') {
        lottoPool += Math.round((e.payload.cost || rules.LOTTO_COST) * (rules.LOTTO_POOL_PCT || 70) / 100);
        if (e.sender === sid) myTickets.push({ number: e.payload.num, time: e.timeStr });
      }
      if (e.type === 'LOTTO_ROLLOVER' && e.state === 'ACTIVE') lottoPool += (parseFloat(e.payload.amount) || 0);
      if (e.type === 'LOTTO_DRAW') lastLottoDraw = { winNum: e.payload.winNum || '?', pool: e.payload.pool || 0, summary: e.payload.summary || '', time: e.timeStr };
      if (e.type === 'AMNESTY_QUEST' && e.sender === sid) {
        if (e.state === 'ACTIVE' && alive) amnesty.active = { eventId: e.id, expMs: e.expMs, fcDone: !!e.payload.fcDone, fixedNeed: e.payload.fixedNeed || 5, fixedNow: e.payload.fixedNow || 0 };
        if (e.state === 'CLAIMED' && e.expMs > amnesty.cooldownUntil) amnesty.cooldownUntil = e.expMs;
      }
      if (e.type === 'MAIL_INBOX' && (e.sender === sid || e.target === sid)) {
        inbox.push({ eventId: e.id, time: e.timeStr, fromTeacher: e.sender === 'T11', state: e.state, msg: e.payload.msg || '', reply: e.payload.reply || '' });
      }
    });
    amnesty.eligible = !!(Number(rules.AMNESTY_ON) && !amnesty.active && me.gold <= (rules.AMNESTY_TRIGGER_GOLD || -500) && nowMs >= amnesty.cooldownUntil);

    var targets = Object.keys(stuMap).filter(function (id) { return id !== sid && (CoreHub.isStealthTestId(sid) || !CoreHub.isStealthTestId(id)); }).map(function (id) {
      var s = stuMap[id], shUntil = getActiveShieldUntil(events, id, nowMs);
      var status = 'READY', note = s.gold >= (rules.PVP_PROTECT_MIN_GOLD || 2500) ? 'Phú Hào (Sẵn sàng)' : 'Ví Bảo Hộ';
      if (shUntil > nowMs) { status = 'SHIELDED'; note = 'Miễn Chiến (' + Math.ceil((shUntil - nowMs) / 3600000) + 'h)'; }
      else if (!(CoreHub.normalizeGrade(grade) === 'SANDBOX' && (sid === 'T1' || sid === 'T2')) && hasPairLock(events, sid, id, rules.PVP_PAIR_LOCK_HOURS, nowMs)) { status = 'PAIR_LOCKED'; note = 'Khóa cặp 72h'; }
      return { id: id, name: s.name, status: status, note: note, protectedGold: s.gold < (rules.PVP_PROTECT_MIN_GOLD || 2500), bbCount: s.bbCount, needHelp: s.bbCount >= 3 || s.gold < 0 };
    }).sort(function (a, b) { return a.name.localeCompare(b.name, 'vi'); });

    var defMe = (typeof BossTetPvpS16 !== 'undefined') ? BossTetPvpS16.getDefenseInfo(events, sid, nowMs) : { peace: null, reflect7d: null, hardUntil: 0, hitsToday: 0 };
    activeBuffs.hitsToday = defMe.hitsToday || 0; activeBuffs.maxHitsProtect = parseInt(rules.PVP_MAX_HITS_PROTECT, 10) || 2;
    if (defMe.peace) activeBuffs.peaceShield = { tier: defMe.peace.payload.tier || '', hp: parseInt(defMe.peace.payload.hp, 10) || 0, maxHp: parseInt(defMe.peace.payload.maxHp, 10) || 2, blockPct: parseInt(defMe.peace.payload.blockPct, 10) || 70, expMs: defMe.peace.expMs };
    if (defMe.hardUntil > nowMs) activeBuffs.hardProtectUntil = defMe.hardUntil;
    if (defMe.reflect7d) activeBuffs.reflect7dUntil = defMe.reflect7d.expMs;
    var personalLog = (typeof BaloShopS16 !== 'undefined' && BaloShopS16.buildPersonalLog72h) ? BaloShopS16.buildPersonalLog72h(events, stuMap, sid, nowMs, h72) : [];
    var trSt = (typeof BossTetPvpS16 !== 'undefined') ? BossTetPvpS16.getTreasuryState(gSS, rules) : { pool: 0, hp: 5, maxHp: 5, weakened: false };
    if (typeof BossWorldChestS16 !== 'undefined') trSt.worldBoss = BossWorldChestS16.getWorldBossState(gSS, rules, events, sid);
    trSt.recentWinners = events.filter(function (e) { return e.type === 'BOSS_RAID' && e.state === 'WON'; }).slice(-3).reverse().map(function (e) { return { name: (e.payload && e.payload.winnerName) || (stuMap[e.sender] && stuMap[e.sender].name) || e.sender, loot: parseInt(e.payload && e.payload.loot, 10) || 0, time: e.timeStr }; });
    var haiLocDoneToday = events.some(function (e) { return e.type === 'TET_HAILOC' && e.sender === sid && (e.state === 'DONE' || e.state === 'FAIL') && e.timeMs && Utilities.formatDate(new Date(e.timeMs), S16_META.tz, 'yyyy-MM-dd') === todayVN; });
    var unreadAl = (typeof BossTetPvpS16 !== 'undefined') ? BossTetPvpS16.getUnreadAlerts(grade, sid) : [];
    return {
      status: 'ok', myGold: me.gold, myInv: me.inv, examLocked: isExamLocked(grade), activeBuffs: activeBuffs, treasury: trSt, haiLocDoneToday: haiLocDoneToday, unreadAlerts: unreadAl,
      mysteryInbox: mysteryInbox.reverse().slice(0, 15), personalLog: personalLog, pendingDuels: pendingDuels, activeRains: activeRains,
      sosList: sosList, tickerMsgs: tickerMsgs, hotNews: hotNews.reverse().slice(0, 8), lottoPool: lottoPool, myTickets: myTickets,
      chestUsedToday: chestUsedToday, chestMaxToday: (parseInt(rules.CHEST_MAX_DAY, 10) || 3) + ((typeof EconomyS16 !== 'undefined') ? EconomyS16.getVipInfo(me.inv, rules).tier : 0), castsToday: castsToday, freeSpins: parseInt(me.inv._freeChest, 10) || 0, lastLottoDraw: lastLottoDraw,
      chestState: (typeof ChestS16 !== 'undefined') ? ChestS16.getStudentChestState(me.inv, rules, events, sid) : null, amnesty: amnesty, ghostCount: ghostWords.length, ghostDeferred: ghostDef, ghostMustTake: ghostMust, ghostWords: ghostWords.slice(0, 12), inbox: inbox.slice(-15), targets: targets,
      hasOverdue: hasOverdueDeadline(gSS, sid, rules)
    };
  }

  // 2. THI TRIEN 15 BUA NGU HANH (CHAY BEN TRONG PER-GRADE LOCK)
  function handleAction(grade, params) {
    var rules = SchemaManager.readGlobalRules(false);
    if (!Number(rules.PVP_MASTER_ON) || isExamLocked(grade)) return { status: 'error', message: 'Thái Phó đang tạm khóa Chợ Đen / Bùa Ngũ Hành!' };

    return CoreHub.withGradeLock(grade, function () {
      var gSS = CoreHub.getGradeSS(grade), stuMap = getStudentMap(gSS);
      var sid = String(params.studentId || '').trim().toUpperCase(), me = stuMap[sid];
      if (!me) return { status: 'error', message: 'Tài khoản Học sinh không hợp lệ!' };
      var act = String(params.action || ''), spell = String(params.spellId || '').toUpperCase();
      var events = readEvents(gSS), nowMs = Date.now(), targetId = String(params.targetId || '').trim().toUpperCase(), tg = stuMap[targetId];

      // Dung Moc Linh Khai Nguc tu Balo
      if (act === 'useSpellFromBalo' && spell === 'SP_MOC3') {
        var cM = StudyS16.modifyInvInLock(gSS, sid, 'SP_MOC3', -1);
        if (!cM.ok) return { status: 'error', message: 'Không có Mộc Linh Khai Ngục trong Balo!' };
        var uM = StudyS16.modifyInvInLock(gSS, sid, '_unlockRevenge', 1);
        return { status: 'ok', inventory: uM.inv, message: 'Mộc Linh Khai Ngục đã mở khóa Phòng Phục Thù thêm 1 lần hôm nay!' };
      }

      // Mua bat ky Bua Ngu Hanh nao cat thang vao Balo
      if (act === 'buySpell') return BaloShopS16.buyIntoBalo(gSS, sid, me, rules, spell);
      var fromBalo = !!params.fromBalo;

      // Bua tu kich hoat (Mien chien 48h, Hoan thue 72h, Thuy Kinh Chieu Yeu)
      if (spell === 'SP_THO1' || spell === 'SP_THUY3' || spell === 'SP_THUY1') {
        if (!Number(rules[spell + '_ON'])) return { status: 'error', message: 'Lá bùa này đang tạm đóng!' };
        var sCost = rules[spell + '_COST'];
        if (spell === 'SP_THO1' || spell === 'SP_THUY3') {
          var hrs = spell === 'SP_THO1' ? (rules.SP_THO1_HOURS || 48) : (rules.SP_THUY3_HOURS || 72), lbl = spell === 'SP_THO1' ? 'Thổ Độn Miễn Chiến' : 'Thủy Băng Hoãn Thuế';
          var rS = BaloShopS16.consumeOrCharge(gSS, sid, me, spell, sCost, spell + '_' + sid + '_' + Date.now(), 'Mua Bùa: ' + lbl, fromBalo);
          if (!rS.ok) return { status: 'error', message: rS.message };
          appendEvent(gSS, spell, sid, sid, 'CONG_KHAI', 'ACTIVE', nowMs + hrs * 3600000, {});
          return { status: 'ok', balance: rS.balance, goldDelta: rS.delta, inventory: rS.inventory, message: 'Đã kích hoạt [' + lbl + '] trong ' + hrs + ' giờ!' };
        }
        var cut72 = nowMs - (rules.SP_THUY1_HOURS || 72) * 3600000, revealed = [];
        events.forEach(function (e) { if (e.target === sid && e.anon === 'AN_DANH' && e.timeMs >= cut72) revealed.push(e); });
        if (!revealed.length) return { status: 'error', message: '72 giờ qua chưa có mật án ẩn danh nào — không tốn Bùa/Vàng!' };
        var rT = BaloShopS16.consumeOrCharge(gSS, sid, me, 'SP_THUY1', sCost, 'THUY1_' + sid + '_' + Date.now(), 'Mua Bùa: Thủy Kính Chiếu Yêu', fromBalo);
        if (!rT.ok) return { status: 'error', message: rT.message };
        var revOut = revealed.map(function (e) { updateEvent(gSS, e.rowNum, null, 'DA_LO_MAT', null); var sn = (stuMap[e.sender] && stuMap[e.sender].name) || e.sender; if (typeof BossWorldChestS16 !== 'undefined' && BossWorldChestS16.appendHumanEventLog) BossWorldChestS16.appendHumanEventLog(gSS, 'SP_THUY1_REVEAL', sid, e.sender, 'DA_LO_MAT', 'DONE', '', { revealedName: sn, origType: e.type }); return { time: e.timeStr, type: e.type, senderId: e.sender, senderName: sn }; });
        return { status: 'ok', balance: rT.balance, goldDelta: rT.delta, inventory: rT.inventory, revealed: revOut, message: 'Thủy Kính đã lật mặt ' + revOut.length + ' kẻ giấu mặt!' };
      }

      if (spell === 'SP_HOA3') {
        if (!Number(rules.SP_HOA3_ON)) return { status: 'error', message: 'Loa Phường đang tạm đóng!' };
        var msg = String(params.message || '').trim().substring(0, 80);
        if (!msg || !isCleanText_(msg)) return { status: 'error', message: 'Nội dung trống hoặc chưa chuẩn mực!' };
        var rH3 = BaloShopS16.consumeOrCharge(gSS, sid, me, 'SP_HOA3', rules.SP_HOA3_COST, 'HOA3_' + sid + '_' + Date.now(), 'Mua Bùa: Hỏa Long Chiếu Thư', fromBalo);
        if (!rH3.ok) return { status: 'error', message: rH3.message };
        appendEvent(gSS, 'SP_HOA3', sid, 'ALL', 'CONG_KHAI', 'ACTIVE', nowMs + (rules.SP_HOA3_HOURS || 48) * 3600000, { msg: msg });
        return { status: 'ok', balance: rH3.balance, goldDelta: rH3.delta, inventory: rH3.inventory, message: 'Chiếu Thư đã ghim lên thanh Loa Phường toàn lớp!' };
      }

      // Cac bua chon muc tieu (SP_MOC2, SP_MOC1, SP_KIM1, SP_THO2)
      if (!tg || targetId === sid) return { status: 'error', message: 'Hãy chọn 1 bạn hợp lệ trong lớp!' };
      if (spell === 'SP_MOC2') {
        if (!Number(rules.SP_MOC2_ON)) return { status: 'error', message: 'Bùa Cứu Viện đang tạm đóng!' };
        if (tg.bbCount < 3 && tg.gold >= 0) return { status: 'error', message: 'Bạn này chưa âm Vàng và Hình Bộ < 3 từ!' };
        var rM2 = BaloShopS16.consumeOrCharge(gSS, sid, me, 'SP_MOC2', rules.SP_MOC2_COST, 'MOC2_' + sid + '_' + Date.now(), 'Mộc Diệp Cứu Viện cho ' + tg.name, fromBalo);
        if (!rM2.ok) return { status: 'error', message: rM2.message };
        var isAnM2 = !!params.anonymous, gM2 = isAnM2 ? '🕵️ Một ân nhân giấu mặt' : me.name;
        appendEvent(gSS, 'SP_MOC2', sid, targetId, isAnM2 ? 'AN_DANH' : 'CONG_KHAI', 'ACTIVE', nowMs + 48 * 3600000, { usedNoLoss: false, refunded: false, anonymous: isAnM2 });
        appendEvent(gSS, 'HOT_NEWS', sid, 'ALL', 'CONG_KHAI', 'ACTIVE', nowMs + 48 * 3600000, { tag: '🌿 CỨU VIỆN', msg: isAnM2 ? '🕵️ Một bạn X ẩn danh vừa gửi Mộc Diệp Cứu Viện (0 mất máu + 1 Thiên Nhãn) cho 1 bạn Y bí ẩn!' : (me.name + ' vừa gửi Mộc Diệp Cứu Viện giúp ' + tg.name + '!') });
        if (typeof BossTetPvpS16 !== 'undefined') BossTetPvpS16.pushAlert_(gSS, targetId, '🌿 ĐƯỢC CỨU VIỆN!', gM2 + ' vừa gửi Mộc Diệp Cứu Viện giúp bạn Phục Thù 0 mất máu + tặng 1 Thiên Nhãn!', 'WIN');
        StudyS16.modifyInvInLock(gSS, targetId, 'SP_THUY2', 1);
        events.forEach(function (e) { if (e.type === 'SOS_CALL' && e.sender === targetId && e.state === 'ACTIVE') updateEvent(gSS, e.rowNum, 'RESCUED', null, null); });
        return { status: 'ok', balance: rM2.balance, goldDelta: rM2.delta, inventory: rM2.inventory, message: 'Đã tặng Gói Buff Cứu Viện cho ' + tg.name + '!' };
      }

      var isSbT = (CoreHub.normalizeGrade(grade) === 'SANDBOX' && (sid === 'T1' || sid === 'T2'));
      if (!isSbT && hasOverdueDeadline(gSS, sid, rules)) return { status: 'error', message: 'Bạn đang nợ bài quá hạn Deadline! Hoàn thành bài trước khi dùng Bùa PvP.' };
      if (!isSbT && hasPairLock(events, sid, targetId, rules.PVP_PAIR_LOCK_HOURS, nowMs)) return { status: 'error', message: 'Luật Khóa Cặp: Hai bạn đã tương tác trong ' + rules.PVP_PAIR_LOCK_HOURS + 'h qua!' };

      if (spell === 'SP_MOC1') {
        if (!Number(rules.SP_MOC1_ON)) return { status: 'error', message: 'Bùa Song Tu đang tắt!' };
        var rM1 = BaloShopS16.consumeOrCharge(gSS, sid, me, 'SP_MOC1', rules.SP_MOC1_COST, 'MOC1_' + sid + '_' + Date.now(), 'Mộc Liên Song Tu cùng ' + tg.name, fromBalo);
        if (!rM1.ok) return { status: 'error', message: rM1.message };
        appendEvent(gSS, 'SP_MOC1', sid, targetId, 'CONG_KHAI', 'ACTIVE', nowMs + (rules.SP_MOC1_HOURS || 48) * 3600000, { doneA: false, doneB: false });
        return { status: 'ok', balance: rM1.balance, goldDelta: rM1.delta, inventory: rM1.inventory, message: 'Đã lập Khế Ước Song Tu 48h cùng ' + tg.name + '!' };
      }

      var todayVN = CoreHub.todayVN(), cToday = 0;
      events.forEach(function (e) { if (e.sender === sid && (e.type === 'SP_KIM1' || e.type === 'SP_THO2') && Utilities.formatDate(new Date(e.timeMs), S16_META.tz, 'yyyy-MM-dd') === todayVN) cToday++; });
      if (!isSbT && cToday >= (rules.PVP_MAX_CAST_DAY || 2)) return { status: 'error', message: 'Hôm nay bạn đã đạt trần ' + (rules.PVP_MAX_CAST_DAY || 2) + ' lượt ném bùa PvP!' };
      if (getActiveShieldUntil(events, targetId, nowMs) > nowMs) return { status: 'error', message: tg.name + ' đang bật Khiên Miễn Chiến!' };

      if (spell === 'SP_KIM1' || spell === 'SP_THO2') {
        var cost = rules[spell + '_COST'];
        if (!Number(rules[spell + '_ON'])) return { status: 'error', message: 'Lá bùa này đang tạm tắt!' };
        if (spell === 'SP_KIM1' && tg.gold < (rules.PVP_PROTECT_MIN_GOLD || 10000)) return { status: 'error', message: tg.name + ' đang ở vùng Ví Bảo Hộ (< ' + (rules.PVP_PROTECT_MIN_GOLD || 10000) + 'V)!' };
        var defT = (typeof BossTetPvpS16 !== 'undefined') ? BossTetPvpS16.getDefenseInfo(events, targetId, nowMs) : { peace: null, reflect7d: null, hardUntil: 0, hitsToday: 0 };
        if (defT.hardUntil > nowMs) return { status: 'error', message: tg.name + ' đang có KIM THÂN HỘ PHÁP TUYỆT ĐỐI (đã chịu đủ đòn hôm nay)!' };
        var sName = spell === 'SP_KIM1' ? 'Kim Châm Trích Lộc' : 'Thổ Địa Biến Hình';
        var rCast = BaloShopS16.consumeOrCharge(gSS, sid, me, spell, cost, spell + '_C_' + sid + '_' + Date.now(), 'Mua Bùa: ' + sName, fromBalo);
        if (!rCast.ok) return { status: 'error', message: rCast.message };
        // Bay Kim Cang Phan Phe / Phan Chan 7 ngay
        if (defT.reflect7d || (Number(rules.SP_KIM2_ON) && StudyS16.modifyInvInLock(gSS, targetId, 'SP_KIM2', -1).ok)) {
          var refG = (defT.reflect7d && defT.reflect7d.payload && defT.reflect7d.payload.superBonus) ? parseInt(defT.reflect7d.payload.superBonus, 10) : (parseInt(rules.SP_KIM2_REFLECT, 10) || 2000);
          var rRA = Ledger.commitInternal_(gSS, { txId: 'REFA_' + sid + '_' + Date.now(), studentId: sid, category: 'PVP_OUT', description: 'Bị Kim Cang Phản Phệ của ' + tg.name + ' phản đòn', deltaGold: -refG });
          Ledger.commitInternal_(gSS, { txId: 'REFB_' + targetId + '_' + Date.now(), studentId: targetId, category: 'PVP_IN', description: 'Kim Cang Phản Phệ bắt quả tang ' + me.name, deltaGold: refG });
          var cbP = (typeof ChestS16 !== 'undefined' && defT.peace) ? ChestS16.onPvpReflectCombo(gSS, defT.peace) : '';
          appendEvent(gSS, spell, sid, targetId, 'DA_LO_MAT', 'REFLECTED', nowMs + 72 * 3600000, { victimMsg: 'Kim Cang Phản Phệ chặn [' + sName + '] của ' + me.name + ' & trích ngược +' + refG + 'V!' + cbP });
          return { status: 'ok', reflected: true, balance: rRA.balance, goldDelta: (rCast.delta || 0) - refG, inventory: rCast.inventory, message: tg.name + ' gài sẵn KIM CANG PHẢN PHỆ! Bạn bị lộ mặt và phản đòn -' + refG + 'V!' + cbP };
        }
        if (spell === 'SP_THO2') {
          var pk = PRANK_PETS[Math.floor(Math.random() * PRANK_PETS.length)];
          appendEvent(gSS, 'SP_THO2', sid, targetId, 'AN_DANH', 'ACTIVE', nowMs + (rules.SP_THO2_HOURS || 24) * 3600000, { icon: pk.icon, title: pk.title, victimMsg: 'Kẻ Giấu Mặt đã hóa phép Linh Vệ Sĩ của bạn thành [' + pk.icon + ' ' + pk.title + '] 24h!' });
          appendEvent(gSS, 'SHIELD_AUTO', 'SYS', targetId, 'CONG_KHAI', 'ACTIVE', nowMs + (rules.PVP_SHIELD_AUTO_HOURS || 24) * 3600000, {});
          return { status: 'ok', balance: rCast.balance, goldDelta: rCast.delta, inventory: rCast.inventory, message: 'Biến hình thành công! ' + tg.name + ' đã hóa thành ' + pk.icon + ' ' + pk.title + ' (ẩn danh 100%)!' };
        }
        if (getLatestHonestL1Score_(gSS, targetId) >= (rules.PVP_HOCUS_PROTECT_SCORE || 9.5)) {
          appendEvent(gSS, 'SP_KIM1', sid, targetId, 'AN_DANH', 'BLOCKED_HOCUS', nowMs + 72 * 3600000, { victimMsg: 'Kẻ Giấu Mặt định Trích Lộc nhưng bị Kim Thân Học Bá (>=9.5đ L1) đánh bật!' });
          return { status: 'ok', blocked: true, balance: rCast.balance, goldDelta: rCast.delta, inventory: rCast.inventory, message: 'THẤT BẠI! ' + tg.name + ' có Kim Thân Học Bá (>= ' + rules.PVP_HOCUS_PROTECT_SCORE + 'đ L1) chặn đòn!' };
        }
        if (defT.peace) {
          var nHp = Math.max(0, (parseInt(defT.peace.payload.hp, 10) || 1) - 1);
          var blkP = parseInt(defT.peace.payload.blockPct, 10) || 75;
          defT.peace.payload.hp = nHp;
          updateEvent(gSS, defT.peace.rowNum, nHp <= 0 ? 'BROKEN' : 'ACTIVE', null, defT.peace.payload);
          var blkRoll = (isSbT && params.demoRoll === 'BLOCK') ? 0 : ((isSbT && params.demoRoll === 'PIERCE') ? 999 : (Math.random() * 100));
          if (blkRoll < blkP) {
            appendEvent(gSS, 'SP_KIM1', sid, targetId, 'AN_DANH', 'BLOCKED', nowMs + 72 * 3600000, { drained: 0, victimMsg: 'Kẻ Giấu Mặt phóng Kim Châm nhưng bị Bùa Bình An chặn (0 mất Vàng, bào -1 Giáp, còn ' + nHp + ' lớp)!' });
            if (typeof BossTetPvpS16 !== 'undefined') BossTetPvpS16.pushAlert_(gSS, targetId, nHp <= 0 ? 'ÉC ÉC ÉC! BÙA BÌNH AN VỠ VỤN!' : 'BÙA BÌNH AN ĐỠ ĐÒN!', nHp <= 0 ? 'Kẻ Giấu Mặt vừa đánh vỡ lớp giáp cuối cùng của Bùa Bình An!' : ('Bùa Bình An vừa chặn đòn Kim Châm — 0 mất Vàng (còn ' + nHp + ' Lớp Giáp)!'), 'SOS');
            return { status: 'ok', blocked: true, balance: rCast.balance, goldDelta: rCast.delta, inventory: rCast.inventory, message: 'Bùa Bình An của ' + tg.name + ' ĐÃ CHẶN ĐÒN (0 mất Vàng, chỉ bào -1 Lớp Giáp, còn ' + nHp + ' lớp)!' };
          }
        }
        var rawD = Math.round(tg.gold * (rules.SP_KIM1_PCT || 4) / 100);
        var drain = Math.max(rules.SP_KIM1_MIN || 400, Math.min(rules.SP_KIM1_MAX || 1200, rawD));
        var netGain = Math.round(drain * (100 - (rules.PVP_TAX_BURN_PCT || 20)) / 100);
        Ledger.commitInternal_(gSS, { txId: 'K1T_' + targetId + '_' + Date.now(), studentId: targetId, category: 'PVP_OUT', description: 'Bị Kẻ Giấu Mặt thi triển Kim Châm Trích Lộc', deltaGold: -drain });
        var rGain = Ledger.commitInternal_(gSS, { txId: 'K1S_' + sid + '_' + Date.now(), studentId: sid, category: 'PVP_IN', description: 'Kim Châm Trích Lộc thành công (đã đốt ' + (drain - netGain) + 'V thuế)', deltaGold: netGain });
        appendEvent(gSS, 'SP_KIM1', sid, targetId, 'AN_DANH', 'DONE', nowMs + 72 * 3600000, { drained: drain, victimMsg: 'Kẻ Giấu Mặt đã thi triển Kim Châm Trích Lộc rút ' + drain + ' Vàng!' });
        if (typeof BossTetPvpS16 !== 'undefined') {
          BossTetPvpS16.pushAlert_(gSS, targetId, 'ÉC ÉC ÉC SOS! BỊ TRÍCH LỘC ẨN DANH!', 'Kẻ Giấu Mặt vừa dùng Kim Châm Trích Lộc rút ' + drain.toLocaleString('vi-VN') + ' Vàng! Vào Chợ Đen dùng Thủy Kính soi mặt ngay!', 'SOS');
          if (defT.hitsToday + 1 >= (parseInt(rules.PVP_MAX_HITS_PROTECT, 10) || 2)) appendEvent(gSS, 'HARD_PROTECT', 'SYS', targetId, 'CONG_KHAI', 'ACTIVE', BossTetPvpS16.calcHardProtectExp_(rules, nowMs), {});
        }
        return { status: 'ok', balance: rGain.balance, goldDelta: netGain + (rCast.delta || 0), inventory: rCast.inventory, drained: drain, gained: netGain, message: 'Trích Lộc thành công! Đối thủ mất ' + drain + 'V, bạn nhận +' + netGain + 'V (ẩn danh 100%)!' };
      }
      return { status: 'error', message: 'Lệnh Bùa Ngũ Hành không hợp lệ: ' + spell };
    }, 12000);
  }

  // 3. HOOK CAP NHAT TU DONG SONG TU, CUU VIEN & AN XA KHI NOP BAI
  function onStudyCompleted(gSS, sid, actType, score, secStatus, fixedCount) {
    if (!sid || sid === 'T11' || secStatus !== 'OK') return;
    var rules = SchemaManager.readGlobalRules(false), events = readEvents(gSS), stuMap = getStudentMap(gSS), nowMs = Date.now();
    var isGoodL1 = (actType === 'TEST_L1' && score >= 8.5), isFc = (actType === 'FLASHCARD'), isRev = (actType === 'REVENGE');
    events.forEach(function (e) {
      if (e.state !== 'ACTIVE' || (e.expMs && e.expMs < nowMs)) return;
      if (e.type === 'SP_MOC1' && (e.sender === sid || e.target === sid) && (isGoodL1 || (isRev && fixedCount >= 5))) {
        if (e.sender === sid) e.payload.doneA = true;
        if (e.target === sid) e.payload.doneB = true;
        if (e.payload.doneA && e.payload.doneB) {
          var bG = rules.SP_MOC1_BONUS || 200;
          if (stuMap[e.sender] && stuMap[e.target]) {
            Ledger.commitInternal_(gSS, { txId: 'STA_' + e.id, studentId: e.sender, category: 'PVP_IN', description: 'Hoàn thành Song Tu cùng ' + stuMap[e.target].name, deltaGold: bG });
            Ledger.commitInternal_(gSS, { txId: 'STB_' + e.id, studentId: e.target, category: 'PVP_IN', description: 'Hoàn thành Song Tu cùng ' + stuMap[e.sender].name, deltaGold: bG });
            StudyS16.modifyInvInLock(gSS, e.sender, '_freeChest', 1);
            StudyS16.modifyInvInLock(gSS, e.target, '_freeChest', 1);
          }
          updateEvent(gSS, e.rowNum, 'COMPLETED', null, e.payload);
        } else { updateEvent(gSS, e.rowNum, null, null, e.payload); }
      }
      if (e.type === 'SP_MOC2' && e.target === sid && isRev && fixedCount >= 3 && !e.payload.refunded) {
        if (stuMap[e.sender] && (rules.SP_MOC2_REFUND || 0) > 0) {
          Ledger.commitInternal_(gSS, { txId: 'M2RF_' + e.id, studentId: e.sender, category: 'PVP_IN', description: 'Hoàn thưởng Nghĩa Hiệp Cứu Viện', deltaGold: rules.SP_MOC2_REFUND });
        }
        e.payload.refunded = true; e.payload.usedNoLoss = true;
        updateEvent(gSS, e.rowNum, 'COMPLETED', null, e.payload);
      }
      if (e.type === 'AMNESTY_QUEST' && e.sender === sid) {
        if (isFc) e.payload.fcDone = true;
        if (isRev && fixedCount > 0) e.payload.fixedNow = (e.payload.fixedNow || 0) + fixedCount;
        updateEvent(gSS, e.rowNum, null, null, e.payload);
      }
    });
  }

  function tickGhostLogins(gSS, rawSid) {
    var sid = String(rawSid || '').trim().toUpperCase(); if (!sid || sid === 'T11') return;
    try { readEvents(gSS).forEach(function (e) { if (e.type === 'GHOST_QUEST' && e.target === sid && e.state === 'ACTIVE' && (!e.expMs || e.expMs > Date.now())) { var tr = parseInt(e.payload.triggerAtLogin, 10) || 0, cu = parseInt(e.payload.loginCount, 10) || 0; if (tr > 0 && cu < tr) { e.payload.loginCount = cu + 1; updateEvent(gSS, e.rowNum, null, null, e.payload); } else if (e.payload.deferredOnce && !e.payload.mustForceNow) { e.payload.mustForceNow = true; updateEvent(gSS, e.rowNum, null, null, e.payload); } } }); } catch (eG) {}
  }
  return {
    readEvents: readEvents, tickGhostLogins: tickGhostLogins, appendEvent: appendEvent, updateEvent: updateEvent,
    getStudentMap: getStudentMap, isExamLocked: isExamLocked, hasOverdueDeadline: hasOverdueDeadline,
    hasPairLock: hasPairLock, getActiveShieldUntil: getActiveShieldUntil,
    getStudentState: getStudentState, handleAction: handleAction, onStudyCompleted: onStudyCompleted
  };
})();
