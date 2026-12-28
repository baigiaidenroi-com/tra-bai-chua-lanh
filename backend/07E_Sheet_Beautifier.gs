// =========================================================================
// FILE: 07E_Sheet_Beautifier.gs | DU AN: TRA BAI CHUA LANH S16 (V16.14.0-CLEAN-P1)
// MO TA: 1. Smart Parser doc chinh xac 100% file cu (App Tra Bai 6/7/8/9):
//           Bo han cot E (Cau hoi Ngu phap thua), bat dung cot F (Nghia VN),
//           chuan hoa Unit/Type/CEFR (C->C1), loc sach dong trung lap (SLEEP/SLOW),
//           tu chia deu Part 1 & Part 2, sap xep khoa hoc Unit -> Loai -> Phan.
//        2. Sheet Beautifier 1-Click cho ca 6 Tab: Khoa do rong chong chay cot,
//           xoa sach cot trang thua ben phai, to mau 4 mon + Dropdown, gom nhom
//           thu gon cot JSON (I:O Students) & cot Vi du IELTS (H VocabBank).
// =========================================================================

var SheetBeautifierS16 = (function () {
  var TYPE_ORDER = { vocab: 1, wordform: 2, prep: 3, grammar: 4 };

  function normType_(raw) {
    var s = CoreHub.stripAccents(String(raw || '')).toLowerCase().replace(/[^a-z]/g, '');
    if (!s || s.indexOf('voc') > -1 || s.indexOf('tuvung') > -1) return 'vocab';
    if (s.indexOf('wf') > -1 || s.indexOf('wordform') > -1 || s.indexOf('form') > -1) return 'wordform';
    if (s.indexOf('prep') > -1 || s.indexOf('gioitu') > -1) return 'prep';
    if (s.indexOf('gram') > -1 || s.indexOf('nguphap') > -1) return 'grammar';
    return 'vocab';
  }

  function normUnit_(raw) {
    var m = String(raw || '').match(/\d+/);
    var n = m ? parseInt(m[0], 10) : 1;
    return (n >= 1 && n <= 20) ? n : 1;
  }

  function normCefr_(raw) {
    var s = String(raw || '').trim().toUpperCase();
    if (/^(A1|A2|B1|B2|C1|C2)$/.test(s)) return s;
    if (s === 'C') return 'C1';
    if (s === 'B') return 'B1';
    if (s === 'A') return 'A2';
    return 'B1';
  }

  function trimExtraCols_(sh, keepCols) {
    try {
      var maxC = sh.getMaxColumns();
      if (maxC > keepCols) sh.deleteColumns(keepCols + 1, maxC - keepCols);
    } catch (e) {}
  }

  function safeGroupCollapse_(sh, startCol, numCols) {
    try {
      var rng = sh.getRange(1, startCol, 1, numCols);
      var depth = 0;
      try { depth = sh.getColumnGroupDepth(startCol); } catch (eD) {}
      if (depth === 0) rng.shiftColumnGroupDepth(1);
      sh.collapseAllColumnGroups();
    } catch (e) {}
  }

  // CHUAN HOA, LOC TRUNG, TU CHIA PART 1/2 & SAP XEP MANG TU VUNG (8 COT)
  function normalizeAndSortVocabRows_(rawRows) {
    var seen = {}, clean = [], dups = 0, wfMis = 0, groups = {};
    (rawRows || []).forEach(function (r) {
      var vn = String(r[3] || '').replace(/\s+/g, ' ').trim();
      var en = String(r[4] || '').replace(/\s+/g, ' ').trim();
      if (!vn && !en) return;
      var u = normUnit_(r[0]), tp = normType_(r[1]);
      var pt = parseInt(r[2], 10); if (isNaN(pt) || pt < 0 || pt > 2) pt = -1;
      var mean = String(r[5] || '').replace(/\s+/g, ' ').replace(/^\|+\s*|\s*\|+$/g, '').trim();
      if (tp === 'wordform' && en.indexOf('|') > -1 && mean) {
        var eCnt = en.split('|').filter(function (x) { return x.trim(); }).length;
        var mParts = mean.split('|').filter(function (x) { return x.trim(); });
        if (mParts.length !== eCnt && mean.indexOf(';') > -1) {
          var mSemi = mean.split(/[|;]/).map(function (x) { return x.trim(); }).filter(Boolean);
          if (mSemi.length === eCnt) { mean = mSemi.join(' | '); mParts = mSemi; }
        }
        if (mParts.length !== eCnt) wfMis++;
      }
      var cefr = normCefr_(r[6]), ex = String(r[7] || '').trim();
      var dKey = u + '|' + tp + '|' + vn.toLowerCase() + '|' + en.toLowerCase();
      if (seen[dKey]) { dups++; return; }
      seen[dKey] = true;
      var rowObj = [u, tp, pt, vn, en, mean, cefr, ex];
      clean.push(rowObj);
      var gKey = u + '|' + tp;
      (groups[gKey] = groups[gKey] || []).push(rowObj);
    });
    // Tu dong chia deu Part 1 & Part 2 cho nhom chua co Part (rieng grammar = 0)
    Object.keys(groups).forEach(function (gk) {
      var arr = groups[gk], tp = arr[0][1];
      if (tp === 'grammar') { arr.forEach(function (x) { x[2] = 0; }); return; }
      var hasExplicit = arr.some(function (x) { return x[2] === 1 || x[2] === 2; });
      if (!hasExplicit) {
        var mid = Math.ceil(arr.length / 2);
        arr.forEach(function (x, idx) { x[2] = (arr.length <= 2 || idx < mid) ? 1 : 2; });
      } else {
        arr.forEach(function (x) { if (x[2] !== 1 && x[2] !== 2) x[2] = 1; });
      }
    });
    clean.sort(function (a, b) {
      if (a[0] !== b[0]) return a[0] - b[0];
      var ta = TYPE_ORDER[a[1]] || 9, tb = TYPE_ORDER[b[1]] || 9;
      if (ta !== tb) return ta - tb;
      return (a[2] || 0) - (b[2] || 0);
    });
    return { rows: clean, dupsRemoved: dups, wfMismatch: wfMis };
  }

  // DOC CHINH XAC 100% FILE CU (App Tra Bai 6/7/8/9: A=Unit, B=The loai, C=Tu goc/TV, D=Dap an, E=Cau hoi NP thua, F=Nghia VN, G=CEFR)
  function parseOldSheetSmart(srcSS, sStart) {
    var oldStu = srcSS.getSheetByName('Students') || srcSS.getSheetByName('students');
    var parsed = {
      sheetName: srcSS.getName(), students: [], dupIds: [], missingPins: [], pausedCount: 0,
      posCount: 0, negCount: 0, sumPosGold: 0, sumNegDebt: 0, topRich: [], topDebt: [],
      vocabU16: 0, vocabU7p: 0, vocabRows: [], dupsRemoved: 0, maxUnit: sStart,
      hk1DeadlinesFiltered: 0, cleanBaoBai: '', noteManual: ''
    };
    if (oldStu && oldStu.getLastRow() > 1) {
      var d = oldStu.getDataRange().getValues(), h = d[0].map(function (x) { return CoreHub.stripAccents(String(x || '')).trim().toLowerCase(); });
      var findC = function (arr, fb) { for (var j = 0; j < arr.length; j++) for (var i = 0; i < h.length; i++) if (h[i].indexOf(arr[j]) > -1) return i; return fb; };
      var iId = findC(['ma hs', 'id'], 0), iNm = findC(['ho va ten', 'ho ten', 'ho_ten', 'name'], 1), iPin = findC(['mat khau', 'pin', 'pass'], 2);
      var iLop = findC(['lop'], 3), iGold = findC(['tong vang', 'tong_vang', 'gold', 'vang'], 4), iZalo = findC(['zalo', 'sdt', 'dt'], -1);
      var iSt = findC(['trang thai', 'trang_thai', 'status', 'nghi'], -1), seenId = {};
      for (var r = 1; r < d.length; r++) {
        var sid = String(d[r][iId] || '').trim().toUpperCase(), sname = String(d[r][iNm] || '').trim();
        if (!sid || !sname || sid.indexOf('TEST') === 0 || sid.indexOf('SIM_') === 0) continue;
        if (seenId[sid]) { parsed.dupIds.push(sid + ' (' + sname + ')'); continue; }
        seenId[sid] = true;
        var pin = String(d[r][iPin] || '').trim();
        if (!pin && sid !== 'T11') parsed.missingPins.push(sid + ' - ' + sname);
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
        parsed.students.push({ id: sid, name: sname, pin: pin, genPin: !pin, lop: lop, zalo: zalo, status: status, rawGold: rawG });
      }
      var actStus = parsed.students.filter(function (x) { return x.id !== 'T11' && x.status === 'ACTIVE'; });
      parsed.topRich = actStus.slice().sort(function (a, b) { return b.rawGold - a.rawGold; }).slice(0, 3).map(function (x) { return x.id + ' ' + x.name + ' (' + x.rawGold.toLocaleString('vi-VN') + 'V)'; });
      parsed.topDebt = actStus.filter(function (x) { return x.rawGold < 0; }).sort(function (a, b) { return a.rawGold - b.rawGold; }).slice(0, 5).map(function (x) { return x.id + ' ' + x.name + ' (' + x.rawGold.toLocaleString('vi-VN') + 'V)'; });
    }

    var srcBank = srcSS.getSheetByName('TraBaiVOCAB_Bank') || srcSS.getSheetByName('VocabBank');
    if (srcBank && srcBank.getLastRow() > 1) {
      var vals = srcBank.getDataRange().getValues();
      var hb = vals[0].map(function (x) { return CoreHub.stripAccents(String(x || '')).trim().toLowerCase(); });
      var fc = function (arr, fb, skipIdx) {
        for (var j = 0; j < arr.length; j++) {
          for (var i = 0; i < hb.length; i++) {
            if (i === skipIdx) continue;
            if (hb[i].indexOf(arr[j]) > -1) return i;
          }
        }
        return fb;
      };
      var iU = fc(['unit'], 0, -1);
      var iT = fc(['the loai', 'loai bai', 'type'], 1, -1);
      var iP = fc(['phan', 'part'], -1, -1);
      var iVn = fc(['tu goc', 'tieng viet', 'vn_prompt', 'goi y'], 2, -1);
      var iEn = fc(['dap an', 'en_answer', 'quy tac dien', 'tieng anh', 'english'], 3, iVn);
      var iGramQ = fc(['cau hoi ngu phap', 'ngu phap'], -1, -1);
      var iM = fc(['nghia vn', 'nghia tieng viet', 'nghia chi tiet', 'meaning'], 5, iVn);
      var iC = fc(['cefr'], 6, -1);
      var iEx = fc(['vi du', 'example'], -1, -1);

      var rawV = [];
      for (var k = 1; k < vals.length; k++) {
        var row = vals[k];
        var vnVal = String(row[iVn] || '').trim(), enVal = String(row[iEn] || '').trim();
        var tpVal = normType_(row[iT]);
        if (tpVal === 'grammar' && iGramQ > -1 && !vnVal && String(row[iGramQ] || '').trim()) vnVal = String(row[iGramQ]).trim();
        if (!vnVal && !enVal) continue;
        var uN = normUnit_(row[iU]);
        rawV.push([uN, tpVal, iP > -1 ? row[iP] : -1, vnVal, enVal, iM > -1 ? String(row[iM] || '').trim() : '', iC > -1 ? row[iC] : 'B1', iEx > -1 ? String(row[iEx] || '').trim() : '']);
      }
      var resV = normalizeAndSortVocabRows_(rawV);
      parsed.vocabRows = resV.rows;
      parsed.dupsRemoved = resV.dupsRemoved;
      parsed.wfMismatch = resV.wfMismatch || 0;
      parsed.vocabRows.forEach(function (rv) {
        if (rv[0] > parsed.maxUnit) parsed.maxUnit = rv[0];
        if (rv[0] < sStart) parsed.vocabU16++; else parsed.vocabU7p++;
      });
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

  // LAM DEP & KHOA BO CUC TAB VOCABBANK (8 COT SACH DEP, XOA COT THUA, TO MAU 4 MON + DROPDOWN)
  function beautifyVocabBank(gSS, doNormalizeData) {
    var sh = gSS.getSheetByName('VocabBank'); if (!sh) return { rows: 0, dupsRemoved: 0 };
    var dups = 0, totalRows = 0;
    if (doNormalizeData && sh.getLastRow() > 1) {
      var cur = sh.getRange(2, 1, sh.getLastRow() - 1, Math.min(8, sh.getLastColumn())).getValues();
      var res = normalizeAndSortVocabRows_(cur);
      dups = res.dupsRemoved; totalRows = res.rows.length;
      if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, Math.min(8, sh.getLastColumn())).clearContent().setBackground(null);
      if (res.rows.length) sh.getRange(2, 1, res.rows.length, 8).setValues(res.rows);
    } else {
      totalRows = Math.max(0, sh.getLastRow() - 1);
    }

    var hdrs = [['UNIT', 'LOẠI BÀI', 'PHẦN', 'TỪ GỐC / GỢI Ý', 'ĐÁP ÁN TIẾNG ANH', 'NGHĨA TIẾNG VIỆT', 'CEFR', 'VÍ DỤ IELTS (ẨN/HIỆN)']];
    sh.getRange(1, 1, 1, 8).setValues(hdrs).setFontFamily('Segoe UI').setFontSize(10).setFontWeight('bold')
      .setBackground('#0f172a').setFontColor('#facc15').setHorizontalAlignment('center').setVerticalAlignment('middle');
    sh.setRowHeight(1, 34);
    sh.setFrozenRows(1);
    trimExtraCols_(sh, 8);

    var widths = [58, 95, 58, 215, 290, 270, 68, 260];
    widths.forEach(function (w, idx) { sh.setColumnWidth(idx + 1, w); });

    if (totalRows > 0) {
      var dataRng = sh.getRange(2, 1, totalRows, 8);
      dataRng.setFontFamily('Segoe UI').setFontSize(10).setFontColor('#111111').setVerticalAlignment('middle').setBackground('#ffffff');
      sh.getRange(2, 1, totalRows, 3).setHorizontalAlignment('center').setFontWeight('bold');
      sh.getRange(2, 4, totalRows, 3).setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);
      sh.getRange(2, 5, totalRows, 1).setFontColor('#1e3a8a').setFontWeight('bold');
      sh.getRange(2, 7, totalRows, 1).setHorizontalAlignment('center').setFontWeight('bold');
      sh.getRange(2, 8, totalRows, 1).setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP).setFontColor('#475569');

      // To mau pastel phan biet 4 loai bai & band CEFR
      var vals = dataRng.getValues(), bgs = [];
      var tpBg = { vocab: '#eff6ff', wordform: '#faf5ff', prep: '#f0fdf4', grammar: '#fff7ed' };
      var cfBg = { A2: '#f1f5f9', B1: '#e2e8f0', B2: '#dbeafe', C1: '#fef08a', C2: '#fed7aa' };
      for (var i = 0; i < vals.length; i++) {
        var tp = String(vals[i][1] || 'vocab').toLowerCase(), cf = String(vals[i][6] || 'B1').toUpperCase();
        var rowBg = (vals[i][0] % 2 === 0) ? '#fafafa' : '#ffffff';
        var fBg = rowBg;
        if (tp === 'wordform' && String(vals[i][4] || '').indexOf('|') > -1) {
          var _ec = String(vals[i][4]).split('|').filter(function (x) { return x.trim(); }).length;
          var _mc = String(vals[i][5] || '').split('|').filter(function (x) { return x.trim(); }).length;
          if (_mc !== _ec) fBg = '#fef08a';
        }
        bgs.push([rowBg, tpBg[tp] || '#ffffff', rowBg, rowBg, rowBg, fBg, cfBg[cf] || '#e2e8f0', rowBg]);
      }
      dataRng.setBackgrounds(bgs);
      dataRng.setBorder(true, true, true, true, true, true, '#cbd5e1', SpreadsheetApp.BorderStyle.SOLID);

      // Gan Dropdown khoa chuan cho cot LOAI BAI, PHAN, CEFR
      try {
        var dvType = SpreadsheetApp.newDataValidation().requireValueInList(['vocab', 'wordform', 'prep', 'grammar'], true).build();
        var dvPart = SpreadsheetApp.newDataValidation().requireValueInList(['1', '2', '0'], true).build();
        var dvCefr = SpreadsheetApp.newDataValidation().requireValueInList(['A2', 'B1', 'B2', 'C1', 'C2'], true).build();
        sh.getRange(2, 2, totalRows, 1).setDataValidation(dvType);
        sh.getRange(2, 3, totalRows, 1).setDataValidation(dvPart);
        sh.getRange(2, 7, totalRows, 1).setDataValidation(dvCefr);
      } catch (eDv) {}
    }
    try { if (!sh.getFilter()) sh.getRange(1, 1, Math.max(2, totalRows + 1), 8).createFilter(); } catch (eF) {}
    safeGroupCollapse_(sh, 8, 1);
    try { sh.setTabColor('#0284c7'); } catch (eT) {}
    return { rows: totalRows, dupsRemoved: dups };
  }

  // LAM DEP DONG BO CA 6 TAB CUA 1 KHO (STUDENTS THU GON 7 COT JSON I:O, XOA COT THUA, CLIP CHONG TRAN)
  function beautifyAllGradeTabs(gSS, doNormalizeVocab) {
    if (!gSS) return { rows: 0, dupsRemoved: 0 };
    var vbRes = beautifyVocabBank(gSS, !!doNormalizeVocab);

    var stu = gSS.getSheetByName('Students');
    if (stu) {
      trimExtraCols_(stu, 16);
      [80, 195, 65, 65, 110, 75, 85, 105, 95, 95, 95, 110, 110, 110, 110, 115].forEach(function (w, i) { stu.setColumnWidth(i + 1, w); });
      var lrS = Math.max(1, stu.getLastRow() - 1);
      if (stu.getLastRow() > 1) {
        stu.getRange(2, 1, lrS, 16).setFontFamily('Segoe UI').setFontSize(10).setVerticalAlignment('middle');
        stu.getRange(2, 9, lrS, 7).setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP).setFontColor('#64748b');
        try { stu.getRange(2, 7, lrS, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['ACTIVE', 'PAUSED', 'SIM', 'TEST'], true).build()); } catch (eV) {}
      }
      safeGroupCollapse_(stu, 9, 7);
      try { stu.setTabColor('#ea580c'); } catch (eC) {}
    }

    var specTabs = [
      { n: 'Config_LichHoc', cols: 8, ws: [185, 290, 26, 90, 58, 58, 180, 145], clipFrom: 2, color: '#0f172a' },
      { n: 'Logs', cols: 17, ws: [135, 155, 78, 175, 115, 85, 110, 55, 58, 55, 55, 55, 65, 65, 165, 210, 68], clipFrom: 16, color: '#16a34a' },
      { n: 'Ledger', cols: 8, ws: [165, 135, 78, 175, 95, 260, 95, 105], clipFrom: 6, color: '#ca8a04' },
      { n: 'Events', cols: 9, ws: [145, 135, 115, 80, 80, 90, 90, 135, 240], clipFrom: 9, color: '#7c3aed' }
    ];
    specTabs.forEach(function (sp) {
      var sh = gSS.getSheetByName(sp.n); if (!sh) return;
      trimExtraCols_(sh, sp.cols);
      sp.ws.forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });
      if (sh.getLastRow() > 1) sh.getRange(2, sp.clipFrom, sh.getLastRow() - 1, 1).setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP);
      try { sh.setTabColor(sp.color); } catch (eT2) {}
    });
    return vbRes;
  }

  function cleanAndBeautifyGrade(grade, bumpVocab) {
    var g = CoreHub.normalizeGrade(grade);
    return CoreHub.withGradeLock(g, function () {
      var gSS = CoreHub.getGradeSS(g);
      var res = beautifyAllGradeTabs(gSS, true);
      if (bumpVocab) {
        var cfgSh = gSS.getSheetByName('Config_LichHoc'), vals = cfgSh.getDataRange().getValues(), doneV = false;
        for (var i = 1; i < vals.length; i++) if (String(vals[i][0] || '').trim() === 'VOCAB_VERSION') { cfgSh.getRange(i + 1, 2).setValue('V16_' + Date.now()); doneV = true; break; }
        if (!doneV) cfgSh.getRange(Math.max(2, cfgSh.getLastRow() + 1), 1, 1, 2).setValues([['VOCAB_VERSION', 'V16_' + Date.now()]]);
      }
      try { CacheService.getScriptCache().removeAll(['S16_INIT_' + g, 'S16_COCKPIT_V1']); } catch (eC) {}
      return { status: 'ok', rows: res.rows, dupsRemoved: res.dupsRemoved, message: '🎨 Khối ' + g + ' đã chuẩn hóa & làm đẹp xong 6 Tab! VocabBank: ' + res.rows + ' dòng chuẩn (dọn ' + res.dupsRemoved + ' dòng trùng), đã thu gọn cột JSON & phát hành bản từ mới!' };
    }, 20000);
  }


  // DON SACH 100% FILE CU TRUNG LAP TRONG 02_DATA_LIVE_HK2 (CHI GIU DUNG 4 FILE DANG LINK TREN FLEET_REGISTRY!)
  function purgeOldLiveDuplicates() {
    throw new Error('Khóa xóa Drive tự động; thầy cần đối chiếu từng ID trước.');
    var fleet = CoreHub.getFleetMap(true), keepIds = {};
    ['6', '7', '8', '9'].forEach(function (g) { if (fleet[g] && fleet[g].sheetId) keepIds[String(fleet[g].sheetId).trim()] = g; });
    var liveDir = CoreHub.getOrCreateFolder(CoreHub.getRootFolder(), '02_DATA_LIVE_HK2');
    var it = liveDir.getFiles(), trashed = [], kept = [];
    while (it.hasNext()) {
      var f = it.next(), fid = f.getId(), fn = f.getName();
      if (keepIds[fid]) { kept.push('Khối ' + keepIds[fid] + ': ' + fn); }
      else { try { f.setTrashed(true); trashed.push(fn); } catch (eTr) {} }
    }
    return {
      status: 'ok', trashedCount: trashed.length, keptCount: kept.length, kept: kept, trashed: trashed,
      message: '🧹 ĐÃ DỌN SẠCH ' + trashed.length + ' FILE CŨ/TRÙNG VÀO THÙNG RÁC DRIVE! Giữ nguyên đúng ' + kept.length + ' file đang hoạt động (' + kept.join(' | ') + ').'
    };
  }

  return { parseOldSheetSmart: parseOldSheetSmart, beautifyVocabBank: beautifyVocabBank, beautifyAllGradeTabs: beautifyAllGradeTabs, cleanAndBeautifyGrade: cleanAndBeautifyGrade, purgeOldLiveDuplicates: purgeOldLiveDuplicates };
})();

function beautifyAll5GradesUI() {
  var fleet = CoreHub.getFleetMap(true), logs = [];
  S16Security.allowedGrades().forEach(function (g) {
    if (fleet[g] && fleet[g].sheetId) {
      try { var r = SheetBeautifierS16.cleanAndBeautifyGrade(g, true); logs.push('• Khối ' + g + ': ' + r.rows + ' từ (dọn ' + r.dupsRemoved + ' trùng)'); }
      catch (e) { logs.push('• Khối ' + g + ': Lỗi ' + e.message); }
    }
  });
  SpreadsheetApp.getUi().alert('🎨 HOÀN TẤT CHUẨN HÓA & LÀM ĐẸP 5 KHO!\n\n' + logs.join('\n') + '\n\n(Đã xóa sạch cột thừa, tô màu 4 môn, chia Part 1/2, gom gọn cột JSON Students & Ví dụ IELTS!)');
}

function purgeOldLiveDuplicatesUI() {
  var r = SheetBeautifierS16.purgeOldLiveDuplicates();
  SpreadsheetApp.getUi().alert(r.message);
}
