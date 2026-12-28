// =========================================================================
// FILE: js_flight_log.js | DU AN: TRA BAI CHUA LANH S16 (V16.15.2-PURE)
// MO TA: Hop Den Ghi Nhat Ky Toan He Thong (Black-Box + ACK-Purge Telemetry):
//        - Ghi nhan 100% su kien (ca hien thi lan am tham) & giu 5 thao tac gan nhat.
//        - Tu dong bat sach 100% LOI (JS runtime, Promise, Tai nguyen, Console,
//          Render, Mang/HTTP, API server) — loc sach thong bao nghiep vu binh thuong.
//        - Day ngam theo lo ve Master Brain -> CHI XOA SACH LOG CU TREN MAY HS
//          NGAY SAU KHI MAY CHU TRA ACK (acceptedBatchId), dam bao luon ghi loi moi!
// =========================================================================

var S16FlightLog = (function () {
  var STORE_KEY = 's16_flight_log_v1';
  var QUEUE_KEY = 'S16_ERR_QUEUE_V1';
  var MAX_MEM = 450, MAX_PERSIST = 120, MAX_QUEUE = 40;
  var entries = [], errQueue = [], flushTid = null, flushing = false;
  var BIZ_IGNORE_RX = /(Không đủ.*Vàng|Sai mã PIN|Hết lượt|Chế Độ Khởi Động|đã dùng lượt|quá hạn Deadline|Chưa chọn|đã mở đủ|không tồn tại trong lớp|Chỉ phát SOS|đăng ký đủ tối đa|chỉ mua tối đa|Bạn chưa có Rương|đã dùng hết 1 lượt|chỉ dành riêng cho VIP|đã sở hữu gói VIP|Hãy nhập đáp án|Mạng yếu|Không tìm thấy Mã HS|chưa tạo tài khoản|trùng ở nhiều Khối|không có Mã HS)/i;

  try {
    var curV = 'V16.15.9-AUDIT-R1', oldV = S16Session.getItem('s16_flight_ver');
    if (oldV !== curV) { S16Session.removeItem(STORE_KEY); }
    S16Session.setItem('s16_flight_ver', curV);
    var prev = JSON.parse(S16Session.getItem(STORE_KEY) || '[]');
    if (Array.isArray(prev) && prev.length) entries = prev.slice(-MAX_PERSIST);
  } catch (e) {}

  try {
    var savedQ = JSON.parse(S16Local.getItem(QUEUE_KEY) || '[]');
    if (Array.isArray(savedQ) && savedQ.length) errQueue = savedQ.slice(-MAX_QUEUE);
  } catch (e2) {}

  function nowTs_() {
    var d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ':' +
      String(d.getSeconds()).padStart(2, '0') + '.' + String(d.getMilliseconds()).padStart(3, '0');
  }

  function nowVnFull_() {
    var d = new Date(Date.now() + 7 * 3600000);
    return String(d.getUTCDate()).padStart(2, '0') + '/' + String(d.getUTCMonth() + 1).padStart(2, '0') + '/' + d.getUTCFullYear() + ' ' +
      String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0') + ':' + String(d.getUTCSeconds()).padStart(2, '0');
  }

  function scrub_(val) {
    if (val === null || val === undefined) return '';
    var s = '';
    if (typeof val === 'string') { s = val; }
    else {
      try {
        s = JSON.stringify(val, function (k, v) {
          if (/pass|pin|token|apikey|secret|auth|loginCode/i.test(k)) return '[MASKED]';
          if (k === 'imageBase64' || k === 'data' || k === 'preview') return typeof v === 'string' && v.length > 80 ? ('[BASE64:' + v.length + 'ch]') : v;
          if (k === 'images' && Array.isArray(v)) return '[IMAGES:' + v.length + ']';
          if (k === 'html' && typeof v === 'string' && v.length > 120) return '[HTML:' + v.length + 'ch]';
          return v;
        });
      } catch (e) { s = String(val); }
    }
    s = s.replace(/github_pat_[0-9A-Za-z_]{18,}/g, '[MASKED_GH]');
    s = s.replace(/AIza[0-9A-Za-z_\-]{18,}/g, '[MASKED_KEY]').replace(/AQ\.[0-9A-Za-z_\-\.]{15,}/g, '[MASKED_AQ]').replace(/gh[pousr]_[0-9A-Za-z]{12,}/g, '[MASKED_GH]');
    return s.length > 360 ? (s.substring(0, 360) + '...') : s;
  }

  function persist_() { try { S16Session.setItem(STORE_KEY, JSON.stringify(entries.slice(-MAX_PERSIST))); } catch (e) {} }
  function saveQueue_() {
    try {
      if (!errQueue.length) S16Local.removeItem(QUEUE_KEY);
      else S16Local.setItem(QUEUE_KEY, JSON.stringify(errQueue.slice(-MAX_QUEUE)));
    } catch (e) {}
  }

  function getBreadcrumbs_() {
    var out = [];
    for (var i = entries.length - 1; i >= 0 && out.length < 5; i--) {
      var e = entries[i];
      if (e.c === 'CLICK' || e.c === 'SCREEN' || e.c === 'MODAL' || e.c === 'API_GET' || e.c === 'API_POST') {
        out.unshift(e.c + ':' + e.m.substring(0, 40));
      }
    }
    return out.join(' -> ').substring(0, 280);
  }

  function makeFp_(cat, msg) {
    var clean = String(msg || '').toLowerCase().replace(/\b\d{4,}\b/g, '#').replace(/['"][^'"]{1,40}['"]/g, '"*"').replace(/\s+/g, ' ').trim().substring(0, 90);
    return String(cat || 'ERR').toUpperCase() + '|' + clean;
  }

  function getDeviceTag_() {
    var ua = navigator.userAgent || '';
    var env = /Zalo/i.test(ua) ? 'ZaloWV' : (/Mobi|Android|iPhone|iPad/i.test(ua) ? 'Mobile' : 'PC');
    return env + ' ' + window.innerWidth + 'x' + window.innerHeight;
  }

  function enqueueError_(cat, msg, detail) {
    var cUp = String(cat || '').toUpperCase();
    if (cUp !== 'JS_ERR' && cUp !== 'PROMISE_ERR' && cUp !== 'RES_ERR' && cUp !== 'RENDER_ERR' && cUp !== 'CONSOLE_ERR' && cUp !== 'API_ERR' && cUp !== 'NET_ERR') return;
    var fullTxt = String(msg || '') + (detail ? (' | ' + detail) : '');
    if (!fullTxt || fullTxt.indexOf('telemetryAction') > -1) return;
    if (cUp === 'API_ERR' && BIZ_IGNORE_RX.test(fullTxt)) return;
    var fp = makeFp_(cUp, msg), scr = (typeof AppState !== 'undefined' && AppState.screen) ? AppState.screen : 'boot';
    var hit = errQueue.find(function (x) { return x.fp === fp; });
    if (hit) {
      hit.count = Math.min(999, (hit.count || 1) + 1);
      hit.ts = nowVnFull_();
      hit.screen = scr;
      hit.breadcrumbs = getBreadcrumbs_();
    } else {
      errQueue.push({
        qid: Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
        ts: nowVnFull_(), cat: cUp, screen: scr, fp: fp,
        msg: String(msg || '').substring(0, 220), detail: String(detail || '').substring(0, 240),
        count: 1, breadcrumbs: getBreadcrumbs_()
      });
      if (errQueue.length > MAX_QUEUE) errQueue.shift();
    }
    saveQueue_();
    scheduleFlush_(8000);
  }

  function scheduleFlush_(delayMs) {
    if (flushTid) clearTimeout(flushTid);
    flushTid = setTimeout(function () { flushTid = null; flushErrorsNow(false); }, delayMs || 8000);
  }

  // DAY LOI NGAM & TU XOA SACH LOG CU NGAY SAU KHI MAY CHU XAC NHAN ACK (acceptedBatchId)
  function flushErrorsNow(keepAliveMode) {
    if (flushing || !errQueue.length) return;
    if (typeof getApiUrl !== 'function') return;
    var url = getApiUrl(); if (!url) return;
    var st = (typeof AppState !== 'undefined') ? AppState : {};
    if (!st.studentToken && !st.adminToken) return;
    var cfg = (typeof S16_CONFIG !== 'undefined') ? S16_CONFIG : {};
    var snap = errQueue.slice(0, 25).map(function (x) { return Object.assign({}, x); });
    var snapCounts = {}; snap.forEach(function (x) { snapCounts[x.qid] = x.count; });
    var batchId = 'TB_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    var body = {
      mode: 'telemetryAction', cmd: 'ingestBatch', batchId: batchId,
      grade: st.grade || S16Local.getItem('s16_last_grade') || 'SANDBOX',
      studentId: st.studentId || 'T11', studentToken: st.studentToken || '', adminToken: st.adminToken || '',
      clientVersion: cfg.CLIENT_VERSION || 'V16.15.9-AUDIT-R1',
      device: getDeviceTag_(),
      errors: snap
    };
    flushing = true;
    fetch(url, {
      method: 'POST', redirect: 'follow', keepalive: !!keepAliveMode,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body)
    }).then(function (resp) { return resp.ok ? resp.json() : null; }).then(function (res) {
      if (res && res.status === 'ok' && res.acceptedBatchId === batchId) {
        // ACK XAC NHAN -> XOA SACH TOAN BO LOI DA GUI KHOI MAY HS NGAY LAP TUC!
        errQueue = errQueue.filter(function (x) {
          var sentC = snapCounts[x.qid];
          if (!sentC) return true;
          if ((x.count || 1) > sentC) { x.count -= sentC; return true; }
          return false;
        });
        saveQueue_();
      }
    }).catch(function () {}).finally(function () { flushing = false; });
  }

  function record(cat, msg, detail) {
    var cUp = String(cat || 'INFO').toUpperCase(), mSc = scrub_(msg), dSc = detail !== undefined ? scrub_(detail) : '';
    var item = { t: nowTs_(), c: cUp, m: mSc, d: dSc };
    entries.push(item);
    if (entries.length > MAX_MEM) entries.shift();
    if (cUp.indexOf('ERR') > -1 || cUp === 'WARN' || entries.length % 5 === 0) persist_();
    if (cUp.indexOf('ERR') > -1) enqueueError_(cUp, mSc, dSc);
  }

  window.addEventListener('error', function (ev) {
    if (ev && ev.target && ev.target !== window && (ev.target.src || ev.target.href)) {
      record('RES_ERR', 'Lỗi tải tài nguyên: ' + (ev.target.tagName || '') + ' ' + (ev.target.src || ev.target.href));
      return;
    }
    record('JS_ERR', (ev && ev.message) || 'Unknown JS error', {
      file: (ev && ev.filename) || '', line: (ev && ev.lineno) || 0, col: (ev && ev.colno) || 0,
      stack: (ev && ev.error && ev.error.stack) ? String(ev.error.stack).substring(0, 260) : ''
    });
  }, true);

  window.addEventListener('unhandledrejection', function (ev) {
    var r = ev && ev.reason;
    record('PROMISE_ERR', (r && r.message) ? r.message : String(r || 'Unhandled rejection'), {
      stack: (r && r.stack) ? String(r.stack).substring(0, 260) : ''
    });
  });

  if (window.console) {
    var _origErr = console.error, _origWarn = console.warn;
    console.error = function () {
      try { record('CONSOLE_ERR', Array.prototype.slice.call(arguments).map(scrub_).join(' ')); } catch (e) {}
      if (_origErr) return _origErr.apply(console, arguments);
    };
    console.warn = function () {
      try { record('CONSOLE_WARN', Array.prototype.slice.call(arguments).map(scrub_).join(' ')); } catch (e) {}
      if (_origWarn) return _origWarn.apply(console, arguments);
    };
  }

  document.addEventListener('visibilitychange', function () { if (document.hidden && errQueue.length) flushErrorsNow(true); });
  window.addEventListener('pagehide', function () { if (errQueue.length) flushErrorsNow(true); });
  if (errQueue.length) setTimeout(function () { flushErrorsNow(false); }, 4000);

  record('BOOT', 'S16 Flight Recorder khởi động', { url: window.location.href, vp: window.innerWidth + 'x' + window.innerHeight });

  function getErrorCount() {
    var n = 0;
    for (var i = 0; i < entries.length; i++) if (entries[i].c.indexOf('ERR') > -1) n++;
    return n;
  }

  function buildFullReportText() {
    var cfg = (typeof S16_CONFIG !== 'undefined') ? S16_CONFIG : {}, st = (typeof AppState !== 'undefined') ? AppState : {};
    var adm = (typeof AdminState !== 'undefined') ? AdminState : {}, beta = (typeof BetaState !== 'undefined') ? BetaState : {};
    var lines = [
      '========================================================================',
      'S16 FULL DIAGNOSTIC FLIGHT LOG (BLACK-BOX REPORT)',
      '========================================================================',
      'Thoi gian xuat : ' + new Date().toLocaleString('vi-VN'),
      'Build / Ver    : ' + (cfg.BUILD_ID || '?') + ' | ' + (cfg.CLIENT_VERSION || '?') + ' | ENV=' + (cfg.ENV_MODE || '?'),
      'URL            : ' + window.location.href,
      'Khoi / TK / Tab: Grade=' + (st.grade || '?') + ' | User=' + (st.studentId || '?') + ' | Screen=' + (st.screen || '?') + ' | AdminTab=' + (adm.tab || '-'),
      'Thiet bi       : Viewport=' + window.innerWidth + 'x' + window.innerHeight + ' | DPR=' + (window.devicePixelRatio || 1) + ' | Online=' + navigator.onLine + ' | Lite=' + (!!st.liteMode),
      'Hang doi loi   : ' + errQueue.length + ' loi dang cho ACK-Purge', ''
    ];
    var errs = entries.filter(function (e) { return e.c.indexOf('ERR') > -1 || e.c === 'CONSOLE_WARN'; });
    lines.push('[1] TONG HOP LOI & CANH BAO PHIEN NAY (' + errs.length + ' MUC)');
    if (!errs.length) lines.push('Khong ghi nhan loi JS/API/Render nao trong phien nay.');
    errs.forEach(function (e, i) { lines.push((i + 1) + '. [' + e.t + '] [' + e.c + '] ' + e.m + (e.d ? (' | ' + e.d) : '')); });
    lines.push('');
    if (adm.simResult && adm.simResult.steps && adm.simResult.steps.length) {
      var sr = adm.simResult;
      lines.push('[2] KET QUA LAB 48: ' + sr.passed + '/' + sr.total + ' DAT (' + Math.round((sr.durationMs || 0) / 1000) + 's)');
      sr.steps.forEach(function (s, idx) { lines.push((idx + 1) + '. [' + (s.ok ? 'DAT' : 'LOI') + '] [' + s.actor + '] ' + s.name + ' => ' + s.result); });
      lines.push('');
    }
    if (adm.p1Result && adm.p1Result.checks) {
      lines.push('[3] SMOKE TEST 8 MUC: ' + adm.p1Result.passed + '/' + adm.p1Result.total + ' DAT');
      adm.p1Result.checks.forEach(function (c) { lines.push('[' + (c.ok ? 'DAT' : 'LOI') + '] ' + c.name + ' => ' + c.detail); });
      lines.push('');
    }
    if (beta.coverage && beta.coverage.items) {
      lines.push('[4] DO PHU BETA 16 (KHOI ' + beta.coverage.grade + '): ' + beta.coverage.coveredCount + '/' + beta.coverage.total);
      beta.coverage.items.forEach(function (it) { lines.push(it.id + '. [' + (it.done ? (it.autoOk ? 'AUTO_PASS' : 'MANUAL_OK') : 'PENDING') + '] ' + it.name); });
      lines.push('');
    }
    lines.push('[5] NHAT KY SU KIEN & API CHAY NGAM (' + entries.length + ' DONG)');
    entries.forEach(function (e) { lines.push('[' + e.t + '] [' + e.c + '] ' + e.m + (e.d ? (' | ' + e.d) : '')); });
    return lines.join('\n');
  }

  function downloadTxt() {
    var txt = buildFullReportText(), d = new Date();
    var stamp = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '_' + String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0') + String(d.getSeconds()).padStart(2, '0');
    var fname = 'S16_FULL_LOG_' + stamp + '.txt';
    try {
      var blob = new Blob([txt], { type: 'text/plain;charset=utf-8' }), url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = fname; a.style.display = 'none';
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a); }, 1500);
      if (typeof AppUI !== 'undefined' && AppUI.toast) AppUI.toast('Đã tải tệp ' + fname + ' (' + Math.round(txt.length / 1024) + ' KB)!');
    } catch (e) {
      if (typeof copyPlainText === 'function') copyPlainText(txt, 'Đã copy toàn bộ Log vào khay nhớ tạm!');
    }
  }

  return { record: record, getErrorCount: getErrorCount, getPendingQueueCount: function () { return errQueue.length; }, flushErrorsNow: flushErrorsNow, buildFullReportText: buildFullReportText, downloadTxt: downloadTxt };
})();
