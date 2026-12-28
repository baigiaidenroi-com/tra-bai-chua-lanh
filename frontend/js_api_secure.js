// Credentials are transported in POST bodies, never in URLs.
var ApiClient = (function () {
  function requestId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return 'RQ_' + window.crypto.randomUUID();
    return 'RQ_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2) + '_' + Math.random().toString(36).slice(2);
  }
  async function send(payload, timeoutMs) {
    var url = getApiUrl();
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/(exec|dev)$/.test(url)) throw new Error('Link API ph\u1ea3i l\u00e0 Web App Google Apps Script /exec h\u1ee3p l\u1ec7.');
    var body = Object.assign({ grade: AppState.grade || 'SANDBOX', studentId: AppState.studentId || '', deviceId: AppState.deviceId,
      studentToken: AppState.studentToken || '', adminToken: AppState.adminToken || '', parentToken: AppState.parentToken || '' }, payload || {});
    var ctrl = new AbortController(), start = Date.now(), tid = setTimeout(function () { ctrl.abort(); }, timeoutMs || 35000);
    try {
      var resp = await fetch(url, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), signal: ctrl.signal, cache: 'no-store', credentials: 'omit' });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      var res = await resp.json();
      if (!res || typeof res !== 'object') throw new Error('M\u00e1y ch\u1ee7 tr\u1ea3 d\u1eef li\u1ec7u kh\u00f4ng h\u1ee3p l\u1ec7.');
      if (res.auditProtocol !== 2) throw new Error('Backend GAS chưa là bản audit mới. Cần cập nhật GAS và frontend đồng bộ.');
      if (res.epochBoot && typeof EpochGuard !== 'undefined') EpochGuard.check(res.epochBoot);
      if (res.clientVersion && res.clientVersion !== S16_CONFIG.CLIENT_VERSION && typeof AppUI !== 'undefined') AppUI.showUpdateBanner(res.clientVersion);
      if (res.inDoubt && typeof AppUI !== 'undefined') AppUI.toast('Giao d\u1ecbch c\u1ea7n th\u1ea7y \u0111\u1ed1i so\u00e1t. Kh\u00f4ng b\u1ea5m mua/n\u1ed9p l\u1ea1i b\u1eb1ng m\u00e3 m\u1edbi.', 9000);
      if (typeof S16FlightLog !== 'undefined') S16FlightLog.record('API', String(body.mode || '') + ':' + String(body.cmd || body.action || '') + ' (' + (Date.now() - start) + 'ms)', { status: res.status });
      return res;
    } finally { clearTimeout(tid); }
  }
  function get(mode, params, timeoutMs) { return send(Object.assign({}, params || {}, { mode: mode, _request: 'GET', requestId: (params && params.requestId) || requestId() }), timeoutMs); }
  function post(payload, timeoutMs) {
    payload = payload || {};
    if (!payload.requestId) payload.requestId = requestId();
    return send(payload, timeoutMs);
  }
  return { get: get, post: post, requestId: requestId };
})();
async function s16BeginExam(opts) {
  var p = { mode: 'beginAssessment', assessmentMode: opts.mode || 'test', subject: opts.subj || 'vocab', unitPart: opts.unitPart,
    isOfficial: opts.isOfficial === true, useTrangNguyen: opts.useTrangNguyen === true, useSuperComboTen: opts.useSuperComboTen === true,
    usePhao: opts.usePhao === true, useKimChung: opts.useKimChung === true, useSuperComboRev: opts.useSuperComboRev === true,
    equipComboRev: opts.equipComboRev === true, hasComboSave: opts.hasComboSave === true, keepOrder: opts.keepOrder === true, spyOrderKeys: Array.isArray(opts.spyOrderKeys) ? opts.spyOrderKeys : [] };
  var result = await ApiClient.post(p);
  if (!result || result.status !== 'ok' || !Array.isArray(result.questions)) throw new Error((result && result.message) || 'Ch\u01b0a m\u1edf \u0111\u01b0\u1ee3c b\u00e0i tr\u00ean m\u00e1y ch\u1ee7.');
  return result;
}
async function s16StartFlashcard(subj, unitPart) {
  try {
    var a = await s16BeginExam({ mode: 'flashcard', subj: subj, unitPart: unitPart });
    AppState.exam = { mode: 'flashcard', subj: a.subject, unitPart: a.unitPart, qs: a.questions, assessmentId: a.assessmentId, expiresAt: a.expiresAt, idx: 0, flipped: {}, startMs: Date.now() };
    AppState.screen = 'flashcard'; renderCurrentScreen();
  } catch (e) { AppUI.toast(e.message); }
}
function s16Logout() {
  if (AppState.exam && !AppState.exam.finished) { AppUI.toast('H\u00e3y n\u1ed9p ho\u1eb7c k\u1ebft th\u00fac b\u00e0i tr\u01b0\u1edbc khi \u0111\u0103ng xu\u1ea5t.'); return; }
  ApiClient.post({ mode: 'logoutSession' }).catch(function () {});
  HeartbeatMgr.stop(); if (typeof clearExamTimer === 'function') clearExamTimer();
  AppState.studentToken = ''; AppState.parentToken = ''; AppState.adminToken = ''; S16Session.removeItem('s16_adm_tk');
  AppState.studentId = ''; AppState.profile = null; AppState.exam = null; AppState.recentLogs = []; AppState.students = [];
  AppState.dashboardCache = {}; AppState.pvpState = null; AppState.impersonating = false; AppState.impReadOnly = false;
  AppState.fleetStatus = 'LIVE'; AppState.previewDoneCount = 0; AppUI.closeModal(); goScreen('login');
}
