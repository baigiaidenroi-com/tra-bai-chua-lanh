// Durable request journal inside Events; AUDIT_* entries must not be pruned.
var S16Operations = (function () {
  function canonical(value) {
    if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
    if (value && typeof value === 'object') return '{' + Object.keys(value).sort().filter(function (k) {
      return !/^(adminToken|studentToken|parentToken|loginCode|password|pin|_t|_request|requestId|txId)$/.test(k);
    }).map(function (k) { return JSON.stringify(k) + ':' + canonical(value[k]); }).join(',') + '}';
    return JSON.stringify(value);
  }
  function records(gSS, type) {
    var sh = gSS.getSheetByName(CoreHub.SHEET_NAMES.EVENTS), E = COL_MAP.EVENTS;
    if (!sh) throw new Error('Thi\u1ebfu b\u1ea3ng Events.');
    var vals = sh.getDataRange().getValues(), out = [];
    for (var i = 1; i < vals.length; i++) if (String(vals[i][E.TYPE]) === type) out.push({ row: i + 1, id: String(vals[i][E.ID]), sid: String(vals[i][E.SENDER]), state: String(vals[i][E.STATE]), data: CoreHub.safeJsonParse(CoreHub.safeReadVault(vals[i][E.PAYLOAD]), null) });
    return out;
  }
  function add(gSS, type, id, sid, state, data) {
    var sh = gSS.getSheetByName(CoreHub.SHEET_NAMES.EVENTS), row = sh.getLastRow() + 1;
    sh.getRange(row, 1, 1, 9).setValues([[id, CoreHub.nowVN(), type, sid, sid, 'PRIVATE', state, '', '{}']]);
    CoreHub.safeWriteVault(sh, row, COL_MAP.EVENTS.PAYLOAD + 1, JSON.stringify(data), 'AUDIT_' + id);
    SpreadsheetApp.flush(); return row;
  }
  function save(gSS, row, state, data) {
    var sh = gSS.getSheetByName(CoreHub.SHEET_NAMES.EVENTS);
    CoreHub.safeWriteVault(sh, row, COL_MAP.EVENTS.PAYLOAD + 1, JSON.stringify(data), 'AUDIT_RESULT');
    sh.getRange(row, COL_MAP.EVENTS.STATE + 1).setValue(state); SpreadsheetApp.flush();
  }
  function run(grade, p, fn, preflight, authorize) {
    return CoreHub.withGradeLock(grade, function () {
      if (authorize) authorize();
      var sid = String(p.studentId || 'ADMIN').trim().toUpperCase();
      var key = String(p.txId || p.requestId || '');
      if (!/^[A-Za-z0-9_.:-]{8,160}$/.test(key)) throw new Error('Thi\u1ebfu m\u00e3 giao d\u1ecbch h\u1ee3p l\u1ec7. H\u00e3y t\u1ea3i l\u1ea1i b\u1ea3n \u1ee9ng d\u1ee5ng m\u1edbi.');
      var gSS = CoreHub.getGradeSS(grade), id = 'REQ_' + CoreHub.sha256Hex(sid + '|' + key);
      var hash = CoreHub.sha256Hex(canonical(p)), all = records(gSS, 'AUDIT_REQUEST');
      var old = all.find(function (x) { return x.id === id; });
      if (old) {
        if (!old.data || old.data.hash !== hash) throw new Error('M\u00e3 giao d\u1ecbch \u0111\u00e3 d\u00f9ng cho n\u1ed9i dung kh\u00e1c.');
        if (old.state === 'DONE') return Object.assign({}, old.data.result, { duplicateRequest: true });
        return { status: 'error', inDoubt: true, requestId: key, message: 'Giao d\u1ecbch ch\u01b0a r\u00f5 k\u1ebft qu\u1ea3. Kh\u00f4ng g\u1eedi l\u1ea1i v\u1edbi m\u00e3 m\u1edbi; b\u00e1o th\u1ea7y \u0111\u1ed1i so\u00e1t.' };
      }
      if (all.some(function (x) { return x.sid === sid && /^(STARTED|IN_DOUBT)$/.test(x.state); })) return { status: 'error', inDoubt: true, message: 'T\u00e0i kho\u1ea3n c\u00f3 giao d\u1ecbch c\u1ea7n \u0111\u1ed1i so\u00e1t. Th\u1ea7y c\u1ea7n ki\u1ec3m tra Events tr\u01b0\u1edbc khi ti\u1ebfp t\u1ee5c.' };
      if (preflight) preflight();
      var data = { hash: hash, mode: p.mode, action: p.action || p.cmd || '', requestId: key, at: Date.now() };
      var row = add(gSS, 'AUDIT_REQUEST', id, sid, 'STARTED', data);
      try {
        var result = fn();
        data.result = result;
        save(gSS, row, result && result.serverFailure ? 'IN_DOUBT' : 'DONE', data);
        if (result && result.serverFailure) result.inDoubt = true;
        return result;
      } catch (err) {
        data.error = CoreHub.scrubSecrets(String(err && err.message || err));
        try { save(gSS, row, 'IN_DOUBT', data); } catch (recordErr) {}
        return { status: 'error', inDoubt: true, requestId: key, message: 'Giao d\u1ecbch d\u1eebng gi\u1eefa ch\u1eebng; c\u1ea7n \u0111\u1ed1i so\u00e1t, kh\u00f4ng th\u1eed l\u1ea1i b\u1eb1ng m\u00e3 m\u1edbi.' };
      }
    }, 15000);
  }
  return { canonical: canonical, records: records, add: add, save: save, run: run };
})();
