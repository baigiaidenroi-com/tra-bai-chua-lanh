// =========================================================================
// FILE: js_admin_penalty.js | DU AN: TRA BAI CHUA LANH S16 (BLD-20261214-S16-V8.3)
// MO TA: Tab 2 Admin "VIET PHAT & AI CHAM ANH" cho 12 Unit (HK1 U1-6, HK2 U7-12):
//        - Chon Unit dang vien thuoc (0 tran ngang 96 cot).
//        - Tick Nghiem thu 1-Click dong bo thang Cong Phu Huynh.
//        - AI Vision Auto-Check (Gemini 2.5 Flash): Dan anh Zalo (Ctrl+V) nhieu
//          trang, tu nen anh sieu nhe, cham dung tung tu sai, tu Tick & soan Zalo.
// =========================================================================

var PenaltyState = {
  unit: 0,
  filter: 'ALL',
  search: '',
  matrix: null,
  inbox: null,
  subFilter: 'UNREAD',
  loading: false,
  aiModalOpen: false,
  aiStu: null,
  aiReqCount: 5,
  aiAutoTick: true,
  aiImages: [],
  aiRunning: false,
  aiReport: null
};

async function loadPenaltyMatrix(force, customUnit) {
  if (customUnit) PenaltyState.unit = parseInt(customUnit, 10) || 1;
  if (!PenaltyState.unit) PenaltyState.unit = AppState.targetUnit || AppState.semesterStartUnit || 7;
  if (PenaltyState.matrix && !force && PenaltyState.matrix.grade === AppState.grade && PenaltyState.matrix.unit === PenaltyState.unit) return;
  PenaltyState.loading = true;
  if (AppState.screen === 'admin' && AdminState.tab === 'penalty') renderCurrentScreen();
  try {
    var r = await ApiClient.get('penaltyAction', { cmd: 'getMatrix', unit: PenaltyState.unit }, 25000);
    if (r && r.authRequired) { AppState.adminToken = ''; S16Session.removeItem('s16_adm_tk'); enterAdminSuite(); return; }
    if (r && r.status === 'ok') {
      PenaltyState.matrix = r;
      PenaltyState.unit = r.unit;
      var rSub = await ApiClient.get('penaltyAction', { cmd: 'getSubmissions', unit: 0 }, 20000);
      if (rSub && rSub.status === 'ok') PenaltyState.inbox = rSub;
    } else { AppUI.toast((r && r.message) || 'Không tải được bảng viết phạt!'); }
  } catch (e) { AppUI.toast('Lỗi tải Sổ Viết Phạt: ' + e.message); }
  finally {
    PenaltyState.loading = false;
    if (AppState.screen === 'admin' && AdminState.tab === 'penalty') renderCurrentScreen();
  }
}

function renderAdmTabPenalty_() {
  var mat = PenaltyState.matrix, curU = PenaltyState.unit || AppState.targetUnit || 7;
  var semStart = (mat && mat.semesterStartUnit) || AppState.semesterStartUnit || 7;
  var hasKey = !!(mat && mat.hasGeminiKey);

  var mkPills = function (fromU, toU) {
    var s = '';
    for (var u = fromU; u <= toU; u++) {
      var cls = (u === curU) ? 'btn-red' : (u >= semStart ? 'btn-yellow' : '');
      s += '<button class="btn btn-sm ' + cls + '" data-act="penUnit" data-u="' + u + '">U' + u + '</button>';
    }
    return s;
  };

  var sum = (mat && mat.summary) || { total: 0, owed: 0, missingBoth: 0, done: 0, clean: 0 };
  var q = stripVN(PenaltyState.search).trim();
  var list = (mat && mat.students) ? mat.students.filter(function (s) {
    var f = PenaltyState.filter;
    if (f !== 'ALL' && s.penaltyStatus !== f) return false;
    return !q || stripVN(s.name).indexOf(q) > -1 || stripVN(s.id).indexOf(q) > -1;
  }) : [];

  var miniTag = function (ok, lbl) {
    return '<span style="display:inline-block;padding:1px 5px;margin:1px;border-radius:4px;font-size:10px;font-weight:900;border:1.5px solid #111;background:' + (ok ? '#dcfce7;color:#166534;' : '#fee2e2;color:#b91c1c;') + '">' + lbl + '</span>';
  };
  var stLabel = {
    DONE: '<span class="pill" style="background:#dcfce7;color:#166534;">HOÀN THÀNH PHẠT</span>',
    OWED: '<span class="pill" style="background:#fee2e2;color:#b91c1c;">ĐANG NỢ PHẠT</span>',
    MISSING_BOTH: '<span class="pill" style="background:#fef3c7;color:#92400e;">NỢ BÀI + PHẠT</span>',
    CLEAN: '<span class="pill" style="background:#e0f2fe;color:#0369a1;">SẠCH 0 LỖI</span>'
  };

  var rowsHtml = PenaltyState.loading ? '<tr><td colspan="6" style="padding:20px;color:var(--blue);font-weight:900;">Đang tổng hợp Sổ Viết Phạt Unit ' + curU + '...</td></tr>'
    : (list.length ? list.map(function (s, idx) {
      var t = s.tasks;
      var tasksHtml = miniTag(t.wf1, 'WF1') + miniTag(t.wf2, 'WF2') + miniTag(t.tv1, 'TV1') + miniTag(t.tv2, 'TV2') + miniTag(t.pr1, 'PR1') + miniTag(t.pr2, 'PR2');
      var bg = s.penaltyStatus === 'OWED' ? '#fef2f2' : (s.penaltyStatus === 'MISSING_BOTH' ? '#fffbeb' : (s.penaltyStatus === 'DONE' ? '#f0fdf4' : '#fff'));
      var errBtn = s.errCount > 0
        ? '<button class="btn btn-sm btn-yellow" data-act="penViewErrs" data-id="' + escapeHtml(s.id) + '">' + s.errCount + ' TỪ SAI</button>'
        : '<span style="color:#16a34a;font-size:11px;font-weight:900;">0 lỗi</span>';
      var aiBtn = '<button class="btn btn-sm btn-purple" data-act="penOpenAi" data-id="' + escapeHtml(s.id) + '">AI CHẤM ẢNH</button>';
      return '<tr style="background:' + bg + ';">' +
        '<td>' + (AdminState.privacy ? '•' : (idx + 1)) + '</td>' +
        '<td style="text-align:left;"><b>' + escapeHtml(s.id) + '</b> — ' + escapeHtml(s.name) + '</td>' +
        '<td>' + tasksHtml + ' <small>(' + s.doneCount + '/6)</small></td>' +
        '<td>' + errBtn + '</td>' +
        '<td>' + (stLabel[s.penaltyStatus] || '') + '</td>' +
        '<td style="white-space:nowrap;">' + aiBtn + ' ' +
          '<label style="display:inline-flex;align-items:center;gap:5px;margin-left:6px;cursor:pointer;font-size:11px;font-weight:900;">' +
          '<input type="checkbox" data-chg="penTick" data-id="' + escapeHtml(s.id) + '" ' + (s.ticked ? 'checked' : '') + ' style="width:19px;height:19px;cursor:pointer;">' +
          '<span>' + (s.ticked ? 'ĐÃ NỘP' : 'TICK') + '</span></label></td></tr>';
    }).join('') : '<tr><td colspan="6" style="padding:18px;color:var(--muted);">Không có học sinh nào trong bộ lọc này.</td></tr>');

  return renderAdminPenaltyInboxCard_() + '<div class="neo-card">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">' +
        '<div><b style="font-size:14px;color:var(--blue);">QUY HOẠCH TIẾN ĐỘ &amp; NGHIỆM THU VIẾT PHẠT (12 UNIT — KHỐI ' + escapeHtml(AppState.grade) + ')</b>' +
        '<div style="font-size:11px;color:var(--muted);font-weight:800;">HK2 bắt đầu từ Unit ' + semStart + ' (từ vựng U1-U6 vẫn giữ nguyên) | AI Vision: <b style="color:' + (hasKey ? '#16a34a' : '#dc2626') + ';">' + (hasKey ? 'ĐÃ GẮN GEMINI KEY' : 'CHƯA GẮN GEMINI KEY') + '</b></div></div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
          '<button class="btn btn-sm ' + (hasKey ? 'btn-green' : 'btn-red') + '" data-act="penCfgGemini">' + (hasKey ? 'API KEY &amp; TEST' : 'CÀI API KEY (AQ/AIza)') + '</button>' +
          '<button class="btn btn-sm btn-blue" data-act="penOpenImpL1">HÚT LỖI L1 TỪ HK1 CŨ</button>' +
          '<button class="btn btn-sm btn-yellow" data-act="penOpenSeedDemo">NẠP TỪ TEST AI</button>' +
          '<button class="btn btn-sm btn-red" data-act="penClearDemo">XÓA LỖI TEST</button>' +
          '<button class="btn btn-sm" data-act="penExportSheet">XUẤT SHEET U' + curU + '</button>' +
        '</div></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">' +
        '<span style="font-size:11px;font-weight:900;color:var(--muted);">HK1:</span>' + mkPills(1, 6) +
        '<span style="font-size:11px;font-weight:900;color:var(--red);margin-left:6px;">HK2:</span>' + mkPills(7, 12) +
      '</div></div>' +
    '<div class="kpi-grid">' +
      '<div class="kpi-card" style="background:#fef2f2;"><div style="font-size:10px;font-weight:900;color:#b91c1c;">ĐANG NỢ CHÉP PHẠT</div><div style="font-size:20px;font-weight:900;color:#dc2626;">' + sum.owed + '</div></div>' +
      '<div class="kpi-card" style="background:#fffbeb;"><div style="font-size:10px;font-weight:900;color:#92400e;">NỢ BÀI + PHẠT</div><div style="font-size:20px;font-weight:900;color:#d97706;">' + sum.missingBoth + '</div></div>' +
      '<div class="kpi-card" style="background:#f0fdf4;"><div style="font-size:10px;font-weight:900;color:#166534;">ĐÃ HOÀN THÀNH PHẠT</div><div style="font-size:20px;font-weight:900;color:#16a34a;">' + sum.done + '</div></div>' +
      '<div class="kpi-card" style="background:#eff6ff;"><div style="font-size:10px;font-weight:900;color:#1e40af;">SẠCH 0 LỖI</div><div style="font-size:20px;font-weight:900;color:#2563eb;">' + sum.clean + '</div></div>' +
    '</div>' +
    '<div class="neo-card">' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">' +
        [['ALL', 'Tất cả'], ['OWED', 'Nợ phạt'], ['MISSING_BOTH', 'Chưa đủ bài'], ['DONE', 'Đã nộp phạt'], ['CLEAN', 'Sạch']].map(function (p) {
          return '<button class="btn btn-sm ' + (PenaltyState.filter === p[0] ? 'btn-dark' : '') + '" data-act="penFilt" data-val="' + p[0] + '">' + p[1] + '</button>';
        }).join('') +
        '<input class="inp" data-in="penSearch" value="' + escapeHtml(PenaltyState.search) + '" style="flex:1;min-width:150px;padding:6px 10px;font-size:12px;" placeholder="Tìm nhanh Tên hoặc Mã HS...">' +
      '</div>' +
      '<div class="tbl-wrap" style="max-height:58vh;overflow-y:auto;"><table class="s16-tbl"><thead><tr><th>#</th><th>Học Sinh</th><th>6 Bài Test U' + curU + '</th><th>Lỗi L1</th><th>Trạng Thái</th><th>AI Chấm Ảnh &amp; Tick Cổng PH</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div></div>';
}


function renderAdminPenaltyInboxCard_() {
  var ib = PenaltyState.inbox;
  if (!ib) return '';
  var all = ib.submissions || [], f = PenaltyState.subFilter || 'UNREAD';
  var shown = all.filter(function (x) {
    if (f === 'UNREAD') return x.state === 'UNREAD_ADMIN';
    if (f === 'PASS') return x.passed;
    if (f === 'FAIL') return !x.passed;
    return true;
  });
  var rows = shown.map(function (s) {
    var aiBadge = s.duplicateSuspect ? '<span class="pill" style="background:#dc2626;color:#fff;">TRÙNG ẢNH ' + escapeHtml(s.duplicateOf) + '</span>'
      : (!s.isHandwritten ? '<span class="pill" style="background:#dc2626;color:#fff;">KHÔNG VIẾT TAY</span>'
        : (s.passed ? '<span class="pill" style="background:#dcfce7;color:#166534;">AI ĐẠT' + (s.autoTicked ? ' (ĐÃ TICK)' : '') + '</span>'
          : (s.verdictTier === 'PENDING_TEACHER' ? '<span class="pill" style="background:#e0f2fe;color:#0369a1;">CHỜ THẦY LIẾC</span>' : (s.isScribbled ? '<span class="pill" style="background:#dc2626;color:#fff;">VIẾT ẨU ' + (s.legibilityScore || 0) + '/10</span>' : '<span class="pill" style="background:#fef3c7;color:#92400e;">AI BÁO THIẾU/SAI</span>'))));
    var revTag = s.state === 'UNREAD_ADMIN' ? '<span class="pill" style="background:#ef4444;color:#fff;">CHỜ XEM</span>'
      : (s.state === 'REVIEWED_REJECTED' ? '<span class="pill" style="background:#fee2e2;color:#b91c1c;">BẮT VIẾT LẠI</span>'
        : '<span class="pill" style="background:#e2e8f0;color:#334155;">ĐÃ HẬU KIỂM</span>');
    return '<tr style="background:' + (s.state === 'UNREAD_ADMIN' ? '#fffbeb' : '#fff') + ';">' +
      '<td style="font-size:11px;">' + escapeHtml(s.time.substring(0, 16)) + '</td>' +
      '<td style="text-align:left;"><b>' + escapeHtml(s.studentId) + '</b> — ' + escapeHtml(s.studentName) + '</td>' +
      '<td><b>U' + s.unit + '</b></td>' +
      '<td>' + aiBadge + '</td>' +
      '<td>' + (s.photos ? s.photos.length : 0) + ' ảnh</td>' +
      '<td>' + revTag + '</td>' +
      '<td><button class="btn btn-sm btn-purple" data-act="penViewSub" data-ev="' + escapeHtml(s.eventId) + '">XEM ẢNH &amp; DUYỆT</button></td></tr>';
  }).join('') || '<tr><td colspan="7" style="padding:12px;color:var(--muted);">Chưa có bài viết phạt học sinh tự nộp nào trong bộ lọc này.</td></tr>';

  return '<div class="neo-card" style="border-color:#ea580c;background:#fff7ed;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
      '<b style="font-size:14px;color:#9a3412;">HỘP BÀI VIẾT PHẠT HỌC SINH TỰ NỘP (AI CHẤM TỰ ĐỘNG) — ' + (ib.unreadCount || 0) + ' BÀI CHỜ THẦY HẬU KIỂM</b>' +
      '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
        [['UNREAD', 'Chờ xem (' + (ib.unreadCount || 0) + ')'], ['PASS', 'AI Đạt (' + (ib.passedCount || 0) + ')'], ['FAIL', 'Thiếu/Sai (' + (ib.failCount || 0) + ')'], ['ALL', 'Tất cả (' + all.length + ')']].map(function (p) {
          return '<button class="btn btn-sm ' + (f === p[0] ? 'btn-red' : '') + '" data-act="penSubFilt" data-val="' + p[0] + '">' + p[1] + '</button>';
        }).join('') +
      '</div></div>' +
    '<div class="tbl-wrap" style="max-height:260px;overflow-y:auto;"><table class="s16-tbl"><thead><tr><th>Thời Gian</th><th>Học Sinh</th><th>Unit</th><th>Kết Quả AI</th><th>Số Ảnh</th><th>Hậu Kiểm</th><th>Thao Tác</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
}

function openSubmissionReviewModal_(evId) { if (typeof openV4FastReviewModal_ === 'function' && openV4FastReviewModal_(evId)) return;
  var list = (PenaltyState.inbox && PenaltyState.inbox.submissions) || [];
  var s = list.find(function (x) { return x.eventId === evId; }); if (!s) return;
  var photosHtml = (s.photos && s.photos.length) ? s.photos.map(function (ph, i) {
    return '<a href="' + escapeHtml(ph.url) + '" target="_blank" style="display:inline-block;border:3px solid #111;border-radius:9px;overflow:hidden;width:130px;text-decoration:none;background:#fff;text-align:center;">' +
      '<img loading="lazy" decoding="async" src="' + escapeHtml(ph.thumb) + '" style="width:100%;height:110px;object-fit:cover;display:block;">' +
      '<div style="padding:3px;font-size:10px;font-weight:900;color:#2563eb;">MỞ ẢNH TO #' + (i + 1) + '</div></a>';
  }).join('') : '<div style="color:var(--muted);font-size:12px;">Không có ảnh đính kèm.</div>';

  var rows = (s.items || []).map(function (it) {
    var stC = it.status === 'PASS' ? '#dcfce7;color:#166534;' : (it.status === 'PASS_NOTE' ? '#ccfbf1;color:#115e59;' : (it.status === 'SHORT' ? '#fef3c7;color:#92400e;' : '#fee2e2;color:#b91c1c;'));
    var stL = { PASS: 'ĐẠT', PASS_NOTE: 'ĐẠT (LƯU Ý NÉT)', SHORT: 'THIẾU DÒNG', MISSPELLED: 'SAI HỆ THỐNG', MISSING: 'CHƯA VIẾT' }[it.status] || it.status;
    var totW = Math.max(it.totalWritten || 0, it.foundCount || 0), valW = it.validCount !== undefined ? it.validCount : totW, expW = it.expectedCount || s.reqCount;
    var cntTxt = (totW > valW ? (valW + ' đúng / ' + totW + ' viết') : (totW + ' lần')) + '<br><small style="color:var(--muted);">YC &ge; ' + expW + '</small>';
    return '<tr><td style="text-align:left;"><b>' + escapeHtml(it.en || '') + '</b><br><small>' + escapeHtml(it.vn || '') + '</small></td><td><b style="color:' + (valW >= expW ? '#16a34a' : '#dc2626') + ';">' + cntTxt + '</b></td><td><span class="pill" style="background:' + stC + '">' + stL + '</span></td><td style="text-align:left;font-size:11px;">' + escapeHtml(it.note || '') + '</td></tr>';
  }).join('');

  var warn = s.duplicateSuspect ? '<div class="neo-card" style="background:#fef2f2;border-color:#dc2626;color:#b91c1c;font-size:12px;font-weight:900;">CẢNH BÁO GIAN LẬN: Ảnh trùng mã băm SHA-256 với Mã HS [' + escapeHtml(s.duplicateOf) + ']!</div>'
    : (!s.isHandwritten ? '<div class="neo-card" style="background:#fef2f2;border-color:#dc2626;color:#b91c1c;font-size:12px;font-weight:900;">CẢNH BÁO: AI nhận diện ảnh không phải chữ viết tay trên vở!</div>' : '');

  var body = warn +
    '<div style="font-size:12px;font-weight:800;margin-bottom:8px;">HS: <b>' + escapeHtml(s.studentName + ' (' + s.studentId + ')') + '</b> | Unit ' + s.unit + ' | Nộp lúc: ' + escapeHtml(s.time) + ' | Độ rõ chữ: <b style="color:' + ((s.legibilityScore || 7) >= 6 ? '#16a34a' : '#dc2626') + ';">' + (s.legibilityScore || 7) + '/10</b> | Tin cậy: <b>' + escapeHtml(s.confidence) + '</b></div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">' + photosHtml + '</div>' +
    '<div class="neo-card" style="background:#f8fafc;padding:9px;font-size:12px;"><b>Tóm tắt AI:</b> ' + escapeHtml(s.summary || '') + '</div>' +
    (rows ? '<div class="tbl-wrap" style="margin-bottom:10px;"><table class="s16-tbl"><thead><tr><th>Từ Yêu Cầu</th><th>Số Lần Viết</th><th>AI Chấm</th><th>Nhận Xét</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '') +
    '<input id="s16RevNote" class="inp" style="padding:8px;font-size:12px;" value="' + escapeHtml(s.adminNote || '') + '" placeholder="Lời nhắn gửi vào Hòm Thư HS (nếu duyệt hoặc yêu cầu viết lại)...">';

  var foot = '<button class="btn btn-sm" data-act="penRevSub" data-ev="' + escapeHtml(s.eventId) + '" data-dec="confirm">ĐÃ XEM (XÁC NHẬN)</button>' +
    '<button class="btn btn-sm btn-green" data-act="penRevSub" data-ev="' + escapeHtml(s.eventId) + '" data-dec="approve">DUYỆT &amp; TICK HOÀN THÀNH</button>' +
    '<button class="btn btn-sm btn-red" data-act="penRevSub" data-ev="' + escapeHtml(s.eventId) + '" data-dec="reject">HỦY TICK &amp; BẮT VIẾT LẠI</button>';
  body = (typeof renderPenaltyInspectorBarHtml_ === 'function' ? renderPenaltyInspectorBarHtml_(s.model || '', 'penInboxRerunModelSel', 'aiRerunPenInbox', 'data-ev="' + escapeHtml(s.eventId) + '"', true) : '') + body;
  AppUI.openModal('HẬU KIỂM ẢNH VIẾT PHẠT: ' + s.studentName + ' (U' + s.unit + ')', body, '#ea580c', '#fff', foot);
}

function findPenStudent_(sid) {
  return (PenaltyState.matrix && PenaltyState.matrix.students || []).find(function (x) { return x.id === sid; }) || null;
}

function openPenaltyErrorPreview_(sid) {
  var st = findPenStudent_(sid); if (!st) return;
  var lines = st.errors.map(function (e, i) { return (i + 1) + '. [' + e.subj + '] ' + e.vn + ' => ' + e.en + ' (HS gõ: ' + e.typed + ')'; });
  var html = '<div style="font-size:12px;font-weight:800;margin-bottom:8px;">Danh sách ' + st.errCount + ' từ sai Lần 1 ở Unit ' + PenaltyState.unit + ':</div>' +
    '<textarea id="s16PenCopyBox" class="inp" style="height:220px;font-size:12px;font-family:Consolas,monospace;">' + escapeHtml('SO VIET PHAT UNIT ' + PenaltyState.unit + ' - ' + st.name + ' (' + st.id + ')\n' + lines.join('\n')) + '</textarea>';
  AppUI.openModal('TỪ SAI CẦN CHÉP PHẠT: ' + st.name, html, '#facc15', '#111', '<button class="btn btn-sm btn-green" data-act="penCopyList">COPY GỬI ZALO</button><button class="btn btn-sm btn-purple" data-act="penOpenAi" data-id="' + escapeHtml(st.id) + '">AI CHẤM ẢNH PHẠT</button>');
}

// =========================================================================
// AI VISION AUTO-CHECK MODAL (CTRL + V TRUC TIEP TU ZALO + NEN ANH SIEU NHE)
// =========================================================================
function openPenaltyAiModal_(sid) {
  var st = findPenStudent_(sid); if (!st) return;
  PenaltyState.aiModalOpen = true;
  PenaltyState.aiStu = st;
  PenaltyState.aiImages = [];
  PenaltyState.aiReport = null;
  PenaltyState.aiRunning = false;
  renderPenaltyAiModalBody_();
}

function renderPenaltyAiModalBody_() {
  var st = PenaltyState.aiStu; if (!st) return;
  var errsHtml = st.errors.length ? st.errors.map(function (e, i) {
    return '<span class="pill" style="background:#fef2f2;color:#b91c1c;margin:2px;">' + (i + 1) + '. ' + escapeHtml(e.en) + ' (' + escapeHtml(e.vn) + ')</span>';
  }).join('') : '<div style="color:#d97706;font-size:12px;font-weight:800;">HS này chưa có từ sai L1 ở Unit ' + PenaltyState.unit + ' (Bạn vẫn có thể dán thử ảnh và nhập từ test bên dưới nếu muốn test AI).</div>';

  var thumbs = PenaltyState.aiImages.map(function (im, idx) {
    return '<div style="position:relative;border:2.5px solid #111;border-radius:8px;overflow:hidden;width:96px;height:96px;background:#000;">' +
      '<img loading="lazy" decoding="async" src="' + im.preview + '" style="width:100%;height:100%;object-fit:cover;">' +
      '<button class="btn btn-sm btn-red" data-act="penDelImg" data-idx="' + idx + '" style="position:absolute;top:2px;right:2px;padding:1px 6px;font-size:10px;">X</button></div>';
  }).join('');

  var repHtml = '';
  if (PenaltyState.aiRunning) {
    repHtml = '<div class="neo-card" style="background:#fef08a;border-color:#b45309;text-align:center;font-weight:900;color:#78350f;">AI GEMINI VISION ĐANG SOI CHỮ VIẾT TAY TRÊN ' + PenaltyState.aiImages.length + ' ẢNH... ĐỢI 5-10 GIÂY!</div>';
  } else if (PenaltyState.aiReport) {
    var rep = PenaltyState.aiReport, d = rep.report || {};
    var rows = (d.items || []).map(function (it) {
      var stC = it.status === 'PASS' ? '#dcfce7;color:#166534;' : (it.status === 'PASS_NOTE' ? '#ccfbf1;color:#115e59;' : (it.status === 'SHORT' ? '#fef3c7;color:#92400e;' : '#fee2e2;color:#b91c1c;'));
      var stLb = { PASS: 'ĐẠT', PASS_NOTE: 'ĐẠT (LƯU Ý NÉT)', SHORT: 'THIẾU DÒNG', MISSPELLED: 'SAI HỆ THỐNG', MISSING: 'CHƯA VIẾT' }[it.status] || it.status;
      var totW = Math.max(it.totalWritten || 0, it.foundCount || 0), valW = it.validCount !== undefined ? it.validCount : totW, expW = it.expectedCount || PenaltyState.aiReqCount;
      var cntTxt = (totW > valW ? (valW + ' đúng / ' + totW + ' viết') : (totW + ' lần')) + '<br><small style="color:var(--muted);">YC &ge; ' + expW + '</small>';
      return '<tr><td style="text-align:left;"><b>' + escapeHtml(it.en || '') + '</b><br><small>' + escapeHtml(it.vn || '') + '</small></td><td><b style="color:' + (valW >= expW ? '#16a34a' : '#dc2626') + ';">' + cntTxt + '</b></td><td><span class="pill" style="background:' + stC + '">' + stLb + '</span></td><td style="text-align:left;font-size:11px;">' + escapeHtml(it.note || '') + '</td></tr>';
    }).join('');
    repHtml = '<div class="neo-card" style="background:' + (d.overallPass ? '#f0fdf4;border-color:#16a34a;' : '#fef2f2;border-color:#dc2626;') + '">' +
      '<div style="font-size:14px;font-weight:900;color:' + (d.overallPass ? '#166534' : '#b91c1c') + ';margin-bottom:6px;">' + (d.overallPass ? 'KẾT LUẬN AI: ĐẠT YÊU CẦU 100%!' : 'KẾT LUẬN AI: CẦN BỔ SUNG / SỬA LẠI!') + (rep.autoTicked ? ' (ĐÃ TỰ ĐỘNG TICK NGHIỆM THU!)' : '') + '</div>' +
      '<div style="font-size:12px;font-weight:700;margin-bottom:8px;">' + escapeHtml(d.summary || '') + ' <span class="pill" style="background:' + ((d.legibilityScore || 7) >= 6 ? '#dcfce7;color:#166534;' : '#fee2e2;color:#b91c1c;') + '">Chữ tay: ' + (d.legibilityScore || 7) + '/10</span> <small>(' + escapeHtml(rep.model || '') + ')</small></div>' +
      '<div class="tbl-wrap" style="margin-bottom:10px;"><table class="s16-tbl"><thead><tr><th>Từ Yêu Cầu</th><th>Số Lần Viết</th><th>Đánh Giá</th><th>Nhận Xét AI</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div style="font-size:11px;font-weight:900;margin-bottom:4px;">TIN NHẮN PHẢN HỒI PHỤ HUYNH (ZALO):</div>' +
      '<textarea id="s16AiZaloReply" class="inp" style="height:86px;font-size:12px;margin-bottom:8px;">' + escapeHtml(d.zaloReply || '') + '</textarea>' +
      (typeof renderPenaltyInspectorBarHtml_ === 'function' ? renderPenaltyInspectorBarHtml_(rep.model || '', 'penAdmRerunModelSel', 'aiRerunPenAdmin', '', true) : '') +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
        '<button class="btn btn-sm btn-green" data-act="penCopyAiZalo">COPY GỬI ZALO PHỤ HUYNH</button>' +
        (!rep.autoTicked ? '<button class="btn btn-sm btn-blue" data-act="penForceTick" data-id="' + escapeHtml(st.id) + '">DUYỆT TAY &amp; TICK HOÀN THÀNH</button>' : '') +
      '</div></div>';
  }

  var body = '<div class="neo-card" style="background:#f8fafc;padding:10px;">' +
      '<div style="font-size:12px;font-weight:900;margin-bottom:6px;">TỪ PHẢI CHÉP PHẠT — UNIT ' + PenaltyState.unit + ' (' + st.errCount + ' TỪ):</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:4px;">' + errsHtml + '</div></div>' +
    '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:10px;font-size:12px;font-weight:800;">' +
      '<span>Số lần/từ:</span>' +
      '<button class="btn btn-sm ' + (PenaltyState.aiReqCount === 3 ? 'btn-yellow' : '') + '" data-act="penSetReq" data-n="3">3</button>' +
      '<button class="btn btn-sm ' + (PenaltyState.aiReqCount === 5 ? 'btn-yellow' : '') + '" data-act="penSetReq" data-n="5">5</button>' +
      '<button class="btn btn-sm ' + (PenaltyState.aiReqCount === 10 ? 'btn-yellow' : '') + '" data-act="penSetReq" data-n="10">10</button>' +
      '<input type="number" class="inp" data-in="penReqCnt" value="' + PenaltyState.aiReqCount + '" min="1" max="30" style="width:68px;padding:5px;font-size:13px;text-align:center;">' +
      '<label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" data-chg="penAutoTick" ' + (PenaltyState.aiAutoTick ? 'checked' : '') + ' style="width:17px;height:17px;"> Tự Tick nếu ĐẠT 100%</label>' +
    '</div>' +
    '<div style="border:3px dashed #7c3aed;border-radius:12px;background:#faf5ff;padding:14px;text-align:center;margin-bottom:10px;">' +
      '<div style="font-size:13px;font-weight:900;color:#6b21a8;margin-bottom:6px;">BẤM CTRL + V ĐỂ DÁN ẢNH TỪ ZALO VÀO ĐÂY (HỖ TRỢ DÁN LIÊN TIẾP 1-8 ẢNH!)</div>' +
      '<input id="s16PenFileInp" type="file" accept="image/*" multiple style="display:none;" data-chg="penFiles">' +
      '<button class="btn btn-sm btn-purple" data-act="penPickFiles">HOẶC CHỌN ẢNH TỪ MÁY (' + PenaltyState.aiImages.length + '/8)</button>' +
      (thumbs ? '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:10px;">' + thumbs + '</div>' : '') +
    '</div>' + repHtml;

  var foot = '<button class="btn btn-green" style="width:100%;" ' + (PenaltyState.aiRunning || !PenaltyState.aiImages.length ? 'disabled' : '') + ' data-act="penRunAi">' + (PenaltyState.aiRunning ? 'ĐANG CHẤM ẢNH...' : ('AI CHẤM ' + PenaltyState.aiImages.length + ' ẢNH NGAY')) + '</button>';
  AppUI.openModal('AI GIÁM KHẢO CHẤM ẢNH PHẠT: ' + st.name + ' (U' + PenaltyState.unit + ')', body, '#7c3aed', '#fff', foot);
}

async function addPenaltyImages_(files) {
  for (var i = 0; i < files.length; i++) {
    if (PenaltyState.aiImages.length >= 8) { AppUI.toast('Tối đa 8 ảnh mỗi lượt chấm!'); break; }
    if (!files[i] || (files[i].type && files[i].type.indexOf('image') === -1)) continue;
    try {
      var comp = await compressPhotoFile(files[i]);
      PenaltyState.aiImages.push(comp);
    } catch (e) {}
  }
  renderPenaltyAiModalBody_();
}

function handleAdminPaste(ev) {
  var ov = document.getElementById('s16ModalOv');
  if (!PenaltyState.aiModalOpen || !ov || !ov.classList.contains('show')) return;
  var items = (ev.clipboardData && ev.clipboardData.items) || [], imgs = [];
  for (var i = 0; i < items.length; i++) if (items[i].type && items[i].type.indexOf('image') === 0) imgs.push(items[i].getAsFile());
  if (imgs.length) { ev.preventDefault(); addPenaltyImages_(imgs); AppUI.toast('Đã dán ' + imgs.length + ' ảnh vào khung chấm AI!'); }
}

function handlePenaltyInput(target) {
  var kind = target && target.getAttribute('data-in');
  if (kind === 'penSearch') { PenaltyState.search = target.value; renderCurrentScreen(); return true; }
  if (kind === 'penReqCnt') { PenaltyState.aiReqCount = Math.max(1, Math.min(30, parseInt(target.value, 10) || 5)); return true; }
  return false;
}

async function handlePenaltyChange(target) {
  var k = target && target.getAttribute('data-chg');
  if (k === 'penTick') {
    var sid = target.getAttribute('data-id'), ticked = !!target.checked;
    var r = await ApiClient.post({ mode: 'penaltyAction', cmd: 'toggleTick', studentId: sid, unit: PenaltyState.unit, ticked: ticked });
    if (r && r.status === 'ok') { AppUI.toast(r.message); loadPenaltyMatrix(true, PenaltyState.unit); }
    else { target.checked = !ticked; AppUI.toast((r && r.message) || 'Lỗi lưu Tick!'); }
    return true;
  }
  if (k === 'penAutoTick') { PenaltyState.aiAutoTick = !!target.checked; return true; }
  if (k === 'penFiles' && target.files && target.files.length) { addPenaltyImages_(target.files); return true; }
  return false;
}

async function runAdminPenaltyAiGrade_(overrideModel, isCompare) {
  if (!PenaltyState.aiStu || !PenaltyState.aiImages.length) return;
  var prevRep = isCompare ? PenaltyState.aiReport : null, t0 = Date.now();
  PenaltyState.aiRunning = true; if (!isCompare) PenaltyState.aiReport = null; renderPenaltyAiModalBody_();
  try {
    var imgsPayload = PenaltyState.aiImages.map(function (im) { return { mimeType: im.mimeType, data: im.data }; });
    var rAi = await ApiClient.post({ mode: 'penaltyAction', cmd: 'aiCheckImages', studentId: PenaltyState.aiStu.id, unit: PenaltyState.unit, requiredCount: PenaltyState.aiReqCount, autoTick: isCompare ? false : PenaltyState.aiAutoTick, overrideModel: overrideModel || 'AUTO', images: imgsPayload }, 90000);
    if (rAi && rAi.status === 'ok') {
      if (isCompare && prevRep && typeof openPenaltyDiffStudio_ === 'function') {
        PenaltyState.aiRunning = false;
        openPenaltyDiffStudio_(prevRep, rAi, { ctx: 'penAdmin', ms: Date.now() - t0 });
        return;
      }
      PenaltyState.aiReport = rAi;
      if (rAi.autoTicked) loadPenaltyMatrix(true, PenaltyState.unit);
      AppUI.toast('✅ AI (' + (rAi.model || '') + ') đã chấm xong!');
    } else { AppUI.toast((rAi && rAi.message) || 'Lỗi chấm ảnh AI!'); }
  } finally { if (PenaltyState.aiRunning) { PenaltyState.aiRunning = false; renderPenaltyAiModalBody_(); } }
}

async function handlePenaltyClick(act, el) {
  if (act === 'closeModal') { PenaltyState.aiModalOpen = false; return false; }
  if (act === 'penUnit') { loadPenaltyMatrix(true, parseInt(el.getAttribute('data-u'), 10)); return true; }
  if (act === 'penFilt') { PenaltyState.filter = el.getAttribute('data-val'); renderCurrentScreen(); return true; }
  if (act === 'penSubFilt') { PenaltyState.subFilter = el.getAttribute('data-val'); renderCurrentScreen(); return true; }
  if (act === 'penViewSub') { openSubmissionReviewModal_(el.getAttribute('data-ev')); return true; }
  if (act === 'penRevSub') {
    var rRv = await ApiClient.post({ mode: 'penaltyAction', cmd: 'reviewSubmission', eventId: el.getAttribute('data-ev'), decision: el.getAttribute('data-dec'), note: (document.getElementById('s16RevNote') || {}).value || '' });
    if (rRv && rRv.status === 'ok') { AppUI.closeModal(); AppUI.toast(rRv.message); loadPenaltyMatrix(true, PenaltyState.unit); }
    else AppUI.toast((rRv && rRv.message) || 'Lỗi hậu kiểm!');
    return true;
  }
  if (act === 'penViewErrs') { openPenaltyErrorPreview_(el.getAttribute('data-id')); return true; }
  if (act === 'penCopyList') { copyPlainText((document.getElementById('s16PenCopyBox') || {}).value || '', 'Đã copy danh sách từ phạt!'); return true; }
  if (act === 'penOpenAi') { openPenaltyAiModal_(el.getAttribute('data-id')); return true; }
  if (act === 'penSetReq') { PenaltyState.aiReqCount = parseInt(el.getAttribute('data-n'), 10) || 5; renderPenaltyAiModalBody_(); return true; }
  if (act === 'penPickFiles') { var fi = document.getElementById('s16PenFileInp'); if (fi) fi.click(); return true; }
  if (act === 'penDelImg') { PenaltyState.aiImages.splice(parseInt(el.getAttribute('data-idx'), 10), 1); renderPenaltyAiModalBody_(); return true; }
  if (act === 'penExportSheet') {
    var rEx = await ApiClient.post({ mode: 'penaltyAction', cmd: 'exportUnitSheet', unit: PenaltyState.unit });
    if (rEx && rEx.status === 'ok') AppUI.alert('XUẤT BẢNG IN THÀNH CÔNG', rEx.message);
    else AppUI.toast((rEx && rEx.message) || 'Lỗi xuất sheet!');
    return true;
  }
  if (act === 'penRunAi') { await runAdminPenaltyAiGrade_('AUTO'); return true; }
  if (act === 'penCopyAiZalo') { copyPlainText((document.getElementById('s16AiZaloReply') || {}).value || '', 'Đã copy tin nhắn phản hồi Zalo cho Phụ Huynh!'); return true; }
  if (act === 'penForceTick') {
    var rFt = await ApiClient.post({ mode: 'penaltyAction', cmd: 'toggleTick', studentId: el.getAttribute('data-id'), unit: PenaltyState.unit, ticked: true });
    if (rFt && rFt.status === 'ok') { AppUI.toast(rFt.message); if (PenaltyState.aiReport) PenaltyState.aiReport.autoTicked = true; renderPenaltyAiModalBody_(); loadPenaltyMatrix(true, PenaltyState.unit); }
    return true;
  }
  return false;
}
