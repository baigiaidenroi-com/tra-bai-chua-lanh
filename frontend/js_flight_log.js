// =========================================================================
// FILE: js_flight_log.js | S16 v2.06 — HE THONG ALL LOG 2 LOAI + AUTO TELEMETRY NGAM
// LOAI 1 (BEHAVIOR): Ghi 100% hanh vi tren app (Click, Screen, Modal, API, Filter, Anti-Cheat).
// LOAI 2 (ERROR)   : Ghi 100% loi phat sinh (hien thi & ngam: JS, Promise, Render, Resource,
//                    Console, Net, API, UI_OVERFLOW) kem 10 hanh vi Loai 1 ngay truoc loi!
// QUYEN HIEN NUT   : Nut tai ALL LOG chi hien duy nhat o T1, T2 va T11 — AN 100% voi HS that,
//                    nhung may HS that van chay ngam giong het & auto gui ve he thong gom 1 FILE TONG!
// =========================================================================

var S16FlightLog = (function () {
  var STORE_KEY = 's16_flight_log_v2';
  var QUEUE_KEY = 'S16_ERR_QUEUE_V1';
  var MAX_MEM = 600, MAX_PERSIST = 160, MAX_QUEUE = 50;
  var entries = [], errQueue = [], flushTid = null, flushing = false;
  var BIZ_IGNORE_RX = /(Không đủ.*Vàng|Sai mã PIN|Hết lượt|Chế Độ Khởi Động|đã dùng lượt|quá hạn Deadline|Chưa chọn|đã mở đủ|không tồn tại trong lớp|Chỉ phát SOS|đăng ký đủ tối đa|chỉ mua tối đa|Bạn chưa có Rương|đã dùng hết 1 lượt|chỉ dành riêng cho VIP|đã sở hữu gói VIP|Hãy nhập đáp án|Mạng yếu|Không tìm thấy Mã HS|chưa tạo tài khoản|trùng ở nhiều Khối|không có Mã HS|Hai bạn đã giao chiến|đang có ✨ KIM THÂN|Ví Bảo Hộ)/i;
  var ERR_CATS = { JS_ERR: 1, PROMISE_ERR: 1, RES_ERR: 1, RENDER_ERR: 1, CONSOLE_ERR: 1, API_ERR: 1, NET_ERR: 1, UI_OVERFLOW_ERR: 1 };

  try {
    var curV = 'v3.62', oldV = S16Session.getItem('s16_flight_ver');
    if (oldV !== curV) { S16Session.removeItem(STORE_KEY); S16Session.setItem('s16_flight_ver', curV); }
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
          if (/pass|pin|token|apikey|secret|auth/i.test(k)) return '[MASKED]';
          if (k === 'imageBase64' || k === 'data' || k === 'preview') return typeof v === 'string' && v.length > 80 ? ('[BASE64:' + v.length + 'ch]') : v;
          if (k === 'images' && Array.isArray(v)) return '[IMAGES:' + v.length + ']';
          if (k === 'html' && typeof v === 'string' && v.length > 120) return '[HTML:' + v.length + 'ch]';
          return v;
        });
      } catch (e) { s = String(val); }
    }
    s = s.replace(/github_pat_[0-9A-Za-z_]{18,}/g, '[MASKED_GH]')
      .replace(/AIza[0-9A-Za-z_\-]{18,}/g, '[MASKED_KEY]')
      .replace(/AQ\.[0-9A-Za-z_\-\.]{15,}/g, '[MASKED_AQ]')
      .replace(/gh[pousr]_[0-9A-Za-z]{12,}/g, '[MASKED_GH]');
    return s.length > 400 ? (s.substring(0, 400) + '...') : s;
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
    for (var i = entries.length - 1; i >= 0 && out.length < 10; i--) {
      var e = entries[i];
      if (e.k === 'BEHAVIOR') out.unshift(e.c + ':' + e.m.substring(0, 38));
    }
    return out.join(' -> ').substring(0, 480);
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

  function isLogBtnAllowed_() {
    var st = (typeof AppState !== 'undefined') ? AppState : {};
    if (st.impersonating) return false;
    var sid = String(st.studentId || '').trim().toUpperCase();
    return sid === 'T1' || sid === 'T2' || sid === 'T11';
  }

  function syncTesterLogButton() {
    var btn = document.getElementById('s16DevLogBtn');
    var st = (typeof AppState !== 'undefined') ? AppState : {};
    var show = isLogBtnAllowed_() && st.screen && st.screen !== 'login' && st.screen !== 'admin';
    if (!show) { if (btn) btn.remove(); return; }
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 's16DevLogBtn';
      btn.type = 'button';
      btn.setAttribute('data-act', 'dlFullLog');
      btn.title = 'Tải All Log 2 Loại (Loại 1: Hành vi · Loại 2: Lỗi hiện & ngầm) — Chỉ hiện ở T1, T2, T11';
      document.body.appendChild(btn);
    }
    var ec = getErrorCount();
    btn.className = 's16-dev-log-btn' + (ec > 0 ? ' has-err' : '');
    btn.innerHTML = '📋 LOG' + (ec > 0 ? (' <span class="dev-err-dot">' + ec + '</span>') : '');
  }

  function enqueueError_(cat, msg, detail) {
    var cUp = String(cat || '').toUpperCase();
    if (!ERR_CATS[cUp]) return;
    var fullTxt = String(msg || '') + (detail ? (' | ' + detail) : '');
    if (!fullTxt || fullTxt.indexOf('telemetryAction') > -1) return;
    if (cUp === 'API_ERR' && BIZ_IGNORE_RX.test(fullTxt)) return;
    var fp = makeFp_(cUp, msg), scr = (typeof AppState !== 'undefined' && AppState.screen) ? AppState.screen : 'boot';
    var hit = errQueue.find(function (x) { return x.fp === fp; });
    if (hit) {
      hit.count = Math.min(999, (hit.count || 1) + 1);
      hit.ts = nowVnFull_(); hit.screen = scr; hit.breadcrumbs = getBreadcrumbs_();
    } else {
      errQueue.push({
        qid: Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
        ts: nowVnFull_(), cat: cUp, screen: scr, fp: fp,
        msg: String(msg || '').substring(0, 240), detail: String(detail || '').substring(0, 260),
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
      clientVersion: cfg.CLIENT_VERSION || 'v3.62',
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
    var isErr = !!(ERR_CATS[cUp] || cUp.indexOf('ERR') > -1 || cUp === 'CONSOLE_WARN');
    var scr = (typeof AppState !== 'undefined' && AppState.screen) ? AppState.screen : 'boot';
    var item = { t: nowTs_(), k: isErr ? 'ERROR' : 'BEHAVIOR', c: cUp, s: scr, m: mSc, d: dSc };
    entries.push(item);
    if (entries.length > MAX_MEM) entries.shift();
    if (isErr || entries.length % 25 === 0) persist_();
    if (ERR_CATS[cUp]) { enqueueError_(cUp, mSc, dSc); syncTesterLogButton(); }
  }

  function auditCurrentUiLayout_() {
    try {
      var st = (typeof AppState !== 'undefined') ? AppState : {};
      var mv = document.getElementById('s16MainView');
      if (st.screen && mv && !mv.innerHTML.trim()) {
        record('RENDER_ERR', 'Màn hình trống bất thường tại screen=' + st.screen);
        return;
      }
      var diff = (document.documentElement.scrollWidth || 0) - (window.innerWidth || 0);
      if (diff > 8 && st.screen !== 'admin') {
        var culprit = '';
        var nodes = document.querySelectorAll('#s16MainView > div, #s16ModalOv.show .modal-box');
        for (var i = 0; i < nodes.length && i < 240; i++) {
          var r = nodes[i].getBoundingClientRect ? nodes[i].getBoundingClientRect() : null;
          if (r && r.right > window.innerWidth + 8 && nodes[i].offsetWidth > 0) {
            culprit = nodes[i].tagName.toLowerCase() + (nodes[i].id ? ('#' + nodes[i].id) : '') + (nodes[i].className && typeof nodes[i].className === 'string' ? ('.' + nodes[i].className.trim().split(/\s+/).slice(0, 2).join('.')) : '');
            break;
          }
        }
        record('UI_OVERFLOW_ERR', 'Tràn ngang +' + Math.round(diff) + 'px tại [' + (st.screen || '?') + ']', { vp: window.innerWidth + 'x' + window.innerHeight, el: culprit || 'unknown' });
      }
    } catch (e) {}
  }

  window.addEventListener('error', function (ev) {
    if (ev && ev.target && ev.target !== window && (ev.target.src || ev.target.href)) {
      var uRes = String(ev.target.src || ev.target.href || ''); if (uRes.indexOf('vercel.live/_next-live/') >= 0) return;
      record('RES_ERR', 'Lỗi tải tài nguyên: ' + (ev.target.tagName || '') + ' ' + uRes);
      return;
    }
    record('JS_ERR', (ev && ev.message) || 'Unknown JS error', {
      file: (ev && ev.filename) || '', line: (ev && ev.lineno) || 0, col: (ev && ev.colno) || 0,
      stack: (ev && ev.error && ev.error.stack) ? String(ev.error.stack).substring(0, 280) : ''
    });
  }, true);

  window.addEventListener('unhandledrejection', function (ev) {
    var r = ev && ev.reason;
    record('PROMISE_ERR', (r && r.message) ? r.message : String(r || 'Unhandled rejection'), {
      stack: (r && r.stack) ? String(r.stack).substring(0, 280) : ''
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
  setInterval(function () { if (errQueue.length) flushErrorsNow(false); }, 180000);
  if (errQueue.length) setTimeout(function () { flushErrorsNow(false); }, 4000);

  record('BOOT', 'S16 2-Type Flight Recorder khởi động', { url: window.location.href, vp: window.innerWidth + 'x' + window.innerHeight });

  function getErrorCount() {
    var n = 0;
    for (var i = 0; i < entries.length; i++) if (entries[i].k === 'ERROR') n++;
    return n;
  }

  function buildFullReportText() {
    var cfg = (typeof S16_CONFIG !== 'undefined') ? S16_CONFIG : {}, st = (typeof AppState !== 'undefined') ? AppState : {};
    var adm = (typeof AdminState !== 'undefined') ? AdminState : {};
    var errs = entries.filter(function (e) { return e.k === 'ERROR'; });
    var behs = entries.filter(function (e) { return e.k === 'BEHAVIOR'; });
    var lines = [
      '========================================================================',
      'S16 FULL DIAGNOSTIC LOG — PHAN 2 LOAI (1: HANH VI | 2: LOI HIEN & NGAM)',
      '========================================================================',
      'Thoi gian xuat : ' + new Date().toLocaleString('vi-VN'),
      'Build / Ver    : ' + (cfg.BUILD_ID || '?') + ' | ' + (cfg.CLIENT_VERSION || '?') + ' | ENV=' + (cfg.ENV_MODE || '?'),
      'URL            : ' + window.location.href,
      'Khoi / TK / Man: Grade=' + (st.grade || '?') + ' | User=' + (st.studentId || '?') + ' | Screen=' + (st.screen || '?') + ' | AdminTab=' + (adm.tab || '-'),
      'Thiet bi       : ' + getDeviceTag_() + ' | DPR=' + (window.devicePixelRatio || 1) + ' | Online=' + navigator.onLine + ' | Lite=' + (!!st.liteMode),
      'Thong ke       : Loai 2 (Loi)=' + errs.length + ' | Loai 1 (Hanh vi)=' + behs.length + ' | Dang cho gui server=' + errQueue.length,
      '',
      '------------------------------------------------------------------------',
      '[PHAN 1 — LOAI 2] TOAN BO LOI PHAT SINH (HIEN THI & CHAY NGAM) (' + errs.length + ' MUC)',
      '------------------------------------------------------------------------'
    ];
    if (!errs.length) lines.push('Khong ghi nhan loi JS/Render/API/Net/UI-Overflow nao trong phien nay.');
    errs.forEach(function (e, i) { lines.push((i + 1) + '. [' + e.t + '] [' + e.s + '] [' + e.c + '] ' + e.m + (e.d ? (' | ' + e.d) : '')); });
    lines.push('', '------------------------------------------------------------------------', '[PHAN 2 — LOAI 1] TOAN BO HANH VI TREN APP (' + behs.length + ' DONG)', '------------------------------------------------------------------------');
    behs.forEach(function (e) { lines.push('[' + e.t + '] [' + e.s + '] [' + e.c + '] ' + e.m + (e.d ? (' | ' + e.d) : '')); });
    return lines.join('\n');
  }

  function downloadTxt() {
    var txt = buildFullReportText(), d = new Date(), st = (typeof AppState !== 'undefined') ? AppState : {};
    var stamp = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '_' + String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0') + String(d.getSeconds()).padStart(2, '0');
    var fname = 'S16_ALL_LOG_' + (st.studentId || 'APP') + '_' + stamp + '.txt';
    try {
      var blob = new Blob([txt], { type: 'text/plain;charset=utf-8' }), url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = fname; a.style.display = 'none';
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a); }, 1500);
      if (typeof AppUI !== 'undefined' && AppUI.toast) AppUI.toast('📥 Đã tải ' + fname + ' (' + Math.round(txt.length / 1024) + ' KB — đủ 2 loại Log)!');
    } catch (e) {
      if (typeof copyPlainText === 'function') copyPlainText(txt, 'Đã copy toàn bộ Log 2 loại vào khay nhớ tạm!');
    }
  }

  return {
    record: record, getErrorCount: getErrorCount, getPendingQueueCount: function () { return errQueue.length; },
    flushErrorsNow: flushErrorsNow, buildFullReportText: buildFullReportText, downloadTxt: downloadTxt,
    syncTesterLogButton: syncTesterLogButton, auditCurrentUiLayout: auditCurrentUiLayout_, isLogBtnAllowed: isLogBtnAllowed_
  };
})();
