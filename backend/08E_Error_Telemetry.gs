// FILE: 08E_Error_Telemetry.gs | S16 v2.06 — AI-READY MASTER ERROR DIGEST & BUG HISTORY MEMORY
// MO TA: Gom 100% loi hien & ngam (4 Khoi + Sandbox) thanh 1 FILE TONG sieu chuan gui AI fix:
//  - Luu so lich su loi (S16_BUG_HISTORY_JSON) + so da fix (S16_FIXED_BUGS_JSON) -> phan 4 nhom:
//    [NHOM 1] BRAND NEW (🔴 Loi moi hoan toan — chua tung xuat hien)
//    [NHOM 2] REOPENED  (🚨 Tai phat sau khi da fix — kem nguyen van ban fix cu)
//    [NHOM 3] RECURRING (🟠 Loi cu ton dong / tai dien nhieu ngay — chua fix)
//    [NHOM 4] STALE_OLD (🟡 Ban cu da fix — may HS chua Ctrl+Shift+R, KHONG sua code)
//  - Tu cham Muc Do (P0..P3), goi y toa do file FE/BE, Bang Tong Hop Khong Trung Lap dau tep,
//    Chi Tiet Khoi -> Ma HS -> 10 buoc hanh vi Loai 1, va Giao Thuc Chuan AI Fix.

var ErrorTelemetryS16 = (function () {
  var PROP_LATEST = 'S16_LATEST_ERR_DIGEST';
  var PROP_FIXED = 'S16_FIXED_BUGS_JSON';
  var PROP_HISTORY = 'S16_BUG_HISTORY_JSON';
  var MAX_INBOX_KEEP = 1500;

  var BUILTIN_FIXES = [
    { id: 'FIX_20261226_HAILOC', fpPattern: 'HAILOC_EMPTY_OR_EXPIRED', matchRx: /(startTetHaiLoc|submitTetHaiLoc|Lượt Hái Lộc đã hết hạn|s16TetAns)/i, fixedInVersion: 'V16.15.2-PURE', fixedAt: '26/12/2026 00:00', summary: 'Vá Hái Lộc tái dùng phiên ACTIVE & chặn nộp đáp án rỗng' },
    { id: 'FIX_20261226_LEGACY_CHEST', fpPattern: 'LEGACY_SPINCHEST_MBOX', matchRx: /(spinChest|buyMysteryBox|MYSTERY_BOX|openChestWithAnim_)/i, fixedInVersion: 'V16.15.2-PURE', fixedAt: '26/12/2026 00:00', summary: 'Xóa nhánh Rương cũ, hợp nhất 3 Rương · 1 Chìa' },
    { id: 'FIX_20261229_TS10_NULL_TOPIC', fpPattern: 'TS10_NULL_TOPIC', matchRx: /(reading 'topic'|renderTs10ResultHtml_)/i, fixedInVersion: 'v2.06', fixedAt: '29/12/2026 23:30', summary: 'Reset Ts10State.view=hub trước khi xóa session và thêm null-guard ở renderTs10ResultHtml_' },
    { id: 'FIX_20261229_READ_LOCK', fpPattern: 'KHO_DANG_BAN_READ', matchRx: /(Kho đang bận.*getPvpState|Kho đang bận.*heartbeat)/i, fixedInVersion: 'v2.06', fixedAt: '29/12/2026 23:30', summary: 'Gỡ ScriptLock khỏi đường đọc thuần trong 00C_Audit_Gateway.gs' },
    { id: 'FIX_20261231_VERCEL_LIVE', fpPattern: 'VERCEL_FEEDBACK_NOISE', matchRx: /vercel\.live\/_next-live\/feedback/i, fixedInVersion: 'v3.33', fixedAt: '31/12/2026 09:00', summary: 'Lọc bỏ script preview của Vercel khỏi RES_ERR' },
    { id: 'FIX_20261231_LEGACY_KH', fpPattern: 'LEGACY_KH_CMDS', matchRx: /Không hỗ trợ ts10Action:\s*(khProbeLive|khImport)\b/i, fixedInVersion: 'v3.23', fixedAt: '30/12/2026 21:30', summary: 'Chuẩn hóa lệnh Cloud Key Hub sang khImportKeys và khProbeColumn' },
    { id: 'FIX_20261231_EXPIRED_PULSE', fpPattern: 'EXPIRED_PULSE_STOP', matchRx: /(livePulse:.*Phiên đăng nhập hết hạn|heartbeat:.*Phiên học sinh hết hạn)/i, fixedInVersion: 'v3.33', fixedAt: '31/12/2026 09:00', summary: 'Tự dừng HeartbeatMgr & LivePulseMgr khi phiên hết hạn' }
  ];

  function parseVnDateMs_(s) {
    var m = String(s || '').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
    if (!m) return CoreHub.parseDateMs(s);
    var iso = m[3] + '-' + String(m[2]).padStart(2, '0') + '-' + String(m[1]).padStart(2, '0') + 'T' +
      String(m[4] || '00').padStart(2, '0') + ':' + String(m[5] || '00').padStart(2, '0') + ':' + String(m[6] || '00').padStart(2, '0') + '+07:00';
    var t = Date.parse(iso);
    return isNaN(t) ? 0 : t;
  }
  function parseVerNums_(v) {
    var s = String(v || '').trim(), mv = s.match(/^v(\d+)\.(\d+)(?:\.(\d+))?$/i);
    if (mv) return [200 + (parseInt(mv[1], 10) || 0), parseInt(mv[2], 10) || 0, parseInt(mv[3], 10) || 0];
    var m2 = s.match(/^VER(\d+)(?:\.(\d+))?/i);
    if (m2) return [100 + (parseInt(m2[1], 10) || 0), parseInt(m2[2], 10) || 0, 0];
    var m = s.match(/(\d+)\.(\d+)(?:\.(\d+))?/);
    return m ? [parseInt(m[1], 10) || 0, parseInt(m[2], 10) || 0, parseInt(m[3], 10) || 0] : [0, 0, 0];
  }
  function compareVer_(vA, vB) {
    var a = parseVerNums_(vA), b = parseVerNums_(vB);
    for (var i = 0; i < 3; i++) { if (a[i] > b[i]) return 1; if (a[i] < b[i]) return -1; }
    return 0;
  }

  function classifySeverity_(cat, msg) {
    var c = String(cat || '').toUpperCase(), m = String(msg || '');
    if (c === 'RENDER_ERR' || c === 'SERVER_ERR' || /inDoubt|đối soát|Cannot read|ReferenceError|TypeError|SyntaxError/i.test(m)) return { code: 'P0', rank: 0, label: 'P0-NGHIEM_TRONG' };
    if (c === 'JS_ERR' || c === 'PROMISE_ERR' || c === 'API_ERR') return { code: 'P1', rank: 1, label: 'P1-CAO' };
    if (c === 'UI_OVERFLOW_ERR' || c === 'RES_ERR') return { code: 'P2', rank: 2, label: 'P2-HIEN_THI' };
    return { code: 'P3', rank: 3, label: 'P3-NHE' };
  }

  function guessFileHint_(cat, screen, msg) {
    var s = String(screen || '').toLowerCase(), m = String(msg || '').toLowerCase();
    if (s === 'ts10' || m.indexOf('ts10') > -1) return 'FE: js_ts10_student.js + js_ts10_pro.js + js_study_nav.js | BE: 10_TS10_Exam_Engine.gs';
    if (s === 'flashcard' || s === 'exam' || s === 'result' || s === 'arena') return 'FE: js_study_exam.js + js_study_prepare.js | BE: 03_Study_And_Revenge.gs + 03C_Server_Assessment.gs';
    if (m.indexOf('market') > -1 || m.indexOf('pvp') > -1 || m.indexOf('spell') > -1) return 'FE: js_market_pvp.js + js_market_showcase.js | BE: 04B_PvP_Engine.gs + 04F_LivePulse_And_V9Pvp.gs';
    if (m.indexOf('balo') > -1 || m.indexOf('chest') > -1 || m.indexOf('rương') > -1) return 'FE: js_balo_vltk.js + js_balo_chest_pro.js | BE: 04D_Balo_Buy_Use.gs + 05B_Chest_Combo_Engine.gs';
    if (s === 'admin' || m.indexOf('admin') > -1) return 'FE: js_admin_suite.js + js_admin_rules_sim.js | BE: 07_Admin_Cockpit.gs + 00C_Audit_Gateway.gs';
    if (s === 'parent' || m.indexOf('penalty') > -1) return 'FE: js_parent_portal.js + js_student_penalty.js | BE: 09_Penalty_And_VisionAI.gs';
    if (String(cat) === 'UI_OVERFLOW_ERR') return 'FE: css_v2_design_system.css + css_v2_market_chest.css + css_v2_study_pro.css';
    if (s === 'login') return 'FE: js_auth_dash.js + js_api_secure.js | BE: 02_API_Router.gs + 00A_Audit_Security.gs';
    return 'FE: js_auth_dash.js + js_router_events.js | BE: 02_API_Router.gs + 00C_Audit_Gateway.gs';
  }

  function getAllFixedRegistry_() {
    var list = BUILTIN_FIXES.map(function (f) { return Object.assign({}, f, { fixedAtMs: parseVnDateMs_(f.fixedAt) }); });
    try {
      var extra = JSON.parse(PropertiesService.getScriptProperties().getProperty(PROP_FIXED) || '[]');
      if (Array.isArray(extra)) extra.forEach(function (x) {
        if (!x || !x.fpPattern) return;
        var rx = null;
        try { rx = new RegExp(x.matchRegex || x.fpPattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'); } catch (e) {}
        list.push({ id: x.id || ('FIX_CUSTOM_' + list.length), fpPattern: String(x.fpPattern), matchRx: rx, fixedInVersion: String(x.fixedInVersion || S16_META.clientVersion), fixedAt: String(x.fixedAt || ''), fixedAtMs: parseVnDateMs_(x.fixedAt), summary: String(x.summary || '') });
      });
    } catch (e) {}
    return list;
  }
  function loadHistoryMap_() {
    try { var o = JSON.parse(PropertiesService.getScriptProperties().getProperty(PROP_HISTORY) || '{}'); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; }
  }
  function saveHistoryMap_(map) {
    try {
      var ks = Object.keys(map);
      if (ks.length > 120) {
        ks.sort(function (a, b) { return (map[b].lastMs || 0) - (map[a].lastMs || 0); });
        var trim = {}; ks.slice(0, 120).forEach(function (k) { trim[k] = map[k]; });
        map = trim;
      }
      PropertiesService.getScriptProperties().setProperty(PROP_HISTORY, JSON.stringify(map));
    } catch (e) {}
  }

  function matchFixedBug_(fp, msg, reg) {
    var fUp = String(fp || '').toUpperCase(), mStr = String(msg || '');
    for (var i = 0; i < reg.length; i++) {
      var fx = reg[i];
      if (fx.fpPattern && fUp.indexOf(String(fx.fpPattern).toUpperCase()) > -1) return fx;
      if (fx.matchRx && (fx.matchRx.test(mStr) || fx.matchRx.test(fUp))) return fx;
    }
    return null;
  }

  function ensureInboxTab_() {
    var mSS = CoreHub.getMasterSS(), sh = mSS.getSheetByName(CoreHub.SHEET_NAMES.ERROR_INBOX);
    if (!sh) {
      sh = mSS.insertSheet(CoreHub.SHEET_NAMES.ERROR_INBOX);
      sh.getRange(1, 1, 1, 11).setValues([['TIME_VN', 'GRADE', 'STUDENT_ID', 'SCREEN', 'CATEGORY', 'FINGERPRINT', 'CLIENT_VER', 'DEVICE', 'COUNT', 'MESSAGE_STACK', 'BREADCRUMBS']])
        .setFontWeight('bold').setBackground('#7f1d1d').setFontColor('#fef08a');
      sh.setFrozenRows(1);
    }
    return sh;
  }

  function isIgnorableBusinessMsg_(cat, msg) {
    if (String(cat || '').toUpperCase() !== 'API_ERR') return false;
    return /(Không đủ.*Vàng|Sai mã PIN|Hết lượt|Chế Độ Khởi Động|đã dùng lượt|quá hạn Deadline|Chưa chọn|đã mở đủ|không tồn tại trong lớp|Chỉ phát SOS|đăng ký đủ tối đa|chỉ mua tối đa|Bạn chưa có Rương|đã dùng hết 1 lượt|chỉ dành riêng cho VIP|đã sở hữu gói VIP|Hãy nhập đáp án|Không tìm thấy Mã HS|chưa tạo tài khoản|trùng ở nhiều Khối|không có Mã HS|Hai bạn đã giao chiến|đang có ✨ KIM THÂN|Ví Bảo Hộ)/i.test(String(msg || ''));
  }

  function makeFp_(cat, msg) {
    var clean = String(msg || '').toLowerCase().replace(/\b\d{4,}\b/g, '#').replace(/['"][^'"]{1,40}['"]/g, '"*"').replace(/\s+/g, ' ').trim().substring(0, 90);
    return String(cat || 'ERR').toUpperCase() + '|' + clean;
  }

  function ingestBatch(payload) {
    var p = payload || {}, batchId = String(p.batchId || ('B_' + Date.now())).substring(0, 60);
    var errs = Array.isArray(p.errors) ? p.errors : [];
    if (!errs.length) return { status: 'ok', acceptedBatchId: batchId, stored: 0 };
    var grade = CoreHub.normalizeGrade(p.grade || 'SANDBOX');
    var sid = String(p.studentId || 'ANON').trim().toUpperCase().substring(0, 24) || 'ANON';
    var cVer = String(p.clientVersion || 'UNKNOWN').trim().substring(0, 32);
    var dev = CoreHub.scrubSecrets(String(p.device || '')).substring(0, 90), rows = [];
    errs.slice(0, 40).forEach(function (e) {
      if (!e) return;
      var cat = String(e.cat || 'JS_ERR').toUpperCase().substring(0, 24);
      var msg = CoreHub.scrubSecrets(String(e.msg || '') + (e.detail ? (' | ' + e.detail) : '')).substring(0, 500);
      if (!msg || isIgnorableBusinessMsg_(cat, msg)) return;
      var tsStr = String(e.ts || '').trim() || CoreHub.formatDateVN(CoreHub.nowVN(), true);
      var scr = String(e.screen || '').substring(0, 32);
      var fp = String(e.fp || '').trim().substring(0, 120) || makeFp_(cat, msg);
      var cnt = Math.max(1, Math.min(999, parseInt(e.count, 10) || 1));
      var bc = CoreHub.scrubSecrets(String(e.breadcrumbs || '')).substring(0, 520);
      rows.push([tsStr, grade, sid, scr, cat, fp, cVer, dev, cnt, msg, bc]);
    });
    if (!rows.length) return { status: 'ok', acceptedBatchId: batchId, stored: 0 };
    CoreHub.withGradeLock(grade, function () {
      var sh = ensureInboxTab_(), lr = sh.getLastRow();
      if (lr > MAX_INBOX_KEEP) throw new Error('Hộp lỗi đầy; cần tổng hợp và lưu trữ, không tự xóa bằng chứng.');
      var safeRows = rows.map(function (row) { return row.map(function (v) { return typeof v === 'string' && /^[=+@\-]/.test(v) ? "'" + v : v; }); });
      sh.getRange(lr + 1, 1, safeRows.length, 11).setValues(safeRows);
    });
    return { status: 'ok', acceptedBatchId: batchId, stored: rows.length, serverTime: CoreHub.formatDateVN(CoreHub.nowVN(), true) };
  }

  function recordServerError(grade, sid, routeName, err) {
    try {
      var msg = (err && err.message) ? err.message : String(err || 'Unknown server error');
      if (isIgnorableBusinessMsg_('API_ERR', msg)) return;
      var fp = makeFp_('SERVER_ERR', routeName + ': ' + msg);
      var cache = CacheService.getScriptCache(), cKey = 'S16_SERR_' + Utilities.base64EncodeWebSafe(fp).substring(0, 48);
      if (cache.get(cKey)) return;
      cache.put(cKey, '1', 60);
      ingestBatch({
        batchId: 'SRV_' + Date.now(), grade: grade || 'SANDBOX', studentId: sid || 'SERVER',
        clientVersion: S16_META.clientVersion, device: 'GAS_SERVER',
        errors: [{ ts: CoreHub.formatDateVN(CoreHub.nowVN(), true), cat: 'SERVER_ERR', screen: String(routeName || 'ROUTER'), msg: routeName + ': ' + msg, detail: (err && err.stack) ? String(err.stack).substring(0, 220) : '', count: 1, fp: fp, breadcrumbs: 'route=' + routeName }]
      });
    } catch (eIgnore) {}
  }

  function buildDailyErrorDigest(modeArg, triggerType) {
    var trig = String(triggerType || 'MANUAL').toUpperCase();
    return CoreHub.withGradeLock('SANDBOX', function () {
      var sh = ensureInboxTab_(), E = COL_MAP.ERROR_INBOX, lr = sh.getLastRow();
      var yDate = new Date(Date.now() - 86400000);
      var yIso = Utilities.formatDate(yDate, S16_META.tz, 'yyyy-MM-dd'), yDisp = Utilities.formatDate(yDate, S16_META.tz, 'dd/MM/yyyy');
      var tDisp = Utilities.formatDate(CoreHub.nowVN(), S16_META.tz, 'dd/MM/yyyy');
      var todayStartMs = parseVnDateMs_(tDisp + ' 00:00:00'), dayKey = (trig === 'CRON_1AM') ? yIso : Utilities.formatDate(CoreHub.nowVN(), S16_META.tz, 'yyyy-MM-dd');
      var targetLabel = (trig === 'CRON_1AM') ? yDisp : (tDisp + ' (Tổng hợp nóng)');
      var fileStamp = (trig === 'CRON_1AM') ? yIso : Utilities.formatDate(CoreHub.nowVN(), S16_META.tz, 'yyyy-MM-dd_HHmm');
      var vals = (lr > 1) ? sh.getRange(2, 1, lr - 1, 11).getValues() : [], takeRows = [], keepRows = [];
      for (var i = 0; i < vals.length; i++) {
        var r = vals[i], tMs = parseVnDateMs_(r[E.TIME]);
        if (trig === 'CRON_1AM' && tMs >= todayStartMs) keepRows.push(r);
        else takeRows.push({ row: r, tMs: tMs || Date.now() });
      }

      var reg = getAllFixedRegistry_(), hist = loadHistoryMap_();
      var buckets = { NEW: {}, REOPEN: {}, KNOWN: {}, FIXED_OLD: {} };
      var totals = { NEW: 0, REOPEN: 0, KNOWN: 0, FIXED_OLD: 0, events: 0 }, gradeMap = {}, fpSummary = {};

      takeRows.forEach(function (item) {
        var r = item.row, g = String(r[E.GRADE] || 'SANDBOX'), sid = String(r[E.SID] || 'ANON'), scr = String(r[E.SCREEN] || '-');
        var cat = String(r[E.CATEGORY] || 'ERR'), fp = String(r[E.FINGERPRINT] || ''), ver = String(r[E.CLIENT_VER] || '?');
        var dev = String(r[E.DEVICE] || ''), cnt = Math.max(1, parseInt(r[E.COUNT], 10) || 1), msg = String(r[E.MESSAGE] || ''), bc = String(r[E.BREADCRUMBS] || ''), tm = String(r[E.TIME] || '');
        var fx = matchFixedBug_(fp, msg, reg), prevH = hist[fp] || null, sec = 'NEW';
        if (fx) {
          var isUpd = (ver !== '?' && compareVer_(ver, fx.fixedInVersion) >= 0), isAfter = (!fx.fixedAtMs || item.tMs >= fx.fixedAtMs);
          sec = (isUpd && isAfter) ? 'REOPEN' : 'FIXED_OLD';
        } else if (prevH && prevH.firstDay && prevH.firstDay !== dayKey) {
          sec = 'KNOWN';
        }
        totals[sec] += cnt; totals.events += cnt;
        gradeMap[g] = gradeMap[g] || { ids: {}, NEW: 0, REOPEN: 0, KNOWN: 0, FIXED_OLD: 0 };
        gradeMap[g].ids[sid] = true; gradeMap[g][sec] += cnt;
        buckets[sec][g] = buckets[sec][g] || {}; buckets[sec][g][sid] = buckets[sec][g][sid] || {};
        var slot = buckets[sec][g][sid][fp];
        if (!slot) buckets[sec][g][sid][fp] = { cat: cat, screen: scr, ver: ver, dev: dev, count: cnt, firstTime: tm, lastTime: tm, msg: msg, bc: bc, fix: fx, hist: prevH };
        else { slot.count += cnt; slot.lastTime = tm; if (bc) slot.bc = bc; if (ver && ver !== '?') slot.ver = ver; }

        var sev = classifySeverity_(cat, msg);
        var sumSlot = fpSummary[fp];
        if (!sumSlot) {
          fpSummary[fp] = { fp: fp, sec: sec, sev: sev, cat: cat, screen: scr, count: cnt, users: {}, grades: {}, msg: msg, bc: bc, fix: fx, hist: prevH, hint: guessFileHint_(cat, scr, msg) };
          sumSlot = fpSummary[fp];
        } else {
          sumSlot.count += cnt;
          if (sec === 'REOPEN' || (sec === 'NEW' && sumSlot.sec === 'FIXED_OLD')) sumSlot.sec = sec;
          if (bc && !sumSlot.bc) sumSlot.bc = bc;
        }
        sumSlot.users[g + ':' + sid] = true; sumSlot.grades[g] = true;
      });

      Object.keys(fpSummary).forEach(function (fp) {
        var s = fpSummary[fp], h = hist[fp];
        if (!h) hist[fp] = { firstDay: dayKey, firstVer: S16_META.clientVersion, lastDay: dayKey, lastMs: Date.now(), days: 1, hits: s.count };
        else {
          if (h.lastDay !== dayKey) { h.days = (h.days || 1) + 1; h.lastDay = dayKey; }
          h.lastMs = Date.now(); h.hits = (h.hits || 0) + s.count;
        }
      });
      saveHistoryMap_(hist);

      var builtAt = CoreHub.formatDateVN(CoreHub.nowVN(), true), affectedGrades = [], sumParts = [];
      ['6', '7', '8', '9', 'SANDBOX'].forEach(function (g) {
        if (!gradeMap[g]) return;
        var idArr = Object.keys(gradeMap[g].ids).sort();
        affectedGrades.push({ grade: g, ids: idArr, newCnt: gradeMap[g].NEW + gradeMap[g].KNOWN, reopenCnt: gradeMap[g].REOPEN, fixedOldCnt: gradeMap[g].FIXED_OLD });
        sumParts.push((g === 'SANDBOX' ? 'SB' : ('Khối ' + g)) + ' (' + idArr.length + ' ID: ' + idArr.slice(0, 6).join(', ') + (idArr.length > 6 ? '...' : '') + ')');
      });

      var rankedFps = Object.keys(fpSummary).map(function (k) { return fpSummary[k]; }).sort(function (a, b) {
        var secW = { REOPEN: 0, NEW: 1, KNOWN: 2, FIXED_OLD: 3 };
        return (a.sev.rank - b.sev.rank) || ((secW[a.sec] || 9) - (secW[b.sec] || 9)) || (b.count - a.count);
      });

      var lines = [
        '==============================================================================',
        'TRẢ BÀI CHỮA LÀNH S16 — FILE TỔNG HỢP LOG LỖI & HÀNH VI CHUẨN AI FIX (4 KHỐI)',
        '==============================================================================',
        'CHỈ THỊ DÀNH CHO AI FIX LỖI:',
        '  1. Đọc [PHẦN 0: BẢNG PHÂN LOẠI TỔNG THỂ] trước -> xử lý đúng thứ tự P0 -> P1 -> P2 -> P3.',
        '  2. [🔴 MỚI] & [🚨 TÁI PHÁT SAU FIX] & [🟠 TỒN ĐỌNG]: BẮT BUỘC truy gốc từ 10 hành vi Loại 1 trước lỗi và tọa độ FE/BE gợi ý.',
        '  3. [🟡 BẢN CŨ ĐÃ FIX]: KHÔNG sửa code (chỉ do máy HS lưu cache bản cũ).',
        '  4. Sau khi sửa xong: thêm Fingerprint vào BUILTIN_FIXES / Sổ Đã Fix để sáng mai máy chủ tự phân biệt Tái Phát vs Bản Cũ.',
        '------------------------------------------------------------------------------',
        'Ngày dữ liệu      : ' + targetLabel,
        'Thời điểm tổng hợp: ' + builtAt + ' (GMT+7) | Nguồn: ' + (trig === 'CRON_1AM' ? 'AUTO 01:00 SÁNG' : 'ADMIN TỔNG HỢP NGAY'),
        'Phiên bản máy chủ : ' + S16_META.clientVersion + ' (' + S16_META.buildId + ')',
        'TỔNG KẾT 4 NHÓM   : ' + totals.events + ' lượt lỗi | 🔴 MỚI: ' + totals.NEW + ' | 🚨 TÁI PHÁT SAU FIX: ' + totals.REOPEN + ' | 🟠 CŨ TỒN ĐỌNG: ' + totals.KNOWN + ' | 🟡 BẢN CŨ: ' + totals.FIXED_OLD,
        'Phân bổ Khối / ID : ' + (sumParts.length ? sumParts.join(' · ') : '0 lỗi hệ thống trên cả 4 Khối!'), '',
        '==============================================================================',
        '[PHẦN 0] BẢNG PHÂN LOẠI ĐỘ ƯU TIÊN & LỊCH SỬ LỖI (' + rankedFps.length + ' MẪU LỖI ĐỘC LẬP)',
        '=============================================================================='
      ];
      if (!rankedFps.length) {
        lines.push('  ✅ Tuyệt vời! Không ghi nhận bất kỳ lỗi hệ thống hay lỗi hiển thị ngầm nào!');
      } else {
        var tagMap = { NEW: '🔴 MỚI HOÀN TOÀN', REOPEN: '🚨 TÁI PHÁT SAU FIX', KNOWN: '🟠 CŨ TỒN ĐỌNG', FIXED_OLD: '🟡 BẢN CŨ ĐÃ FIX' };
        rankedFps.forEach(function (it, idx) {
          var uCnt = Object.keys(it.users).length, gList = Object.keys(it.grades).join(',');
          var hInfo = it.hist ? ('Đã gặp ' + (it.hist.days || 1) + ' ngày từ ' + it.hist.firstDay + ' (tổng ' + (it.hist.hits || it.count) + ' lượt)') : 'Lần đầu tiên xuất hiện hôm nay';
          lines.push((idx + 1) + '. [' + it.sev.label + '] [' + tagMap[it.sec] + '] (x' + it.count + ' · ' + uCnt + ' HS · Khối ' + gList + ')');
          lines.push('   Fingerprint : ' + it.fp);
          lines.push('   Lịch sử     : ' + hInfo + (it.fix ? (' | Fix cũ (' + it.fix.fixedInVersion + ' · ' + it.fix.fixedAt + '): ' + it.fix.summary) : ''));
          lines.push('   Tọa độ nghi : ' + it.hint);
          lines.push('   Lỗi gốc     : ' + it.msg);
          if (it.bc) lines.push('   10 hành vi  : ' + it.bc);
        });
      }
      lines.push('');

      function appendSec_(secKey, title, emptyMsg) {
        lines.push('------------------------------------------------------------------------------');
        lines.push(title + ' (' + totals[secKey] + ' lượt)');
        lines.push('------------------------------------------------------------------------------');
        var gKeys = ['6', '7', '8', '9', 'SANDBOX'].filter(function (g) { return buckets[secKey][g]; });
        if (!gKeys.length) { lines.push('  ' + emptyMsg); lines.push(''); return; }
        gKeys.forEach(function (g) {
          var sids = Object.keys(buckets[secKey][g]).sort();
          lines.push('>>> ' + (g === 'SANDBOX' ? 'KHO SANDBOX' : ('KHỐI ' + g)) + ' (' + sids.length + ' Mã HS):');
          sids.forEach(function (sid) {
            lines.push('  [ID: ' + sid + ']');
            Object.keys(buckets[secKey][g][sid]).forEach(function (fp, idx) {
              var s = buckets[secKey][g][sid][fp], note = '';
              if (s.fix && secKey === 'REOPEN') note = ' [⚠️ TÁI PHÁT SAU FIX ' + s.fix.fixedAt + ' (' + s.fix.fixedInVersion + '): ' + s.fix.summary + ']';
              else if (s.fix && secKey === 'FIXED_OLD') note = ' [✅ ĐÃ FIX ' + s.fix.fixedAt + ' (' + s.fix.fixedInVersion + ') — Máy HS còn cache ' + s.ver + ']';
              else if (s.hist && secKey === 'KNOWN') note = ' [🟠 TỒN ĐỌNG TỪ ' + s.hist.firstDay + ' (' + (s.hist.days || 1) + ' ngày)]';
              lines.push('    ' + (idx + 1) + '. [' + s.cat + '] (x' + s.count + ') | Lúc: ' + s.lastTime + ' | Màn: ' + s.screen + ' | Ver: ' + s.ver + ' | Máy: ' + s.dev);
              lines.push('       Lỗi : ' + s.msg + note);
              if (s.bc) lines.push('       Hành vi trước lỗi (Loại 1): ' + s.bc);
            });
          });
          lines.push('');
        });
      }
      appendSec_('NEW', '[PHẦN A] 🔴 LỖI MỚI HOÀN TOÀN CHƯA TỪNG XUẤT HIỆN', 'Không ghi nhận lỗi mới nào!');
      appendSec_('REOPEN', '[PHẦN B] 🚨 CẢNH BÁO TÁI PHÁT SAU KHI ĐÃ FIX (ƯU TIÊN SỐ 1)', 'Không có lỗi nào tái phát sau khi đã fix!');
      appendSec_('KNOWN', '[PHẦN C] 🟠 LỖI CŨ TỒN ĐỌNG / TÁI DIỄN (CHƯA ĐƯỢC FIX)', 'Không có lỗi tồn đọng từ các ngày trước!');
      appendSec_('FIXED_OLD', '[PHẦN D] 🟡 LỖI TỪ BẢN CŨ ĐÃ FIX (MÁY HS CHƯA CẬP NHẬT — KHÔNG SỬA CODE)', 'Không có máy học sinh nào gửi lỗi từ bản cũ!');

      var plainText = lines.join('\n'), dir = CoreHub.getOrCreateFolder(CoreHub.getRootFolder(), S16_META.errorDigestFolderName);
      var fName = 'ERROR_DIGEST_' + fileStamp + '.txt', fObj = dir.createFile(fName, plainText, MimeType.PLAIN_TEXT);
      if (lr > 1) {
        sh.getRange(2, 1, lr - 1, 11).clearContent();
        if (keepRows.length) sh.getRange(2, 1, keepRows.length, 11).setValues(keepRows);
      }
      var meta = {
        dateLabel: targetLabel, builtAt: builtAt, trigger: trig, fileId: fObj.getId(), fileUrl: fObj.getUrl(), fileName: fName, folderUrl: dir.getUrl(),
        totalEvents: totals.events, newCount: totals.NEW, knownCount: totals.KNOWN, reopenCount: totals.REOPEN, fixedOldCount: totals.FIXED_OLD,
        affectedGrades: affectedGrades, summaryLine: sumParts.length ? sumParts.join(' · ') : '0 lỗi hệ thống trên cả 4 Khối', acknowledged: false
      };
      PropertiesService.getScriptProperties().setProperty(PROP_LATEST, JSON.stringify(meta));
      try { CacheService.getScriptCache().remove('S16_COCKPIT_V1'); } catch (eC) {}
      return { status: 'ok', meta: meta, plainText: plainText, message: 'Đã tổng hợp ' + totals.events + ' lượt lỗi (' + rankedFps.length + ' mẫu) vào ' + fName + '!' };
    });
  }

  function getLatestDigestMeta() {
    var meta = null, pendingRows = 0;
    try { var raw = PropertiesService.getScriptProperties().getProperty(PROP_LATEST); if (raw) meta = JSON.parse(raw); } catch (e) {}
    try { var sh = CoreHub.getMasterSS().getSheetByName(CoreHub.SHEET_NAMES.ERROR_INBOX); if (sh) pendingRows = Math.max(0, sh.getLastRow() - 1); } catch (e2) {}
    return { latest: meta, pendingInboxCount: pendingRows };
  }
  function getDigestText(fileId) {
    var fid = String(fileId || '').trim();
    if (!fid) { var m = getLatestDigestMeta().latest; fid = m ? m.fileId : ''; }
    if (!fid) return { status: 'error', message: 'Chưa có tệp Log tổng hợp nào! Hãy bấm [🔄 TỔNG HỢP NGAY].' };
    var f = DriveApp.getFileById(fid);
    return { status: 'ok', fileName: f.getName(), fileUrl: f.getUrl(), plainText: f.getBlob().getDataAsString('UTF-8') };
  }
  function ackDigest() {
    var props = PropertiesService.getScriptProperties(), raw = props.getProperty(PROP_LATEST);
    if (raw) { var m = JSON.parse(raw); m.acknowledged = true; m.ackAt = CoreHub.formatDateVN(CoreHub.nowVN(), true); props.setProperty(PROP_LATEST, JSON.stringify(m)); }
    try { CacheService.getScriptCache().remove('S16_COCKPIT_V1'); } catch (e) {}
    return { status: 'ok', message: 'Đã đánh dấu ĐÃ XỬ LÝ báo cáo lỗi này!' };
  }
  function markFixedBug(params) {
    var pat = String(params.fpPattern || '').trim(), sum = String(params.summary || '').trim();
    if (!pat) return { status: 'error', message: 'Thiếu mã dấu vân tay / từ khóa lỗi!' };
    var ver = String(params.fixedInVersion || S16_META.clientVersion).trim();
    var at = String(params.fixedAt || Utilities.formatDate(CoreHub.nowVN(), S16_META.tz, 'dd/MM/yyyy HH:mm')).trim();
    var props = PropertiesService.getScriptProperties(), list = [];
    try { list = JSON.parse(props.getProperty(PROP_FIXED) || '[]'); if (!Array.isArray(list)) list = []; } catch (e) { list = []; }
    list.push({ id: 'FIX_' + Date.now(), fpPattern: pat, fixedInVersion: ver, fixedAt: at, summary: sum || ('Đã sửa ngày ' + at) });
    if (list.length > 50) list = list.slice(-50);
    props.setProperty(PROP_FIXED, JSON.stringify(list));
    return { status: 'ok', count: list.length, message: 'Đã ghi sổ ĐÃ FIX [' + pat + '] lúc ' + at + ' (' + ver + ')!' };
  }
  function handleAction(grade, params) {
    var cmd = String(params.cmd || params.action || '').trim();
    if (cmd === 'ingestBatch') return ingestBatch(params);
    if (cmd === 'getLatestDigest') return { status: 'ok', data: getLatestDigestMeta() };
    if (cmd === 'getDigestText') return getDigestText(params.fileId);
    if (cmd === 'runDigestNow') return buildDailyErrorDigest('', 'MANUAL');
    if (cmd === 'ackDigest') return ackDigest();
    if (cmd === 'markFixedBug') return markFixedBug(params);
    return { status: 'error', message: 'Không hỗ trợ telemetryAction: ' + cmd };
  }
  return {
    ingestBatch: ingestBatch, recordServerError: recordServerError, buildDailyErrorDigest: buildDailyErrorDigest,
    getLatestDigestMeta: getLatestDigestMeta, getDigestText: getDigestText, ackDigest: ackDigest,
    markFixedBug: markFixedBug, handleAction: handleAction
  };
})();
