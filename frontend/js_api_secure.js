// Credentials are transported in POST bodies, never in URLs.
var ApiClient = (function () {
  function isServerVerNewer_(srvV, curV) {
    var p = function (s) { var m = String(s || '').match(/(\d+)\.(\d+)/); return m ? (parseInt(m[1], 10) * 1000 + parseInt(m[2], 10)) : 0; };
    var a = p(srvV), b = p(curV);
    return a > 0 && b > 0 ? (a > b) : (String(srvV || '') !== String(curV || '') && a > b);
  }
  function requestId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return 'RQ_' + window.crypto.randomUUID();
    return 'RQ_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2) + '_' + Math.random().toString(36).slice(2);
  }
  function aiLedMeta_(payload) {
    var cmd = String((payload && (payload.cmd || payload.action)) || '');
    if (/^(khProbeColumn|khProbeBatch|khTestRotation|khInspectKey|khSyncModels|khRerunTs10Question|khRerunPenaltySubmission|testGeminiKey|aiCheckImages|submitImages|gradePenaltyWithAI|autoGradeSubmission|aiGenVocab)$/.test(cmd)) {
      var mid = String((payload && (payload.modelId || (Array.isArray(payload.modelIds) && payload.modelIds[0]))) || '');
      var prov = mid === 'GROQ' ? 'GROQ' : (cmd === 'gradePenaltyWithAI' || cmd === 'testGeminiKey' || (mid && mid !== 'GROQ') ? 'GEMINI' : 'ALL');
      return { label: mid || cmd, provider: prov };
    }
    return null;
  }
  async function sendOnce_(url, body, mReq, payload, timeoutMs) {
    var ctrl = new AbortController(), start = Date.now(), tid = setTimeout(function () { ctrl.abort(); }, timeoutMs || 35000);
    var led = aiLedMeta_(payload);
    if (led && typeof window !== 'undefined' && typeof window.s16KhLedPulseStart === 'function') window.s16KhLedPulseStart(led.label, led.provider);
    try {
      var resp = await fetch(url, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), signal: ctrl.signal, cache: 'no-store', credentials: 'omit' });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      var res = await resp.json();
      if (!res || typeof res !== 'object') throw new Error('M\u00e1y ch\u1ee7 tr\u1ea3 d\u1eef li\u1ec7u kh\u00f4ng h\u1ee3p l\u1ec7.');
      if (res.auditProtocol !== 2) throw new Error('Backend GAS chưa là bản audit mới. Cần cập nhật GAS và frontend đồng bộ.');
      if (res.epochBoot && typeof EpochGuard !== 'undefined') EpochGuard.check(res.epochBoot);
      if (res.clientVersion && isServerVerNewer_(res.clientVersion, S16_CONFIG.CLIENT_VERSION) && typeof AppUI !== 'undefined') AppUI.showUpdateBanner(res.clientVersion);
      if (led && typeof window !== 'undefined' && typeof window.s16KhLedPulseEnd === 'function') window.s16KhLedPulseEnd(res.status === 'ok', res, Date.now() - start);
      return { res: res, ms: Date.now() - start };
    } catch (netErr) {
      if (led && typeof window !== 'undefined' && typeof window.s16KhLedPulseEnd === 'function') window.s16KhLedPulseEnd(false, null, Date.now() - start);
      if (typeof S16FlightLog !== 'undefined' && mReq !== 'telemetryAction') S16FlightLog.record('NET_ERR', mReq + ':' + String((payload && (payload.cmd || payload.action)) || '') + ' -> ' + (netErr && netErr.message || netErr));
      throw netErr;
    } finally { clearTimeout(tid); }
  }
  async function refreshAdminTokenOnce_(url) {
    if (AppState._adminAuthPromise) return await AppState._adminAuthPromise;
    AppState._adminAuthPromise = (async function () {
      try {
        var rAuth = await sendOnce_(url, { grade: AppState.grade || 'SANDBOX', studentId: 'T11', deviceId: AppState.deviceId, mode: 'verifyAdminLogin', password: '', requestId: requestId() }, 'verifyAdminLogin', { mode: 'verifyAdminLogin' }, 22000);
        if (rAuth && rAuth.res && rAuth.res.authorized && rAuth.res.adminToken) {
          AppState.adminToken = rAuth.res.adminToken;
          try { S16Session.setItem('s16_adm_tk', AppState.adminToken); } catch (eS) {}
          return AppState.adminToken;
        }
      } catch (eA) {}
      return '';
    })();
    try { return await AppState._adminAuthPromise; } finally { AppState._adminAuthPromise = null; }
  }
  async function send(payload, timeoutMs) {
    var mReq = String((payload && payload.mode) || '');
    if (AppState._loginSyncPromise && !/^(ping|init|loginFast|loginSync|verifyAdminLogin|logoutSession)$/.test(mReq)) {
      try { await AppState._loginSyncPromise; } catch (eSwr) {}
    }
    if (AppState._adminAuthPromise && mReq !== 'verifyAdminLogin') {
      try { await AppState._adminAuthPromise; } catch (eAdW) {}
    }
    var url = getApiUrl();
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/(exec|dev)$/.test(url)) throw new Error('Link API ph\u1ea3i l\u00e0 Web App Google Apps Script /exec h\u1ee3p l\u1ec7.');
    var body = Object.assign({ grade: AppState.grade || 'SANDBOX', studentId: AppState.studentId || '', deviceId: AppState.deviceId,
      studentToken: AppState.studentToken || '', adminToken: AppState.adminToken || '', parentToken: AppState.parentToken || '' }, payload || {});
    var delays = [800, 1500], out = null;
    for (var attempt = 0; attempt <= delays.length; attempt++) {
      out = await sendOnce_(url, body, mReq, payload, timeoutMs);
      var isLockBusy = out.res && out.res.status === 'error' && !out.res.inDoubt && /Kho đang bận/i.test(String(out.res.message || ''));
      if (!isLockBusy || attempt === delays.length) {
        if (isLockBusy) out.res.message = 'Hệ thống đang đồng bộ, bạn bấm lại sau 2 giây nhé — số dư vẫn an toàn 100%!';
        break;
      }
      await new Promise(function (rs) { setTimeout(rs, delays[attempt]); });
    }
    var res = out.res;
    if (res && res.authRequired && mReq !== 'verifyAdminLogin' && (AppState.screen === 'admin' || AppState.studentId === 'T11')) {
      AppState.adminToken = '';
      try { S16Session.removeItem('s16_adm_tk'); } catch (eRm) {}
      var newAdmTk = await refreshAdminTokenOnce_(url);
      if (newAdmTk) {
        body.adminToken = newAdmTk;
        body.requestId = requestId();
        out = await sendOnce_(url, body, mReq, payload, timeoutMs);
        res = out.res;
      }
    }
    if (res.inDoubt && typeof AppUI !== 'undefined') AppUI.toast('Hệ thống đang kiểm tra lại giao dịch. Bạn chờ vài giây, không bấm lại nhé!', 9000);
    if (typeof S16FlightLog !== 'undefined') {
      var aTag = String(body.mode || '') + ':' + String(body.cmd || body.action || '') + ' (' + out.ms + 'ms)';
      if (res.status === 'error') S16FlightLog.record('API_ERR', aTag + ' -> ' + String(res.message || 'API error'), { inDoubt: !!res.inDoubt });
      else S16FlightLog.record('API', aTag, { status: res.status });
    }
    return res;
  }
  function get(mode, params, timeoutMs) { return send(Object.assign({}, params || {}, { mode: mode, _request: 'GET', requestId: (params && params.requestId) || requestId() }), timeoutMs); }
  function post(payload, timeoutMs) {
    payload = payload || {};
    if (!payload.requestId) payload.requestId = requestId();
    return send(payload, timeoutMs);
  }
  return { get: get, post: post, requestId: requestId, refreshAdminToken: function () { return refreshAdminTokenOnce_(getApiUrl()); } };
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
    var um = String(unitPart || '').match(/Unit\s*(\d+)(?:\s*-\s*P(\d+))?/i);
    var uNum = um ? parseInt(um[1], 10) : 0, pNum = (um && um[2]) ? parseInt(um[2], 10) : 0;
    var localQs = (uNum && typeof getQuestionsForUnit === 'function') ? getQuestionsForUnit(subj, uNum, pNum) : [];
    if (typeof V4WorldAState !== 'undefined') { V4WorldAState.fcFlipped = false; V4WorldAState.trapSec = 0; }
    if (localQs.length) {
      var exObj = { mode: 'flashcard', subj: subj, unitPart: unitPart, qs: localQs.slice(), assessmentId: '', expiresAt: 0, idx: 0, flipped: {}, startMs: Date.now(), _initPromise: null };
      AppState.exam = exObj;
      AppState.screen = 'flashcard';
      renderCurrentScreen();
      exObj._initPromise = s16BeginExam({ mode: 'flashcard', subj: subj, unitPart: unitPart }).then(function (a) {
        exObj.assessmentId = a.assessmentId || ''; exObj.expiresAt = a.expiresAt || 0;
        if (Array.isArray(a.questions) && a.questions.length) {
          var idMap = {};
          a.questions.forEach(function (sq) { var k = String(sq.vn || '').trim().toLowerCase() + '|' + String(sq.en || '').trim().toLowerCase(); idMap[k] = sq.auditId; });
          exObj.qs.forEach(function (lq, ii) { var k2 = String(lq.vn || '').trim().toLowerCase() + '|' + String(lq.en || '').trim().toLowerCase(); lq.auditId = idMap[k2] || (a.questions[ii] && a.questions[ii].auditId) || lq.auditId; });
        }
        return a;
      }).catch(function () { return null; });
      return;
    }
    var a = await s16BeginExam({ mode: 'flashcard', subj: subj, unitPart: unitPart });
    AppState.exam = { mode: 'flashcard', subj: a.subject, unitPart: a.unitPart, qs: a.questions, assessmentId: a.assessmentId, expiresAt: a.expiresAt, idx: 0, flipped: {}, startMs: Date.now() };
    AppState.screen = 'flashcard'; renderCurrentScreen();
  } catch (e) { AppUI.toast(e.message); }
}
function s16Logout() {
  if (AppState.exam && !AppState.exam.finished) { AppUI.toast('H\u00e3y n\u1ed9p ho\u1eb7c k\u1ebft th\u00fac b\u00e0i tr\u01b0\u1edbc khi \u0111\u0103ng xu\u1ea5t.'); return; }
  ApiClient.post({ mode: 'logoutSession' }).catch(function () {});
  HeartbeatMgr.stop(); if (typeof clearExamTimer === 'function') clearExamTimer();
  AppState._syncingLogin = false; AppState._loginSyncPromise = null;
  AppState.studentToken = ''; AppState.parentToken = ''; AppState.adminToken = ''; S16Session.removeItem('s16_adm_tk');
  AppState.studentId = ''; AppState.profile = null; AppState.exam = null; AppState.recentLogs = []; AppState.students = [];
  AppState.dashboardCache = {}; AppState.pvpState = null; AppState.impersonating = false; AppState.impReadOnly = false;
  if (typeof S16AiInspState !== 'undefined') { S16AiInspState.liveOverrides = null; S16AiInspState.catalog = []; S16AiInspState.loaded = false; }
  if (typeof Ts10State !== 'undefined') { Ts10State.server = null; Ts10State.cache = {}; Ts10State.session = null; }
  AppState.fleetStatus = 'LIVE'; AppState.previewDoneCount = 0; AppUI.closeModal(); goScreen('login');
}

var S16SwrCache = (function () {
  function key(g, sid) { return 's16_swr_' + String(g || '').toUpperCase() + '_' + String(sid || '').toUpperCase(); }
  function save(g, sid) {
    if (!g || !sid || sid === 'T11' || !AppState.profile) return;
    try {
      var snap = {
        ts: Date.now(), ver: S16_CONFIG.CLIENT_VERSION, seasonId: AppState.seasonId || '',
        fleetStatus: AppState.fleetStatus || 'LIVE', semesterStartUnit: AppState.semesterStartUnit || 7,
        maxUnit: AppState.maxUnit || 7, targetUnit: AppState.targetUnit || 7, vocabVersion: AppState.vocabVersion || 'V16_1',
        baoBai: AppState.baoBai || '', noteManual: AppState.noteManual || '', deadlines: AppState.deadlines || [],
        rules: AppState.rules || {}, pvpAttackOn: AppState.pvpAttackOn !== false, goldPerVnd: AppState.goldPerVnd || 10,
        profile: AppState.profile, dashboardCache: AppState.dashboardCache || {},
        pvpState: AppState.pvpState ? {
          pvpAttackOn: AppState.pvpState.pvpAttackOn, activeBuffs: AppState.pvpState.activeBuffs,
          treasury: AppState.pvpState.treasury, chestState: AppState.pvpState.chestState,
          pendingDuels: AppState.pvpState.pendingDuels, activeRains: AppState.pvpState.activeRains,
          hotNews: AppState.pvpState.hotNews, personalLog: AppState.pvpState.personalLog,
          tickerMsgs: AppState.pvpState.tickerMsgs, matBao: AppState.pvpState.matBao,
          guardState: AppState.pvpState.guardState, tycoonState: AppState.pvpState.tycoonState,
          vaultFeeQuote: AppState.pvpState.vaultFeeQuote, ghostCount: AppState.pvpState.ghostCount
        } : null
      };
      var raw = JSON.stringify(snap);
      if (raw.length < 180000) S16Local.setItem(key(g, sid), raw);
    } catch (e) {}
  }
  function load(g, sid) {
    if (!g || !sid || sid === 'T11' || (typeof navigator !== 'undefined' && navigator.webdriver)) return null;
    try {
      var raw = S16Local.getItem(key(g, sid));
      if (!raw) return null;
      var s = JSON.parse(raw);
      if (!s || !s.profile || s.ver !== S16_CONFIG.CLIENT_VERSION || (Date.now() - (s.ts || 0)) > 86400000) return null;
      return s;
    } catch (e) { return null; }
  }
  function apply(s, id) {
    AppState.fleetStatus = s.fleetStatus || 'LIVE'; AppState.seasonId = s.seasonId || '';
    AppState.semesterStartUnit = s.semesterStartUnit || 7; AppState.maxUnit = s.maxUnit || 7; AppState.targetUnit = s.targetUnit || 7;
    AppState.vocabVersion = s.vocabVersion || 'V16_1'; AppState.baoBai = s.baoBai || ''; AppState.noteManual = s.noteManual || '';
    AppState.deadlines = s.deadlines || []; AppState.rules = s.rules || {}; AppState.pvpAttackOn = s.pvpAttackOn !== false;
    AppState.goldPerVnd = s.goldPerVnd || 10; AppState.studentId = id; AppState.profile = s.profile;
    AppState.studentName = (s.profile && s.profile.name) || id; AppState.dashboardCache = s.dashboardCache || {};
    AppState.pvpState = s.pvpState || null; AppState.recentLogs = []; AppState.totalLogs = 0;
  }
  return { save: save, load: load, apply: apply };
})();
function s16MarkClickBusy_(el, busy) {
  if (!el || !el.classList) return;
  if (busy) { el.classList.add('s16-btn-busy'); el.setAttribute('data-s16-busy', '1'); }
  else { el.classList.remove('s16-btn-busy'); el.removeAttribute('data-s16-busy'); }
}
