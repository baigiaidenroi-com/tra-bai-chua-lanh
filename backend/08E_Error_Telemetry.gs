// FILE: 08E_Error_Telemetry.gs | S16 V16.15.2-PURE
// MO TA: Hop Den Thu Thap Loi Tu Dong (Client + Server) & Tong Hop 01h00 Sang:
//  - ACK-Purge: tra acceptedBatchId de may HS tu xoa sach log cu ngay khi gui xong.
//  - So Loi Da Fix (FIXED_BUG_REGISTRY) co ngay/gio GMT+7 + phien ban -> tu dong phan 3 nhom:
//    [A] Loi MOI chua fix (phan nhom chuan Khoi -> Ma HS ID)
//    [B] CANH BAO TAI PHAT sau khi da fix (may da len ban moi van bi)
//    [C] Loi DA FIX truoc do (may HS dung cache ban cu chua kip cap nhat)
//  - 01h00 sang tu luu .TXT vao Drive [06_BAO_CAO_LOI_TU_DONG], don sach Error_Inbox & bat Push Admin.

var ErrorTelemetryS16 = (function () {
  var PROP_LATEST = 'S16_LATEST_ERR_DIGEST';
  var PROP_FIXED = 'S16_FIXED_BUGS_JSON';
  var MAX_INBOX_KEEP = 1500;

  var BUILTIN_FIXES = [
    { id: 'FIX_20261226_HAILOC', fpPattern: 'HAILOC_EMPTY_OR_EXPIRED', matchRx: /(startTetHaiLoc|submitTetHaiLoc|Lượt Hái Lộc đã hết hạn|s16TetAns)/i, fixedInVersion: 'V16.15.2-PURE', fixedAt: '26/12/2026 00:00', summary: 'Vá Hái Lộc tái dùng phiên ACTIVE & chặn nộp đáp án rỗng không tắt hộp' },
    { id: 'FIX_20261226_LEGACY_CHEST', fpPattern: 'LEGACY_SPINCHEST_MBOX', matchRx: /(spinChest|buyMysteryBox|MYSTERY_BOX|openChestWithAnim_)/i, fixedInVersion: 'V16.15.2-PURE', fixedAt: '26/12/2026 00:00', summary: 'Xóa nhánh Rương cũ spinChest/MYSTERY_BOX, hợp nhất 3 Rương · 1 Chìa' },
    { id: 'FIX_20261226_PREVIEW_GATE', fpPattern: 'PREVIEW_GET_BACKDOOR', matchRx: /(bossTetAction.*PREVIEW|studentPenaltyAction.*PREVIEW|previewLocked)/i, fixedInVersion: 'V16.15.2-PURE', fixedAt: '26/12/2026 00:00', summary: 'Khóa kín cửa sau PREVIEW cho cả GET và POST trong 02_API_Router.gs' },
    { id: 'FIX_20261226_ICON_ASSETS', fpPattern: 'MISSING_ITEM_WEBP', matchRx: /(assets\/it_[a-z0-9_]+\.webp|assets\/chest_[a-z]+\.webp)/i, fixedInVersion: 'V16.15.2-PURE', fixedAt: '26/12/2026 00:00', summary: 'Đồng bộ đủ 47 ảnh WebP (21 cũ + 26 Pháp Bảo Ngũ Hành)' }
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
    var s = String(v || '').trim(), mv = s.match(/^VER(\d+)(?:\.(\d+))?(?:\.(\d+))?/i);
    if (mv) return [100 + (parseInt(mv[1], 10) || 0), parseInt(mv[2], 10) || 0, parseInt(mv[3], 10) || 0];
    var m = s.match(/(\d+)\.(\d+)(?:\.(\d+))?/);
    return m ? [parseInt(m[1], 10) || 0, parseInt(m[2], 10) || 0, parseInt(m[3], 10) || 0] : [0, 0, 0];
  }
  function compareVer_(vA, vB) {
    var a = parseVerNums_(vA), b = parseVerNums_(vB);
    for (var i = 0; i < 3; i++) { if (a[i] > b[i]) return 1; if (a[i] < b[i]) return -1; }
    return 0;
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
    return /(Không đủ.*Vàng|Sai mã PIN|Hết lượt|Chế Độ Khởi Động|đã dùng lượt|quá hạn Deadline|Chưa chọn|đã mở đủ|không tồn tại trong lớp|Chỉ phát SOS|đăng ký đủ tối đa|chỉ mua tối đa|Bạn chưa có Rương|đã dùng hết 1 lượt|chỉ dành riêng cho VIP|đã sở hữu gói VIP|Hãy nhập đáp án|Không tìm thấy Mã HS|chưa tạo tài khoản|trùng ở nhiều Khối|không có Mã HS)/i.test(String(msg || ''));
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
      var bc = CoreHub.scrubSecrets(String(e.breadcrumbs || '')).substring(0, 320);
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
      var todayStartMs = parseVnDateMs_(tDisp + ' 00:00:00');
      var targetLabel = (trig === 'CRON_1AM') ? yDisp : (tDisp + ' (Tổng hợp nóng)');
      var fileStamp = (trig === 'CRON_1AM') ? yIso : Utilities.formatDate(CoreHub.nowVN(), S16_META.tz, 'yyyy-MM-dd_HHmm');
      var vals = (lr > 1) ? sh.getRange(2, 1, lr - 1, 11).getValues() : [], takeRows = [], keepRows = [];
      for (var i = 0; i < vals.length; i++) {
        var r = vals[i], tMs = parseVnDateMs_(r[E.TIME]);
        if (trig === 'CRON_1AM' && tMs >= todayStartMs) keepRows.push(r);
        else takeRows.push({ row: r, tMs: tMs || Date.now() });
      }

      var reg = getAllFixedRegistry_(), buckets = { NEW: {}, REOPEN: {}, FIXED_OLD: {} }, totals = { NEW: 0, REOPEN: 0, FIXED_OLD: 0, events: 0 }, gradeMap = {};
      takeRows.forEach(function (item) {
        var r = item.row, g = String(r[E.GRADE] || 'SANDBOX'), sid = String(r[E.SID] || 'ANON'), scr = String(r[E.SCREEN] || '-');
        var cat = String(r[E.CATEGORY] || 'ERR'), fp = String(r[E.FINGERPRINT] || ''), ver = String(r[E.CLIENT_VER] || '?');
        var dev = String(r[E.DEVICE] || ''), cnt = Math.max(1, parseInt(r[E.COUNT], 10) || 1), msg = String(r[E.MESSAGE] || ''), bc = String(r[E.BREADCRUMBS] || ''), tm = String(r[E.TIME] || '');
        var fx = matchFixedBug_(fp, msg, reg), sec = 'NEW';
        if (fx) {
          var isUpd = (ver !== '?' && compareVer_(ver, fx.fixedInVersion) >= 0), isAfter = (!fx.fixedAtMs || item.tMs >= fx.fixedAtMs);
          sec = (isUpd && isAfter) ? 'REOPEN' : 'FIXED_OLD';
        }
        totals[sec] += cnt; totals.events += cnt;
        gradeMap[g] = gradeMap[g] || { ids: {}, NEW: 0, REOPEN: 0, FIXED_OLD: 0 };
        gradeMap[g].ids[sid] = true; gradeMap[g][sec] += cnt;
        buckets[sec][g] = buckets[sec][g] || {}; buckets[sec][g][sid] = buckets[sec][g][sid] || {};
        var slot = buckets[sec][g][sid][fp];
        if (!slot) buckets[sec][g][sid][fp] = { cat: cat, screen: scr, ver: ver, dev: dev, count: cnt, firstTime: tm, lastTime: tm, msg: msg, bc: bc, fix: fx };
        else { slot.count += cnt; slot.lastTime = tm; if (bc) slot.bc = bc; if (ver && ver !== '?') slot.ver = ver; }
      });

      var builtAt = CoreHub.formatDateVN(CoreHub.nowVN(), true), affectedGrades = [], sumParts = [];
      ['6', '7', '8', '9', 'SANDBOX'].forEach(function (g) {
        if (!gradeMap[g]) return;
        var idArr = Object.keys(gradeMap[g].ids).sort();
        affectedGrades.push({ grade: g, ids: idArr, newCnt: gradeMap[g].NEW, reopenCnt: gradeMap[g].REOPEN, fixedOldCnt: gradeMap[g].FIXED_OLD });
        sumParts.push((g === 'SANDBOX' ? 'SB' : ('Khối ' + g)) + ' (' + idArr.length + ' ID: ' + idArr.slice(0, 6).join(', ') + (idArr.length > 6 ? '...' : '') + ')');
      });

      var lines = [
        '==============================================================================',
        'TRẢ BÀI CHỮA LÀNH S16 — BÁO CÁO TỔNG HỢP LỖI TỰ ĐỘNG (4 KHỐI + SANDBOX)',
        '==============================================================================',
        'Ngày dữ liệu      : ' + targetLabel,
        'Thời điểm tổng hợp: ' + builtAt + ' (GMT+7) | Nguồn: ' + (trig === 'CRON_1AM' ? 'AUTO 01:00 SÁNG' : 'ADMIN TỔNG HỢP NGAY'),
        'Phiên bản máy chủ : ' + S16_META.clientVersion + ' (' + S16_META.buildId + ')',
        'TỔNG KẾT NHANH    : ' + totals.events + ' lượt lỗi | MỚI: ' + totals.NEW + ' | TÁI PHÁT SAU FIX: ' + totals.REOPEN + ' | ĐÃ FIX (BẢN CŨ): ' + totals.FIXED_OLD,
        'Phân bổ Khối / ID : ' + (sumParts.length ? sumParts.join(' · ') : '0 lỗi hệ thống trên cả 4 Khối!'), ''
      ];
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
              var s = buckets[secKey][g][sid][fp], fixNote = '';
              if (s.fix && secKey === 'REOPEN') fixNote = ' [⚠️ TÁI PHÁT SAU FIX NGÀY ' + s.fix.fixedAt + ' (Bản ' + s.fix.fixedInVersion + ') — CẦN KIỂM TRA LẠI!]';
              else if (s.fix && secKey === 'FIXED_OLD') fixNote = ' [✅ ĐÃ FIX NGÀY ' + s.fix.fixedAt + ' (Bản ' + s.fix.fixedInVersion + ') — Máy HS dùng bản cũ ' + s.ver + ' chưa cập nhật: ' + s.fix.summary + ']';
              lines.push('    ' + (idx + 1) + '. [' + s.cat + '] (x' + s.count + ') | Lúc: ' + s.lastTime + ' | Màn: ' + s.screen + ' | Ver: ' + s.ver + ' | Máy: ' + s.dev);
              lines.push('       Lỗi : ' + s.msg + fixNote);
              if (s.bc) lines.push('       5 bước trước lỗi: ' + s.bc);
            });
          });
          lines.push('');
        });
      }
      appendSec_('NEW', '[PHẦN A] 🔴 LỖI MỚI CHƯA FIX (GỬI AI FIX NGAY)', 'Không ghi nhận lỗi mới nào!');
      appendSec_('REOPEN', '[PHẦN B] 🚨 CẢNH BÁO TÁI PHÁT SAU KHI ĐÃ FIX', 'Không có lỗi nào tái phát sau khi đã fix!');
      appendSec_('FIXED_OLD', '[PHẦN C] 🟡 LỖI ĐÃ FIX TRƯỚC ĐÓ (MÁY HS CHƯA KỊP UPDATE CACHE)', 'Không có máy học sinh nào gửi lỗi từ bản cũ!');

      var plainText = lines.join('\n'), dir = CoreHub.getOrCreateFolder(CoreHub.getRootFolder(), S16_META.errorDigestFolderName);
      var fName = 'ERROR_DIGEST_' + fileStamp + '.txt', fObj = dir.createFile(fName, plainText, MimeType.PLAIN_TEXT);
      if (lr > 1) {
        sh.getRange(2, 1, lr - 1, 11).clearContent();
        if (keepRows.length) sh.getRange(2, 1, keepRows.length, 11).setValues(keepRows);
      }
      var meta = {
        dateLabel: targetLabel, builtAt: builtAt, trigger: trig, fileId: fObj.getId(), fileUrl: fObj.getUrl(), fileName: fName, folderUrl: dir.getUrl(),
        totalEvents: totals.events, newCount: totals.NEW, reopenCount: totals.REOPEN, fixedOldCount: totals.FIXED_OLD,
        affectedGrades: affectedGrades, summaryLine: sumParts.length ? sumParts.join(' · ') : '0 lỗi hệ thống trên cả 4 Khối', acknowledged: false
      };
      PropertiesService.getScriptProperties().setProperty(PROP_LATEST, JSON.stringify(meta));
      try { CacheService.getScriptCache().remove('S16_COCKPIT_V1'); } catch (eC) {}
      return { status: 'ok', meta: meta, plainText: plainText, message: 'Đã tổng hợp ' + totals.events + ' lượt lỗi vào ' + fName + '!' };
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
    if (list.length > 40) list = list.slice(-40);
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
