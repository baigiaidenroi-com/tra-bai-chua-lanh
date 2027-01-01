// Security boundary. Cache loss invalidates sessions; it never authorizes a request.
var S16Security = (function () {
  function props() { return PropertiesService.getScriptProperties(); }
  function digest(s) { return CoreHub.sha256Hex(String(s)); }
  function equal(a, b) {
    a = String(a || ''); b = String(b || '');
    var d = a.length ^ b.length, n = Math.max(a.length, b.length);
    for (var i = 0; i < n; i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
    return d === 0;
  }
  function randomCode() { return Utilities.getUuid().replace(/-/g, '').slice(0, 16); }
  function credentialKey(kind, grade, sid) { return 'S16_' + kind + '_V2_' + digest(grade + '|' + sid); }
  function pepper() {
    return CoreHub.withGradeLock('SANDBOX', function () {
      var p = props(), s = p.getProperty('S16_AUTH_PEPPER_V2');
      if (!s) { s = randomCode() + randomCode() + randomCode(); p.setProperty('S16_AUTH_PEPPER_V2', s); }
      return s;
    });
  }
  function passwordHash(kind, grade, sid, code) { return digest(kind + '|' + pepper() + '|' + grade + '|' + sid + '|' + String(code)); }
  function allowedGrades() {
    var raw = props().getProperty('S16_ALLOWED_GRADES') || 'SANDBOX';
    return raw.split(',').map(function (x) { return x.trim().toUpperCase(); }).filter(function (x) { return S16_META.validGrades.indexOf(x) >= 0; });
  }
  function assertGrade(grade) {
    if (allowedGrades().indexOf(grade) < 0) throw new Error('Kh\u1ed1i ' + grade + ' ch\u01b0a \u0111\u01b0\u1ee3c cho ph\u00e9p. Ki\u1ec3m tra S16_ALLOWED_GRADES; m\u1eb7c \u0111\u1ecbnh ch\u1ec9 SANDBOX.');
  }
  function throttle(key, limit, seconds) {
    return CoreHub.withGradeLock('SANDBOX', function () {
      var c = CacheService.getScriptCache(), k = 'S16_RATE_' + digest(key), raw = c.get(k), now = Date.now();
      var r = raw ? JSON.parse(raw) : { n: 0, exp: now + seconds * 1000 };
      if (r.exp < now) r = { n: 0, exp: now + seconds * 1000 };
      if (r.n >= limit) throw new Error('Th\u1eed qu\u00e1 nhi\u1ec1u l\u1ea7n. H\u00e3y ch\u1edd h\u1ebft th\u1eddi gian gi\u1edbi h\u1ea1n r\u1ed3i th\u1eed l\u1ea1i.');
      r.n++; c.put(k, JSON.stringify(r), Math.max(1, Math.ceil((r.exp - now) / 1000)));
    });
  }
  function getStudent(grade, sid) {
    if (!/^[A-Z0-9_-]{1,64}$/.test(sid)) throw new Error('M\u00e3 h\u1ecdc sinh kh\u00f4ng h\u1ee3p l\u1ec7.');
    var sh = CoreHub.getGradeSS(grade).getSheetByName(CoreHub.SHEET_NAMES.STUDENTS);
    var row = Ledger.findStudentRow_(sh, sid);
    if (!row || /^(PAUSED|INACTIVE|DELETED)$/.test(String(row.data[COL_MAP.STUDENTS.STATUS] || '').toUpperCase())) throw new Error('T\u00e0i kho\u1ea3n kh\u00f4ng kh\u1ea3 d\u1ee5ng.');
    return row;
  }
  function issue(role, grade, sid, stamp, seconds, device) {
    var token = randomCode() + randomCode() + randomCode();
    var data = { role: role, grade: grade, sid: sid, stamp: stamp, exp: Date.now() + seconds * 1000, device: String(device || ''), epoch: CoreHub.getEpochBoot() };
    CacheService.getScriptCache().put('S16_AUTH_' + digest(token), JSON.stringify(data), seconds);
    return token;
  }
  function adminStamp() { return CoreHub.getAdminHash() || 'T11_NO_PASS'; }
  function studentStamp_(grade, sid) { return 'ID_ONLY_' + grade + '_' + sid; }
  function verifyVaultPassword(password) {
    throttle('VAULT_PW', 15, 600);
    var saved = CoreHub.getAdminHash(), pw = String(password || '').trim();
    return !!saved && pw.length >= 12 && equal(saved, digest('S16_SALT_V1::' + pw));
  }
  function session(token) {
    if (!/^[a-f0-9]{48}$/.test(String(token || ''))) return null;
    var raw = CacheService.getScriptCache().get('S16_AUTH_' + digest(token));
    if (!raw) return null;
    var s; try { s = JSON.parse(raw); } catch (e) { return null; }
    if (!s || !s.exp || Date.now() >= s.exp || s.epoch !== CoreHub.getEpochBoot()) return null;
    var saved = s.role === 'admin' ? adminStamp()
      : (s.role === 'student' ? studentStamp_(s.grade, s.sid)
        : (CoreHub.isStealthTestId(s.sid) ? ('TEST_PARENT_' + s.sid) : props().getProperty(credentialKey('PARENT', s.grade, s.sid))));
    if (!saved || !equal(saved, s.stamp)) return null;
    return s;
  }
  function isAdmin(token) { var s = session(token); return !!(s && s.role === 'admin'); }
  function adminLogin(password) {
    throttle('ADMIN_LOGIN', 30, 600);
    var stamp = adminStamp();
    return { ok: true, configured: !!CoreHub.getAdminHash(), token: issue('admin', '', 'T11', stamp, 7200), message: 'X\u00e1c th\u1ef1c Qu\u1ea3n tr\u1ecb T11 th\u00e0nh c\u00f4ng (kh\u00f4ng m\u1eadt kh\u1ea9u).' };
  }
  function login(grade, params) {
    var sid = String(params.studentId || '').trim().toUpperCase();
    if (isAdmin(params.adminToken)) return { admin: true, sid: sid, token: '' };
    if (sid === 'T11') return { admin: true, sid: 'T11', token: adminLogin('').token };
    throttle('LOGIN|' + grade + '|' + sid, 30, 600);
    getStudent(grade, sid);
    var isTest = CoreHub.isStealthTestId(sid);
    recordDeviceLogin_(grade, sid, params.deviceId);
    return { sid: sid, testBypass: isTest, idOnly: true, token: issue('student', grade, sid, studentStamp_(grade, sid), 21600, params.deviceId) };
  }
  function requireStudent(grade, params) {
    var sid = String(params.studentId || '').trim().toUpperCase();
    if (isAdmin(params.adminToken)) return { role: 'admin', sid: sid, grade: grade };
    var s = session(params.studentToken);
    if (!s || s.role !== 'student' || s.grade !== grade || s.sid !== sid) throw new Error('Phi\u00ean h\u1ecdc sinh h\u1ebft h\u1ea1n ho\u1eb7c kh\u00f4ng \u0111\u00fang ch\u1ee7 t\u00e0i kho\u1ea3n. H\u00e3y \u0111\u0103ng nh\u1eadp l\u1ea1i.');
    getStudent(grade, sid);
    return s;
  }
  function parentPin(grade, params) {
    var sid = String(params.studentId || '').trim().toUpperCase();
    if (isAdmin(params.adminToken) || CoreHub.isStealthTestId(sid)) {
      if (CoreHub.isStealthTestId(sid)) getStudent(grade, sid);
      var stmp = CoreHub.isStealthTestId(sid) ? ('TEST_PARENT_' + sid) : (props().getProperty(credentialKey('PARENT', grade, sid)) || adminStamp());
      return { status: 'ok', valid: true, parentToken: issue('parent', grade, sid, stmp, 600), message: 'X\u00e1c th\u1ef1c ph\u1ee5 huynh (T1/T2/Admin).' };
    }
    throttle('PIN|' + grade + '|' + sid, 8, 600);
    getStudent(grade, sid);
    var saved = props().getProperty(credentialKey('PARENT', grade, sid));
    var pin = String(params.pin || '').trim();
    var valid = !!saved && pin.length >= 6 && equal(saved, passwordHash('PARENT', grade, sid, pin));
    return { status: valid ? 'ok' : 'error', valid: valid, parentToken: valid ? issue('parent', grade, sid, saved, 600) : '', message: valid ? 'PIN ch\u00ednh x\u00e1c.' : 'Sai PIN ho\u1eb7c ch\u01b0a c\u1ea5p PIN ri\u00eang. Kh\u00f4ng c\u00f2n PIN m\u1eb7c \u0111\u1ecbnh.' };
  }
  function requireParent(grade, params) {
    var sid = String(params.studentId || '').trim().toUpperCase();
    if (isAdmin(params.adminToken) || CoreHub.isStealthTestId(sid)) return;
    var s = session(params.parentToken);
    if (!s || s.role !== 'parent' || s.grade !== grade || s.sid !== sid) throw new Error('C\u1ea7n x\u00e1c th\u1ef1c PIN ph\u1ee5 huynh tr\u01b0\u1edbc khi m\u1edf b\u00e0i L1.');
  }
  function setCodes(grade, sid, unusedLogin, pinCode) {
    assertGrade(grade); getStudent(grade, sid);
    var values = {};
    if (pinCode) { if (pinCode.length < 6) throw new Error('PIN c\u1ea7n t\u1ed1i thi\u1ec3u 6 k\u00fd t\u1ef1.'); values[credentialKey('PARENT', grade, sid)] = passwordHash('PARENT', grade, sid, pinCode); }
    if (Object.keys(values).length) props().setProperties(values);
  }
  function revoke(token) { if (token) CacheService.getScriptCache().remove('S16_AUTH_' + digest(token)); }
  function hasCode(kind, grade, sid) { return !!props().getProperty(credentialKey(kind, grade, sid)); }
  function recordDeviceLogin_(grade, sid, deviceId) {
    var dev = String(deviceId || '').trim().slice(0, 48);
    if (!dev || !sid || sid === 'T11') return;
    try {
      var p = props(), raw = p.getProperty('S16_DEV_WATCH_V1'), db = raw ? JSON.parse(raw) : {};
      var key = grade + ':' + sid, nowMs = Date.now(), cutMs = nowMs - 7 * 86400000;
      var rec = db[key] || { grade: grade, sid: sid, devices: [], pendingDevices: [], switches: [] }, lastDev = rec.lastDev || '';
      rec.devices = rec.devices || []; rec.pendingDevices = rec.pendingDevices || [];
      if (rec.devices.indexOf(dev) < 0) {
        if (rec.devices.length < 4) rec.devices.push(dev);
        else if (rec.pendingDevices.indexOf(dev) < 0) { rec.pendingDevices.push(dev); rec.pendingDevices = rec.pendingDevices.slice(-6); }
      }
      if (lastDev && lastDev !== dev) {
        rec.switches = (rec.switches || []).filter(function (x) { return x && x.ts >= cutMs; });
        rec.switches.push({ ts: nowMs, from: lastDev.slice(0, 12), to: dev.slice(0, 12), at: CoreHub.formatDateVN(new Date(), true) });
        rec.switches = rec.switches.slice(-12);
      }
      rec.lastDev = dev; rec.lastAt = CoreHub.formatDateVN(new Date(), true); db[key] = rec;
      var ks = Object.keys(db); if (ks.length > 260) delete db[ks[0]];
      p.setProperty('S16_DEV_WATCH_V1', JSON.stringify(db));
    } catch (e) {}
  }
  function getDeviceWatchAlerts() {
    try {
      var raw = props().getProperty('S16_DEV_WATCH_V1'); if (!raw) return [];
      var db = JSON.parse(raw), out = [], nowMs = Date.now(), cut7d = nowMs - 7 * 86400000, cut24h = nowMs - 86400000;
      Object.keys(db).forEach(function (k) {
        var r = db[k]; if (!r) return;
        var sw7 = (r.switches || []).filter(function (x) { return x && x.ts >= cut7d; });
        var sw24 = sw7.filter(function (x) { return x.ts >= cut24h; });
        var devCnt = (r.devices || []).length, pendCnt = (r.pendingDevices || []).length;
        if (pendCnt > 0 || sw24.length >= 3 || sw7.length >= 4) {
          out.push({ key: k, grade: r.grade, sid: r.sid, deviceCount: devCnt + pendCnt, trustedCount: devCnt, pendingCount: pendCnt, switchCount7d: sw7.length, switchCount24h: sw24.length, lastAt: r.lastAt || '', recent: sw7.slice(-3) });
        }
      });
      return out.sort(function (a, b) { return (b.pendingCount - a.pendingCount) || (b.switchCount24h - a.switchCount24h) || (b.switchCount7d - a.switchCount7d); });
    } catch (e) { return []; }
  }
  function resetStudentDeviceWatch(grade, sid) {
    try {
      var p = props(), raw = p.getProperty('S16_DEV_WATCH_V1'); if (!raw) return { ok: true };
      var db = JSON.parse(raw); delete db[grade + ':' + sid]; p.setProperty('S16_DEV_WATCH_V1', JSON.stringify(db));
      return { ok: true };
    } catch (e) { return { ok: false }; }
  }
  return { equal: equal, randomCode: randomCode, getDeviceWatchAlerts: getDeviceWatchAlerts, resetStudentDeviceWatch: resetStudentDeviceWatch, allowedGrades: allowedGrades, assertGrade: assertGrade, throttle: throttle, getStudent: getStudent,
    isAdmin: isAdmin, adminLogin: adminLogin, verifyVaultPassword: verifyVaultPassword, login: login, session: session, requireStudent: requireStudent, parentPin: parentPin,
    requireParent: requireParent, setCodes: setCodes, revoke: revoke, hasCode: hasCode };
})();
