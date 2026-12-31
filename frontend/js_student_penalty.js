// =========================================================================
// FILE: js_student_penalty.js | DU AN: TRA BAI CHUA LANH S16 (BLD-20261214-S16-V8.3)
// MO TA: Cong Hoc Sinh Tu Nop Anh Viet Phat (AI Vision Tu Cham, Tu Tick &
//        Thong Bao Ve Hom Thu HS + Hop Hau Kiem Cua Thay):
//        - Chon Unit dang no phat, xem danh sach tu bat buoc chep & so lan/tu.
//        - Chup anh tren dien thoai / chon thu vien / dan Ctrl+V (toi da 6 anh).
//        - Hien ket qua AI chi tiet tung tu + Lich su cac lan da nop.
// =========================================================================

var StuPenState = {
  open: false,
  loading: false,
  submitting: false,
  data: null,
  unit: 0,
  images: [],
  lastResult: null
};

async function openStudentPenaltyModal(prefUnit) {
  if (!AppState.studentId || AppState.studentId === 'T11') { AppUI.toast('Tính năng dành cho tài khoản Học sinh!'); return; }
  StuPenState.open = true;
  StuPenState.loading = true;
  StuPenState.submitting = false;
  StuPenState.images = [];
  StuPenState.lastResult = null;
  if (prefUnit) StuPenState.unit = parseInt(prefUnit, 10) || 0;
  renderStudentPenaltyModal_();
  try {
    var r = await ApiClient.get('studentPenaltyAction', { cmd: 'getTasks', studentId: AppState.studentId }, 20000);
    if (r && r.status === 'ok') {
      StuPenState.data = r;
      if (!StuPenState.unit || !r.units.some(function (u) { return u.unit === StuPenState.unit; })) {
        var owed = r.units.find(function (u) { return u.status === 'OWED'; });
        StuPenState.unit = owed ? owed.unit : (r.units.length ? r.units[r.units.length - 1].unit : (AppState.targetUnit || 7));
      }
    } else {
      AppUI.toast((r && r.message) || 'Không tải được Sổ Viết Phạt!');
    }
  } catch (e) { AppUI.toast('Lỗi tải Sổ Viết Phạt: ' + e.message); }
  finally {
    StuPenState.loading = false;
    if (StuPenState.open) renderStudentPenaltyModal_();
  }
}

function renderStudentPenaltyModal_() {
  var d = StuPenState.data;
  if (StuPenState.loading || !d) {
    AppUI.openModal('NỘP ẢNH VIẾT PHẠT (AI TỰ CHẤM)', '<div style="text-align:center;padding:28px;font-weight:900;color:var(--blue);">Đang tải danh sách từ cần viết phạt của bạn...</div>', '#ea580c', '#fff', '');
    return;
  }

  var uPills = (d.units || []).map(function (u) {
    var isSel = (u.unit === StuPenState.unit);
    var cls = isSel ? 'btn-red' : (u.status === 'DONE' ? 'btn-green' : (u.status === 'OWED' ? 'btn-yellow' : ''));
    var tag = u.status === 'DONE' ? '✓' : (u.errCount ? ('(' + u.errCount + ')') : '');
    return '<button class="btn btn-sm ' + cls + '" data-act="spPickUnit" data-u="' + u.unit + '">U' + u.unit + ' ' + tag + '</button>';
  }).join('');

  var curU = (d.units || []).find(function (u) { return u.unit === StuPenState.unit; }) || { unit: StuPenState.unit, errCount: 0, errors: [], ticked: false, status: 'CLEAN' };
  var leftTries = Math.max(0, (d.maxPerDay || 3) - (d.usedToday || 0));

  var statusBanner = '';
  if (!d.enabled) {
    statusBanner = '<div class="neo-card" style="background:#fef2f2;border-color:#dc2626;font-size:12px;font-weight:900;color:#b91c1c;">Cổng tự nộp ảnh viết phạt hiện đang tạm đóng hoặc Thầy chưa bật AI Vision.</div>';
  } else if (curU.ticked) {
    statusBanner = '<div class="neo-card" style="background:#dcfce7;border-color:#16a34a;font-size:13px;font-weight:900;color:#166534;">UNIT ' + curU.unit + ' ĐÃ HOÀN THÀNH VIẾT PHẠT! Cổng Phụ Huynh đã cập nhật dấu Tick xanh.</div>';
  } else if (!curU.errCount) {
    statusBanner = '<div class="neo-card" style="background:#eff6ff;border-color:#2563eb;font-size:13px;font-weight:900;color:#1e40af;">Tuyệt vời! Unit ' + curU.unit + ' bạn chưa có lỗi sai Lần 1 nào cần viết phạt.</div>';
  }

  var wordsHtml = curU.errors.length ? ('<div class="neo-card" style="background:#fffbeb;border-color:#d97706;">' +
    '<div style="font-size:12px;font-weight:900;color:#92400e;margin-bottom:6px;">DANH SÁCH ' + curU.errCount + ' TỪ BẮT BUỘC CHÉP TAY (MỖI TỪ >= ' + d.reqCount + ' LẦN):</div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:4px;">' + curU.errors.map(function (w, i) {
      return '<span class="pill" style="background:#fff;color:#b91c1c;">' + (i + 1) + '. <b>' + escapeHtml(w.en) + '</b> (' + escapeHtml(w.vn) + ')</span>';
    }).join('') + '</div>' +
    '<div style="font-size:11px;font-weight:800;color:#78350f;margin-top:8px;">Mẹo để AI chấm Đạt 100% ngay lần đầu: Ghi rõ <b>' + escapeHtml(AppState.studentId + ' - ' + AppState.studentName + ' - U' + curU.unit) + '</b> ở góc trên trang vở, chụp thẳng, đủ sáng (tối đa 6 trang).</div></div>') : '';

  var canUpload = d.enabled && !curU.ticked && curU.errCount > 0 && leftTries > 0;
  var thumbs = StuPenState.images.map(function (im, idx) {
    return '<div style="position:relative;border:2.5px solid #111;border-radius:8px;overflow:hidden;width:92px;height:92px;background:#000;">' +
      '<img loading="lazy" decoding="async" src="' + im.preview + '" style="width:100%;height:100%;object-fit:cover;">' +
      '<button class="btn btn-sm btn-red" data-act="spDelImg" data-idx="' + idx + '" style="position:absolute;top:2px;right:2px;padding:1px 6px;font-size:10px;">X</button></div>';
  }).join('');

  var uploadBox = canUpload ? ('<div style="border:3px dashed #ea580c;border-radius:12px;background:#fff7ed;padding:12px;text-align:center;margin-bottom:10px;">' +
    (typeof s16ArtImg === 'function' ? s16ArtImg('ic_ai_penalty', 'ev-card-ic', 'AI Chấm Phạt', '✍️') : '') + '<div style="font-size:12px;font-weight:900;color:#9a3412;margin:4px 0 8px 0;">CHỤP ẢNH VỞ VIẾT TAY HOẶC DÁN CTRL+V (Lượt còn lại hôm nay: ' + leftTries + '/' + d.maxPerDay + ')</div>' +
    '<input id="s16SpFileInp" type="file" accept="image/*" multiple style="display:none;" data-chg="spFiles">' +
    '<button class="btn btn-sm btn-red" data-act="spPickFiles">CHỤP ẢNH / CHỌN TỪ MÁY (' + StuPenState.images.length + '/6)</button>' +
    (thumbs ? '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:10px;">' + thumbs + '</div>' : '') + '</div>')
    : (d.enabled && !curU.ticked && curU.errCount > 0 && leftTries <= 0 ? '<div class="neo-card" style="background:#fef2f2;color:#b91c1c;font-size:12px;font-weight:900;">Bạn đã dùng hết ' + d.maxPerDay + ' lượt chấm AI hôm nay. Hãy quay lại vào ngày mai nhé!</div>' : '');

  var resHtml = '';
  if (StuPenState.submitting) {
    resHtml = '<div class="neo-card" style="background:#fef08a;border-color:#b45309;text-align:center;font-size:13px;font-weight:900;color:#78350f;padding:16px;">AI GIÁM KHẢO ĐANG SOI CHỮ VIẾT TAY &amp; ĐẾM TỪNG DÒNG... VUI LÒNG ĐỢI 6-12 GIÂY!</div>';
  } else if (StuPenState.lastResult) {
    var rs = StuPenState.lastResult, rp = rs.report || {};
    var rows = (rp.items || []).map(function (it) {
      var stC = it.status === 'PASS' ? '#dcfce7;color:#166534;' : (it.status === 'PASS_NOTE' ? '#ccfbf1;color:#115e59;' : (it.status === 'SHORT' ? '#fef3c7;color:#92400e;' : '#fee2e2;color:#b91c1c;'));
      var stL = { PASS: 'ĐẠT', PASS_NOTE: 'ĐẠT (LƯU Ý NÉT)', SHORT: 'THIẾU DÒNG', MISSPELLED: 'SAI HỆ THỐNG', MISSING: 'CHƯA VIẾT' }[it.status] || it.status;
      var totW = Math.max(it.totalWritten || 0, it.foundCount || 0), valW = it.validCount !== undefined ? it.validCount : totW, expW = it.expectedCount || d.reqCount;
      var cntTxt = (totW > valW ? (valW + ' đúng / ' + totW + ' viết') : (totW + ' lần')) + '<br><small style="color:var(--muted);">YC &ge; ' + expW + '</small>';
      return '<tr><td style="text-align:left;"><b>' + escapeHtml(it.en || '') + '</b><br><small>' + escapeHtml(it.vn || '') + '</small></td><td><b style="color:' + (valW >= expW ? '#16a34a' : '#dc2626') + ';">' + cntTxt + '</b></td><td><span class="pill" style="background:' + stC + '">' + stL + '</span></td><td style="text-align:left;font-size:11px;">' + escapeHtml(it.note || '') + '</td></tr>';
    }).join('');
    var headline = rs.passed ? 'CHÚC MỪNG! ĐẠT YÊU CẦU (Chữ rõ ' + (rs.legibilityScore || 7) + '/10) — ĐÃ TỰ ĐỘNG TICK CỔNG PHỤ HUYNH!'
      : (rs.duplicateSuspect ? 'CẢNH BÁO: PHÁT HIỆN ẢNH TRÙNG LẶP VỚI BẠN KHÁC (ĐÃ BÁO THẦY)!'
        : (!rs.isHandwritten ? 'CHƯA HỢP LỆ: ẢNH KHÔNG PHẢI CHỮ VIẾT TAY TRÊN VỞ!'
          : (rs.verdictTier === 'FAIL_SCRIBBLE' ? 'NHẮC NHỞ: CHỮ VIẾT CÒN QUÁ ẨU (' + (rs.legibilityScore || 0) + '/10) — HÃY CHÉP NẮN NÓT LẠI NHÉ!'
            : (rs.verdictTier === 'PENDING_TEACHER' ? 'ĐÃ GHI NHẬN BÀI ĐỦ SỐ LƯỢNG — ẢNH HƠI MỜ NÊN ĐÃ CHUYỂN THẦY DUYỆT NHANH!'
              : 'CẦN BỔ SUNG RIÊNG CÁC TỪ BÁO ĐỎ/VÀNG BÊN DƯỚI (TỪ ĐẠT KHÔNG CẦN VIẾT LẠI)!'))));
    resHtml = '<div class="neo-card" style="background:' + (rs.passed ? '#f0fdf4;border-color:#16a34a;' : '#fef2f2;border-color:#dc2626;') + '">' +
      '<div style="font-size:13px;font-weight:900;color:' + (rs.passed ? '#166534' : '#b91c1c') + ';margin-bottom:6px;">' + headline + '</div>' +
      '<div style="font-size:12px;font-weight:700;margin-bottom:8px;">' + escapeHtml(rp.summary || '') + '</div>' +
      (typeof renderPenaltyInspectorBarHtml_ === 'function' ? renderPenaltyInspectorBarHtml_(rs.model || '', 'penStuRerunModelSel', 'aiRerunPenStu', '', true) : '') +
      (rows ? '<div class="tbl-wrap"><table class="s16-tbl"><thead><tr><th>Từ Yêu Cầu</th><th>Số Lần Viết</th><th>Kết Quả</th><th>Nhận Xét</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '') + '</div>';
  }

  var histHtml = (d.history && d.history.length) ? ('<details style="margin-top:8px;border:2px solid #cbd5e1;border-radius:8px;padding:8px;"><summary style="font-size:12px;font-weight:900;cursor:pointer;">LỊCH SỬ CÁC LẦN ĐÃ NỘP (' + d.history.length + ')</summary>' +
    d.history.map(function (h) {
      var pillBg = h.passed ? '#dcfce7;color:#166534;' : '#fee2e2;color:#b91c1c;';
      return '<div style="border-top:1px dashed #cbd5e1;padding:6px 0;font-size:11px;"><b>U' + h.unit + '</b> (' + escapeHtml(h.time) + ' • ' + h.photoCount + ' ảnh) <span class="pill" style="background:' + pillBg + 'font-size:10px;">' + (h.passed ? 'ĐẠT' : 'CHƯA ĐẠT') + '</span>' +
        '<div style="color:var(--muted);margin-top:2px;">' + escapeHtml(h.summary || '') + (h.adminNote ? (' | Thầy nhận xét: ' + escapeHtml(h.adminNote)) : '') + '</div></div>';
    }).join('') + '</details>') : '';

  var body = '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:10px;">' + uPills + '</div>' +
    statusBanner + wordsHtml + uploadBox + resHtml + histHtml;
  var foot = canUpload ? '<button class="btn btn-green" style="width:100%;" ' + (StuPenState.submitting || !StuPenState.images.length ? 'disabled' : '') + ' data-act="spRunAi">' + (StuPenState.submitting ? 'AI ĐANG CHẤM BÀI...' : ('GỬI ' + StuPenState.images.length + ' ẢNH CHO AI CHẤM NGAY')) + '</button>' : '';
  AppUI.openModal('NỘP BÀI VIẾT PHẠT UNIT ' + curU.unit + ' (AI TỰ CHẤM)', body, '#ea580c', '#fff', foot);
}

async function addStuPenFiles_(files) {
  for (var i = 0; i < files.length; i++) {
    if (StuPenState.images.length >= 6) { AppUI.toast('Tối đa 6 ảnh mỗi lần nộp!'); break; }
    if (!files[i] || (files[i].type && files[i].type.indexOf('image') === -1)) continue;
    try { StuPenState.images.push(await compressPhotoFile(files[i])); } catch (e) {}
  }
  renderStudentPenaltyModal_();
}

function handleStudentPenaltyPaste(ev) {
  var ov = document.getElementById('s16ModalOv');
  if (!StuPenState.open || !ov || !ov.classList.contains('show')) return;
  var items = (ev.clipboardData && ev.clipboardData.items) || [], imgs = [];
  for (var i = 0; i < items.length; i++) if (items[i].type && items[i].type.indexOf('image') === 0) imgs.push(items[i].getAsFile());
  if (imgs.length) { ev.preventDefault(); addStuPenFiles_(imgs); AppUI.toast('Đã dán ' + imgs.length + ' ảnh viết phạt!'); }
}

function handleStudentPenaltyChange(target) {
  if (target && target.getAttribute('data-chg') === 'spFiles' && target.files && target.files.length) {
    addStuPenFiles_(target.files);
    return true;
  }
  return false;
}

async function handleStudentPenaltyClick(act, el) {
  if (act === 'closeModal') { StuPenState.open = false; return false; }
  if (act === 'openStuPen') { openStudentPenaltyModal(parseInt(el.getAttribute('data-u'), 10) || 0); return true; }
  if (act === 'spPickUnit') { StuPenState.unit = parseInt(el.getAttribute('data-u'), 10) || 7; StuPenState.images = []; StuPenState.lastResult = null; renderStudentPenaltyModal_(); return true; }
  if (act === 'spPickFiles') { var fi = document.getElementById('s16SpFileInp'); if (fi) fi.click(); return true; }
  if (act === 'spDelImg') { StuPenState.images.splice(parseInt(el.getAttribute('data-idx'), 10), 1); renderStudentPenaltyModal_(); return true; }
  if (act === 'spRunAi') { await submitStudentPenaltyImages_('AUTO'); return true; }
  return false;
}
async function submitStudentPenaltyImages_(overrideModel, isCompare) {
    if (AppState.impersonating && AppState.impReadOnly) { AppUI.toast('Đang khóa CHỈ ĐỌC! Bấm nút [CHỈ ĐỌC] trên thanh vàng để mở Test Thật.'); return; }
    var srcImgs = StuPenState.images.length ? StuPenState.images : (StuPenState.lastImages || []);
    if (!srcImgs.length || StuPenState.submitting) { AppUI.toast('Hãy chọn ít nhất 1 ảnh bài viết phạt!'); return; }
    var prevRes = isCompare ? StuPenState.lastResult : null, t0 = Date.now();
    StuPenState.submitting = true; if (!isCompare) StuPenState.lastResult = null; renderStudentPenaltyModal_();
    try {
      var imgsPay = srcImgs.map(function (im) { return { mimeType: im.mimeType, data: im.data }; });
      StuPenState.lastImages = srcImgs.slice();
      var r = await ApiClient.post({ mode: 'studentPenaltyAction', cmd: 'submitImages', studentId: AppState.studentId, unit: StuPenState.unit, overrideModel: overrideModel || 'AUTO', dryCompare: !!isCompare, images: imgsPay }, 95000);
      if (r && r.status === 'ok') {
        if (isCompare && prevRes && typeof openPenaltyDiffStudio_ === 'function') {
          StuPenState.submitting = false;
          openPenaltyDiffStudio_(prevRes, r, { ctx: 'penStu', ms: Date.now() - t0 });
          return;
        }
        StuPenState.lastResult = r;
        StuPenState.images = [];
        if (AppState.profile && r.penaltyChecked !== undefined) AppState.profile.penaltyChecked = r.penaltyChecked;
        // Tai lai danh sach & Hom thu de hien cham do thong bao moi ngay lap tuc
        var tNew = await ApiClient.get('studentPenaltyAction', { cmd: 'getTasks', studentId: AppState.studentId }, 20000);
        if (tNew && tNew.status === 'ok') StuPenState.data = tNew;
        if (AppState.screen === 'parent') renderCurrentScreen();
        if (typeof refreshPvpFromServer === 'function') refreshPvpFromServer(true).then(function () { if (AppState.screen === 'dashboard' || AppState.screen === 'parent') renderCurrentScreen(); });
        if (r.passed && typeof pushLocalPersonalLog_ === 'function') pushLocalPersonalLog_('📸 CHÉP PHẠT AI', 'Hoàn thành viết phạt Unit ' + StuPenState.unit + ' — AI đã tự tick Cổng Phụ Huynh!', 'WIN');
        AppUI.toast(r.passed ? 'ĐẠT 100%! Đã tự Tick Cổng Phụ Huynh & gửi thông báo vào Hòm Thư!' : 'AI đã chấm xong — Xem chi tiết kết quả & Hòm Thư!');
      } else { AppUI.alert('THÔNG BÁO NỘP PHẠT', (r && r.message) || 'Không thể chấm ảnh lúc này!'); }
    } finally { if (StuPenState.submitting) { StuPenState.submitting = false; renderStudentPenaltyModal_(); } }
}
