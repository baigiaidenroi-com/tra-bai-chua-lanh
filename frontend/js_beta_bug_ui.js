// =========================================================================
// FILE: js_beta_bug_ui.js | DU AN: TRA BAI CHUA LANH S16 (BLD-20261223-S16-V10.0-FINAL)
// MO TA: Giao dien & Xu ly Phase 5 (Chot cuoi):
//        1. Bao Loi 1 Cham (HS gui kem anh chup) & Hop Duyet Cong Vang Admin.
//        2. Bang Do Phu Beta 16 Hang Muc (Auto Telemetry + Admin Tick).
//        3. Quet Cache 5 Tang (S16_EPOCH_BOOT) & Kho Checkpoint Vo Han Tren Drive.
// =========================================================================

var BetaState = {
  loaded: false,
  coverage: null,
  checkpoints: null,
  bugImg: null,
  busy: false
};

async function loadBetaAndCheckpoints_(force) {
  if (BetaState.busy || (BetaState.loaded && !force)) return;
  BetaState.busy = true;
  try {
    var r1 = await ApiClient.get('betaAction', { cmd: 'getBetaCoverage' }, 20000);
    if (r1 && r1.status === 'ok') BetaState.coverage = r1;
    var r2 = await ApiClient.get('betaAction', { cmd: 'listCheckpoints' }, 20000);
    if (r2 && r2.status === 'ok') BetaState.checkpoints = r2;
    BetaState.loaded = true;
    if (AppState.screen === 'admin') renderCurrentScreen();
  } catch (e) {}
  finally { BetaState.busy = false; }
}

function openBugReportModal() {
  BetaState.bugImg = null;
  var isPvB = typeof isStudentPreviewMode === 'function' && isStudentPreviewMode(), bounty = getRuleNum('BUG_BOUNTY_GOLD', 5000);
  var bannerB = isPvB ? '🐞 GÓP Ý &amp; BÁO LỖI HIỂN THỊ (KHỞI ĐỘNG): Thấy lỗi giao diện điện thoại, sai chính tả từ vựng hay khó đọc? Chụp/mô tả gửi ngay để Thầy Tiến hoàn thiện App trước ngày Khai Trương nhé!' : ('🐞 THỢ SĂN LỖI HOÀNG CUNG: Gặp lỗi hiển thị, sai từ vựng hoặc lỗi tính Vàng? Chụp/mô tả gửi ngay — Thầy duyệt đúng lỗi thật cộng ngay <b>+' + fmtGold(bounty) + ' Vàng</b> vào ví!');
  var body = '<div class="neo-card" style="background:#fef9c3;border-color:#d97706;color:#78350f;font-size:12.5px;font-weight:800;">' + bannerB + '</div>' +
    '<label style="font-size:11px;font-weight:900;">1. Phân loại lỗi:</label>' +
    '<select id="s16BugCat" class="inp" data-chg="bugCatSel" style="margin:4px 0 8px 0;padding:8px;font-size:13px;">' +
      '<option value="Lỗi hiển thị / Mobile">Lỗi hiển thị / Tràn màn hình Mobile</option>' +
      '<option value="Sai từ vựng / Đáp án">Sai chính tả / Đáp án từ vựng</option>' +
      '<option value="Lỗi tính Vàng / Bùa">Lỗi tính Vàng / Bùa / Chợ Đen</option>' +
      '<option value="Góp ý tính năng">Góp ý cải thiện tính năng</option>' +
      '<option value="OTHER">Lỗi khác (Tự nhập tên lỗi)...</option>' +
    '</select>' +
    '<input id="s16BugCatOther" class="inp hidden" maxlength="80" style="margin:0 0 8px 0;padding:8px;font-size:13px;" placeholder="Gõ tên loại lỗi khác (VD: Lỗi âm thanh loa UK/US, lỗi đăng nhập...)">' +
    '<label style="font-size:11px;font-weight:900;">2. Mô tả chi tiết (bạn vừa bấm nút gì?):</label>' +
    '<textarea id="s16BugDesc" class="inp" maxlength="450" style="height:95px;margin:4px 0 8px 0;font-size:13px;" placeholder="VD: Em bấm nút Đột Kích ở điện thoại thì..."></textarea>' +
    '<input id="s16BugFileInp" type="file" accept="image/*" style="display:none;" data-chg="bugFile">' +
    '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '<button class="btn btn-sm btn-yellow" data-act="bugPickFile">📷 ĐÍNH KÈM ẢNH CHỤP (TÙY CHỌN)</button>' +
      '<span id="s16BugFileLbl" style="font-size:11px;font-weight:800;color:var(--muted);">Chưa chọn ảnh</span>' +
    '</div>';
  AppUI.openModal(isPvB ? '🐞 GÓP Ý & BÁO LỖI HIỂN THỊ' : '🐞 BÁO LỖI 1 CHẠM — SĂN THƯỞNG VÀNG', body, '#dc2626', '#fef08a', '<button class="btn btn-green" style="width:100%;" data-act="submitBugReport">GỬI BÁO LỖI CHO THẦY TIẾN</button>');
}

async function openAdminBugInboxModal() {
  AppUI.openModal('HỘP DUYỆT BÁO LỖI 1 CHẠM & THƯỞNG VÀNG (KHỐI ' + AppState.grade + ')', '<div style="text-align:center;padding:22px;font-weight:800;">Đang tải danh sách báo lỗi...</div>', '#dc2626', '#fef08a', '');
  var r = await ApiClient.get('betaAction', { cmd: 'listBugReports' }, 20000);
  if (!r || r.status !== 'ok') { AppUI.toast((r && r.message) || 'Lỗi tải báo lỗi!'); return; }
  var rows = (r.items || []).map(function (b) {
    var stBadge = b.state === 'APPROVED' ? '<span class="pill" style="background:#dcfce7;color:#166534;">ĐÃ CỘNG +' + fmtGold(b.rewardGold) + 'V</span>'
      : (b.state === 'REJECTED' ? '<span class="pill" style="background:#e2e8f0;color:#475569;">TỪ CHỐI/TRÙNG</span>'
        : '<div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:center;"><button class="btn btn-sm btn-green" data-act="admRevBug" data-ev="' + escapeHtml(b.eventId) + '" data-dec="approve">✅ +' + fmtGold(r.bountyGold) + 'V</button><button class="btn btn-sm btn-red" data-act="admRevBug" data-ev="' + escapeHtml(b.eventId) + '" data-dec="reject">X</button></div>');
    var imgL = b.imgUrl ? (' <a href="' + escapeHtml(b.imgUrl) + '" target="_blank" style="color:#2563eb;font-weight:900;">[Xem Ảnh]</a>') : '';
    return '<tr style="background:' + (b.state === 'PENDING' ? '#fffbeb' : '#fff') + ';">' +
      '<td style="font-size:11px;">' + escapeHtml(b.time.substring(0, 16)) + '</td>' +
      '<td style="text-align:left;"><b>' + escapeHtml(b.studentId + ' — ' + b.studentName) + '</b><br><small style="color:var(--muted);">' + escapeHtml(b.screen + ' • ' + b.viewport) + '</small></td>' +
      '<td style="text-align:left;font-size:12px;"><b>[' + escapeHtml(b.category) + ']</b> ' + escapeHtml(b.desc) + imgL + (b.adminNote ? ('<br><small style="color:#166534;">Ghi chú: ' + escapeHtml(b.adminNote) + '</small>') : '') + '</td>' +
      '<td>' + stBadge + '</td></tr>';
  }).join('') || '<tr><td colspan="4" style="padding:14px;color:var(--muted);">Chưa có phiếu báo lỗi nào ở khối ' + escapeHtml(AppState.grade) + '.</td></tr>';
  var html = '<div class="neo-card" style="background:#fffbeb;border-color:#d97706;font-size:12px;font-weight:800;">Chờ duyệt: <b style="color:#dc2626;">' + (r.pendingCount || 0) + '</b> | Đã duyệt thưởng: <b style="color:#16a34a;">' + (r.approvedCount || 0) + '</b> | Mức thưởng mặc định: <b>' + fmtGold(r.bountyGold || 5000) + 'V</b> (sửa ở Admin Tab 4 Ngăn 0).</div>' +
    '<div class="tbl-wrap" style="max-height:360px;overflow-y:auto;"><table class="s16-tbl"><thead><tr><th>Lúc</th><th>Học Sinh</th><th>Nội Dung Lỗi</th><th>Duyệt &amp; Thưởng</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  AppUI.openModal('HỘP DUYỆT BÁO LỖI 1 CHẠM (KHỐI ' + AppState.grade + ')', html, '#dc2626', '#fef08a', '');
}

function renderBetaCoverageHtml() {
  var c = BetaState.coverage;
  if (!c) return '<div class="neo-card" style="text-align:center;font-size:12px;font-weight:800;">Đang tải Bảng Độ Phủ Beta 16 Hạng Mục...</div>';
  var cards = (c.items || []).map(function (it) {
    var bg = it.done ? '#f0fdf4;border-color:#16a34a;' : '#fff;border-color:#cbd5e1;';
    var tag = it.autoOk ? '<span class="pill" style="background:#16a34a;color:#fff;font-size:9px;padding:1px 5px;">AUTO PASS</span>'
      : (it.manualOk ? '<span class="pill" style="background:#2563eb;color:#fff;font-size:9px;padding:1px 5px;">ĐÃ DUYỆT</span>' : '<span class="pill" style="background:#f1f5f9;color:#64748b;font-size:9px;padding:1px 5px;">CHỜ TEST</span>');
    return '<div style="background:' + bg + 'border:2px solid;border-radius:8px;padding:7px 9px;display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
      '<div style="font-size:11px;font-weight:800;color:#111;"><b>' + it.id + '.</b> ' + escapeHtml(it.name) + ' ' + tag + '</div>' +
      '<input type="checkbox" data-chg="betaItemChk" data-id="' + it.id + '" ' + (it.manualOk ? 'checked' : '') + ' style="width:17px;height:17px;cursor:pointer;" title="Tick xác nhận thủ công"></div>';
  }).join('');
  return '<div class="neo-card" style="border-color:#0f766e;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
      '<b style="font-size:13px;color:#0f766e;">✅ CHECKLIST ĐỘ PHỦ BETA 16 TÍNH NĂNG (TỰ CẬP NHẬT SAU KHI TEST — KHỐI ' + escapeHtml(c.grade) + '): ' + c.coveredCount + '/' + c.total + ' (' + c.pct + '%)</b>' +
      '<button class="btn btn-sm btn-green" data-act="betaReloadCov">SOI LẠI</button>' +
    '</div>' +
    '<div style="font-size:11px;font-weight:800;color:#475569;margin-bottom:8px;">📌 Đây là <b>Bảng Điểm Danh 16 Tính Năng</b> (không phải thanh đang chạy). Mục B13 (AI chấm ảnh viết phạt) chỉ xanh sau khi thầy thử nộp ảnh vở hoặc tự tick tay ở ô vuông bên phải.</div>' +
    '<div class="grid-2">' + cards + '</div></div>';
}

function renderCacheAndCheckpointHtml() {
  var cp = BetaState.checkpoints || { count: 0, items: [], folderUrl: '' };
  var epNow = S16Local.getItem('s16_epoch_boot') || 'EP_V10_1';
  var cpRows = (cp.items || []).slice(0, 12).map(function (f) {
    return '<tr><td style="text-align:left;font-size:11px;"><b>' + escapeHtml(f.name) + '</b></td><td><span class="pill" style="background:#e0f2fe;color:#0369a1;font-size:10px;">' + escapeHtml(f.grade) + '</span></td><td style="font-size:11px;">' + escapeHtml(f.created) + '</td><td>' + f.sizeKB + ' KB</td>' +
      '<td style="white-space:nowrap;"><a href="' + escapeHtml(f.url) + '" target="_blank" class="btn btn-sm" style="text-decoration:none;">MỞ</a> <button class="btn btn-sm btn-yellow" data-act="cpRestore" data-fid="' + escapeHtml(f.fileId) + '" data-sc="RULES">PHỤC HỒI LUẬT</button> <button class="btn btn-sm btn-red" data-act="cpRestore" data-fid="' + escapeHtml(f.fileId) + '" data-sc="ALL">PHỤC HỒI FULL</button></td></tr>';
  }).join('') || '<tr><td colspan="5" style="padding:10px;color:var(--muted);">Chưa có Checkpoint nào trên Drive. Bấm nút TẠO CHECKPOINT ngay bên trên!</td></tr>';

  return '<div class="neo-card" style="border-color:#dc2626;background:#fef2f2;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
        '<div><b style="font-size:14px;color:#991b1b;">🧹 QUÉT CACHE 5 TẦNG (ÉP TOÀN BỘ MÁY HS &amp; ZALO WEBVIEW TẢI BẢN MỚI)</b>' +
        '<div style="font-size:11px;color:#7f1d1d;font-weight:700;margin-top:2px;">Epoch hiện hành: <b>' + escapeHtml(epNow) + '</b> • Xóa sạch tầng Vercel/Browser/IndexedDB/S16Local/ScriptCache trong 1 chạm!</div></div>' +
        '<button class="btn btn-red" data-act="betaBumpEpoch">🧹 QUÉT CACHE 5 TẦNG NGAY</button>' +
      '</div></div>' +
    '<div class="neo-card" style="border-color:#7c3aed;background:#faf5ff;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
        '<b style="font-size:14px;color:#6b21a8;">💾 KHO CHECKPOINT VÔ HẠN TRÊN DRIVE (' + (cp.count || 0) + ' BẢN SAO LƯU)</b>' +
        (cp.folderUrl ? '<a href="' + escapeHtml(cp.folderUrl) + '" target="_blank" class="btn btn-sm btn-purple" style="text-decoration:none;">MỞ THƯ MỤC DRIVE</a>' : '') +
      '</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">' +
        '<input id="s16CpNote" class="inp" style="flex:1;min-width:180px;padding:7px 10px;font-size:12px;" placeholder="Ghi chú bản Checkpoint (VD: Truoc khi mo Beta HK2)...">' +
        '<button class="btn btn-sm btn-green" data-act="cpCreate">📸 TẠO CHECKPOINT KHỐI ' + escapeHtml(AppState.grade) + '</button>' +
      '</div>' +
      '<div class="tbl-wrap" style="max-height:240px;overflow-y:auto;"><table class="s16-tbl"><thead><tr><th>Tệp Checkpoint</th><th>Khối</th><th>Thời Gian</th><th>Dung Lượng</th><th>Khôi Phục 1-Click</th></tr></thead><tbody>' + cpRows + '</tbody></table></div></div>';
}

async function handleBetaBugChange(target) {
  var k = target && target.getAttribute('data-chg');
  if (k === 'bugCatSel') {
    var oth = document.getElementById('s16BugCatOther');
    if (oth) { var isO = target.value === 'OTHER'; oth.classList.toggle('hidden', !isO); if (isO) oth.focus(); }
    return true;
  }
  if (k === 'bugFile' && target.files && target.files[0]) {
    try {
      BetaState.bugImg = await compressPhotoFile(target.files[0]);
      var lbl = document.getElementById('s16BugFileLbl');
      if (lbl) lbl.textContent = '✅ Đã đính kèm ảnh chụp (' + Math.round(BetaState.bugImg.data.length / 1370) + ' KB)';
    } catch (e) { AppUI.toast('Không đọc được ảnh!'); }
    return true;
  }
  if (k === 'betaItemChk') {
    var id = target.getAttribute('data-id'), ck = !!target.checked;
    await ApiClient.post({ mode: 'betaAction', cmd: 'toggleBetaItem', itemId: id, checked: ck });
    await loadBetaAndCheckpoints_(true);
    return true;
  }
  return false;
}

async function handleBetaBugClick(act, el) {
  if (act === 'openBugReport') { openBugReportModal(); return true; }
  if (act === 'bugPickFile') { var f = document.getElementById('s16BugFileInp'); if (f) f.click(); return true; }
  if (act === 'submitBugReport') {
    var cat = String((document.getElementById('s16BugCat') || {}).value || 'Lỗi chung');
    if (cat === 'OTHER') {
      var othVal = String((document.getElementById('s16BugCatOther') || {}).value || '').trim();
      if (!othVal) { AppUI.toast('Hãy nhập tên loại lỗi khác vào ô phía trên nhé!'); return true; }
      cat = 'Lỗi khác: ' + othVal;
    }
    var desc = String((document.getElementById('s16BugDesc') || {}).value || '').trim();
    if (!desc) { AppUI.toast('Hãy mô tả ngắn gọn lỗi bạn gặp nhé!'); return true; }
    el.disabled = true;
    try {
      var r = await ApiClient.post({
        mode: 'betaAction', cmd: 'submitBugReport', studentId: AppState.studentId,
        category: cat, description: desc, screen: AppState.screen, version: S16_CONFIG.CLIENT_VERSION,
        viewport: window.innerWidth + 'x' + window.innerHeight,
        imageBase64: BetaState.bugImg ? BetaState.bugImg.data : '', mimeType: BetaState.bugImg ? BetaState.bugImg.mimeType : ''
      }, 45000);
      if (r && r.status === 'ok') { BetaState.bugImg = null; AppUI.closeModal(); await AppUI.alert('🐞 ĐÃ GỬI BÁO LỖI THÀNH CÔNG!', r.message); }
      else AppUI.toast((r && r.message) || 'Không gửi được báo lỗi!');
    } finally { el.disabled = false; }
    return true;
  }
  if (act === 'admOpenBugInbox') { openAdminBugInboxModal(); return true; }
  if (act === 'admRevBug') {
    var dec = el.getAttribute('data-dec'), evId = el.getAttribute('data-ev');
    var okB = await AppUI.confirm(dec === 'approve' ? 'DUYỆT & CỘNG VÀNG THƯỞNG' : 'TỪ CHỐI / TRÙNG', dec === 'approve' ? 'Xác nhận lỗi thật và cộng ngay tiền thưởng vào ví Học sinh (khớp 100% Ledger)?' : 'Đánh dấu phiếu báo lỗi này là trùng hoặc không tái hiện được?');
    if (!okB) return true;
    var rB = await ApiClient.post({ mode: 'betaAction', cmd: 'reviewBugReport', eventId: evId, decision: dec });
    AppUI.toast((rB && rB.message) || 'Xong!'); openAdminBugInboxModal(); return true;
  }
  if (act === 'betaReloadCov') { await loadBetaAndCheckpoints_(true); AppUI.toast('Đã soi lại Độ Phủ Beta 16 Hạng Mục!'); return true; }
  if (act === 'betaBumpEpoch') {
    if (!(await AppUI.confirm('QUÉT CACHE 5 TẦNG TOÀN HỆ THỐNG', 'Tăng S16_EPOCH_BOOT để ép toàn bộ máy Học sinh & Phụ huynh (kể cả Zalo) xóa sạch cache cũ và tải lại bản mới nhất?'))) return true;
    var rEp = await ApiClient.post({ mode: 'betaAction', cmd: 'bumpEpoch5Layer' });
    if (rEp && rEp.status === 'ok') { S16Local.setItem('s16_epoch_boot', rEp.epochBoot); await AppUI.alert('🧹 QUÉT CACHE 5 TẦNG THÀNH CÔNG', rEp.message); renderCurrentScreen(); }
    else AppUI.toast((rEp && rEp.message) || 'Lỗi quét cache!');
    return true;
  }
  if (act === 'cpCreate') {
    var note = String((document.getElementById('s16CpNote') || {}).value || '').trim();
    AppUI.toast('Đang tạo bản sao lưu Checkpoint trên Drive...');
    var rC = await ApiClient.post({ mode: 'betaAction', cmd: 'createCheckpoint', note: note }, 45000);
    if (rC && rC.status === 'ok') { await AppUI.alert('💾 TẠO CHECKPOINT THÀNH CÔNG', rC.message); await loadBetaAndCheckpoints_(true); }
    else AppUI.toast((rC && rC.message) || 'Lỗi tạo Checkpoint!');
    return true;
  }
  if (act === 'cpRestore') {
    var fid = el.getAttribute('data-fid'), sc = el.getAttribute('data-sc');
    if (!(await AppUI.confirm('KHÔI PHỤC CHECKPOINT DRIVE', 'Phục hồi [' + (sc === 'ALL' ? 'TOÀN BỘ LUẬT + HỌC SINH + CẤU HÌNH' : 'BẢNG LUẬT GLOBAL_RULES') + '] từ bản sao lưu này?\n(Hệ thống sẽ tự tạo thêm 1 bản sao lưu dự phòng trước khi ghi đè!)'))) return true;
    var rRs = await ApiClient.post({ mode: 'betaAction', cmd: 'restoreCheckpoint', fileId: fid, scope: sc }, 60000);
    await AppUI.alert('KẾT QUẢ KHÔI PHỤC', (rRs && rRs.message) || 'Lỗi khôi phục!');
    await loadBetaAndCheckpoints_(true); loadAdminTabData(true); return true;
  }
  return false;
}
