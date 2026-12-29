// =========================================================================
// FILE: js_telemetry_ui.js | DU AN: TRA BAI CHUA LANH S16 (V16.15.2-PURE)
// MO TA: Thanh Thong Bao Day (Push Notification) Log Loi Sang 01h00 tren
//        dinh Admin Dashboard: Phan nhom chinh xac Khoi & Ma HS (ID),
//        1-Click tai file .TXT gui AI fix, Tong hop ngay, Danh dau Da xu ly
//        & Ghi so Loi Da Fix kem Ngay/Gio GMT+7.
// =========================================================================

var TelemetryUIState = { lastText: '', lastFileName: '', busy: false };

function renderErrorDigestBannerHtml() {
  var ed = (AdminState.cockpit && AdminState.cockpit.errorDigest) || null;
  if (!ed) return '';
  var lt = ed.latest || null, pend = parseInt(ed.pendingInboxCount, 10) || 0;
  var hasAlert = !!(lt && !lt.acknowledged && ((lt.newCount || 0) > 0 || (lt.reopenCount || 0) > 0 || (lt.totalEvents || 0) > 0));
  var pendTag = pend > 0 ? (' <span class="pill" style="background:#ea580c;color:#fff;">+' + pend + ' lỗi mới đang chờ gom</span>') : '';

  if (!lt) {
    return '<div class="err-push-bar clean">' +
      '<div style="flex:1;min-width:220px;"><div style="font-size:12.5px;font-weight:900;">📡 HỘP ĐEN LỖI TỰ ĐỘNG 01:00 SÁNG: Sẵn sàng thu thập 4 Khối + Sandbox' + pendTag + '</div>' +
      '<div style="font-size:11px;font-weight:700;opacity:0.85;margin-top:2px;">Tự lưu tệp .TXT mỗi 01:00 sáng vào Drive [app TRA BAI NEW 2k7 / 06_BAO_CAO_LOI_TU_DONG] — Bấm nút bên phải để gom &amp; xem ngay!</div></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;"><button class="btn btn-sm btn-yellow" data-act="teleRunNow">🔄 TỔNG HỢP &amp; XEM NGAY</button></div></div>';
  }

  var breakdown = '🔴 Mới: <b>' + (lt.newCount || 0) + '</b> · 🚨 Tái phát: <b>' + (lt.reopenCount || 0) + '</b> · 🟠 Tồn đọng: <b>' + (lt.knownCount || 0) + '</b> · 🟡 Bản cũ: <b>' + (lt.fixedOldCount || 0) + '</b>';
  var title = hasAlert
    ? ('🔔 LOG LỖI TỔNG HỢP (' + escapeHtml(lt.dateLabel) + '): ' + (lt.totalEvents || 0) + ' lượt lỗi!')
    : ('✅ BÁO CÁO LỖI 01:00 SÁNG (' + escapeHtml(lt.dateLabel) + '): ' + (lt.acknowledged ? 'ĐÃ XỬ LÝ' : '0 LỖI HỆ THỐNG TRÊN CẢ 4 KHỐI'));

  return '<div class="err-push-bar ' + (hasAlert ? 'urgent' : 'clean') + '">' +
    '<div style="flex:1;min-width:240px;">' +
      '<div style="font-size:13.5px;font-weight:900;">' + title + pendTag + '</div>' +
      '<div style="font-size:12px;font-weight:800;margin-top:3px;">' + breakdown + ' · <span>' + escapeHtml(lt.summaryLine || '') + '</span></div>' +
      '<div style="font-size:11px;font-weight:700;opacity:0.85;margin-top:2px;">Tổng hợp lúc: ' + escapeHtml(lt.builtAt || '') + ' • Tệp Drive: ' + escapeHtml(lt.fileName || '') + '</div>' +
    '</div>' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
      '<button class="btn btn-sm btn-red" data-act="teleDlDigest">📥 TẢI LOG TỔNG HỢP (.TXT)</button>' +
      '<button class="btn btn-sm btn-blue" data-act="teleViewDigest">👁️ XEM KHỐI / ID</button>' +
      '<button class="btn btn-sm btn-yellow" data-act="teleRunNow">🔄 TỔNG HỢP NGAY</button>' +
      (!lt.acknowledged ? '<button class="btn btn-sm btn-green" data-act="teleAck">✅ ĐÃ XỬ LÝ</button>' : '') +
    '</div></div>';
}

function triggerDownloadTxtFile_(fname, txt) {
  try {
    var blob = new Blob([txt], { type: 'text/plain;charset=utf-8' }), url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = fname || 'ERROR_DIGEST_S16.txt'; a.style.display = 'none';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a); }, 1500);
    AppUI.toast('📥 Đã tải tệp ' + (fname || 'ERROR_DIGEST.txt') + ' — Thầy gửi thẳng tệp này cho AI fix nhé!');
  } catch (e) {
    copyPlainText(txt, 'Đã copy toàn bộ Log Lỗi Tổng Hợp vào khay nhớ tạm!');
  }
}

async function openErrorDigestModal_() {
  var ed = (AdminState.cockpit && AdminState.cockpit.errorDigest) || {}, lt = ed.latest || null;
  AppUI.openModal('🔔 BÁO CÁO LỖI TỔNG HỢP 4 KHỐI (01:00 SÁNG)', '<div style="text-align:center;padding:24px;font-weight:900;">Đang tải nội dung báo cáo từ Google Drive...</div>', '#7f1d1d', '#fef08a', '');
  var r = await ApiClient.get('telemetryAction', { cmd: 'getDigestText', fileId: lt ? lt.fileId : '' }, 25000);
  if (!r || r.status !== 'ok') { AppUI.closeModal(); AppUI.toast((r && r.message) || 'Chưa có báo cáo lỗi nào!'); return; }
  TelemetryUIState.lastText = r.plainText || '';
  TelemetryUIState.lastFileName = r.fileName || 'ERROR_DIGEST_S16.txt';

  var pills = ((lt && lt.affectedGrades) || []).map(function (ag) {
    return '<div class="neo-card" style="padding:8px 10px;margin-bottom:6px;background:#fff;border-left:6px solid ' + ((ag.newCnt || ag.reopenCnt) ? '#dc2626' : '#16a34a') + ';">' +
      '<b>' + (ag.grade === 'SANDBOX' ? 'KHO SANDBOX' : ('KHỐI ' + escapeHtml(ag.grade))) + '</b> (' + ag.ids.length + ' ID: <span style="color:#1d4ed8;">' + escapeHtml(ag.ids.join(', ')) + '</span>) — ' +
      '🔴 Mới: <b>' + ag.newCnt + '</b> · 🚨 Tái phát: <b>' + ag.reopenCnt + '</b> · 🟡 Bản cũ: <b>' + ag.fixedOldCnt + '</b></div>';
  }).join('') || '<div class="neo-card" style="background:#f0fdf4;color:#166534;font-weight:900;">✅ Không có Khối / ID nào phát sinh lỗi trong kỳ báo cáo này!</div>';

  var fixForm = '<div class="neo-card" style="background:#eff6ff;border-color:#2563eb;margin-top:8px;">' +
    '<div style="font-size:12px;font-weight:900;color:#1e3a8a;margin-bottom:6px;">📌 GHI SỔ LỖI ĐÃ FIX (TỰ ĐÓNG DẤU NGÀY/GIỜ GMT+7 CHO CÁC LOG TỪ BẢN CŨ HÔM SAU):</div>' +
    '<div class="grid-2" style="margin-bottom:6px;">' +
      '<input id="s16FixPat" class="inp" style="padding:7px;font-size:12px;" placeholder="Từ khóa / Fingerprint lỗi đã fix (VD: startTetHaiLoc)">' +
      '<input id="s16FixSum" class="inp" style="padding:7px;font-size:12px;" placeholder="Ghi chú cách đã sửa (VD: Đã vá không tắt hộp)">' +
    '</div>' +
    '<button class="btn btn-sm btn-blue" data-act="teleMarkFixed">📌 LƯU SỔ ĐÃ FIX (TỰ GẮN NGÀY GIỜ HIỆN TẠI)</button></div>';

  var body = pills +
    '<textarea id="s16ErrDigestTxt" class="inp" readonly style="height:280px;font-family:Consolas,monospace;font-size:11.5px;background:#0f172a;color:#f8fafc;">' + escapeHtml(TelemetryUIState.lastText) + '</textarea>' +
    fixForm;
  var foot = '<button class="btn btn-sm btn-red" data-act="teleDlCached">📥 TẢI FILE .TXT</button>' +
    '<button class="btn btn-sm btn-yellow" data-act="teleCopyTxt">📋 COPY TOÀN BỘ GỬI AI</button>' +
    (lt && lt.folderUrl ? ('<a href="' + escapeHtml(lt.folderUrl) + '" target="_blank" class="btn btn-sm btn-purple" style="text-decoration:none;">📂 THƯ MỤC DRIVE</a>') : '') +
    '<button class="btn btn-sm btn-green" data-act="teleAck">✅ ĐÃ XỬ LÝ</button>';
  AppUI.openModal('🔔 LOG LỖI TỔNG HỢP: ' + escapeHtml(TelemetryUIState.lastFileName), body, '#7f1d1d', '#fef08a', foot);
}

async function handleTelemetryClick(act, el) {
  if (act === 'teleViewDigest') { await openErrorDigestModal_(); return true; }
  if (act === 'teleDlCached') { triggerDownloadTxtFile_(TelemetryUIState.lastFileName, TelemetryUIState.lastText); return true; }
  if (act === 'teleCopyTxt') { copyPlainText(TelemetryUIState.lastText || '', 'Đã copy toàn bộ Log Lỗi Tổng Hợp để gửi AI fix!'); return true; }
  if (act === 'teleDlDigest') {
    var ed = (AdminState.cockpit && AdminState.cockpit.errorDigest) || {}, lt = ed.latest || null;
    AppUI.toast('Đang tải tệp Log Lỗi Tổng Hợp (.TXT)...');
    var r = await ApiClient.get('telemetryAction', { cmd: 'getDigestText', fileId: lt ? lt.fileId : '' }, 25000);
    if (r && r.status === 'ok') triggerDownloadTxtFile_(r.fileName, r.plainText || '');
    else AppUI.toast((r && r.message) || 'Chưa có tệp Log tổng hợp!');
    return true;
  }
  if (act === 'teleRunNow') {
    if (TelemetryUIState.busy) return true;
    TelemetryUIState.busy = true;
    AppUI.toast('🔄 Đang đẩy lỗi chờ & tổng hợp toàn bộ 4 Khối + Sandbox...');
    try {
      if (typeof S16FlightLog !== 'undefined' && S16FlightLog.getPendingQueueCount && S16FlightLog.getPendingQueueCount() > 0) {
        S16FlightLog.flushErrorsNow(false);
        await new Promise(function (rs) { setTimeout(rs, 950); });
      }
      var rN = await ApiClient.post({ mode: 'telemetryAction', cmd: 'runDigestNow' }, 45000);
      if (rN && rN.status === 'ok') {
        TelemetryUIState.lastText = rN.plainText || '';
        TelemetryUIState.lastFileName = (rN.meta && rN.meta.fileName) || 'ERROR_DIGEST_NOW.txt';
        if (AdminState.cockpit) AdminState.cockpit.errorDigest = { latest: rN.meta, pendingInboxCount: 0 };
        renderCurrentScreen();
        AppUI.toast('✅ ' + rN.message);
        await openErrorDigestModal_();
      } else AppUI.toast((rN && rN.message) || 'Không tổng hợp được!');
    } finally { TelemetryUIState.busy = false; }
    return true;
  }
  if (act === 'admGoldLookup') {
    var qIn = String((document.getElementById('admGoldId') || {}).value || '').trim();
    if (!qIn || qIn.toUpperCase() === 'ALL') { AppUI.toast('Nhập Mã HS hoặc Tên cần dò xuyên 4 Khối (VD: T1, 91, Minh)!'); return true; }
    AppUI.toast('🔍 Đang dò [' + qIn + '] xuyên 4 Khối & Sandbox...');
    var rL = await ApiClient.get('adminAction', { cmd: 'lookupStudentAllGrades', query: qIn }, 20000);
    AdminState.goldMatches = (rL && rL.matches) || [];
    if (AdminState.goldMatches.length === 1) {
      AdminState.goldLastPicked = AdminState.goldMatches[0];
      AdminState.goldGrade = AdminState.goldMatches[0].grade;
    }
    renderCurrentScreen();
    AppUI.toast((rL && rL.message) || 'Đã dò xong!');
    return true;
  }
  if (act === 'admGoldPick') {
    var pg = el.getAttribute('data-g') || AppState.grade, pid = el.getAttribute('data-id') || '';
    var hit = (AdminState.goldMatches || []).find(function (m) { return m.grade === pg && m.id === pid; });
    AdminState.goldGrade = pg; AdminState.goldLastPicked = hit || { grade: pg, id: pid };
    renderCurrentScreen();
    AppUI.toast('✅ Đã khóa đích: ' + (pg === 'SANDBOX' ? 'SANDBOX' : ('KHỐI ' + pg)) + ' · [' + pid + ']!');
    return true;
  }
  if (act === 'teleAck') {
    var rA = await ApiClient.post({ mode: 'telemetryAction', cmd: 'ackDigest' }, 15000);
    AppUI.closeModal();
    AppUI.toast((rA && rA.message) || 'Đã xác nhận xử lý!');
    await loadAdminTabData(true);
    return true;
  }
  if (act === 'teleMarkFixed') {
    var pat = String((document.getElementById('s16FixPat') || {}).value || '').trim();
    var sum = String((document.getElementById('s16FixSum') || {}).value || '').trim();
    if (!pat) { AppUI.toast('Nhập từ khóa hoặc mã lỗi đã sửa trước nhé!'); return true; }
    var rFx = await ApiClient.post({ mode: 'telemetryAction', cmd: 'markFixedBug', fpPattern: pat, summary: sum, fixedInVersion: S16_CONFIG.CLIENT_VERSION }, 15000);
    AppUI.toast((rFx && rFx.message) || 'Đã ghi sổ ĐÃ FIX!');
    if (rFx && rFx.status === 'ok') {
      var i1 = document.getElementById('s16FixPat'), i2 = document.getElementById('s16FixSum');
      if (i1) i1.value = ''; if (i2) i2.value = '';
    }
    return true;
  }
  return false;
}
