// =========================================================================
// FILE: 07_Admin_Cockpit.gs
// DU AN: TRA BAI CHUA LANH S16 (1 Nao Bo Trung Tam - 4 Kho Du Lieu + Sandbox)
// BUILD ID: BLD-20261214-S16-V8.3 | PHASE 3 / 5
// MO TA: 1. AdminS16: Tong quan 4 khoi (Multi-Grade Cockpit), Cau dao tong,
//           Ngan kho, Go nong Loa Phuong, Bao Bai -> Deadlines ISO, Copy PIN.
//        2. DeployS16: Cong Pre-Flight Gate, 1-Click GitHub REST API (Sandbox
//           -> Live + Rollback 10 giay), Chuyen giao HK2 Clean Slate 4 khoi.
//        3. Lich chay ngam: Cache 10 phut + Don kho tu dong 2h00 sang.
// =========================================================================

var AdminS16 = (function () {
  function getMultiGradeCockpit_(force) {
    var cache = CacheService.getScriptCache(), cKey = 'S16_COCKPIT_V1';
    if (!force) { var hit = cache.get(cKey); if (hit) { try { return JSON.parse(hit); } catch (e) {} } }
    var fleet = CoreHub.getFleetMap(!!force), rows = [];
    S16Security.allowedGrades().forEach(function (g) {
      var rec = fleet[g];
      if (!rec || !rec.sheetId) { rows.push({ grade: g, connected: false, status: 'UNLINKED' }); return; }
      try {
        var ss = CoreHub.getGradeSS(g), stuSh = ss.getSheetByName('Students'), logSh = ss.getSheetByName('Logs'), ledSh = ss.getSheetByName('Ledger'), evSh = ss.getSheetByName('Events'), bSh = ss.getSheetByName('VocabBank');
        var unreadMail = 0, activeShouts = 0, newPenalties = 0, nowMs = Date.now(), evLr = evSh ? evSh.getLastRow() : 0;
        if (evSh && evLr > 1) {
          var evs = evSh.getRange(2, 3, evLr - 1, 6).getValues();
          for (var i = 0; i < evs.length; i++) {
            var tp = String(evs[i][0] || ''), st = String(evs[i][4] || '');
            if (tp === 'MAIL_INBOX' && st === 'UNREAD' && String(evs[i][2] || '') === 'T11') unreadMail++;
            if (tp === 'SP_HOA3' && st === 'ACTIVE' && CoreHub.parseDateMs(evs[i][5]) > nowMs) activeShouts++;
            if (tp === 'PENALTY_SUBMIT' && st === 'UNREAD_ADMIN') newPenalties++;
          }
        }
        var cfg = SchemaManager.readGradeConfig(ss);
        rows.push({
          grade: g, connected: true, sheetName: ss.getName(), sheetUrl: ss.getUrl(), status: rec.status, seasonId: String(cfg.SEASON_ID || rec.seasonId),
          students: Math.max(0, stuSh.getLastRow() - 1), vocab: Math.max(0, bSh.getLastRow() - 1),
          logs: Math.max(0, logSh.getLastRow() - 1), ledger: Math.max(0, ledSh.getLastRow() - 1),
          maxUnit: parseInt(cfg.MAX_UNIT, 10) || 1, targetUnit: parseInt(cfg.REPORT_TARGET_UNIT, 10) || 1,
          unreadMail: unreadMail, activeShouts: activeShouts, newPenalties: newPenalties
        });
      } catch (e) { rows.push({ grade: g, connected: false, status: 'ERROR', error: e.message }); }
    });
    var vAl = (typeof SecretVaultS16 !== 'undefined') ? SecretVaultS16.getExpiryAlerts() : [];
    var errDig = (typeof ErrorTelemetryS16 !== 'undefined') ? ErrorTelemetryS16.getLatestDigestMeta() : null;
    var out = { status: 'ok', buildId: S16_META.buildId, clientVersion: S16_META.clientVersion, grades: rows, vaultAlerts: vAl, errorDigest: errDig };
    try { cache.put(cKey, JSON.stringify(out), 120); } catch (eC) {}
    return out;
  }
  function parseBaoBaiToDeadlines_(baoBaiText) {
    var rx = /(T[2-7]|CN)\s*\[([^\]]+)\].*?han chot\s*([^\s,;]+).*?UNIT\s*(\d+)\s*(PREP|GIOI TU|TU VUNG|WORD FORM|VOCAB|NGU PHAP)\s*(?:phan\s*([\d\+]+))?/i;
    var map = {}, now = new Date();
    String(baoBaiText || '').split('\n').forEach(function (line) {
      var m = CoreHub.stripAccents(line).match(rx); if (!m) return;
      var rawTp = m[5].toUpperCase(), tp = (rawTp === 'PREP' || rawTp === 'GIOI TU') ? 'prep' : (rawTp === 'WORD FORM' ? 'wordform' : (rawTp === 'NGU PHAP' ? 'grammar' : 'vocab'));
      var dm = m[2].match(/(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{2,4}))?/), tm = m[3].match(/(\d{1,2})\s*[h:]\s*(\d{1,2})?/i);
      var iso = '';
      if (dm) {
        var yr = dm[3] ? parseInt(dm[3], 10) : now.getFullYear(); if (yr < 100) yr += 2000;
        var dt = new Date(yr, parseInt(dm[2], 10) - 1, parseInt(dm[1], 10), tm ? parseInt(tm[1], 10) : 23, (tm && tm[2]) ? parseInt(tm[2], 10) : 59, 0);
        if (!dm[3] && dt.getTime() < now.getTime() - 180 * 86400000) dt.setFullYear(dt.getFullYear() + 1);
        iso = Utilities.formatDate(dt, S16_META.tz, 'yyyy-MM-dd HH:mm');
      }
      var disp = m[3] + ' ' + m[1] + ' (' + m[2] + ')';
      String(m[6] || '0').split('+').forEach(function (p) { var pt = p.trim() || '0'; map[tp + '_' + m[4] + '_' + pt] = [tp, m[4], pt, disp, iso]; });
    });
    return Object.keys(map).map(function (k) { return map[k]; });
  }

  function scanStudentAcrossGrades_(queryRaw, exactIdOnly) {
    var qUp = String(queryRaw || '').trim().toUpperCase();
    var qNorm = CoreHub.stripAccents(qUp).toLowerCase();
    if (!qUp) return [];
    var fleet = CoreHub.getFleetMap(false), S = COL_MAP.STUDENTS, out = [];
    S16Security.allowedGrades().forEach(function (gr) {
      var rec = fleet[gr]; if (!rec || !rec.sheetId) return;
      try {
        var stuSh = CoreHub.getGradeSS(gr).getSheetByName('Students');
        if (!stuSh || stuSh.getLastRow() < 2) return;
        var vals = stuSh.getDataRange().getValues();
        for (var i = 1; i < vals.length; i++) {
          var sid = String(vals[i][S.ID] || '').trim().toUpperCase();
          if (!sid || sid === 'T11') continue;
          var nm = String(vals[i][S.NAME] || '').trim();
          var exact = (sid === qUp);
          var hit = exact || (!exactIdOnly && (sid.indexOf(qUp) > -1 || CoreHub.stripAccents(nm).toLowerCase().indexOf(qNorm) > -1));
          if (hit) out.push({ grade: gr, id: sid, name: nm, status: String(vals[i][S.STATUS] || 'ACTIVE').toUpperCase(), gold: Math.round(parseFloat(vals[i][S.GOLD]) || 0), exact: exact });
        }
      } catch (eG) {}
    });
    out.sort(function (a, b) { return (b.exact ? 1 : 0) - (a.exact ? 1 : 0); });
    return out;
  }

  function handleAction(grade, params) {
    var g = CoreHub.normalizeGrade(grade), cmd = String(params.cmd || '').trim();
    if (cmd === 'getCockpit') return getMultiGradeCockpit_(String(params.force || '') === '1');
    if (cmd === 'getSheetLinks') {
      var mSS = CoreHub.getMasterSS(), gSS = CoreHub.getGradeSS(g);
      var packSS = function (ss) {
        var tabs = {};
        ss.getSheets().forEach(function (sh) {
          var nm = sh.getName(), lr = Math.max(1, sh.getLastRow()), gid = sh.getSheetId();
          var info = { gid: gid, lastRow: lr };
          if (nm === 'Students' && lr >= 2) {
            var ids = sh.getRange(2, 1, Math.min(lr - 1, 200), 1).getValues(), rMap = {};
            for (var k = 0; k < ids.length; k++) { var idv = String(ids[k][0] || '').trim().toUpperCase(); if (idv) rMap[idv] = k + 2; }
            info.rows = rMap;
          }
          tabs[nm] = info;
        });
        return { name: ss.getName(), url: ss.getUrl(), tabs: tabs };
      };
      return { status: 'ok', grade: g, master: packSS(mSS), gradeSheet: packSS(gSS) };
    }
    if (cmd === 'getRadar') { var rc = CacheService.getScriptCache(), rk = 'S16_RAD_' + g + '_' + String(params.radarMode || 'DEADLINES'); if (String(params.force || '') !== '1') { var rh = rc.get(rk); if (rh) { try { return JSON.parse(rh); } catch (e) {} } } var rr = ReportsS16.buildLiveRadar(g, params.radarMode); try { var rs = JSON.stringify(rr); if (rs.length < 75000) rc.put(rk, rs, 45); } catch (eR) {} return rr; }
    if (cmd === 'getStudentDossier') return ReportsS16.getStudentFullDossier(g, params.studentId); if (cmd === 'updateCache') return ReportsS16.rebuildDashboardCache(g);
    if (cmd === 'rewardLeaderboard') return ReportsS16.rewardLeaderboard(g); if (cmd === 'exportWordOutline') return ReportsS16.exportReviewOutlinePlainText(g, params.limit);
    if (cmd === 'exportZalo') return ReportsS16.buildZaloReport(g, params.studentId); if (cmd === 'getDynamicRules') return RulesS16.getAdminPayload();
    if (cmd === 'saveDynamicRules' || cmd === 'resetDynamicRules') { try { CacheService.getScriptCache().removeAll(S16_META.validGrades.map(function (x) { return 'S16_INIT_' + x; })); } catch (e) {} return cmd === 'saveDynamicRules' ? RulesS16.saveRules(params.rules || {}) : RulesS16.resetRules(); }
    if (cmd === 'drawWeeklyLottery') return CommunityS16.drawWeeklyLottery(g);
    if (cmd === 'getAdminPerks' && typeof EconomyS16 !== 'undefined') return EconomyS16.adminListPerks(g);
    if (cmd === 'approvePerk' && typeof EconomyS16 !== 'undefined') return EconomyS16.adminApprovePerk(g, params.eventId);
    if (cmd === 'settleAuction' && typeof EconomyS16 !== 'undefined') return EconomyS16.adminSettleAuction(g);

    if (cmd === 'auditLedger') return { status: 'ok', results: String(params.studentIds || params.studentId || '').split(/[\s,;]+/).map(function (x) { return x.trim().toUpperCase(); }).filter(Boolean).slice(0, 2).map(function (id) { return Ledger.auditStudentLedger(g, id); }) };
    if (cmd === 'setFleetStatus') {
      var newSt = String(params.status || 'LIVE').toUpperCase();
      if (['LIVE', 'PREVIEW', 'MAINTENANCE', 'EXAM_LOCK'].indexOf(newSt) === -1) return { status: 'error', message: 'Trạng thái không hợp lệ!' };
      var flSh = CoreHub.getMasterSS().getSheetByName('Fleet_Registry'), F = COL_MAP.FLEET, vals = flSh.getDataRange().getValues();
      for (var i = 1; i < vals.length; i++) { var gRow = CoreHub.normalizeGrade(vals[i][F.GRADE]); if ((params.applyAll && gRow !== 'SANDBOX') || gRow === g) flSh.getRange(i + 1, F.STATUS + 1).setValue(newSt); }
      CoreHub.invalidateFleetCache(); try { CacheService.getScriptCache().removeAll(['S16_COCKPIT_V1'].concat(S16_META.validGrades.map(function (x) { return 'S16_INIT_' + x; }))); } catch (e) {}
      return { status: 'ok', message: 'Đã chuyển ' + (params.applyAll ? 'CẢ 4 KHỐI' : ('Khối ' + g)) + ' sang [' + newSt + ']!' };
    }
    if (cmd === 'beautifyVocabBank' && typeof SheetBeautifierS16 !== 'undefined') return SheetBeautifierS16.cleanAndBeautifyGrade(g, true);
    if (cmd === 'prepDualDemo') {
      if (g !== 'SANDBOX') return { status: 'error', message: 'Lệnh chuẩn bị Demo 2 chiều chỉ chạy trên SANDBOX!' };
      return CoreHub.withGradeLock('SANDBOX', function () {
        var gSS = CoreHub.getGradeSS('SANDBOX'), stuSh = gSS.getSheetByName('Students'), evSh = gSS.getSheetByName('Events'), S = COL_MAP.STUDENTS, E = COL_MAP.EVENTS;
        if (String(params.subMode || '') === 'CLEAR_HARD') {
          if (evSh && evSh.getLastRow() > 1) {
            var evH = evSh.getDataRange().getValues();
            for (var h = 1; h < evH.length; h++) {
              var th = String(evH[h][E.TYPE] || ''), tgh = String(evH[h][E.TARGET] || '').toUpperCase(), sth = String(evH[h][E.STATE] || '').toUpperCase();
              if ((th === 'HARD_PROTECT' || th === 'PEACE_SHIELD' || th === 'SHIELD_AUTO' || th === 'SP_THO1') && tgh === 'T2' && sth === 'ACTIVE') evSh.getRange(h + 1, E.STATE + 1).setValue('CLEARED_DEMO');
            }
          }
          return { status: 'ok', message: 'Đã gỡ Kim Thân & Khiên T2 trên SANDBOX để chạy tiếp Màn 4!' };
        }
        if (evSh && evSh.getLastRow() > 1) {
          var evs = evSh.getDataRange().getValues(), clearTypes = { HARD_PROTECT: 1, PEACE_SHIELD: 1, REFLECT_7D: 1, SHIELD_AUTO: 1, SP_THO1: 1, SP_THO2: 1, SP_MOC1: 1, SP_MOC2: 1, PVP_ALERT: 1, SP_KIM1: 1, SP_BREAK: 1 }; if (params.clearGhost !== false) clearTypes.GHOST_QUEST = 1;
          for (var j = 1; j < evs.length; j++) {
            var tp = String(evs[j][E.TYPE] || ''), sd = String(evs[j][E.SENDER] || '').toUpperCase(), tg = String(evs[j][E.TARGET] || '').toUpperCase(), stE = String(evs[j][E.STATE] || '').toUpperCase();
            if (clearTypes[tp] && (sd === 'T1' || sd === 'T2' || tg === 'T1' || tg === 'T2') && /^(ACTIVE|UNREAD|PENDING|DONE|BLOCKED)$/.test(stE)) {
              evSh.getRange(j + 1, E.STATE + 1).setValue('CLEARED_DEMO');
            }
          }
        }
        var nowMs = Date.now(), expVip = nowMs + 90 * 86400000;
        var prepOne = function (sid, minGold, ensureInv) {
          var f = Ledger.findStudentRow_(stuSh, sid); if (!f) return;
          var curG = Math.round(parseFloat(f.data[S.GOLD]) || 0);
          if (curG !== minGold) {
            Ledger.commitInternal_(gSS, { txId: 'PREPD_' + sid + '_' + nowMs, studentId: sid, category: 'ADMIN', description: 'Chốt ví chuẩn Demo 2 chiều SANDBOX = 500.000V', deltaGold: minGold - curG });
          }
          var inv = CoreHub.safeJsonParse(CoreHub.safeReadVault(f.data[S.INV_JSON]), {});
          if (params.clearGhost !== false) delete inv._hasGhost;
          Object.keys(ensureInv).forEach(function (k) {
            if (k === '_vipTier' || k === '_vipExp') inv[k] = ensureInv[k];
            else if ((parseInt(inv[k], 10) || 0) < ensureInv[k]) inv[k] = ensureInv[k];
          });
          CoreHub.safeWriteVault(stuSh, f.row, S.INV_JSON + 1, JSON.stringify(inv), sid + '_INV');
        };
        prepOne('T1', 500000, { _vipTier: 3, _vipExp: expVip, SP_BREAK: 5, SP_KIM1: 5, SP_SPY_CHECK: 4, SP_REFLECT7D: 2, COMBO_PVP: 2, SP_MOC1: 2, SP_MOC2: 2, SP_THO2: 2, SP_HOA1: 2 });
        prepOne('T2', 500000, { PEACE_3D: 3, PEACE_1D: 3, SP_THUY1: 4, SP_BREAK: 3, SP_KIM1: 2 });
        try { CacheService.getScriptCache().removeAll(['S16_INIT_SANDBOX', 'S16_COCKPIT_V1']); } catch (eC) {}
        return { status: 'ok', message: 'Đã chuẩn hóa Ví T1 = 500.000V (VIP 3) & T2 = 500.000V + nạp đủ Pháp Bảo 5 màn Demo 2 chiều!' };
      }, 15000);
    }
    if (cmd === 'seedTestPair') {
      return CoreHub.withGradeLock(g, function () {
        var gSS = CoreHub.getGradeSS(g), stuSh = gSS.getSheetByName('Students'), ledSh = gSS.getSheetByName('Ledger');
        var evSh = gSS.getSheetByName('Events'), logSh = gSS.getSheetByName('Logs'), T_IDS = ['T1', 'T2'];
        var cleanT = function (sh, colIdx) {
          if (!sh || sh.getLastRow() < 2) return;
          var vs = sh.getDataRange().getValues(), keep = [vs[0]];
          for (var i = 1; i < vs.length; i++) if (T_IDS.indexOf(String(vs[i][colIdx] || '').trim().toUpperCase()) === -1) keep.push(vs[i]);
          if (keep.length < vs.length) { sh.clearContents(); sh.getRange(1, 1, keep.length, vs[0].length).setValues(keep); }
        };
        cleanT(stuSh, COL_MAP.STUDENTS.ID); cleanT(ledSh, COL_MAP.LEDGER.SID); cleanT(logSh, COL_MAP.LOGS.SID);
        if (evSh && evSh.getLastRow() > 1) {
          var evs = evSh.getDataRange().getValues(), E = COL_MAP.EVENTS, keepE = [evs[0]];
          for (var j = 1; j < evs.length; j++) if (T_IDS.indexOf(String(evs[j][E.SENDER] || '').toUpperCase()) === -1 && T_IDS.indexOf(String(evs[j][E.TARGET] || '').toUpperCase()) === -1) keepE.push(evs[j]);
          if (keepE.length < evs.length) { evSh.clearContents(); evSh.getRange(1, 1, keepE.length, 9).setValues(keepE); }
        }
        var expVip = Date.now() + 90 * 86400000, tNow = CoreHub.nowVN(), stamp = Date.now();
        var inv1 = JSON.stringify({ _vipTier: 3, _vipExp: expVip, ITM1: 2, ITM2: 1, SP_KIM3: 2, SP_HOA2: 2, SP_THO3: 2, LOUPE: 2, _cDaily: 2, _cQuest: 2, _keys: 2 });
        var inv2 = JSON.stringify({ ITM1: 1, ITM3: 1, _cDaily: 2, _cQuest: 1, _keys: 1 });
        var bb1 = JSON.stringify({ errors: ['Đa dạng sinh học::biodiversity::Sự phong phú sinh vật::vocab', 'Hùng vĩ tráng lệ::majestic::Nguy nga tráng lệ::vocab', 'Rạn san hô::coral reef::Quần thể san hô::vocab', 'Lịch trình chuyến đi::itinerary::Kế hoạch chi tiết::vocab', 'Bền vững::sustainable::Phát triển lâu dài::vocab'], fixed: [] });
        var bb2 = JSON.stringify({ errors: ['Kỳ quan thiên nhiên::natural wonder::Kỳ quan thiên nhiên::vocab', 'Điểm đến du lịch::destination::Nơi đến::vocab', 'Crazy::about::Mê mẩn::prep'], fixed: [] });
        var mem1 = JSON.stringify({ vocab: [{ vn: 'Kỳ quan thiên nhiên*', en: 'natural wonder', type: 'vocab', meaning: 'Kỳ quan thiên nhiên' }], prep: [], wordform: [] });
        var tRows = [
          ['T1', 'Phú Hào Test (T1)', "'123", 'TEST', '', 7, 'TEST', 200000, '', '', '', '{}', inv1, bb1, mem1, ''],
          ['T2', 'Tân Thủ Test (T2)', "'123", 'TEST', '', 7, 'TEST', 50000, '', '', '', '{}', inv2, bb2, '{"vocab":[],"prep":[],"wordform":[]}', '']
        ];
        stuSh.getRange(stuSh.getLastRow() + 1, 1, 2, 16).setValues(tRows);
        ledSh.getRange(ledSh.getLastRow() + 1, 1, 2, 8).setValues([
          ['TEST_OPEN_T1_' + stamp, tNow, "'T1", 'Phú Hào Test (T1)', 'OPENING', 'Vốn Test T1 (VIP 3, ẩn với HS)', 200000, 200000],
          ['TEST_OPEN_T2_' + stamp, tNow, "'T2", 'Tân Thủ Test (T2)', 'OPENING', 'Vốn Test T2 (Thường, ẩn với HS)', 50000, 50000]
        ]);
        try { CacheService.getScriptCache().removeAll(['S16_INIT_' + g, 'S16_COCKPIT_V1']); } catch (eC) {}
        return { status: 'ok', message: 'Đã tạo/reset sạch cặp tài khoản Test tàng hình [T1] (VIP 3 · 200kV · PIN 123) & [T2] (Thường · 50kV · PIN 123) trên Khối ' + g + '! (HS thật không thấy T1/T2).' };
      }, 15000);
    }
    if (cmd === 'lookupStudentAllGrades') {
      var qL = String(params.query || '').trim();
      var ms = scanStudentAcrossGrades_(qL, false).slice(0, 15);
      return { status: 'ok', query: qL, matches: ms, message: ms.length ? ('Tìm thấy ' + ms.length + ' hồ sơ khớp [' + qL + '].') : ('Không tìm thấy [' + qL + '] ở cả 4 Khối & Sandbox!') };
    }
    if (cmd === 'adminGold') {
      var tid = String(params.targetId || '').trim().toUpperCase(), amt = Math.round(parseFloat(params.amount) || 0);
      if (!tid) return { status: 'error', message: 'Vui lòng nhập Mã HS hoặc ALL!' };
      var modeG = String(params.goldMode || 'ADD').toUpperCase(), reason = String(params.reason || '').trim() || 'Điều chỉnh Admin';
      var reqG = String(params.targetGrade || '').trim().toUpperCase(), effG = g;
      if (reqG === 'AUTO') {
        if (tid === 'ALL') return { status: 'error', message: 'Khi phát Vàng [ALL], hãy chọn đích danh 1 Khối (L6 / L7 / L8 / L9 / SANDBOX) để tránh phát nhầm!' };
        var autoHits = scanStudentAcrossGrades_(tid, true);
        if (!autoHits.length) {
          var isT = (tid === 'T1' || tid === 'T2');
          return { status: 'error', suggestSeedTest: isT, targetGrade: g, message: isT ? ('Chưa tạo tài khoản [' + tid + '] ở bất kỳ Khối nào! Bấm [⚡ TẠO / RESET TEST T1 & T2] trước nhé.') : ('Không tìm thấy Mã HS [' + tid + '] ở cả 4 Khối & Sandbox!') };
        }
        if (autoHits.length > 1) {
          var gList = autoHits.map(function (x) { return (x.grade === 'SANDBOX' ? 'SANDBOX' : ('Khối ' + x.grade)) + ' (' + x.name + ')'; }).join(', ');
          return { status: 'error', ambiguous: true, matches: autoHits, message: 'Mã [' + tid + '] trùng ở nhiều Khối: ' + gList + '! Hãy chọn đích danh 1 Khối bên dưới để không cộng nhầm.' };
        }
        effG = autoHits[0].grade;
      } else if (reqG) { effG = CoreHub.normalizeGrade(reqG); }
      return CoreHub.withGradeLock(effG, function () {
        var gSS = CoreHub.getGradeSS(effG), stuSh = gSS.getSheetByName('Students'), S = COL_MAP.STUDENTS, vals = stuSh.getDataRange().getValues(), cnt = 0, lastInfo = null;
        for (var i = 1; i < vals.length; i++) {
          var sid = String(vals[i][S.ID] || '').trim().toUpperCase(), st = String(vals[i][S.STATUS] || 'ACTIVE').toUpperCase();
          if (!sid || sid === 'T11' || st === 'PAUSED' || (tid === 'ALL' && st !== 'ACTIVE')) continue;
          if ((modeG === 'ADD' && tid === 'ALL') || sid === tid) {
            var cur = Math.round(parseFloat(vals[i][S.GOLD]) || 0), diff = (modeG === 'SET') ? (amt - cur) : amt, newBal = cur + diff;
            if (diff !== 0) {
              var cm = Ledger.commitInternal_(gSS, { txId: 'ADM_' + sid + '_' + Date.now() + '_' + i, studentId: sid, category: 'ADMIN', description: (modeG === 'SET' ? 'Set Vàng: ' : 'Thưởng/Trừ: ') + reason, deltaGold: diff });
              if (cm && cm.balance !== undefined) newBal = cm.balance;
            }
            lastInfo = { id: sid, name: String(vals[i][S.NAME] || sid), oldGold: cur, newGold: newBal, diff: diff };
            cnt++; if (modeG === 'SET' || tid !== 'ALL') break;
          }
        }
        if (!cnt) {
          var elsewhere = (tid !== 'ALL') ? scanStudentAcrossGrades_(tid, true) : [];
          var isT2 = (tid === 'T1' || tid === 'T2'), gLbl = (effG === 'SANDBOX' ? 'SANDBOX' : ('Khối ' + effG));
          if (elsewhere.length) {
            var oTxt = elsewhere.map(function (x) { return (x.grade === 'SANDBOX' ? 'SANDBOX' : ('Khối ' + x.grade)) + ' (' + x.name + ')'; }).join(', ');
            return { status: 'error', foundElsewhere: elsewhere, message: gLbl + ' không có Mã HS [' + tid + ']! Phát hiện [' + tid + '] nằm ở: ' + oTxt + ' — hãy chọn đúng Khối hoặc bấm [🔍 DÒ HS]!' };
          }
          return { status: 'error', suggestSeedTest: isT2, targetGrade: effG, message: isT2 ? (gLbl + ' chưa tạo tài khoản [' + tid + ']! Bấm nút [⚡ TẠO / RESET TEST T1 & T2] ở ngay phía trên trước nhé.') : (gLbl + ' không có Mã HS [' + tid + ']!') };
        }
        try { CacheService.getScriptCache().removeAll(['S16_INIT_' + effG, 'S16_COCKPIT_V1']); } catch (eC) {}
        var gTag = effG === 'SANDBOX' ? 'SANDBOX' : ('KHỐI ' + effG);
        var okMsg = (cnt === 1 && lastInfo)
          ? ('✅ ' + gTag + ' · [' + lastInfo.id + '] ' + lastInfo.name + ': ' + lastInfo.oldGold.toLocaleString('vi-VN') + 'V -> ' + lastInfo.newGold.toLocaleString('vi-VN') + 'V (' + (lastInfo.diff >= 0 ? '+' : '') + lastInfo.diff.toLocaleString('vi-VN') + 'V · Khớp 100% Ledger)!')
          : ('✅ ' + gTag + ': Đã cập nhật Vàng cho ' + cnt + ' học sinh (khớp 100% Ledger)!');
        return { status: 'ok', grade: effG, count: cnt, student: lastInfo, message: okMsg };
      }, 15000);
    }
    if (cmd === 'unlockRevenge') {
      var uSid = String(params.studentId || '').trim().toUpperCase();
      return CoreHub.withGradeLock(g, function () { var r = StudyS16.modifyInvInLock(CoreHub.getGradeSS(g), uSid, '_unlockRevenge', 1); return { status: r.ok ? 'ok' : 'error', message: r.ok ? ('Đã Đặc Xá mở thêm 1 lượt Phục Thù cho ' + uSid + '!') : ('Không tìm thấy ' + uSid) }; }, 10000);
    }
    if (cmd === 'removeShout') {
      return CoreHub.withGradeLock(g, function () { var gSS = CoreHub.getGradeSS(g), cnt = 0; PvPS16.readEvents(gSS).forEach(function (e) { if (e.type === 'SP_HOA3' && e.state === 'ACTIVE' && (!params.eventId || e.id === params.eventId)) { PvPS16.updateEvent(gSS, e.rowNum, 'REMOVED_ADMIN', null, null); cnt++; } }); return { status: 'ok', removed: cnt, message: 'Đã gỡ nóng ' + cnt + ' tin Loa Phường!' }; }, 10000);
    }
    if (cmd === 'sendNotice') {
      var msg = String(params.message || '').trim(), target = String(params.studentId || 'ALL').trim().toUpperCase();
      if (!msg) return { status: 'error', message: 'Nội dung thông báo đang trống!' };
      return CoreHub.withGradeLock(g, function () {
        var gSS = CoreHub.getGradeSS(g), exp = Date.now() + 30 * 86400000, sent = 0;
        if (target === 'ALL') { var sMap = PvPS16.getStudentMap(gSS); Object.keys(sMap).forEach(function (id) { if (sMap[id].status === 'ACTIVE') { PvPS16.appendEvent(gSS, 'MAIL_INBOX', 'T11', id, 'CONG_KHAI', 'UNREAD', exp, { msg: 'THÁNH CHỈ TOÀN LỚP', reply: msg }); sent++; } }); }
        else { PvPS16.appendEvent(gSS, 'MAIL_INBOX', 'T11', target, 'CONG_KHAI', 'UNREAD', exp, { msg: 'THÁNH CHỈ RIÊNG', reply: msg }); sent = 1; }
        return { status: 'ok', count: sent, message: 'Đã phát thông báo tới ' + sent + ' học sinh!' };
      }, 12000);
    }
    if (cmd === 'saveGradeConfig') {
      return CoreHub.withGradeLock(g, function () {
        var gSS = CoreHub.getGradeSS(g), sh = gSS.getSheetByName('Config_LichHoc'), vals = sh.getDataRange().getValues();
        var updates = {};
        if (params.semesterStartUnit) updates.SEMESTER_START_UNIT = parseInt(params.semesterStartUnit, 10) || 7;
        if (params.maxUnit) updates.MAX_UNIT = parseInt(params.maxUnit, 10) || 1;
        if (params.targetUnit) updates.REPORT_TARGET_UNIT = parseInt(params.targetUnit, 10) || 1;
        if (params.baoBai !== undefined) updates.BAO_BAI_TEXT = String(params.baoBai);
        if (params.noteManual !== undefined) updates.NOTE_MANUAL = String(params.noteManual);
        if (params.bumpVocab) updates.VOCAB_VERSION = 'V16_' + Date.now();
        Object.keys(updates).forEach(function (k) {
          var found = false;
          for (var i = 1; i < vals.length; i++) if (String(vals[i][0] || '').trim() === k) { sh.getRange(i + 1, 2).setValue(updates[k]); found = true; break; }
          if (!found) sh.getRange(Math.max(2, sh.getLastRow() + 1), 1, 1, 2).setValues([[k, updates[k]]]);
        });
        if (params.baoBai !== undefined) {
          var dRows = parseBaoBaiToDeadlines_(params.baoBai);
          if (sh.getLastRow() > 1) sh.getRange(2, 4, sh.getLastRow() - 1, 5).clearContent();
          if (dRows.length) sh.getRange(2, 4, dRows.length, 5).setValues(dRows);
        }
        try { CacheService.getScriptCache().removeAll(['S16_INIT_' + g, 'S16_COCKPIT_V1']); } catch (e) {}
        return { status: 'ok', message: 'Đã lưu cấu hình & tự tách Deadlines ISO cho khối ' + g + '!' };
      }, 12000);
    }
    if (cmd === 'getPinMessage') {
      var sid = String(params.studentId || '').trim().toUpperCase(), f = Ledger.findStudentRow_(CoreHub.getGradeSS(g).getSheetByName('Students'), sid);
      if (!f) return { status: 'error', message: 'Không tìm thấy Mã HS: ' + sid };
      return { status: 'ok', text: 'Mã đăng nhập và PIN không hiển thị lại. Thầy cấp mã mới tại menu TRẢ BÀI S16, mục 12 trong Google Sheet; gửi riêng cho đúng người nhận.' };
    }
    return { status: 'error', message: 'Lệnh Admin không hợp lệ: ' + cmd };
  }

  return { handleAction: handleAction };
})();
