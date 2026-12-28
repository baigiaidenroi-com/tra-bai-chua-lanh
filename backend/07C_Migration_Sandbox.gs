// FILE: 07C_Migration_Sandbox.gs | S16 V10.0-P4
// MO TA: 1. Luu 4 link GSheet cu 1 lan duy nhat vao Fleet_Registry.META_JSON.
//        2. Dry-Run Audit 0 ghi (phat hien trung ID, thieu PIN, HS nghi, top Am/Duong Vang, U1-6 vs U7+, loc Deadline HK1).
//        3. Di cu 1-Click Auto A-Z (Chinh sach Am Vang + 3 Chang Hoan Luong U7, giu 100% Vang that + Li Xi, tu kiem toan 0V).
//        4. Nhan ban 100% HS that sang SANDBOX & tu cham 8 Hinh Mau Tieu Bieu (Personas).
var MigrationS16 = (function () {
  function extractId_(raw) {
    var s = String(raw || '').trim(); if (!s) return '';
    var m = s.match(/\/d\/([a-zA-Z0-9_-]{20,})/); if (m) return m[1];
    return (/^[a-zA-Z0-9_-]{25,}$/.test(s) && s.indexOf('http') !== 0) ? s : '';
  }

  function openOldSS_(raw) {
    var id = extractId_(raw);
    if (!id) throw new Error('Link/ID Google Sheet cũ không hợp lệ! Hãy dán đúng link file Google Sheets (chứa /d/...).');
    return SpreadsheetApp.openById(id);
  }

  function readMetaMap_() {
    var mSS = CoreHub.getMasterSS(), flSh = mSS.getSheetByName('Fleet_Registry'), F = COL_MAP.FLEET;
    if (!flSh || flSh.getLastRow() < 2) return { row: -1, meta: {} };
    var fv = flSh.getDataRange().getValues();
    for (var i = 1; i < fv.length; i++) {
      if (CoreHub.normalizeGrade(fv[i][F.GRADE]) === 'SANDBOX') {
        return { row: i + 1, meta: CoreHub.safeJsonParse(fv[i][F.META_JSON], {}) };
      }
    }
    return { row: -1, meta: {} };
  }

  function saveOldLinks(linksMap, seasonId) {
    var rec = readMetaMap_(), mSS = CoreHub.getMasterSS(), flSh = mSS.getSheetByName('Fleet_Registry'), F = COL_MAP.FLEET;
    if (rec.row < 2) return { status: 'error', message: 'Chưa tìm thấy dòng SANDBOX trên Fleet_Registry!' };
    var clean = {};
    ['6', '7', '8', '9'].forEach(function (g) { clean[g] = String((linksMap && linksMap[g]) || '').trim(); });
    rec.meta.oldLinks = clean;
    if (seasonId) rec.meta.seasonId = String(seasonId).trim();
    flSh.getRange(rec.row, F.META_JSON + 1).setValue(JSON.stringify(rec.meta));
    return { status: 'ok', oldLinks: clean, seasonId: rec.meta.seasonId || 'HK2_2026_2027', message: 'Đã lưu 4 link GSheet cũ vào Master Brain (lần sau tự điền sẵn)!' };
  }

  function getOldLinks() {
    var rec = readMetaMap_();
    return { status: 'ok', oldLinks: rec.meta.oldLinks || { '6': '', '7': '', '8': '', '9': '' }, seasonId: rec.meta.seasonId || 'HK2_2026_2027' };
  }

  function parseOldSheet_(srcSS, sStart) {
    var oldStu = srcSS.getSheetByName('Students') || srcSS.getSheetByName('students');
    var parsed = {
      sheetName: srcSS.getName(), students: [], dupIds: [], missingPins: [], pausedCount: 0,
      posCount: 0, negCount: 0, sumPosGold: 0, sumNegDebt: 0, topRich: [], topDebt: [],
      vocabU16: 0, vocabU7p: 0, vocabRows: [], maxUnit: sStart, hk1DeadlinesFiltered: 0, cleanBaoBai: '', noteManual: ''
    };
    if (oldStu && oldStu.getLastRow() > 1) {
      var d = oldStu.getDataRange().getValues(), h = d[0].map(function (x) { return String(x || '').trim().toLowerCase(); });
      var findC = function (arr, fb) { for (var i = 0; i < h.length; i++) for (var j = 0; j < arr.length; j++) if (h[i].indexOf(arr[j]) > -1) return i; return fb; };
      var iId = findC(['mã hs', 'ma hs', 'id'], 0), iNm = findC(['họ và tên', 'họ tên', 'ho_ten', 'name'], 1), iPin = findC(['mật khẩu', 'pin', 'pass'], 2);
      var iLop = findC(['lớp', 'lop'], 3), iGold = findC(['tổng vàng', 'tong_vang', 'gold', 'vàng'], 4), iZalo = findC(['zalo', 'đt', 'sdt'], -1);
      var iSt = findC(['trạng thái', 'trang_thai', 'status', 'nghỉ'], -1);
      var seenId = {};
      for (var r = 1; r < d.length; r++) {
        var sid = String(d[r][iId] || '').trim().toUpperCase(), sname = String(d[r][iNm] || '').trim();
        if (!sid || !sname || sid.indexOf('TEST') === 0 || sid.indexOf('SIM_') === 0) continue;
        if (seenId[sid]) { parsed.dupIds.push(sid + ' (' + sname + ')'); continue; }
        seenId[sid] = true;
        var pin = String(d[r][iPin] || '').trim();
        var genPin = false;
        if (!pin && sid !== 'T11') { parsed.missingPins.push(sid + ' - ' + sname); genPin = true; }
        var lop = String(d[r][iLop] || '').trim();
        var zalo = iZalo > -1 ? String(d[r][iZalo] || '').trim().replace(/^([35789]\d{8})$/, '0$1') : '';
        var rawSt = iSt > -1 ? CoreHub.stripAccents(String(d[r][iSt] || 'ACTIVE')).toUpperCase() : 'ACTIVE';
        var isPaused = (rawSt.indexOf('PAUS') > -1 || rawSt.indexOf('NGHI') > -1 || rawSt.indexOf('OFF') > -1 || rawSt.indexOf('LOCK') > -1);
        var status = isPaused ? 'PAUSED' : 'ACTIVE';
        if (isPaused) parsed.pausedCount++;
        var rawG = Math.round(parseFloat(String(d[r][iGold] || '0').replace(/[^\d.\-]/g, '')) || 0);
        if (sid !== 'T11' && !isPaused) {
          if (rawG < 0) { parsed.negCount++; parsed.sumNegDebt += rawG; }
          else { parsed.posCount++; parsed.sumPosGold += rawG; }
        }
        parsed.students.push({ id: sid, name: sname, pin: pin, genPin: genPin, lop: lop, zalo: zalo, status: status, rawGold: rawG });
      }
      var actStus = parsed.students.filter(function (x) { return x.id !== 'T11' && x.status === 'ACTIVE'; });
      parsed.topRich = actStus.slice().sort(function (a, b) { return b.rawGold - a.rawGold; }).slice(0, 3).map(function (x) { return x.id + ' ' + x.name + ' (' + x.rawGold.toLocaleString('vi-VN') + 'V)'; });
      parsed.topDebt = actStus.filter(function (x) { return x.rawGold < 0; }).sort(function (a, b) { return a.rawGold - b.rawGold; }).slice(0, 5).map(function (x) { return x.id + ' ' + x.name + ' (' + x.rawGold.toLocaleString('vi-VN') + 'V)'; });
    }
    var srcBank = srcSS.getSheetByName('TraBaiVOCAB_Bank') || srcSS.getSheetByName('VocabBank');
    if (srcBank && srcBank.getLastRow() > 1) {
      var vals = srcBank.getDataRange().getValues(), hb = vals[0].map(function (x) { return String(x || '').trim().toLowerCase(); });
      var fc = function (arr, fb) { for (var i = 0; i < hb.length; i++) for (var j = 0; j < arr.length; j++) if (hb[i].indexOf(arr[j]) > -1) return i; return fb; };
      var iU = fc(['unit'], 0), iT = fc(['type'], 1), iP = fc(['part'], -1), iVn = fc(['vn'], 2), iEn = fc(['en'], 3), iM = fc(['meaning'], 5), iC = fc(['cefr'], 6), iEx = fc(['example'], 7);
      for (var k = 1; k < vals.length; k++) {
        if (!vals[k][iVn]) continue;
        var uN = parseInt(vals[k][iU], 10) || 1;
        if (uN > parsed.maxUnit) parsed.maxUnit = uN;
        if (uN < sStart) parsed.vocabU16++; else parsed.vocabU7p++;
        parsed.vocabRows.push([uN, String(vals[k][iT] || 'vocab').trim().toLowerCase(), iP > -1 ? (vals[k][iP] || '') : '', String(vals[k][iVn] || '').trim(), String(vals[k][iEn] || '').trim(), iM > -1 ? String(vals[k][iM] || '').trim() : '', iC > -1 ? String(vals[k][iC] || 'B1').trim() : 'B1', iEx > -1 ? String(vals[k][iEx] || '').trim() : '']);
      }
    }
    var srcBb = srcSS.getSheetByName('BaoBai');
    if (srcBb && srcBb.getLastRow() > 0) {
      var rawLines = String(srcBb.getRange('A1').getValue() || '').split('\n'), keepBb = [];
      rawLines.forEach(function (ln) {
        var um = CoreHub.stripAccents(ln).match(/UNIT\s*(\d+)/i);
        if (um && (parseInt(um[1], 10) || 0) < sStart) parsed.hk1DeadlinesFiltered++;
        else keepBb.push(ln);
      });
      parsed.cleanBaoBai = keepBb.join('\n').trim();
      parsed.noteManual = srcBb.getLastRow() > 1 ? String(srcBb.getRange('A2').getValue() || '') : '';
    }
    return parsed;
  }

  function dryRunAuditGrade(grade, oldUrl) {
    var g = CoreHub.normalizeGrade(grade), srcSS = openOldSS_(oldUrl);
    var p = (typeof SheetBeautifierS16 !== 'undefined') ? SheetBeautifierS16.parseOldSheetSmart(srcSS, 7) : parseOldSheet_(srcSS, 7), rules = SchemaManager.readGlobalRules(false);
    var welG = parseInt(rules.HK2_WELCOME_POS_GOLD, 10) || 4000;
    var qSum = (parseInt(rules.HK2_AMNESTY_STG1_GOLD, 10) || 1500) + (parseInt(rules.HK2_AMNESTY_STG2_GOLD, 10) || 2500) + (parseInt(rules.HK2_AMNESTY_STG3_GOLD, 10) || 2000);
    return {
      status: 'ok', grade: g, sheetName: p.sheetName, totalStudents: p.students.length,
      activeCount: p.students.length - p.pausedCount, pausedCount: p.pausedCount,
      posCount: p.posCount, negCount: p.negCount, sumPosGold: p.sumPosGold, sumNegDebt: p.sumNegDebt,
      dupIds: p.dupIds, missingPins: p.missingPins, topRich: p.topRich, topDebt: p.topDebt,
      vocabU16: p.vocabU16, vocabU7p: p.vocabU7p, dupsRemoved: p.dupsRemoved || 0, wfMismatch: p.wfMismatch || 0, maxUnit: p.maxUnit, hk1DeadlinesFiltered: p.hk1DeadlinesFiltered,
      welcomeGoldRule: welG, amnestyQuestTotal: qSum
    };
  }

  function migrateGradeAutoAZ(grade, oldUrl, seasonId, grantWelcome) {
    var g = CoreHub.normalizeGrade(grade), season = String(seasonId || 'HK2_2026_2027').trim();
    if (g === 'SANDBOX') throw new Error('Không chạy Di Cư HK2 trực tiếp trên SANDBOX! Dùng nút Nhân Bản 100% HS Thật.');
    var srcSS = openOldSS_(oldUrl), sStart = 7, p = (typeof SheetBeautifierS16 !== 'undefined') ? SheetBeautifierS16.parseOldSheetSmart(srcSS, sStart) : parseOldSheet_(srcSS, sStart);
    var rules = SchemaManager.readGlobalRules(false), welPos = grantWelcome ? Math.max(0, parseInt(rules.HK2_WELCOME_POS_GOLD, 10) || 0) : 0;
    var rootDir = CoreHub.getRootFolder(), archDir = CoreHub.getOrCreateFolder(rootDir, S16_META.archiveFolderName);
    var liveDir = CoreHub.getOrCreateFolder(rootDir, '02_DATA_LIVE_HK2');
    var coldCopy = DriveApp.getFileById(srcSS.getId()).makeCopy('ARCHIVE_HK1_KHOI_' + g + '_' + CoreHub.todayKeyCompact(), archDir);

    var newSS = SpreadsheetApp.create('DATA_KHOI_' + g + '_' + season);
    DriveApp.getFileById(newSS.getId()).moveTo(liveDir);
    SchemaManager.ensureGradeTabs(newSS, g, season);

    var stuRows = [], ledRows = [], genPins = [], tNow = CoreHub.nowVN(), emptyMem = '{"vocab":[],"prep":[],"wordform":[]}';
    var hasT11 = false;
    p.students.forEach(function (st) {
      if (st.id === 'T11') hasT11 = true;
      var pin = ''; // Khong luu PIN 123 mac dinh; cap ma rieng qua s16AuditIssueCodesUI.
      var isPos = (st.id !== 'T11' && st.status === 'ACTIVE' && st.rawGold >= 0);
      var isNeg = (st.id !== 'T11' && st.status === 'ACTIVE' && st.rawGold < 0);
      var openG = (st.id === 'T11') ? 0 : Math.max(0, st.rawGold);
      var finalG = openG + (isPos ? welPos : 0);
      var invObj = {};
      if (isNeg) invObj._hk2Quest = { active: true, oldDebt: st.rawGold, stg1: false, stg2: false, stg3: false, days: [] };
      stuRows.push([st.id, st.name, pin, st.lop, st.zalo, sStart, st.status, finalG, '', '', '', '{}', JSON.stringify(invObj), '{"errors":[],"fixed":[]}', emptyMem, '']);
      if (st.id !== 'T11') {
        ledRows.push(['OPENING_' + season + '_' + st.id, tNow, st.id, st.name, 'OPENING', isNeg ? ('Ân xá khóa nợ cũ (' + st.rawGold + 'V => 0V) đầu ' + season) : ('Số dư kết chuyển 100% từ HK1 sang ' + season), openG, openG]);
        if (isPos && welPos > 0) {
          ledRows.push(['WELCOME_' + season + '_' + st.id, tNow, st.id, st.name, 'WELCOME_HK2', 'Lì Xì Khai Xuân HK2 (Tài khoản sạch không nợ)', welPos, finalG]);
        }
      }
    });
    if (!hasT11) stuRows.unshift(['T11', 'Thầy Tiến (Admin)', '', 'ADMIN', '', sStart, 'ACTIVE', 0, '', '', '', '{}', '{}', '{"errors":[],"fixed":[]}', emptyMem, '']);

    var nStu = newSS.getSheetByName('Students'), nLed = newSS.getSheetByName('Ledger'), nBank = newSS.getSheetByName('VocabBank');
    if (stuRows.length) {
      nStu.getRange(2, 1, stuRows.length, 16).setValues(stuRows);
      nStu.getRange(2, 1, stuRows.length, 5).setNumberFormat('@');
      nStu.getRange(2, 8, stuRows.length, 1).setNumberFormat('#,##0');
    }
    if (ledRows.length) {
      nLed.getRange(2, 1, ledRows.length, 8).setValues(ledRows);
      nLed.getRange(2, 2, ledRows.length, 1).setNumberFormat('dd/MM/yyyy HH:mm:ss');
      nLed.getRange(2, 3, ledRows.length, 1).setNumberFormat('@');
    }
    if (p.vocabRows.length) nBank.getRange(2, 1, p.vocabRows.length, 8).setValues(p.vocabRows);
    if (typeof SheetBeautifierS16 !== 'undefined') SheetBeautifierS16.beautifyAllGradeTabs(newSS, false);

    // Cap nhat Fleet_Registry
    var mSS = CoreHub.getMasterSS(), flSh = mSS.getSheetByName('Fleet_Registry'), F = COL_MAP.FLEET, fv = flSh.getDataRange().getValues();
    for (var k = 1; k < fv.length; k++) {
      if (CoreHub.normalizeGrade(fv[k][F.GRADE]) === g) {
        flSh.getRange(k + 1, F.SHEET_ID + 1).setValue(newSS.getId());
        flSh.getRange(k + 1, F.SHEET_URL + 1).setValue(newSS.getUrl());
        flSh.getRange(k + 1, F.SEASON_ID + 1).setValue(season);
        flSh.getRange(k + 1, F.STATUS + 1).setValue('PREVIEW');
        flSh.getRange(k + 1, F.ARCHIVE_URL + 1).setValue(coldCopy.getUrl());
        break;
      }
    }
    CoreHub.invalidateFleetCache();
    // Khong tu dong xoa file Drive cu (tuan thu chinh sach Audit R2).
    try { AdminS16.handleAction(g, { cmd: 'seedTestPair' }); } catch (eT12) {}
    var effMax = Math.max(p.maxUnit, sStart);
    AdminS16.handleAction(g, { cmd: 'saveGradeConfig', semesterStartUnit: sStart, maxUnit: effMax, targetUnit: effMax, baoBai: p.cleanBaoBai, noteManual: p.noteManual, bumpVocab: true });

    // Tu dong kiem toan So Cai 100% HS vua di cu
    var ledSum = {};
    ledRows.forEach(function (lr) { ledSum[lr[2]] = (ledSum[lr[2]] || 0) + (parseFloat(lr[6]) || 0); });
    var mismatch = 0;
    stuRows.forEach(function (sr) { if (sr[0] !== 'T11' && Math.round(sr[7]) !== Math.round(ledSum[sr[0]] || 0)) mismatch++; });

    return {
      status: 'ok', grade: g, seasonId: season, students: stuRows.length, activeCount: p.students.length - p.pausedCount,
      pausedCount: p.pausedCount, posCount: p.posCount, negCount: p.negCount, vocabCount: p.vocabRows.length,
      hk1DeadlinesFiltered: p.hk1DeadlinesFiltered, generatedPins: genPins, ledgerMismatch: mismatch,
      newSheetUrl: newSS.getUrl(), archiveUrl: coldCopy.getUrl(),
      welcomeGoldApplied: welPos,
      message: 'Khối ' + g + ' DI CƯ & CHUẨN HÓA ĐẸP 100%! ' + stuRows.length + ' HS (cấp mã riêng qua s16AuditIssueCodesUI · Khóa PREVIEW), ' + p.vocabRows.length + ' từ chuẩn (dọn ' + (p.dupsRemoved || 0) + ' trùng), Kiểm toán lệch ' + mismatch + 'V!'
    };
  }

  function mirrorRealToSandbox(sourceGrade) {
    var srcCodes = String(sourceGrade || 'ALL').toUpperCase() === 'ALL' ? ['6', '7', '8', '9'] : [CoreHub.normalizeGrade(sourceGrade)];
    var sbSS = CoreHub.getGradeSS('SANDBOX'), S = COL_MAP.STUDENTS;
    var allStus = [], vocabPicked = [], seenId = {}, tNow = CoreHub.nowVN();
    srcCodes.forEach(function (gc) {
      try {
        var ss = CoreHub.getGradeSS(gc), sSh = ss.getSheetByName('Students'), bSh = ss.getSheetByName('VocabBank');
        if (sSh && sSh.getLastRow() > 1) {
          var sv = sSh.getDataRange().getValues();
          for (var i = 1; i < sv.length; i++) {
            var sid = String(sv[i][S.ID] || '').trim().toUpperCase();
            if (!sid || sid === 'T11' || sid.indexOf('SIM_') === 0 || String(sv[i][S.STATUS] || 'ACTIVE').toUpperCase() === 'PAUSED') continue;
            var uniqId = seenId[sid] ? ('K' + gc + '_' + sid) : sid;
            seenId[uniqId] = true;
            var rowC = sv[i].slice(0, 16); rowC[S.ID] = uniqId;
            allStus.push(rowC);
          }
        }
        if (!vocabPicked.length && bSh && bSh.getLastRow() > 1) vocabPicked = bSh.getRange(2, 1, bSh.getLastRow() - 1, 8).getValues();
      } catch (e) {}
    });
    if (!allStus.length) return { status: 'error', message: 'Chưa có HS thật nào ở các kho Live để nhân bản sang Sandbox!' };

    // Chon 8 Hinh Mau Tieu Bieu (Personas) bao phu moi khia canh
    var byGold = allStus.slice().sort(function (a, b) { return (parseFloat(b[S.GOLD]) || 0) - (parseFloat(a[S.GOLD]) || 0); });
    var usedP = {}, personas = [];
    function pickP(role, pred, fbArr) {
      var cand = (fbArr || byGold).find(function (r) { return !usedP[r[S.ID]] && (!pred || pred(r)); }) || (fbArr || byGold).find(function (r) { return !usedP[r[S.ID]]; });
      if (!cand) return null;
      usedP[cand[S.ID]] = true;
      personas.push({ role: role, id: cand[S.ID], name: String(cand[S.NAME]), gold: Math.round(parseFloat(cand[S.GOLD]) || 0) });
      return cand;
    }
    pickP('1. 👑 Phú Hào Đỉnh Bảng', null, byGold);
    pickP('2. 🔥 Siêu Âm Vàng Hoàn Lương', function (r) { return String(r[S.INV_JSON] || '').indexOf('_hk2Quest') > -1; }, byGold.slice().reverse());
    pickP('3. 🎓 Học Bá Top Trên', null, byGold.slice(1));
    pickP('4. 🌾 Học Sinh Trung Bình', null, [byGold[Math.floor(byGold.length / 2)]]);
    pickP('5. 🛡️ Ví Bảo Hộ (<10kV)', function (r) { var g = parseFloat(r[S.GOLD]) || 0; return g > 0 && g < 10000; }, byGold.slice().reverse());
    var pTax = pickP('6. ⚖️ Sổ Đen & Phanh Sàn Thuế', null, byGold);
    if (pTax) {
      var bb12 = []; for (var w = 1; w <= 12; w++) bb12.push('Từ mẫu ' + w + '::word' + w + '::Nghĩa mẫu::vocab');
      pTax[S.BB_JSON] = JSON.stringify({ errors: bb12, fixed: [] });
    }
    var pVip = pickP('7. ⚔️ Chiến Thần VIP & PvP', null, byGold);
    if (pVip) {
      var invV = CoreHub.safeJsonParse(pVip[S.INV_JSON], {}); invV._vipTier = 2; invV._vipExp = Date.now() + 30 * 86400000; invV.ITM1 = 2; invV.ITM2 = 2;
      pVip[S.INV_JSON] = JSON.stringify(invV);
    }
    pickP('8. 🧩 Ca Biên (Tên Dài / Mobile)', null, allStus.slice().sort(function (a, b) { return String(b[S.NAME]).length - String(a[S.NAME]).length; }));

    // Ghi sach sang DATA_SANDBOX_S16 (giu T11 + Ledger khop 100%)
    CoreHub.withGradeLock('SANDBOX', function () {
      var stuSh = sbSS.getSheetByName('Students'), ledSh = sbSS.getSheetByName('Ledger'), bSh = sbSS.getSheetByName('VocabBank'), logSh = sbSS.getSheetByName('Logs'), evSh = sbSS.getSheetByName('Events');
      [stuSh, ledSh, logSh, evSh].forEach(function (sh) { if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).clearContent(); });
      var outStus = [['T11', 'Thầy Tiến (Admin)', '', 'ADMIN', '', 7, 'ACTIVE', 0, '', '', '', '{}', '{}', '{"errors":[],"fixed":[]}', '{"vocab":[],"prep":[],"wordform":[]}', '']].concat(allStus);
      stuSh.getRange(2, 1, outStus.length, 16).setValues(outStus);
      stuSh.getRange(2, 1, outStus.length, 5).setNumberFormat('@');
      var ledRows = allStus.map(function (r) { var gv = Math.round(parseFloat(r[S.GOLD]) || 0); return ['SBOPEN_' + r[S.ID] + '_' + Date.now(), tNow, r[S.ID], r[S.NAME], 'OPENING', 'Nhân bản dữ liệu thật sang Sandbox', gv, gv]; });
      if (ledRows.length) { ledSh.getRange(2, 1, ledRows.length, 8).setValues(ledRows); ledSh.getRange(2, 3, ledRows.length, 1).setNumberFormat('@'); }
      if (vocabPicked.length) {
        if (bSh.getLastRow() > 1) bSh.getRange(2, 1, bSh.getLastRow() - 1, 8).clearContent();
        bSh.getRange(2, 1, vocabPicked.length, 8).setValues(vocabPicked);
      }
      var cfgSh = sbSS.getSheetByName('Config_LichHoc'), cv = cfgSh.getDataRange().getValues(), savedP = false;
      for (var c = 1; c < cv.length; c++) if (String(cv[c][0] || '').trim() === 'SANDBOX_PERSONAS_JSON') { cfgSh.getRange(c + 1, 2).setValue(JSON.stringify(personas)); savedP = true; break; }
      if (!savedP) cfgSh.appendRow(['SANDBOX_PERSONAS_JSON', JSON.stringify(personas)]);
      return true;
    }, 20000);
    var hasU7 = vocabPicked.some(function (r) { return (parseInt(r[0], 10) || 0) >= 7; });
    var sbStart = hasU7 ? 7 : 6;
    AdminS16.handleAction('SANDBOX', { cmd: 'saveGradeConfig', semesterStartUnit: sbStart, maxUnit: Math.max(sbStart + 1, 8), targetUnit: sbStart, bumpVocab: true });
    return { status: 'ok', mirroredCount: allStus.length, vocabCount: vocabPicked.length, personas: personas, message: 'ĐÃ NHÂN BẢN 100% (' + allStus.length + ' HS thật + ' + vocabPicked.length + ' từ) sang SANDBOX & chấm sẵn ' + personas.length + ' Hình Mẫu Hóa Thân!' };
  }

  function getSandboxPersonas() {
    var cfg = SchemaManager.readGradeConfig(CoreHub.getGradeSS('SANDBOX'));
    return { status: 'ok', personas: CoreHub.safeJsonParse(cfg.SANDBOX_PERSONAS_JSON, []) };
  }

  function processHk2AmnestyQuest(gSS, stuSh, fRow, sid, inv, rules, actType, score) {
    var q = inv && inv._hk2Quest;
    if (!q || !q.active) return { bonus: 0, msgs: [] };
    var changed = false, bonus = 0, msgs = [], today = CoreHub.todayVN();
    q.days = Array.isArray(q.days) ? q.days : [];
    if (q.days.indexOf(today) === -1) { q.days.push(today); changed = true; }
    if (!q.stg1 && actType === 'FLASHCARD') {
      var g1 = parseInt(rules.HK2_AMNESTY_STG1_GOLD, 10) || 1500; q.stg1 = true; changed = true;
      var r1 = Ledger.commitInternal_(gSS, { txId: 'HK2Q1_' + sid, studentId: sid, category: 'AMNESTY', description: 'Hoàn Lương HK2 Chặng 1 (Flashcard U7+)', deltaGold: g1 });
      bonus += (r1.delta || 0); if (r1.delta > 0) msgs.push('Chặng 1 Hoàn Lương +' + r1.delta + 'V!');
    }
    if (!q.stg2 && actType === 'TEST_L1' && score >= 7) {
      var g2 = parseInt(rules.HK2_AMNESTY_STG2_GOLD, 10) || 2500; q.stg2 = true; changed = true;
      var r2 = Ledger.commitInternal_(gSS, { txId: 'HK2Q2_' + sid, studentId: sid, category: 'AMNESTY', description: 'Hoàn Lương HK2 Chặng 2 (Thi L1 U7+ >=7đ)', deltaGold: g2 });
      bonus += (r2.delta || 0); if (r2.delta > 0) msgs.push('Chặng 2 Hoàn Lương +' + r2.delta + 'V!');
    }
    if (!q.stg3 && q.days.length >= 3) {
      var g3 = parseInt(rules.HK2_AMNESTY_STG3_GOLD, 10) || 2000; q.stg3 = true; changed = true;
      var r3 = Ledger.commitInternal_(gSS, { txId: 'HK2Q3_' + sid, studentId: sid, category: 'AMNESTY', description: 'Hoàn Lương HK2 Chặng 3 (3 ngày học tích cực)', deltaGold: g3 });
      inv._freeChest = (parseInt(inv._freeChest, 10) || 0) + 1;
      bonus += (r3.delta || 0); if (r3.delta > 0) msgs.push('Chặng 3 Hoàn Lương +' + r3.delta + 'V + 1 Rương miễn phí!');
    }
    if (q.stg1 && q.stg2 && q.stg3) q.active = false;
    if (changed) CoreHub.safeWriteVault(stuSh, fRow, COL_MAP.STUDENTS.INV_JSON + 1, JSON.stringify(inv), sid + '_INV');
    return { bonus: bonus, msgs: msgs };
  }

  return {
    processHk2AmnestyQuest: processHk2AmnestyQuest,
    saveOldLinks: saveOldLinks, getOldLinks: getOldLinks, dryRunAuditGrade: dryRunAuditGrade,
    migrateGradeAutoAZ: migrateGradeAutoAZ, mirrorRealToSandbox: mirrorRealToSandbox, getSandboxPersonas: getSandboxPersonas
  };
})();
