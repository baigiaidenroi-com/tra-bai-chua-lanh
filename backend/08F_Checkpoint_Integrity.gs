// Versioned data checkpoints. A restore is NOT a multi-Sheet atomic transaction.
var S16Checkpoints = (function () {
  var tabs = ['Students','VocabBank','Config_LichHoc','Logs','Ledger','Events'];
  var widths = { Students: 16, VocabBank: 8, Config_LichHoc: 8, Logs: 17, Ledger: 8, Events: 9, Global_Rules: 7 };
  function encode(value) {
    if (Object.prototype.toString.call(value) === '[object Date]') return { s16Date: value.toISOString() };
    if (Array.isArray(value)) return value.map(encode);
    return value;
  }
  function decode(value) {
    if (Array.isArray(value)) return value.map(decode);
    if (value && typeof value === 'object' && typeof value.s16Date === 'string' && Object.keys(value).length === 1) {
      var date = new Date(value.s16Date); if (!isFinite(date.getTime())) throw new Error('Ng\u00e0y trong b\u1ea3n sao kh\u00f4ng h\u1ee3p l\u1ec7.'); return date;
    }
    if (value && typeof value === 'object') throw new Error('Ki\u1ec3u \u00f4 d\u1eef li\u1ec7u kh\u00f4ng h\u1ee3p l\u1ec7.');
    if (typeof value === 'number' && !isFinite(value)) throw new Error('S\u1ed1 trong b\u1ea3n sao kh\u00f4ng h\u1ee3p l\u1ec7.');
    if (typeof value === 'string' && value.length > 50000) throw new Error('\u00d4 d\u1eef li\u1ec7u qu\u00e1 l\u1edbn.');
    return value;
  }
  function matrix(rows, name) {
    if (!Array.isArray(rows) || !rows.length || !Array.isArray(rows[0]) || rows[0].length < widths[name]) throw new Error('Thi\u1ebfu c\u1ed9t trong ' + name);
    var count = rows[0].length;
    if (rows.some(function (r) { return !Array.isArray(r) || r.length !== count; })) throw new Error('Sai k\u00edch th\u01b0\u1edbc b\u1ea3ng ' + name);
    return decode(rows);
  }
  function validate(snap) {
    if (!snap || !snap.meta || snap.meta.format !== 'S16_CP_V2' || !snap.tables || !snap.checksum) throw new Error('Ch\u1eb7n checkpoint c\u0169/thi\u1ebfu Ledger v\u00e0 Events. C\u1ea7n checkpoint V2.');
    var copy = Object.assign({}, snap); delete copy.checksum;
    if (CoreHub.sha256Hex(JSON.stringify(copy)) !== snap.checksum) throw new Error('Checksum checkpoint kh\u00f4ng kh\u1edbp.');
    var out = {}; tabs.forEach(function (name) { out[name] = matrix(snap.tables[name], name); });
    out.Global_Rules = matrix(snap.globalRules, 'Global_Rules'); return out;
  }
  function create(grade, note, folder) {
    return CoreHub.withGradeLock(grade, function () {
      var ss = CoreHub.getGradeSS(grade), master = CoreHub.getMasterSS(), data = {};
      tabs.forEach(function (name) {
        var sh = ss.getSheetByName(name); if (!sh) throw new Error('Thi\u1ebfu b\u1ea3ng ' + name);
        data[name] = encode(sh.getDataRange().getValues());
      });
      var snap = { meta: { format: 'S16_CP_V2', grade: grade, sheetId: ss.getId(), masterId: master.getId(), version: S16_META.clientVersion, buildId: S16_META.buildId, created: new Date().toISOString(), note: String(note || '').slice(0,120) }, tables: data, globalRules: encode(master.getSheetByName('Global_Rules').getDataRange().getValues()) };
      snap.checksum = CoreHub.sha256Hex(JSON.stringify(snap)); validate(snap);
      var raw = JSON.stringify(snap); if (raw.length > 8000000) throw new Error('Checkpoint v\u01b0\u1ee3t 8 MB k\u00fd t\u1ef1; c\u1ea7n sao l\u01b0u b\u1eb1ng b\u1ea3n sao Google Sheet.');
      var name = 'CP_' + grade + '_' + Utilities.formatDate(new Date(), S16_META.tz, 'yyyyMMdd_HHmmss') + '_' + Utilities.getUuid().slice(0,8) + '.json';
      var file = folder.createFile(name, raw, MimeType.PLAIN_TEXT);
      var back = JSON.parse(file.getBlob().getDataAsString('UTF-8')); validate(back);
      if (back.checksum !== snap.checksum) throw new Error('Kh\u00f4ng x\u00e1c minh \u0111\u01b0\u1ee3c checkpoint sau khi ghi.');
      return { status: 'ok', fileId: file.getId(), name: name, url: file.getUrl(), sizeKB: +(file.getSize()/1024).toFixed(1), checksum: snap.checksum, message: '\u0110\u00e3 sao l\u01b0u V2 \u0111\u1ee7 6 b\u1ea3ng v\u00e0 ki\u1ec3m tra l\u1ea1i checksum. T\u1ec7p Drive tham chi\u1ebfu, Properties v\u00e0 trigger ph\u1ea3i sao l\u01b0u ri\u00eang.' };
    });
  }
  function restore(fileId, scope, folder) {
    return CoreHub.withGradeLock('SANDBOX', function () {
      var sc = String(scope || 'RULES').toUpperCase();
      if (!/^(RULES|GRADE|ALL)$/.test(sc)) throw new Error('Ph\u1ea1m vi kh\u00f4i ph\u1ee5c kh\u00f4ng h\u1ee3p l\u1ec7.');
      var file = DriveApp.getFileById(String(fileId || '')), parents = file.getParents(), owned = false;
      while (parents.hasNext()) if (parents.next().getId() === folder.getId()) owned = true;
      if (!owned || file.getSize() > 16000000) throw new Error('T\u1ec7p kh\u00f4ng thu\u1ed9c kho checkpoint ho\u1eb7c qu\u00e1 l\u1edbn.');
      var snap = JSON.parse(file.getBlob().getDataAsString('UTF-8')), decoded = validate(snap), grade = snap.meta.grade;
      S16Security.assertGrade(grade);
      var ss = CoreHub.getGradeSS(grade), master = CoreHub.getMasterSS(), fleet = CoreHub.getFleetMap(true);
      if (snap.meta.sheetId !== ss.getId() || snap.meta.masterId !== master.getId()) throw new Error('Checkpoint kh\u00f4ng thu\u1ed9c \u0111\u00fang Master/kho hi\u1ec7n t\u1ea1i.');
      var required = sc === 'GRADE' ? [grade] : Object.keys(fleet);
      if (required.some(function (g) { return !fleet[g] || fleet[g].status !== 'MAINTENANCE'; })) throw new Error('C\u1ea7n MAINTENANCE: kh\u1ed1i kh\u00f4i ph\u1ee5c, ho\u1eb7c t\u1ea5t c\u1ea3 kh\u1ed1i khi thay lu\u1eadt chung.');
      var backup = create(grade, 'AUTO_PRE_RESTORE_' + sc, folder);
      // Revoke every session before any write. Keep MAINTENANCE even after success.
      PropertiesService.getScriptProperties().setProperty('S16_EPOCH_BOOT', 'RESTORE_' + Utilities.getUuid());
      var names = sc === 'RULES' ? [] : tabs.slice();
      if (sc !== 'GRADE') names.push('Global_Rules');
      try {
        names.forEach(function (name) {
          var sh = (name === 'Global_Rules' ? master : ss).getSheetByName(name), rows = decoded[name];
          if (!sh) throw new Error('Thi\u1ebfu b\u1ea3ng \u0111\u00edch ' + name);
          var vals = rows.map(function (r) { return r.map(function (v) { return typeof v === 'string' && v[0] === '=' ? "'" + v : v; }); });
          if (sh.getMaxRows() < vals.length) sh.insertRowsAfter(sh.getMaxRows(), vals.length-sh.getMaxRows());
          if (sh.getMaxColumns() < vals[0].length) sh.insertColumnsAfter(sh.getMaxColumns(), vals[0].length-sh.getMaxColumns());
          sh.clearContents(); sh.getRange(1,1,vals.length,vals[0].length).setValues(vals); SpreadsheetApp.flush();
          var check = sh.getRange(1,1,vals.length,vals[0].length).getValues();
          if (JSON.stringify(encode(check)) !== JSON.stringify(encode(rows))) throw new Error('Sai l\u1ec7ch sau ghi b\u1ea3ng ' + name);
        });
        CoreHub.invalidateFleetCache();
        var rmKs = ['S16_INIT_' + grade, 'S16_DASH_' + grade, 'S16_GLOBAL_RULES_V1', 'S16_COCKPIT_V1'];
        if (sc !== 'GRADE') S16_META.validGrades.forEach(function (vg) { rmKs.push('S16_INIT_' + vg); });
        CacheService.getScriptCache().removeAll(rmKs);
        return { status: 'ok', backupId: backup.fileId, message: 'Kh\u00f4i ph\u1ee5c \u0111\u00e3 ghi v\u00e0 \u0111\u1ed1i chi\u1ebfu. V\u1eabn GI\u1eee MAINTENANCE; th\u1ea7y \u0111\u1ed1i so\u00e1t v\u00e0 \u0111\u0103ng nh\u1eadp l\u1ea1i tr\u01b0\u1edbc khi m\u1edf.' };
      } catch (err) { throw new Error('KH\u00d4I PH\u1ee4C CH\u01afA HO\u00c0N T\u1ea4T. Gi\u1eef MAINTENANCE, d\u1eebng trigger. B\u1ea3n tr\u01b0\u1edbc ghi: ' + backup.fileId + '. ' + err.message); }
    }, 15000);
  }
  function restoreSandboxAutoTest(fileId, folder) {
    return CoreHub.withGradeLock('SANDBOX', function () {
      var file = DriveApp.getFileById(String(fileId || '')), parents = file.getParents(), owned = false;
      while (parents.hasNext()) if (parents.next().getId() === folder.getId()) owned = true;
      if (!owned || file.getSize() > 16000000) throw new Error('Tep snapshot SANDBOX khong hop le.');
      var snap = JSON.parse(file.getBlob().getDataAsString('UTF-8')), decoded = validate(snap);
      if (!snap.meta || snap.meta.grade !== 'SANDBOX' || snap.meta.note !== 'AUTO_TEST_SANDBOX_PRE') {
        throw new Error('Chi cho phep hoan nguyen tu dong bang snapshot AUTO_TEST_SANDBOX_PRE tren SANDBOX!');
      }
      var ss = CoreHub.getGradeSS('SANDBOX'), master = CoreHub.getMasterSS();
      if (snap.meta.sheetId !== ss.getId() || snap.meta.masterId !== master.getId()) throw new Error('Snapshot khong khop SANDBOX hien tai.');
      tabs.forEach(function (name) {
        var sh = ss.getSheetByName(name), rows = decoded[name];
        if (!sh || !rows || !rows.length) return;
        var vals = rows.map(function (r) { return r.map(function (v) { return typeof v === 'string' && v[0] === '=' ? "'" + v : v; }); });
        if (sh.getMaxRows() < vals.length) sh.insertRowsAfter(sh.getMaxRows(), vals.length - sh.getMaxRows());
        if (sh.getMaxColumns() < vals[0].length) sh.insertColumnsAfter(sh.getMaxColumns(), vals[0].length - sh.getMaxColumns());
        sh.clearContents(); sh.getRange(1, 1, vals.length, vals[0].length).setValues(vals);
      });
      SpreadsheetApp.flush();
      try { file.setTrashed(true); } catch (eT) {}
      CoreHub.invalidateFleetCache();
      try { CacheService.getScriptCache().removeAll(['S16_INIT_SANDBOX', 'S16_DASH_SANDBOX', 'S16_COCKPIT_V1']); } catch (eC) {}
      return { status: 'ok', restoredTabs: tabs.length, message: 'Da hoan nguyen sach se 6 tab SANDBOX ve dung nguyen trang truoc khi test!' };
    }, 15000);
  }
  return { create: create, restore: restore, restoreSandboxAutoTest: restoreSandboxAutoTest, validate: validate, encode: encode, decode: decode };
})();
