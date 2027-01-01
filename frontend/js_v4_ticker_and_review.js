// =========================================================================
// FILE: js_v4_ticker_and_review.js | S16 v3.58 (TICKER BÁO NỢ + DUYỆT TAY 2S + QUẢN TRỊ VIDEO)
// =========================================================================

var V4ReviewState = { rotMap: {}, zoomUrl: '', adminLessons: null };

function buildLocalDeficitSnapshot_() {
  if (AppState.deficitSummary) return AppState.deficitSummary;
  var p = AppState.profile || {}, bb = (p.blackbook && p.blackbook.errors) || [], inv = p.inventory || {};
  var grDebts = Array.isArray(inv._grDebts) ? inv._grDebts : [];
  var logs = AppState.recentLogs || [], doneSet = {};
  logs.forEach(function (lg) { if ((lg.act === 'TEST_L1' || lg.act === 'TEST_FARM') && (lg.anXa || (lg.secStatus !== 'SURRENDER' && lg.secStatus !== 'ABORT'))) doneSet[lg.subj + '|' + String(lg.unit || '').trim()] = true; });
  var miss = [];
  (AppState.deadlines || []).forEach(function (dl) {
    var up = 'Unit ' + dl.unit + (dl.part !== '0' ? (' - P' + dl.part) : '');
    if (!doneSet[dl.type + '|' + up]) miss.push({ label: up + ' (' + dl.type.toUpperCase() + ')', dueText: dl.display || dl.iso || 'Sớm nhất', overdue: !!(dl.iso && Date.parse(dl.iso.replace(' ', 'T')) < Date.now()) });
  });
  return { hasDeficit: miss.length > 0 || grDebts.length > 0 || bb.length >= 5, missingTestsCount: miss.length, overdueCount: miss.filter(function (x) { return x.overdue; }).length, missingTests: miss.slice(0, 6), blackbookCount: bb.length, vocabPenaltyWords: 0, vocabPenaltyLines: 0, grammarPenaltyCount: grDebts.length, grammarPenaltyLines: grDebts.length * 5, grammarDebts: grDebts.slice(0, 10) };
}

function renderStrictDeficitTickerHtml_(mode) {
  var df = buildLocalDeficitSnapshot_(), nameUp = String(AppState.studentName || AppState.studentId || '').toUpperCase();
  if (!df.hasDeficit) {
    return '<div class="s16-def-ok">✅ <b>TRẠNG THÁI SẠCH SẼ:</b> Đã hoàn thành đầy đủ bài Test đúng hạn &amp; 0 nợ viết phạt Từ vựng / Ngữ pháp!</div>';
  }
  var segs = [];
  if (df.missingTestsCount > 0) {
    var tList = (df.missingTests || []).slice(0, 3).map(function (x) { return x.label + ' [' + (x.overdue ? 'ĐÃ QUÁ HẠN ' : 'HẠN CHÓT ') + x.dueText + ']'; }).join('; ');
    segs.push('CHƯA NỘP ' + df.missingTestsCount + ' BÀI TEST (' + tList + ')');
  }
  if (df.blackbookCount > 0) segs.push('CHƯA THUỘC ' + df.blackbookCount + ' TỪ SỔ ĐEN');
  if (df.vocabPenaltyWords > 0) segs.push('NỢ VIẾT PHẠT TỪ VỰNG: ' + df.vocabPenaltyWords + ' từ ×15 = ' + df.vocabPenaltyLines + ' dòng');
  if (df.grammarPenaltyCount > 0) segs.push('NỢ VIẾT PHẠT NGỮ PHÁP: ' + df.grammarPenaltyCount + ' câu ×5 = ' + df.grammarPenaltyLines + ' dòng');

  var line = mode === 'parent'
    ? ('🚨 CẢNH BÁO THIẾU SÓT [' + nameUp + ']: ' + segs.join(' • ') + ' — ĐỀ NGHỊ PHỤ HUYNH NHẮC CON HOÀN THÀNH NGAY ĐÚNG HẠN!')
    : ('🚨 NHẮC VIỆC KHẨN: ' + segs.join(' • ') + ' — Hoàn thành ngay để đánh thức Hũ Tụ Bảo AFK & nhận thưởng Vàng!');

  var btns = mode === 'student'
    ? '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px;">' +
        (df.grammarPenaltyCount > 0 ? '<button type="button" class="btn btn-sm btn-red" data-act="openGrammarAcademy">✍️ Nộp ảnh Ngữ Pháp ×5 (' + df.grammarPenaltyCount + ')</button>' : '') +
        (df.vocabPenaltyWords > 0 ? '<button type="button" class="btn btn-sm btn-yellow" data-act="openStuPen" data-u="' + ((df.vocabPenaltyUnits && df.vocabPenaltyUnits[0] && df.vocabPenaltyUnits[0].unit) || AppState.targetUnit || 7) + '">📸 Nộp ảnh Từ Vựng ×15 (' + df.vocabPenaltyWords + ')</button>' : '') +
        (df.blackbookCount > 0 ? '<button type="button" class="btn btn-sm btn-dark" data-act="openBB">⚖️ Trả bài Sổ Đen (' + df.blackbookCount + ')</button>' : '') +
        '<button type="button" class="btn btn-sm btn-blue" data-act="openGrammarAcademy">🎬 Học Viện Ngữ Pháp Video</button></div>'
    : '<details style="margin-top:5px;"><summary style="cursor:pointer;font-size:12px;font-weight:800;color:#7f1d1d;">▼ Bấm xem bảng kê chi tiết từng mục con đang thiếu</summary>' +
        '<div style="background:#fff;border:1px solid #fca5a5;border-radius:7px;padding:7px 9px;margin-top:5px;font-size:12.5px;color:#0f172a;">' + segs.map(function (x) { return '<div>• <b>' + escapeHtml(x) + '</b></div>'; }).join('') + '</div></details>';

  return '<div class="s16-def-ticker"><div class="s16-def-marquee"><div class="s16-def-track">' + escapeHtml(line) + ' &nbsp;&nbsp;&nbsp;❖&nbsp;&nbsp;&nbsp; ' + escapeHtml(line) + '</div></div>' + btns + '</div>';
}

function openV4FastReviewModal_(evId) {
  var list = (PenaltyState && PenaltyState.inbox && PenaltyState.inbox.submissions) || [];
  var s = list.find(function (x) { return x.eventId === evId; }); if (!s) return false;
  var isGr = s.kind === 'GRAMMAR_X5', reqList = Array.isArray(s.requiredDetails) ? s.requiredDetails : [], aiMap = {};
  (s.items || []).forEach(function (it) { if (it) aiMap[String(it.id || it.en || '')] = it; });

  var tblRows = (reqList.length ? reqList : (s.items || [])).map(function (d, idx) {
    var key = String(d.id || d.en || idx), ai = aiMap[key] || (s.items || [])[idx] || {};
    var st = ai.status || 'SHORT', okSt = st === 'PASS' || st === 'PASS_NOTE';
    var errTxt = isGr ? (escapeHtml(d.q || '') + '<br><small style="color:#b91c1c;">HS chọn: ' + escapeHtml(d.picked || '?') + ' → Đúng: ' + escapeHtml(d.correct || '?') + '</small>')
      : ('<b>' + escapeHtml(d.en || ai.en || '') + '</b> <small>(' + escapeHtml(d.vn || ai.vn || '') + ')</small>');
    var reqTxt = isGr ? escapeHtml(d.mantra || '') : ('Chép ×' + (s.reqCount || 15) + ' lần: ' + escapeHtml(d.en || ai.en || ''));
    return '<tr style="background:' + (okSt ? '#f0fdf4' : '#fef2f2') + ';">' +
      '<td><input type="checkbox" class="v4-part-chk" value="' + escapeHtml(key) + '"' + (okSt ? ' checked' : '') + '></td>' +
      '<td style="text-align:left;font-size:12px;">' + errTxt + '<div style="color:#1e3a8a;margin-top:2px;"><b>YC:</b> ' + reqTxt + '</div></td>' +
      '<td><span class="pill" style="background:' + (okSt ? '#dcfce7;color:#14532d;' : '#fee2e2;color:#991b1b;') + '">' + escapeHtml(st) + ' (' + (ai.foundCount || ai.totalWritten || 0) + '/' + (s.reqCount || (isGr ? 5 : 15)) + ')</span><div style="font-size:11px;color:#475569;margin-top:2px;">' + escapeHtml(ai.note || '') + '</div></td></tr>';
  }).join('') || '<tr><td colspan="3">Không có chi tiết dòng lỗi.</td></tr>';

  var photos = (s.photos || []).map(function (ph, i) {
    var rot = V4ReviewState.rotMap[evId + '_' + i] || 0;
    return '<div style="border:2px solid #334155;border-radius:8px;padding:6px;background:#0f172a;text-align:center;margin-bottom:8px;">' +
      '<img src="' + escapeHtml(ph.thumb || ph.url) + '" style="max-width:100%;max-height:240px;object-fit:contain;transform:rotate(' + rot + 'deg);transition:transform 0.2s;">' +
      '<div style="display:flex;gap:5px;justify-content:center;margin-top:6px;">' +
        '<button type="button" class="btn btn-sm btn-yellow" data-act="v4RotPhoto" data-ev="' + escapeHtml(evId) + '" data-i="' + i + '">↻ Xoay 90°</button>' +
        '<a class="btn btn-sm btn-blue" href="' + escapeHtml(ph.url) + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">🔍 Zoom 100%</a>' +
      '</div></div>';
  }).join('') || '<div class="neo-card" style="text-align:center;color:#64748b;">Bài nộp không đính kèm ảnh lưu Drive.</div>';

  var qReasons = ['Thiếu số dòng yêu cầu', 'Sai chính tả', 'Thiếu Mã Phiên viết tay', 'Ảnh mờ / khó đọc'].map(function (rs) {
    return '<button type="button" class="btn btn-sm" style="padding:3px 7px;font-size:11px;" data-act="v4FillRevNote" data-txt="' + escapeHtml(rs) + '">' + escapeHtml(rs) + '</button>';
  }).join(' ');

  var body = '<div class="s16-rev-grid">' +
    '<div><div class="neo-card" style="background:#fffbeb;border-color:#d97706;padding:8px 10px;font-size:12.5px;margin-bottom:8px;">' +
      '<b>' + escapeHtml(s.studentName + ' (' + s.studentId + ')') + '</b> · ' + (isGr ? 'NGỮ PHÁP ×5' : ('TỪ VỰNG ×' + (s.reqCount || 15) + ' (U' + s.unit + ')')) +
      (s.sessionCode ? (' · Mã phiên: <b>' + escapeHtml(s.sessionCode) + '</b>' + (s.sessionCodeRead ? (' (AI đọc: ' + escapeHtml(s.sessionCodeRead) + ')') : '')) : '') +
      '<div style="margin-top:3px;color:#334155;"><b>AI tóm tắt:</b> ' + escapeHtml(s.summary || '') + '</div></div>' +
      '<div class="tbl-wrap" style="max-height:260px;overflow:auto;margin-bottom:8px;"><table class="s16-tbl"><thead><tr><th style="width:36px;">Đạt</th><th style="text-align:left;">Full Lỗi Sai &amp; Yêu Cầu Viết Phạt</th><th>AI Chấm</th></tr></thead><tbody>' + tblRows + '</tbody></table></div>' +
      '<div style="margin-bottom:5px;display:flex;gap:4px;flex-wrap:wrap;">' + qReasons + '</div>' +
      '<input id="s16RevNote" class="inp" style="padding:7px;font-size:12.5px;" value="' + escapeHtml(s.adminNote || '') + '" placeholder="Lời nhắn gửi HS (chọn nhanh ở trên hoặc gõ tay)..."></div>' +
    '<div>' + photos + '</div></div>';

  var foot = isGr
    ? ('<button type="button" class="btn btn-sm btn-green" data-act="v4RevGrPen" data-ev="' + escapeHtml(evId) + '" data-dec="approve_full">✅ DUYỆT ĐẠT FULL (+250V/CÂU)</button>' +
       '<button type="button" class="btn btn-sm btn-blue" data-act="v4RevGrPen" data-ev="' + escapeHtml(evId) + '" data-dec="approve_partial">☑️ DUYỆT PHẦN ĐÃ TICK</button>' +
       '<button type="button" class="btn btn-sm btn-red" data-act="v4RevGrPen" data-ev="' + escapeHtml(evId) + '" data-dec="reject">❌ TỪ CHỐI</button>')
    : ('<button type="button" class="btn btn-sm btn-green" data-act="penRevSub" data-ev="' + escapeHtml(evId) + '" data-dec="approve">✅ DUYỆT ĐẠT FULL &amp; TICK</button>' +
       '<button type="button" class="btn btn-sm" data-act="penRevSub" data-ev="' + escapeHtml(evId) + '" data-dec="confirm">ĐÃ XEM</button>' +
       '<button type="button" class="btn btn-sm btn-red" data-act="penRevSub" data-ev="' + escapeHtml(evId) + '" data-dec="reject">❌ TỪ CHỐI / VIẾT LẠI</button>');
  AppUI.openModal('⚡ DUYỆT NHANH 2 GIÂY (2 CỘT): ' + s.studentName, body, '#9a3412', '#fef08a', foot);
  return true;
}

function renderAdminGrammarManagerHtml_() {
  var list = V4ReviewState.adminLessons || [];
  var rows = list.map(function (it) {
    return '<tr><td><b>' + escapeHtml(it.id) + '</b></td><td>L' + escapeHtml(it.grade) + ' · U' + (it.unit || 0) + '</td>' +
      '<td style="text-align:left;"><b>' + escapeHtml(it.title) + '</b><br><small style="color:#475569;">' + escapeHtml(it.formula || '') + '</small></td>' +
      '<td>' + (it.youtubeId ? ('<span class="pill" style="background:#dcfce7;color:#14532d;">▶ ' + escapeHtml(it.youtubeId) + '</span>') : '<span class="pill" style="background:#f1f5f9;">Chưa gắn link</span>') + '</td>' +
      '<td><button type="button" class="btn btn-sm btn-blue" data-act="v4EditGrLes" data-id="' + escapeHtml(it.id) + '">✏️ Sửa</button> <button type="button" class="btn btn-sm btn-red" data-act="v4DelGrLes" data-id="' + escapeHtml(it.id) + '">✕</button></td></tr>';
  }).join('') || '<tr><td colspan="5">Bấm "🔄 Tải danh sách Video" để nạp các chuyên đề Ngữ Pháp!</td></tr>';

  return '<div class="neo-card" style="background:#eff6ff;border-color:#2563eb;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
      '<b style="font-size:15px;color:#1e3a8a;">🎬 QUẢN TRỊ HỌC VIỆN VIDEO NGỮ PHÁP YOUTUBE (0-CODE · DÁN LINK LÀ CHẠY)</b>' +
      '<button type="button" class="btn btn-sm btn-yellow" data-act="v4LoadGrAdmin">🔄 Tải danh sách Video</button></div>' +
    '<div class="grid-3" style="gap:6px;margin-bottom:6px;">' +
      '<input id="v4GrId" class="inp" placeholder="Mã CĐ (VD: GR03, trống=tự tạo)">' +
      '<input id="v4GrGrade" class="inp" value="ALL" placeholder="Khối (ALL / 6 / 7 / 8 / 9)">' +
      '<input id="v4GrUnit" type="number" min="0" max="12" value="7" class="inp" placeholder="Unit (0-12)"></div>' +
    '<div class="grid-2" style="gap:6px;margin-bottom:6px;">' +
      '<input id="v4GrTitle" class="inp" placeholder="Tên chuyên đề (VD: 03. Câu Điều Kiện If Loại 1, 2)">' +
      '<input id="v4GrYt" class="inp" placeholder="Dán Link YouTube bất kỳ (youtube.com/watch?v=... hoặc youtu.be/...)"></div>' +
    '<div class="grid-2" style="gap:6px;margin-bottom:8px;">' +
      '<textarea id="v4GrFormula" class="inp" style="height:58px;" placeholder="Công thức chốt (hiển thị ngay cạnh video)..."></textarea>' +
      '<textarea id="v4GrTrap" class="inp" style="height:58px;" placeholder="⚠️ Bẫy hay sai TS10..."></textarea></div>' +
    '<button type="button" class="btn btn-sm btn-green" data-act="v4SaveGrLes">💾 LƯU CHUYÊN ĐỀ VIDEO NGỮ PHÁP</button>' +
    '<div class="tbl-wrap" style="margin-top:10px;max-height:280px;overflow:auto;"><table class="s16-tbl"><thead><tr><th>Mã</th><th>Khối/Unit</th><th style="text-align:left;">Tiêu đề &amp; Công thức</th><th>YouTube</th><th>Sửa</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
}

async function loadAdminGrammarLessons_() {
  try {
    var r = await ApiClient.get('grammarAction', { cmd: 'getAcademyState', studentId: 'T11' }, 15000);
    if (r && r.status === 'ok') { V4ReviewState.adminLessons = r.allLessons || r.lessons || []; renderCurrentScreen(); }
  } catch (e) {}
}

async function handleV4TickerReviewClick(act, el) {
  if (act === 'v4RotPhoto') {
    var k = (el.getAttribute('data-ev') || '') + '_' + (el.getAttribute('data-i') || '0');
    V4ReviewState.rotMap[k] = ((V4ReviewState.rotMap[k] || 0) + 90) % 360;
    openV4FastReviewModal_(el.getAttribute('data-ev') || ''); return true;
  }
  if (act === 'v4FillRevNote') { var inp = document.getElementById('s16RevNote'); if (inp) inp.value = el.getAttribute('data-txt') || ''; return true; }
  if (act === 'v4RevGrPen') {
    var ev = el.getAttribute('data-ev') || '', dec = el.getAttribute('data-dec') || 'approve_full';
    var note = String((document.getElementById('s16RevNote') || {}).value || '').trim();
    var pIds = []; document.querySelectorAll('.v4-part-chk:checked').forEach(function (c) { pIds.push(c.value); });
    var rR = await ApiClient.post({ mode: 'grammarAction', cmd: 'adminReviewGrammarPenalty', eventId: ev, decision: dec, passedIds: pIds, note: note });
    AppUI.toast((rR && rR.message) || 'Đã duyệt!'); AppUI.closeModal();
    if (typeof loadPenaltyMatrix === 'function') await loadPenaltyMatrix(true);
    return true;
  }
  if (act === 'v4LoadGrAdmin') { await loadAdminGrammarLessons_(); AppUI.toast('🔄 Đã tải danh sách Video Ngữ Pháp!'); return true; }
  if (act === 'v4EditGrLes') {
    var f = (V4ReviewState.adminLessons || []).find(function (x) { return x.id === el.getAttribute('data-id'); });
    if (!f) return true;
    var sv = function (id, v) { var e = document.getElementById(id); if (e) e.value = v || ''; };
    sv('v4GrId', f.id); sv('v4GrGrade', f.grade); sv('v4GrUnit', f.unit); sv('v4GrTitle', f.title); sv('v4GrYt', f.youtubeId); sv('v4GrFormula', f.formula); sv('v4GrTrap', f.trap);
    AppUI.toast('Đã nạp ' + f.id + ' lên ô chỉnh sửa!'); return true;
  }
  if (act === 'v4SaveGrLes') {
    var gv = function (id) { return String((document.getElementById(id) || {}).value || '').trim(); };
    var rS = await ApiClient.post({ mode: 'grammarAction', cmd: 'saveGrammarLesson', id: gv('v4GrId'), grade: gv('v4GrGrade') || 'ALL', unit: parseInt(gv('v4GrUnit'), 10) || 0, title: gv('v4GrTitle'), youtubeUrl: gv('v4GrYt'), formula: gv('v4GrFormula'), trap: gv('v4GrTrap') });
    if (rS && rS.status === 'ok') { V4ReviewState.adminLessons = rS.lessons || []; AppUI.toast(rS.message); renderCurrentScreen(); }
    else AppUI.toast((rS && rS.message) || 'Lỗi lưu!');
    return true;
  }
  if (act === 'v4DelGrLes') {
    var did = el.getAttribute('data-id') || '';
    var rD = await ApiClient.post({ mode: 'grammarAction', cmd: 'deleteGrammarLesson', id: did });
    if (rD && rD.status === 'ok') { V4ReviewState.adminLessons = rD.lessons || []; AppUI.toast(rD.message); renderCurrentScreen(); }
    return true;
  }
  return false;
}
