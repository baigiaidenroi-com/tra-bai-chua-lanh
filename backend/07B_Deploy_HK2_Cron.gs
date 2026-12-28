// =========================================================================
// FILE: 07B_Deploy_HK2_Cron.gs
// DU AN: TRA BAI CHUA LANH S16 (V10.0-P1 — TACH TU 07_Admin_Deploy_HK2.gs)
// =========================================================================
// DEPLOY S16: PRE-FLIGHT GATE + 1-CLICK GITHUB API + ROLLBACK 10S + HK2 RESET
// =========================================================================
var DeployS16 = (function () {
  function ghRequest_(repo, path, method, bodyObj) {
    var tk = PropertiesService.getScriptProperties().getProperty('S16_GITHUB_TOKEN');
    if (!tk) throw new Error('Chưa cấu hình S16_GITHUB_TOKEN! Vào menu TRẢ BÀI S16 -> Mục 3 để lưu Token.');
    var opt = { method: method || 'get', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + tk, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' } };
    if (bodyObj) { opt.contentType = 'application/json'; opt.payload = JSON.stringify(bodyObj); }
    var resp = UrlFetchApp.fetch('https://api.github.com/repos/' + repo + '/contents/' + path, opt);
    return { code: resp.getResponseCode(), data: CoreHub.safeJsonParse(resp.getContentText(), {}) };
  }

  function ghPutFile_(repo, path, contentUtf8, commitMsg) {
    var cur = ghRequest_(repo, path, 'get', null), body = { message: commitMsg, content: Utilities.base64Encode(Utilities.newBlob(contentUtf8, 'text/html', path).getBytes()) };
    if (cur.code === 200 && cur.data && cur.data.sha) body.sha = cur.data.sha;
    var put = ghRequest_(repo, path, 'put', body);
    if (put.code !== 200 && put.code !== 201) throw new Error('GitHub API lỗi (' + put.code + '): ' + (put.data.message || ''));
    return put.data;
  }

  function preflightGate() {
    var rulesPay = RulesS16.getAdminPayload(), p1 = runPhase1SmokeTest();
    var ok = p1.failed === 0 && rulesPay.ev.safe;
    return { status: 'ok', readyForLive: false, localChecksPassed: ok, manualApprovalRequired: true, summary: 'Readiness: ' + p1.passed + '/' + p1.total + ' | EV: ' + rulesPay.ev.evPct + '% | Chưa duyệt LIVE.', p1: p1, ev: rulesPay.ev };
  }

  function promoteSandboxToLive_(repo, note) {
    throw new Error('Phát hành cũ đã khóa. Dùng quy trình nghiệm thu GitHub/Vercel trong hướng dẫn A-Z.');
    var sb = ghRequest_(repo, 'sandbox.html', 'get', null);
    if (sb.code !== 200 || !sb.data.content) throw new Error('Không đọc được sandbox.html trên repo ' + repo);
    var rawHtml = Utilities.newBlob(Utilities.base64Decode(String(sb.data.content).replace(/\s+/g, ''))).getDataAsString('UTF-8');
    if (CoreHub.detectSecretLeak(rawHtml, 'index.html').length) throw new Error('CHẶN BẢO MẬT: Phát hiện rò rỉ khóa bí mật trong HTML!');

    // Sao luu index.html cu de Rollback trong 10 giay
    var oldLive = ghRequest_(repo, 'index.html', 'get', null), bkPath = '';
    if (oldLive.code === 200 && oldLive.data.content) {
      var oldHtml = Utilities.newBlob(Utilities.base64Decode(String(oldLive.data.content).replace(/\s+/g, ''))).getDataAsString('UTF-8');
      bkPath = 'backup_index_' + Utilities.formatDate(CoreHub.nowVN(), S16_META.tz, 'yyyyMMdd_HHmm') + '.html';
      ghPutFile_(repo, bkPath, oldHtml, 'Auto-backup truoc khi len Live (' + S16_META.buildId + ')');
      PropertiesService.getScriptProperties().setProperty('S16_LAST_BACKUP_HTML', bkPath);
    }
    var liveHtml = rawHtml.replace(/__ENV_MODE__/g, 'LIVE').replace(/ENV_MODE\s*:\s*['"]SANDBOX['"]/g, "ENV_MODE: 'LIVE'");
    ghPutFile_(repo, 'index.html', liveHtml, '1-Click Promote Live: ' + (note || S16_META.buildId));
    var relSh = CoreHub.getMasterSS().getSheetByName('Release_Log');
    if (relSh) relSh.appendRow(['REL_' + Date.now(), CoreHub.nowVN(), S16_META.buildId, S16_META.clientVersion, 'LIVE', 'PASS', (note || '') + (bkPath ? (' | Backup: ' + bkPath) : '')]);
    return { status: 'ok', backupPath: bkPath, message: 'ĐÃ PHÁT HÀNH LÊN LIVE (index.html) THÀNH CÔNG! Đã lưu bản dự phòng Rollback: ' + bkPath };
  }

  function rollbackLive_(repo) {
    throw new Error('Quay lui HTML riêng lẻ không an toàn. Khôi phục đồng bộ frontend, GAS và dữ liệu theo hướng dẫn.');
    var bkPath = PropertiesService.getScriptProperties().getProperty('S16_LAST_BACKUP_HTML');
    if (!bkPath) throw new Error('Chưa có bản backup index.html nào để quay lùi!');
    var bk = ghRequest_(repo, bkPath, 'get', null);
    if (bk.code !== 200 || !bk.data.content) throw new Error('Không tìm thấy file dự phòng: ' + bkPath);
    ghPutFile_(repo, 'index.html', Utilities.newBlob(Utilities.base64Decode(String(bk.data.content).replace(/\s+/g, ''))).getDataAsString('UTF-8'), 'ROLLBACK 10s ve ban ' + bkPath);
    return { status: 'ok', message: 'Đã quay lùi index.html về bản an toàn [' + bkPath + ']!' };
  }

  // CHUYEN GIAO HK2 CLEAN SLATE: SAO LUU HK1 -> TAO KHO HK2 6 TAB -> GIU TEN/PIN/ZALO/VANG>=0 -> XOA BALO -> OPENING_HK2
  function hk2CleanSlateGrade(grade, oldHk1UrlOrId, newSeasonId) {
    var g = CoreHub.normalizeGrade(grade), season = String(newSeasonId || 'HK2_2026_2027').trim();
    if (g === 'SANDBOX') throw new Error('Không chạy HK2 Clean Slate trên SANDBOX!');
    var raw = String(oldHk1UrlOrId || '').trim();
    var srcSS = raw.indexOf('http') === 0 ? SpreadsheetApp.openByUrl(raw) : SpreadsheetApp.openById(raw);
    var archDir = CoreHub.getOrCreateFolder(CoreHub.getRootFolder(), S16_META.archiveFolderName);
    var coldCopy = DriveApp.getFileById(srcSS.getId()).makeCopy('ARCHIVE_HK1_KHOI_' + g + '_' + CoreHub.todayKeyCompact(), archDir);

    var newSS = SpreadsheetApp.create('DATA_KHOI_' + g + '_' + season);
    DriveApp.getFileById(newSS.getId()).moveTo(CoreHub.getOrCreateFolder(CoreHub.getRootFolder(), '02_DATA_LIVE_HK2'));
    SchemaManager.ensureGradeTabs(newSS, g, season);

    var oldStu = srcSS.getSheetByName('Students') || srcSS.getSheetByName('students');
    var stuRows = [], ledRows = [], zeroedCount = 0, tNow = CoreHub.nowVN(), emptyMem = '{"vocab":[],"prep":[],"wordform":[]}';
    if (oldStu && oldStu.getLastRow() > 1) {
      var d = oldStu.getDataRange().getValues(), h = d[0].map(function (x) { return String(x || '').trim().toLowerCase(); });
      var findC = function (arr, fb) { for (var i = 0; i < h.length; i++) for (var j = 0; j < arr.length; j++) if (h[i].indexOf(arr[j]) > -1) return i; return fb; };
      var iId = findC(['mã hs', 'id'], 0), iNm = findC(['họ và tên', 'họ tên', 'ho_ten', 'name'], 1), iPin = findC(['mật khẩu', 'pin', 'pass'], 2);
      var iLop = findC(['lớp', 'lop'], 3), iGold = findC(['tổng vàng', 'tong_vang', 'gold'], 4), iZalo = findC(['zalo'], -1), iStart = findC(['unit bắt đầu', 'unit_bat_dau'], -1);

      for (var r = 1; r < d.length; r++) {
        var sid = String(d[r][iId] || '').trim().toUpperCase(), sname = String(d[r][iNm] || '').trim();
        if (!sid || !sname || sid.indexOf('TEST') === 0 || sid.indexOf('SIM_') === 0) continue;
        var pin = String(d[r][iPin] || '').trim(), lop = String(d[r][iLop] || '').trim();
        var zalo = iZalo > -1 ? String(d[r][iZalo] || '').trim().replace(/^([35789]\d{8})$/, '0$1') : '';
        var startU = season.toUpperCase().indexOf('HK2') > -1 ? 7 : (iStart > -1 ? (parseInt(d[r][iStart], 10) || 1) : 1);
        var rawG = Math.round(parseFloat(String(d[r][iGold] || '0').replace(/[^\d.\-]/g, '')) || 0);
        var cleanG = (sid === 'T11') ? 0 : Math.max(0, rawG);
        if (sid !== 'T11' && rawG < 0) zeroedCount++;
        // XOA SACH BALO ({}), SO DEN, KY UC, COT KHOA NGAY
        stuRows.push([sid, sname, pin, lop, zalo, startU, 'ACTIVE', cleanG, '', '', '', '{}', '{}', '{"errors":[],"fixed":[]}', emptyMem, '']);
        if (sid !== 'T11') {
          ledRows.push(['OPENING_' + season + '_' + sid, tNow, sid, sname, 'OPENING', rawG < 0 ? ('Xóa nợ âm (' + rawG + 'V -> 0V) đầu ' + season) : ('Số dư kết chuyển từ HK1 sang ' + season), cleanG, cleanG]);
        }
      }
    }
    var nStu = newSS.getSheetByName('Students'), nLed = newSS.getSheetByName('Ledger');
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

    // Gan vao Fleet_Registry tren Master Brain
    var mSS = CoreHub.getMasterSS(), flSh = mSS.getSheetByName('Fleet_Registry'), F = COL_MAP.FLEET, fv = flSh.getDataRange().getValues();
    for (var k = 1; k < fv.length; k++) {
      if (CoreHub.normalizeGrade(fv[k][F.GRADE]) === g) {
        flSh.getRange(k + 1, F.SHEET_ID + 1).setValue(newSS.getId());
        flSh.getRange(k + 1, F.SHEET_URL + 1).setValue(newSS.getUrl());
        flSh.getRange(k + 1, F.SEASON_ID + 1).setValue(season);
        flSh.getRange(k + 1, F.ARCHIVE_URL + 1).setValue(coldCopy.getUrl());
        break;
      }
    }
    CoreHub.invalidateFleetCache();
    return { status: 'ok', grade: g, seasonId: season, students: stuRows.length, zeroedDebtStudents: zeroedCount, newSheetUrl: newSS.getUrl(), archiveUrl: coldCopy.getUrl(), message: 'Khối ' + g + ' sẵn sàng ' + season + ': ' + stuRows.length + ' HS (' + zeroedCount + ' HS âm Vàng về 0), Balo đã xóa sạch, Ledger khớp 100%!' };
  }

  function organizeSingleGrade(grade, oldUrl, seasonId) {
    var g = CoreHub.normalizeGrade(grade), season = String(seasonId || 'HK2_2026_2027').trim();
    var rootDir = CoreHub.getRootFolder(), dirMaster = CoreHub.getOrCreateFolder(rootDir, '00_MASTER_BRAIN'), dirSb = CoreHub.getOrCreateFolder(rootDir, '01_SANDBOX_THU_NGHIEM'), dirLive = CoreHub.getOrCreateFolder(rootDir, '02_DATA_LIVE_HK2');
    CoreHub.getOrCreateFolder(rootDir, S16_META.archiveFolderName); CoreHub.getOrCreateFolder(rootDir, S16_META.vaultFolderName);
    var mSS = CoreHub.getMasterSS(); SchemaManager.ensureMasterTabs(mSS);
    try { DriveApp.getFileById(mSS.getId()).moveTo(dirMaster); } catch (e) {}

    var cleanOld = String(oldUrl || '').trim();
    if (g !== 'SANDBOX' && cleanOld) {
      var resHk = hk2CleanSlateGrade(g, cleanOld, season);
      return { status: 'ok', grade: g, folderUrl: rootDir.getUrl(), message: resHk.message };
    }
    var fleet = CoreHub.getFleetMap(true), rec = fleet[g] || {}, ss = null;
    if (rec.sheetId) { try { ss = SpreadsheetApp.openById(rec.sheetId); } catch (e) { ss = null; } }
    var targetDir = (g === 'SANDBOX') ? dirSb : dirLive;
    var targetName = (g === 'SANDBOX') ? 'DATA_SANDBOX_S16' : ('DATA_KHOI_' + g + '_' + season);
    if (!ss) {
      var it = targetDir.getFilesByName(targetName);
      if (it.hasNext()) ss = SpreadsheetApp.openById(it.next().getId());
      else ss = SpreadsheetApp.create(targetName);
    }
    try { DriveApp.getFileById(ss.getId()).moveTo(targetDir); } catch (e) {}
    SchemaManager.ensureGradeTabs(ss, g, g === 'SANDBOX' ? (season + '_SANDBOX') : season);
    var flSh = mSS.getSheetByName('Fleet_Registry'), F = COL_MAP.FLEET, fv = flSh.getDataRange().getValues();
    for (var r = 1; r < fv.length; r++) {
      if (CoreHub.normalizeGrade(fv[r][F.GRADE]) === g) {
        flSh.getRange(r + 1, F.SHEET_ID + 1).setValue(ss.getId());
        flSh.getRange(r + 1, F.SHEET_URL + 1).setValue(ss.getUrl());
        flSh.getRange(r + 1, F.SEASON_ID + 1).setValue(g === 'SANDBOX' ? (season + '_SANDBOX') : season);
        break;
      }
    }
    CoreHub.invalidateFleetCache();
    return { status: 'ok', grade: g, folderUrl: rootDir.getUrl(), sheetUrl: ss.getUrl(), message: (g === 'SANDBOX' ? 'Sandbox' : ('Khối ' + g)) + ' đã sẵn sàng trong [app TRA BAI NEW 2k7]!' };
  }

  function importVocabFromOldSheet(grade, oldUrlOrId) {
    var g = CoreHub.normalizeGrade(grade), raw = String(oldUrlOrId || '').trim();
    if (!raw) throw new Error('Vui lòng dán Link hoặc ID file Sheet HK1 cũ!');
    var srcSS = raw.indexOf('http') === 0 ? SpreadsheetApp.openByUrl(raw) : SpreadsheetApp.openById(raw);
    var dstSS = CoreHub.getGradeSS(g), curC = SchemaManager.readGradeConfig(dstSS), sStart = parseInt(curC.SEMESTER_START_UNIT, 10) || 7;
    var parsed = (typeof SheetBeautifierS16 !== 'undefined') ? SheetBeautifierS16.parseOldSheetSmart(srcSS, sStart) : null;
    if (!parsed || !parsed.vocabRows.length) throw new Error('Không thấy dữ liệu từ vựng hợp lệ trong file cũ!');
    var out = parsed.vocabRows, maxU = Math.max(parsed.maxUnit || 1, sStart);
    CoreHub.withGradeLock(g, function () { var dstBank = dstSS.getSheetByName('VocabBank'); if (dstBank.getLastRow() > 1) dstBank.getRange(2, 1, dstBank.getLastRow() - 1, 8).clearContent(); dstBank.getRange(2, 1, out.length, 8).setValues(out); SheetBeautifierS16.beautifyVocabBank(dstSS, false); }, 15000);
    if (parsed.cleanBaoBai || parsed.noteManual) {
      AdminS16.handleAction(g, { cmd: 'saveGradeConfig', semesterStartUnit: sStart, maxUnit: maxU, targetUnit: maxU, baoBai: parsed.cleanBaoBai || '', noteManual: parsed.noteManual || '', bumpVocab: true });
    }
    return { status: 'ok', grade: g, count: out.length, maxUnit: maxU, dupsRemoved: parsed.dupsRemoved || 0, message: 'Khối ' + g + ': Đã hút & chuẩn hóa ' + out.length + ' từ vựng (dọn ' + (parsed.dupsRemoved || 0) + ' trùng, đến Unit ' + maxU + ') + Báo Bài sang kho HK2!' };
  }

  function dedupeDriveFolders() {
    throw new Error('Khóa tự xóa tệp Drive: cần đối chiếu từng ID và bản sao lưu.');
    var rootDir = CoreHub.getRootFolder(), fleet = CoreHub.getFleetMap(true), keepIds = {}, trashedLive = 0, trashedArch = 0;
    Object.keys(fleet).forEach(function (g) { if (fleet[g] && fleet[g].sheetId) keepIds[fleet[g].sheetId] = true; });
    var itL = CoreHub.getOrCreateFolder(rootDir, '02_DATA_LIVE_HK2').getFiles();
    while (itL.hasNext()) { var fl = itL.next(); if (!keepIds[fl.getId()]) { fl.setTrashed(true); trashedLive++; } }
    var itA = CoreHub.getOrCreateFolder(rootDir, S16_META.archiveFolderName).getFiles(), seenArch = {};
    while (itA.hasNext()) { var fa = itA.next(), nm = fa.getName(); if (seenArch[nm]) { fa.setTrashed(true); trashedArch++; } else seenArch[nm] = true; }
    return { status: 'ok', folderUrl: rootDir.getUrl(), trashedLive: trashedLive, trashedArch: trashedArch, message: 'Đã dọn sạch ' + trashedLive + ' file Live trùng (giữ đúng 4 file đang nối trên Fleet_Registry) và ' + trashedArch + ' file Archive trùng!' };
  }

  function organizeWorkspace1Click(oldLinksMap, seasonId) {
    var msgs = [], rootUrl = '';
    S16Security.allowedGrades().forEach(function (g) { var r = organizeSingleGrade(g, (oldLinksMap && oldLinksMap[g]) || '', seasonId); rootUrl = r.folderUrl; msgs.push(r.message); });
    return { status: 'ok', folderUrl: rootUrl, summary: msgs.join(' | '), message: 'Đã tổ chức xong cây thư mục [app TRA BAI NEW 2k7]!' };
  }

  function handleAction(grade, params) {
    var cmd = String(params.cmd || '');
    var repo = String(params.repo || PropertiesService.getScriptProperties().getProperty('S16_GITHUB_REPO') || '').trim();
    if (params.repo) PropertiesService.getScriptProperties().setProperty('S16_GITHUB_REPO', repo);
    if (cmd === 'preflightGate') return preflightGate(); if (cmd === 'dedupeDrive') return dedupeDriveFolders();
    if (cmd === 'purgeOldLiveDuplicates' && typeof SheetBeautifierS16 !== 'undefined') return SheetBeautifierS16.purgeOldLiveDuplicates();
    if (cmd === 'pushSandbox') { if (!repo || !params.html) throw new Error('Thiếu repo/HTML!'); ghPutFile_(repo, 'sandbox.html', params.html, 'Push sandbox.html (' + S16_META.buildId + ')'); return { status: 'ok', message: 'Đã đẩy sandbox.html lên GitHub!' }; }
    if (cmd === 'promoteLive') { if (!repo) throw new Error('Chưa nhập kho GitHub!'); return promoteSandboxToLive_(repo, params.note); }
    if (cmd === 'rollbackLive') { if (!repo) throw new Error('Chưa nhập kho GitHub!'); return rollbackLive_(repo); }
    if (cmd === 'hk2CleanSlate') return hk2CleanSlateGrade(grade, params.oldSheetUrl, params.seasonId);
    if (cmd === 'organizeSingleGrade') return organizeSingleGrade(params.targetGrade || grade, params.oldSheetUrl || '', params.seasonId);
    if (cmd === 'importVocabFromOld') return importVocabFromOldSheet(params.targetGrade || grade, params.oldSheetUrl);
    if (cmd === 'organizeWorkspace') return organizeWorkspace1Click(params.oldLinks || {}, params.seasonId);
    if (cmd === 'saveOldLinks' && typeof MigrationS16 !== 'undefined') return MigrationS16.saveOldLinks(params.oldLinks || {}, params.seasonId);
    if (cmd === 'getOldLinks' && typeof MigrationS16 !== 'undefined') return MigrationS16.getOldLinks();
    if (cmd === 'dryRunAuditGrade' && typeof MigrationS16 !== 'undefined') return MigrationS16.dryRunAuditGrade(params.targetGrade || grade, params.oldSheetUrl);
    if (cmd === 'migrateGradeAutoAZ' && typeof MigrationS16 !== 'undefined') return MigrationS16.migrateGradeAutoAZ(params.targetGrade || grade, params.oldSheetUrl, params.seasonId);
    if (cmd === 'mirrorRealToSandbox' && typeof MigrationS16 !== 'undefined') return MigrationS16.mirrorRealToSandbox(params.sourceGrade || 'ALL');
    if (cmd === 'getSandboxPersonas' && typeof MigrationS16 !== 'undefined') return MigrationS16.getSandboxPersonas();
    return { status: 'error', message: 'Lệnh deployAction không hợp lệ: ' + cmd };
  }

  return { preflightGate: preflightGate, hk2CleanSlateGrade: hk2CleanSlateGrade, organizeSingleGrade: organizeSingleGrade, dedupeDriveFolders: dedupeDriveFolders, organizeWorkspace1Click: organizeWorkspace1Click, handleAction: handleAction };
})();
// =========================================================================
// LICH CHAY NGAM (CACHE 10 PHUT & DON KHO 2H00 SANG) + MENU HK2
// =========================================================================
function cronRefreshAllCaches10m() {
  var fleet = CoreHub.getFleetMap(true);
  S16Security.allowedGrades().forEach(function (g) { if (fleet[g] && fleet[g].sheetId && fleet[g].status !== 'MAINTENANCE') CoreHub.withGradeLock(g, function () { ReportsS16.rebuildDashboardCache(g); }); });
}

function cronNightlyHousekeeping2am() {
  // Non-destructive audit: never erase financial history or replay protection.
  var summary = [];
  S16Security.allowedGrades().forEach(function (g) {
    CoreHub.withGradeLock(g, function () {
      var ss = CoreHub.getGradeSS(g), counts = {};
      ['Events','Ledger','Logs'].forEach(function (name) { var sh = ss.getSheetByName(name); counts[name] = sh ? sh.getLastRow() - 1 : 0; });
      summary.push({ grade: g, rows: counts, retention: 'KEEP_ALL' });
    });
  });
  console.log(JSON.stringify({ audit: 'RETENTION', summary: summary }));
  return summary;
}

function cronBuildDailyErrorDigest1am() {
  if (typeof ErrorTelemetryS16 !== 'undefined') {
    try { ErrorTelemetryS16.buildDailyErrorDigest('', 'CRON_1AM'); } catch (e) {}
  }
}

function setupS16Triggers() {
  ScriptApp.getProjectTriggers().forEach(function (t) { var fn = t.getHandlerFunction(); if (fn === 'cronRefreshAllCaches10m' || fn === 'cronBuildDailyErrorDigest1am' || fn === 'cronNightlyHousekeeping2am') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('cronRefreshAllCaches10m').timeBased().everyMinutes(10).create();
  ScriptApp.newTrigger('cronBuildDailyErrorDigest1am').timeBased().atHour(1).everyDays(1).create();
  ScriptApp.newTrigger('cronNightlyHousekeeping2am').timeBased().atHour(2).everyDays(1).create();
  SpreadsheetApp.getUi().alert('Đã cài đặt xong 3 lịch chạy ngầm:\n1. Cache 4 khối mỗi 10 phút\n2. Tổng hợp Log Lỗi 4 khối lúc 01h00 sáng hàng ngày\n3. Dọn kho tự động 02h00 sáng hàng ngày.');
}

function openHk2CleanSlateUI() {
  var ui = SpreadsheetApp.getUi();
  var r1 = ui.prompt('CHUYỂN GIAO HK2 (1/3)', 'Nhập Khối cần chuyển (6, 7, 8 hoặc 9):', ui.ButtonSet.OK_CANCEL); if (r1.getSelectedButton() !== ui.Button.OK) return;
  var g = CoreHub.normalizeGrade(r1.getResponseText());
  var r2 = ui.prompt('CHUYỂN GIAO HK2 (2/3)', 'Dán Link/ID Sheet HK1 cũ của Khối ' + g + ':', ui.ButtonSet.OK_CANCEL); if (r2.getSelectedButton() !== ui.Button.OK) return;
  var r3 = ui.prompt('CHUYỂN GIAO HK2 (3/3)', 'Mã học kỳ mới SEASON_ID (VD: HK2_2026_2027):', ui.ButtonSet.OK_CANCEL); if (r3.getSelectedButton() !== ui.Button.OK) return;
  var res = DeployS16.hk2CleanSlateGrade(g, r2.getResponseText(), r3.getResponseText());
  ui.alert(res.message + '\nFile HK2 mới: ' + res.newSheetUrl + '\nSao lưu HK1: ' + res.archiveUrl);
}

function organizeAllFoldersAndFleet1ClickUI() {
  var res = DeployS16.organizeWorkspace1Click({}, 'HK2_2026_2027');
  SpreadsheetApp.getUi().alert(res.message + '\n\n' + res.summary + '\n\nLink thư mục gốc Google Drive:\n' + res.folderUrl);
}
