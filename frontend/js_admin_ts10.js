// =========================================================================
// FILE: js_admin_ts10.js | S16 V9.0 — ADMIN TAB 7: KHO TS10 TP.HCM 2027
// MO TA: 1. Ma tran mau 9x3 doc tu MANIFEST_TS10.json + matrix_hcm_2027.json.
//        2. So theo doi file OCR (SHA-256, IMPORTED/ERROR).
//        3. Trinh soi/sua cau hoi truc tiep & xuat file JSON da sua.
//        4. Ra-da Lop 9 (ty le dung 9 chuyen de & danh sach HS Lop 9).
// =========================================================================

var AdmTs10State = {
  manifest: null, matrix: null, radar: null, subTab: 'matrix',
  selTopic: '01', selLevel: 0, selSource: 'ALL', topicData: null, editIdx: -1, dirty: false
};

async function loadAdminTs10Data_(force) {
  if (!force && AdmTs10State.manifest && AdmTs10State.radar) return;
  try {
    var bust = '?v=' + Date.now();
    var pMf = fetch('data/ts10/MANIFEST_TS10.json' + bust, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    var pMx = fetch('data/ts10/matrix_hcm_2027.json' + bust, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    var tG = AppState.grade === 'SANDBOX' ? 'SANDBOX' : '9';
    var pRd = ApiClient.get('ts10Action', { cmd: 'getAdminRadar', targetGrade: tG }, 20000).catch(function () { return null; });
    var pIg = (typeof loadAdminTs10Ingest_ === 'function') ? loadAdminTs10Ingest_(force).catch(function () { return null; }) : Promise.resolve(null);
    var res = await Promise.all([pMf, pMx, pRd, pIg]);
    if (res[0]) AdmTs10State.manifest = res[0];
    if (res[1]) AdmTs10State.matrix = res[1];
    if (res[2] && res[2].status === 'ok') AdmTs10State.radar = res[2];
    if (AppState.screen === 'admin' && AdminState.tab === 'ts10') renderCurrentScreen();
  } catch (e) { AppUI.toast('Lỗi tải Kho TS10: ' + e.message); }
}

async function loadAdminTs10TopicFile_(topicId) {
  var tid = String(topicId || '01').padStart(2, '0');
  AdmTs10State.selTopic = tid; AdmTs10State.editIdx = -1; AdmTs10State.dirty = false;
  if (!AdmTs10State.matrix) {
    try { var rMx = await fetch('data/ts10/matrix_hcm_2027.json?v=' + Date.now(), { cache: 'no-store' }); if (rMx.ok) AdmTs10State.matrix = await rMx.json(); } catch (eMx) {}
  }
  var mx = AdmTs10State.matrix || { topics: [] };
  var tp = (mx.topics || []).find(function (t) { return t.id === tid; });
  if (!tp) return;
  try {
    try {
      var rOv = await ApiClient.get('ts10Action', { cmd: 'khGetLiveOverrides', studentId: AppState.studentId || 'T11' }, 15000);
      if (rOv && rOv.status === 'ok' && rOv.liveOverrides && typeof setTs10LiveOverrides_ === 'function') setTs10LiveOverrides_(rOv.liveOverrides);
    } catch (eOv) {}
    var r = await fetch('data/ts10/' + tp.file + '?v=' + Date.now(), { cache: 'no-store' });
    if (r.ok) {
      AdmTs10State.topicData = await r.json();
      if (typeof applyTs10LiveOverrides_ === 'function' && AdmTs10State.topicData && Array.isArray(AdmTs10State.topicData.items)) applyTs10LiveOverrides_(AdmTs10State.topicData.items);
    }
  } catch (e) { AppUI.toast('Không tải được file ' + tp.file); }
  renderCurrentScreen();
}

function renderAdmTs10MatrixHtml_() {
  var mf = AdmTs10State.manifest || { total_questions: 0, updated_at: 'Chưa đồng bộ', matrix_9x3: {}, files_ledger: [] };
  var mx = AdmTs10State.matrix || { topics: [] }, m9 = mf.matrix_9x3 || {};
  var cellBg = function (cnt, target) {
    var ratio = cnt / Math.max(1, target || 10);
    return ratio >= 0.8 ? '#dcfce7;color:#14532d;' : (ratio >= 0.3 ? '#fef9c3;color:#92400e;' : '#fee2e2;color:#991b1b;');
  };
  var rows = (mx.topics || []).map(function (tp) {
    var rec = m9[tp.id] || { lv1: 0, lv2: 0, lv3: 0, total: 0 }, tgt = tp.target_per_level || 15;
    return '<tr><td style="text-align:left;"><b>' + tp.id + '. ' + escapeHtml(tp.name) + '</b><br><small style="color:#64748b;">' + escapeHtml(tp.file) + ' (Mục tiêu ' + tgt + '/Lv)</small></td>' +
      [1, 2, 3].map(function (lv) {
        var v = rec['lv' + lv] || 0;
        return '<td style="background:' + cellBg(v, tgt) + 'cursor:pointer;font-weight:900;" data-act="admTs10OpenCell" data-t="' + tp.id + '" data-lv="' + lv + '">' + v + '/' + tgt + '</td>';
      }).join('') +
      '<td><button class="btn btn-sm btn-blue" data-act="admTs10OpenCell" data-t="' + tp.id + '" data-lv="0">Soi (' + (rec.total || 0) + ')</button></td></tr>';
  }).join('') || '<tr><td colspan="5">Chưa đọc được data/ts10/MANIFEST_TS10.json (hãy chạy 6_NAP_DE_OCR_TS10.bat &amp; đẩy lên Staging).</td></tr>';

  var ledger = (mf.files_ledger || []).slice().reverse().slice(0, 25);
  var ledRows = ledger.map(function (f) {
    var ok = f.status === 'IMPORTED';
    return '<tr style="background:' + (ok ? '#f0fdf4' : '#fef2f2') + ';"><td style="text-align:left;"><b>' + escapeHtml(f.file) + '</b><br><small style="font-family:monospace;">SHA: ' + escapeHtml(String(f.sha256 || '').slice(0, 12)) + '...</small></td>' +
      '<td><span class="pill" style="background:' + (ok ? '#16a34a;color:#fff;' : '#dc2626;color:#fff;') + '">' + escapeHtml(f.status) + '</span></td>' +
      '<td>+' + (f.added || 0) + ' mới · ' + (f.duplicates || 0) + ' trùng · ' + (f.errors || 0) + ' lỗi</td>' +
      '<td style="text-align:left;font-size:11px;">' + escapeHtml(f.note || '') + '</td><td>' + escapeHtml(String(f.time || '').slice(0, 16)) + '</td></tr>';
  }).join('') || '<tr><td colspan="5" style="color:var(--muted);">Chưa có file OCR nào trong sổ — thả file .json vào <b>RAW_OCR_TS10\\01_CHO_XU_LY\\</b> rồi bấm đúp <b>6_NAP_DE_OCR_TS10.bat</b>!</td></tr>';

  return '<div class="neo-card" style="background:#eff6ff;border-color:#2563eb;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '<div><b style="font-size:14px;color:#1e3a8a;">🎯 MA TRẬN MÀU KHO TS10 (9×3) — TỔNG: ' + (mf.total_questions || 0) + ' CÂU HỎI</b><div style="font-size:11.5px;font-weight:700;color:#475569;">Cập nhật MANIFEST: ' + escapeHtml(mf.updated_at || '—') + ' · Bấm vào bất kỳ ô màu nào để soi/sửa câu hỏi!</div></div>' +
      '<button class="btn btn-sm btn-yellow" data-act="admTs10Reload">🔄 TẢI LẠI KHO</button></div>' +
    '<div class="neo-card"><div class="tbl-wrap"><table class="s16-tbl"><thead><tr><th>Chuyên Đề (9 Chuyên Đề TP.HCM 2027)</th><th>Lv1 Cơ Bản</th><th>Lv2 Khá</th><th>Lv3 Vận Dụng Cao</th><th>Trình Soi</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
    '<div class="neo-card"><div style="font-weight:900;font-size:13px;margin-bottom:6px;">📂 SỔ THEO DÕI FILE OCR (3 NGĂN + SHA-256 · 6_NAP_DE_OCR_TS10.bat)</div>' +
      '<div class="tbl-wrap"><table class="s16-tbl"><thead><tr><th>Tệp OCR &amp; SHA-256</th><th>Trạng Thái</th><th>Kết Quả</th><th>Ghi Chú</th><th>Lúc</th></tr></thead><tbody>' + ledRows + '</tbody></table></div></div>';
}

function renderAdmTs10EditorHtml_() {
  var mx = AdmTs10State.matrix || { topics: [] }, td = AdmTs10State.topicData, items = (td && td.items) || [];
  var tBtns = (mx.topics || []).map(function (t) {
    return '<button class="btn btn-sm ' + (AdmTs10State.selTopic === t.id ? 'btn-red' : '') + '" data-act="admTs10OpenCell" data-t="' + t.id + '" data-lv="' + AdmTs10State.selLevel + '">CĐ' + t.id + '</button>';
  }).join('');
  var lvBtns = [0, 1, 2, 3].map(function (lv) {
    return '<button class="btn btn-sm ' + (AdmTs10State.selLevel === lv ? 'btn-yellow' : '') + '" data-act="admTs10FiltLv" data-lv="' + lv + '">' + (lv ? ('Lv' + lv) : 'Tất cả') + '</button>';
  }).join('');

  var isNeedReview_ = function (q) {
    if (!q) return false;
    if (q._flagged || /\[OCCLUDED\]/i.test(String(q.prompt || ''))) return true;
    if ((q.topic === '01' || q.topic === '02') && (!Array.isArray(q.ipa) || q.ipa.length !== 4)) return true;
    if ((q.topic === '05' || q.topic === '06' || q.topic === '08') && (!q.evidence_quote || String(q.passage || '').toLowerCase().replace(/\s+/g, ' ').indexOf(String(q.evidence_quote).trim().toLowerCase().replace(/\s+/g, ' ')) === -1)) return true;
    return false;
  };
  var srcMode = AdmTs10State.selSource || 'ALL';
  var srcBtns = [
    ['ALL', 'Tất cả nguồn'],
    ['OFFICIAL', '🏛️ Đề Sở GD'],
    ['PRACTICE', '📝 Bài tập thường'],
    ['REVIEW', '⚠️ Cần duyệt / [OCCLUDED]']
  ].map(function (b) {
    return '<button class="btn btn-sm ' + (srcMode === b[0] ? 'btn-blue' : '') + '" data-act="admTs10FiltSrc" data-val="' + b[0] + '">' + b[1] + '</button>';
  }).join('');
  var shown = [];
  items.forEach(function (it, idx) {
    if (AdmTs10State.selLevel && Number(it.level) !== AdmTs10State.selLevel) return;
    var hasCite = !!(it.source_citation && String(it.source_citation).trim());
    if (srcMode === 'OFFICIAL' && !hasCite) return;
    if (srcMode === 'PRACTICE' && hasCite) return;
    if (srcMode === 'REVIEW' && !isNeedReview_(it)) return;
    shown.push({ it: it, idx: idx });
  });

  var editForm = '';
  if (AdmTs10State.editIdx >= 0 && items[AdmTs10State.editIdx]) {
    var eq = items[AdmTs10State.editIdx];
    editForm = '<div class="neo-card" style="background:#fefce8;border-color:#d97706;">' +
      '<div style="font-weight:900;font-size:13px;color:#9a3412;margin-bottom:6px;">✏️ ĐANG SỬA CÂU #' + (AdmTs10State.editIdx + 1) + ' (' + escapeHtml(eq.id || '') + ' · Lv' + eq.level + ')</div>' +
      '<label style="font-size:11px;font-weight:900;">Prompt câu hỏi:</label><textarea id="admTs10EdPrompt" class="inp" style="height:62px;font-size:12px;margin-bottom:6px;">' + escapeHtml(eq.prompt || '') + '</textarea>' +
      '<div class="grid-2" style="margin-bottom:6px;"><div><label style="font-size:11px;font-weight:900;">Đáp án chuẩn (answer):</label><input id="admTs10EdAns" class="inp" style="padding:6px;font-size:12px;" value="' + escapeHtml(eq.answer || '') + '"></div><div><label style="font-size:11px;font-weight:900;">Evidence Quote (Reading/Cloze):</label><input id="admTs10EdQuote" class="inp" style="padding:6px;font-size:12px;" value="' + escapeHtml(eq.evidence_quote || '') + '"></div></div>' +
      '<label style="font-size:11px;font-weight:900;">Công thức / Giải thích:</label><input id="admTs10EdExp" class="inp" style="padding:6px;font-size:12px;margin-bottom:6px;" value="' + escapeHtml(eq.explain_vi || eq.formula || '') + '">' +
      '<label style="font-size:11px;font-weight:900;">Bẫy Sở GD (trap_note):</label><input id="admTs10EdTrap" class="inp" style="padding:6px;font-size:12px;margin-bottom:6px;" value="' + escapeHtml(eq.trap_note || '') + '">' +
      '<label style="font-size:11px;font-weight:900;">🏛️ Nguồn Đề Chính Thức (để TRỐNG nếu là bài tập thường):</label><input id="admTs10EdCite" class="inp" style="padding:6px;font-size:12px;margin-bottom:8px;" placeholder="VD: Sở GD&ĐT Hà Nội (2026–2027 · Mã 001 · Câu 1)" value="' + escapeHtml(eq.source_citation || '') + '">' +
      (typeof renderTs10InspectorBarHtml_ === 'function' ? renderTs10InspectorBarHtml_(eq, 'admin', AdmTs10State.editIdx) : '') +
      '<div style="display:flex;gap:6px;margin-top:6px;"><button class="btn btn-sm btn-green" data-act="admTs10SaveQ">💾 LƯU LÊN DRIVE LIVE (HS NHẬN NGAY)</button><button class="btn btn-sm" data-act="admTs10CancelEd">HỦY</button></div></div>';
  }

  var listHtml = shown.map(function (x) {
    var q = x.it, okAudit = true, auditLbl = '✅ Chuẩn';
    if ((q.topic === '01' || q.topic === '02') && (!Array.isArray(q.ipa) || q.ipa.length !== 4)) { okAudit = false; auditLbl = '⚠️ Thiếu 4 IPA'; }
    if ((q.topic === '05' || q.topic === '06' || q.topic === '08') && (!q.evidence_quote || String(q.passage || '').toLowerCase().replace(/\s+/g, ' ').indexOf(String(q.evidence_quote).trim().toLowerCase().replace(/\s+/g, ' ')) === -1)) { okAudit = false; auditLbl = '⚠️ Lệch evidence_quote'; }
    if (/\[OCCLUDED\]/i.test(String(q.prompt || ''))) { okAudit = false; auditLbl = '⚠️ [OCCLUDED] Bị che chữ'; }
    return '<div class="neo-card" style="padding:9px;margin-bottom:7px;background:#fff;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">' +
        '<div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;"><span class="pill" style="background:#111;color:#facc15;">' + escapeHtml(q.id || ('#' + (x.idx + 1))) + ' · Lv' + q.level + '</span> <span class="pill" style="background:' + (okAudit ? '#dcfce7;color:#14532d;' : '#fee2e2;color:#b91c1c;') + '">' + auditLbl + '</span> ' + (q._fromDrive ? '<span class="pill" style="background:#dcfce7;color:#14532d;font-size:9.5px;">☁️ Drive Live</span> ' : '') + (q._flagged ? '<span class="pill" style="background:#fee2e2;color:#b91c1c;font-size:9.5px;">🚩 Gắn cờ</span> ' : '') + (typeof khFormatModelBadgeHtml_ === 'function' ? khFormatModelBadgeHtml_(q.ai_model || q.source_engine || '', 'Bộ đề gốc') : '') + '</div>' +
        '<button class="btn btn-sm btn-yellow" data-act="admTs10EditQ" data-idx="' + x.idx + '">✏️ SỬA</button></div>' +
      '<div style="font-size:12.5px;font-weight:800;color:#0f172a;">' + escapeHtml(q.prompt || '') + '</div>' +
      '<div style="font-size:12px;font-weight:800;color:#15803d;margin-top:3px;">Đáp án: ' + escapeHtml(q.answer || '') + (Array.isArray(q.ipa) ? (' · IPA: ' + escapeHtml(q.ipa.join(' | '))) : '') + '</div>' +
      (q.source_citation ? '<div style="font-size:11px;color:#92400e;font-weight:900;margin-top:2px;">🏛️ Đề chính thức: ' + escapeHtml(q.source_citation) + '</div>' : '') + (q.evidence_quote ? '<div style="font-size:11.5px;color:#b45309;font-weight:700;margin-top:2px;">🔍 Quote: "' + escapeHtml(q.evidence_quote) + '"</div>' : '') + '</div>';
  }).join('') || '<div class="neo-card" style="text-align:center;">Chưa có câu hỏi ở bộ lọc này.</div>';

  return '<div class="neo-card"><div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:7px;">' + tBtns + '</div>' +
    '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:7px;">' + srcBtns + '</div>' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;"><div style="display:flex;gap:5px;">' + lvBtns + '</div>' +
    '<div style="display:flex;gap:5px;flex-wrap:wrap;"><button class="btn btn-sm" style="background:#7c3aed;color:#fff;" data-act="aiOpenSuperPromptBatch">⚡ SUPER PROMPT HÀNG LOẠT</button>' +
    '<button class="btn btn-sm ' + (AdmTs10State.dirty ? 'btn-red' : 'btn-green') + '" data-act="admTs10DownloadJson">💾 TẢI FILE JSON ' + (AdmTs10State.dirty ? '(CÓ SỬA!)' : '') + '</button></div></div></div>' + editForm + listHtml;
}

function renderAdmTs10RadarHtml_() {
  var rd = AdmTs10State.radar;
  if (!rd) return '<div class="neo-card" style="text-align:center;padding:18px;">Đang tải Ra-đa Lớp 9...</div>';
  var tGrid = '<div class="grid-3">' + (rd.topicStats || []).map(function (t) {
    var acc = t.accPct, bg = acc === null ? '#f8fafc' : (acc >= 80 ? '#f0fdf4' : (acc >= 60 ? '#fefce8' : '#fef2f2'));
    return '<div class="neo-card" style="margin:0;background:' + bg + ';padding:8px 10px;"><b style="font-size:12.5px;">CĐ' + t.id + '. ' + escapeHtml(t.name) + '</b><div style="font-size:18px;font-weight:900;color:' + (acc === null ? '#64748b' : (acc >= 80 ? '#15803d' : (acc >= 60 ? '#d97706' : '#dc2626'))) + ';margin-top:3px;">' + (acc === null ? '—' : (acc + '%')) + '</div><small style="color:#475569;font-weight:700;">' + t.correct + '/' + t.total + ' lượt đúng</small></div>';
  }).join('') + '</div>';

  var sRows = (rd.students || []).map(function (s, i) {
    return '<tr><td>' + (i + 1) + '</td><td style="text-align:left;"><b>' + escapeHtml(s.id) + '</b> — ' + escapeHtml(s.name) + '</td><td>' + escapeHtml(s.lop || '') + '</td><td><b>' + s.seenCount + '</b></td><td><b style="color:' + (s.accPct >= 80 ? '#15803d' : (s.accPct >= 60 ? '#d97706' : '#dc2626')) + ';">' + s.accPct + '%</b> (' + s.totalAnswered + ')</td><td>' + s.bbCount + ' câu</td><td style="text-align:left;font-size:11.5px;font-weight:800;color:#b91c1c;">' + escapeHtml(s.weakestTopic) + '</td></tr>';
  }).join('') || '<tr><td colspan="7">Chưa có học sinh Lớp 9 luyện TS10.</td></tr>';

  return '<div class="neo-card" style="background:#f0fdf4;border-color:#16a34a;"><b>📡 RA-ĐA LỚP 9 (KHỐI ' + escapeHtml(rd.grade) + ' · CÒN ' + rd.daysLeft + ' NGÀY TỚI THI ' + escapeHtml(String(rd.examDateIso || '2027-06-01').split('-').reverse().join('/')) + ')</b> — Đã luyện: <b>' + rd.activeStudents + '/' + rd.totalStudents + ' HS</b></div>' +
    '<div class="neo-card"><div style="font-weight:900;font-size:13px;margin-bottom:7px;">1. TỶ LỆ ĐÚNG TRUNG BÌNH 9 CHUYÊN ĐỀ</div>' + tGrid + '</div>' +
    '<div class="neo-card"><div style="font-weight:900;font-size:13px;margin-bottom:7px;">2. BẢNG THEO DÕI HỌC SINH LỚP 9 (XẾP TỪ YẾU NHẤT LÊN ĐỂ KÈM)</div><div class="tbl-wrap"><table class="s16-tbl"><thead><tr><th>#</th><th>Học Sinh</th><th>Lớp</th><th>Câu Mới</th><th>% Đúng</th><th>Sổ Đen CĐ</th><th>Chuyên Đề Yếu Nhất</th></tr></thead><tbody>' + sRows + '</tbody></table></div></div>';
}

function renderAdmTabTs10_() {
  var st = AdmTs10State.subTab || 'matrix';
  var bar = '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">' +
    '<button class="btn btn-sm ' + (st === 'matrix' ? 'btn-yellow' : 'btn-dark') + '" data-act="admTs10Sub" data-val="matrix">📊 1. MA TRẬN 9×3 &amp; SỔ OCR</button>' +
    '<button class="btn btn-sm ' + (st === 'editor' ? 'btn-yellow' : 'btn-dark') + '" data-act="admTs10Sub" data-val="editor">✏️ 2. SOI &amp; SỬA CÂU HỎI</button>' +
    '<button class="btn btn-sm ' + (st === 'radar' ? 'btn-yellow' : 'btn-dark') + '" data-act="admTs10Sub" data-val="radar">📡 3. RA-ĐA LỚP 9</button>' +
    '<button class="btn btn-sm ' + (st === 'ingest' ? 'btn-yellow' : 'btn-dark') + '" data-act="admTs10Sub" data-val="ingest">🏭 4. XƯỞNG OCR &amp; DRIVE</button>' +
    '<button class="btn btn-sm ' + (st === 'keyhub' ? 'btn-yellow' : 'btn-dark') + '" data-act="admTs10Sub" data-val="keyhub">🔑 5. AI KEY HUB</button>' +
    '<button class="btn btn-sm ' + (st === 'grammar' ? 'btn-yellow' : 'btn-dark') + '" data-act="admTs10Sub" data-val="grammar">🎬 6. VIDEO NGỮ PHÁP</button></div>';
  var body = st === 'editor' ? renderAdmTs10EditorHtml_() : (st === 'radar' ? renderAdmTs10RadarHtml_() : (st === 'ingest' && typeof renderAdmTs10IngestHtml_ === 'function' ? renderAdmTs10IngestHtml_() : (st === 'keyhub' && typeof renderAdmTs10KeyHubHtml_ === 'function' ? renderAdmTs10KeyHubHtml_() : (st === 'grammar' && typeof renderAdminGrammarManagerHtml_ === 'function' ? renderAdminGrammarManagerHtml_() : renderAdmTs10MatrixHtml_()))));
  return bar + body;
}

async function handleAdminTs10Click(act, el) {
  if (act === 'admTs10Reload') { await loadAdminTs10Data_(true); AppUI.toast('Đã làm mới Kho TS10!'); return true; }
  if (act === 'admTs10Sub') {
    AdmTs10State.subTab = el.getAttribute('data-val') || 'matrix';
    renderCurrentScreen();
    if (AdmTs10State.subTab === 'editor' && !AdmTs10State.topicData) loadAdminTs10TopicFile_(AdmTs10State.selTopic);
    else if (AdmTs10State.subTab === 'ingest' && typeof loadAdminTs10Ingest_ === 'function') loadAdminTs10Ingest_(false);
    else if (AdmTs10State.subTab === 'keyhub' && typeof loadAdminKeyHub_ === 'function') loadAdminKeyHub_(false);
    else if (AdmTs10State.subTab === 'grammar' && typeof loadAdminGrammarLessons_ === 'function') loadAdminGrammarLessons_();
    return true;
  }
  if (typeof handleAdminTs10StudioClick_ === 'function' && (await handleAdminTs10StudioClick_(act, el))) return true;
  if (typeof handleAdminTs10IngestClick_ === 'function' && (await handleAdminTs10IngestClick_(act, el))) return true;
  if (typeof handleAdminKeyHubClick_ === 'function' && (await handleAdminKeyHubClick_(act, el))) return true;
  if (typeof handleAiInspectorClick_ === 'function' && (await handleAiInspectorClick_(act, el))) return true;
  if (act === 'admTs10OpenCell') {
    AdmTs10State.subTab = 'editor';
    AdmTs10State.selLevel = parseInt(el.getAttribute('data-lv'), 10) || 0;
    await loadAdminTs10TopicFile_(el.getAttribute('data-t') || '01');
    return true;
  }
  if (act === 'admTs10FiltLv') { AdmTs10State.selLevel = parseInt(el.getAttribute('data-lv'), 10) || 0; renderCurrentScreen(); return true; }
  if (act === 'admTs10FiltSrc') { AdmTs10State.selSource = String(el.getAttribute('data-val') || 'ALL'); renderCurrentScreen(); return true; }
  if (act === 'admTs10EditQ') { AdmTs10State.editIdx = parseInt(el.getAttribute('data-idx'), 10); renderCurrentScreen(); return true; }
  if (act === 'admTs10CancelEd') { AdmTs10State.editIdx = -1; renderCurrentScreen(); return true; }
  if (act === 'admTs10SaveQ') {
    var items = (AdmTs10State.topicData && AdmTs10State.topicData.items) || [], q = items[AdmTs10State.editIdx];
    if (!q) return true;
    q.prompt = String((document.getElementById('admTs10EdPrompt') || {}).value || q.prompt);
    q.answer = String((document.getElementById('admTs10EdAns') || {}).value || q.answer).trim();
    var qEv = String((document.getElementById('admTs10EdQuote') || {}).value || '').trim();
    if (qEv || q.evidence_quote !== undefined) q.evidence_quote = qEv;
    q.explain_vi = String((document.getElementById('admTs10EdExp') || {}).value || '');
    q.trap_note = String((document.getElementById('admTs10EdTrap') || {}).value || '');
    q.source_citation = String((document.getElementById('admTs10EdCite') || {}).value || '').trim();
    AdmTs10State.dirty = true; AdmTs10State.editIdx = -1;
    q.ai_model = q.ai_model || 'GV sửa tay';
    try {
      var rSq = await ApiClient.post({ mode: 'ts10Action', cmd: 'khSaveTs10Override', studentId: AppState.studentId || 'T11', entry: { id: q.id || '', q_hash: q.q_hash || '', topic: q.topic || '', prompt: q.prompt, answer: q.answer, explain_vi: q.explain_vi, trap_note: q.trap_note, evidence_quote: q.evidence_quote || '', source_citation: q.source_citation || '', ai_model: q.ai_model } }, 20000);
      if (rSq && rSq.status === 'ok') { if (rSq.liveOverrides && typeof setTs10LiveOverrides_ === 'function') setTs10LiveOverrides_(rSq.liveOverrides); q._fromDrive = true; AppUI.toast('✅ Đã lưu thẳng lên Drive Live! Học sinh mở bài sẽ nhận ngay.'); }
      else { AppUI.toast('✅ Đã lưu tạm (Drive chưa nối) — bấm [💾 TẢI FILE JSON] để xuất.'); }
    } catch (eSq) { AppUI.toast('✅ Đã lưu tạm — bấm [💾 TẢI FILE JSON] để xuất.'); }
    renderCurrentScreen(); return true;
  }
  if (act === 'admTs10DownloadJson') {
    if (!AdmTs10State.topicData) { AppUI.toast('Chưa mở file chuyên đề nào!'); return true; }
    var mx = AdmTs10State.matrix || { topics: [] }, tp = (mx.topics || []).find(function (t) { return t.id === AdmTs10State.selTopic; });
    var fn = (tp && tp.file) || ('ts10_' + AdmTs10State.selTopic + '.json');
    var cleanExport = Object.assign({}, AdmTs10State.topicData, { items: (AdmTs10State.topicData.items || []).map(function (it) {
      var o = {}; Object.keys(it || {}).forEach(function (k) { if (k.charAt(0) !== '_') o[k] = it[k]; }); return o;
    }) });
    var blob = new Blob([JSON.stringify(cleanExport, null, 2) + '\n'], { type: 'application/json;charset=utf-8' });
    var dlUrl = URL.createObjectURL(blob); var a = document.createElement('a'); a.href = dlUrl; a.download = fn;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(dlUrl); }, 1000);
    AdmTs10State.dirty = false; AppUI.toast('💾 Đã tải về ' + fn + '! Thả vào data/ts10/ rồi chạy build & push.');
    renderCurrentScreen(); return true;
  }
  return false;
}
