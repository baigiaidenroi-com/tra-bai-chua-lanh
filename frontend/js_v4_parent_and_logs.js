// =========================================================================
// FILE: js_v4_parent_and_logs.js | S16 v3.59 (CỔNG PHỤ HUYNH CHUẨN HỌC THUẬT + MẠNG NHỆN 6 TRỤC TO HẾT CỠ + 2 SỔ LOG)
// =========================================================================

var V4ParentState = { logFilter: 'ALL', spiderChart: null, zoomChart: null };

function destroyV4ParentCharts_() {
  if (V4ParentState.spiderChart) { try { V4ParentState.spiderChart.destroy(); } catch (e) {} V4ParentState.spiderChart = null; }
  if (V4ParentState.zoomChart) { try { V4ParentState.zoomChart.destroy(); } catch (e) {} V4ParentState.zoomChart = null; }
}

function buildAcademicLogRowsHtml_(logs, filt) {
  var arr = (logs || []).map(function (lg, idx) { return { lg: lg, idx: idx }; }).filter(function (x) {
    if (filt === 'ALL') return true;
    if (filt === 'L1') return x.lg.act === 'TEST_L1';
    if (filt === 'L2') return x.lg.act === 'TEST_FARM' || x.lg.act === 'REVIEW_TEST';
    if (filt === 'BB') return x.lg.act === 'REVENGE';
    if (filt === 'GR') return String(x.lg.subj || '').toLowerCase() === 'grammar';
    return true;
  });
  return arr.map(function (x) {
    var lg = x.lg, dur = Math.floor((lg.sec || 0) / 60) + 'p ' + ((lg.sec || 0) % 60) + 's';
    var beh = lg.anXa ? '✅ Đã xác nhận' : (lg.secStatus === 'OK' ? '✅ Trung thực' : ('⚠️ ' + escapeHtml(lg.secLabel || lg.secStatus || 'Cảnh báo')));
    return '<tr><td style="text-align:left;"><b>' + escapeHtml(lg.unit || '') + '</b> <span class="pill" style="background:#e0f2fe;color:#0369a1;font-size:10.5px;">' + escapeHtml(lg.act || '') + '</span><br><small style="color:#475569;">' + escapeHtml(String(lg.subj || '').toUpperCase()) + ' · Lần ' + (lg.att || 1) + '</small></td>' +
      '<td style="font-size:12px;">' + escapeHtml(lg.time || '') + '<br><small style="color:#64748b;">Thời lượng: ' + dur + '</small></td>' +
      '<td style="font-weight:800;font-size:15px;color:' + (lg.score >= 8 ? '#15803d' : '#dc2626') + ';">' + lg.score + '/10<br><small style="font-size:11px;color:#334155;">Đúng ' + lg.c + ' · Sai ' + lg.w + '</small></td>' +
      '<td style="font-size:12px;">' + beh + '</td>' +
      '<td><button type="button" class="btn btn-sm btn-blue" data-act="viewParentLog" data-idx="' + x.idx + '">👁️ Xem câu sai</button></td></tr>';
  }).join('') || '<tr><td colspan="5" style="padding:14px;color:#64748b;">Chưa có phiên học nào trong bộ lọc này.</td></tr>';
}

function openV4AcademicLogModal_() {
  var logs = AppState.recentLogs || [], f = V4ParentState.logFilter || 'ALL';
  var tabs = [['ALL', 'Tất cả (' + logs.length + ')'], ['L1', 'Thi L1'], ['L2', 'Ôn L2+'], ['BB', 'Sổ Đen'], ['GR', 'Ngữ Pháp']].map(function (t) {
    return '<button type="button" class="btn btn-sm ' + (f === t[0] ? 'btn-blue' : '') + '" data-act="v4LogFilt" data-val="' + t[0] + '">' + t[1] + '</button>';
  }).join(' ');
  var body = '<div style="margin-bottom:8px;display:flex;gap:5px;flex-wrap:wrap;">' + tabs + '</div>' +
    '<div style="font-size:12.5px;color:#475569;margin-bottom:8px;">Sổ Nhật Ký Học Tập &amp; Hành Vi (tách biệt hoàn toàn với Log Sự Kiện Sảnh Thế Giới B).</div>' +
    '<div class="tbl-wrap" style="max-height:56vh;overflow:auto;"><table class="s16-tbl"><thead><tr><th style="text-align:left;">Bài &amp; Chế độ</th><th>Ngày giờ &amp; T.Gian</th><th>Điểm / Đúng–Sai</th><th>Hành vi phiên</th><th>Chi tiết</th></tr></thead><tbody>' + buildAcademicLogRowsHtml_(logs, f) + '</tbody></table></div>';
  AppUI.openModal('📋 SỔ NHẬT KÝ HỌC TẬP & HÀNH VI — ' + (AppState.studentName || AppState.studentId), body, '#0f172a', '#fff', '<button type="button" class="btn btn-sm" data-act="closeModal">ĐÓNG</button>');
}

function computeV4SpiderData_() {
  var logs = AppState.recentLogs || [], p = AppState.profile || {}, inv = p.inventory || {}, bb = p.blackbook || { errors: [], fixed: [] };
  var m = { vocab: [], wordform: [], prep: [] };
  logs.forEach(function (lg) { if (lg.act === 'TEST_L1' && m[lg.subj]) m[lg.subj].push(Number(lg.score) || 0); });
  var avg = function (a) { return a.length ? +(a.reduce(function (x, y) { return x + y; }, 0) / a.length).toFixed(1) : 0; };
  var grMap = inv._grMastery || {}, grVals = Object.keys(grMap).map(function (k) { return (Number(grMap[k]) || 0) / 10; });
  var grAvg = grVals.length ? avg(grVals) : 0;
  var fixSc = (bb.errors.length + bb.fixed.length) ? +((bb.fixed.length / (bb.errors.length + bb.fixed.length)) * 10).toFixed(1) : 10;
  var attSc = Math.min(10, +(logs.length * 0.7).toFixed(1));
  return {
    labels: [['Từ vựng', '(Vocab)'], ['Từ loại', '(Word Form)'], ['Giới từ', '(Prep)'], ['Ngữ Pháp', '(Grammar)'], ['Chuyên cần', '& Đúng hạn'], ['Sửa sai &', 'Viết phạt']],
    student: [avg(m.vocab), avg(m.wordform), avg(m.prep), grAvg, attSc, fixSc],
    classTop: [9.0, 8.8, 8.8, 9.0, 9.2, 9.5],
    homeAvg: avg([].concat(m.vocab, m.wordform, m.prep))
  };
}

function drawV4SpiderCanvas_(canvasId, isZoom) {
  var cv = document.getElementById(canvasId); if (!cv) return;
  if (typeof Chart !== 'function') { if (typeof ensureChartJsLoaded_ === 'function') ensureChartJsLoaded_(function () { drawV4SpiderCanvas_(canvasId, isZoom); }); return; }
  var sd = computeV4SpiderData_(), mob = window.innerWidth < 680;
  var chart = new Chart(cv.getContext('2d'), {
    type: 'radar',
    data: {
      labels: sd.labels,
      datasets: [
        { label: 'Điểm của Con', data: sd.student, backgroundColor: 'rgba(220, 38, 38, 0.24)', borderColor: '#dc2626', borderWidth: 3, pointBackgroundColor: '#dc2626', pointRadius: 5 },
        { label: 'Chuẩn / Top Lớp', data: sd.classTop, backgroundColor: 'rgba(37, 99, 235, 0.10)', borderColor: '#2563eb', borderWidth: 2, borderDash: [6, 4], pointRadius: 3 }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false, devicePixelRatio: Math.min(window.devicePixelRatio || 1, 1.5),
      plugins: { legend: { position: 'top', labels: { font: { size: mob && !isZoom ? 12 : 14, weight: 'bold' } } } },
      scales: { r: { min: 0, max: 10, ticks: { stepSize: 2, backdropColor: 'transparent', font: { size: 11 } }, pointLabels: { font: { size: isZoom ? 14 : (mob ? 11.5 : 14), weight: 'bold' }, color: '#0f172a' } } }
    }
  });
  if (isZoom) V4ParentState.zoomChart = chart; else V4ParentState.spiderChart = chart;
}

function renderV4ParentPortalScreen_(root) {
  destroyV4ParentCharts_();
  var logs = AppState.recentLogs || [], sd = computeV4SpiderData_(), cls3 = AppState.classTest3p || null;
  var dayMap = {};
  logs.forEach(function (lg) {
    var k = String(lg.time || '').slice(0, 5);
    if (!k) return;
    var bad = !lg.anXa && (lg.secStatus === 'TAB_WARN' || lg.secStatus === 'SPAM' || lg.secStatus === 'KICKED_2DEV');
    dayMap[k] = bad ? 'warn' : (dayMap[k] === 'warn' ? 'warn' : 'ok');
  });
  var heatCells = [];
  for (var i = 29; i >= 0; i--) {
    var dt = new Date(Date.now() - i * 86400000), dk = String(dt.getDate()).padStart(2, '0') + '/' + String(dt.getMonth() + 1).padStart(2, '0');
    var st = dayMap[dk] || 'none';
    var bg = st === 'ok' ? '#22c55e;color:#fff;' : (st === 'warn' ? '#f59e0b;color:#111;' : '#f1f5f9;color:#94a3b8;');
    heatCells.push('<div class="ph4-heat-cell" style="background:' + bg + '" title="' + dk + ': ' + (st === 'ok' ? 'Học sạch' : (st === 'warn' ? 'Có cảnh báo hành vi' : 'Chưa học')) + '">' + dt.getDate() + '</div>');
  }
  var cmpHtml = cls3
    ? '<div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center;">' +
        '<div>Ở nhà (L1): <b style="font-size:20px;color:#1e3a8a;">' + sd.homeAvg + '/10</b></div>' +
        '<div>Kiểm tra 3p tại lớp: <b style="font-size:20px;color:#15803d;">' + cls3.score + '/10</b> <small style="color:#64748b;">(' + escapeHtml(cls3.at || '') + ')</small></div>' +
        '<span class="pill" style="background:' + (Math.abs(sd.homeAvg - cls3.score) <= 1.5 ? '#dcfce7;color:#14532d;' : '#fee2e2;color:#991b1b;') + '">Chênh lệch Δ = ' + (sd.homeAvg - cls3.score >= 0 ? '+' : '') + (sd.homeAvg - cls3.score).toFixed(1) + 'đ</span></div>'
    : '<div style="font-size:13px;color:#475569;">Ở nhà (L1 trung bình): <b>' + sd.homeAvg + '/10</b> · Chưa nhập điểm kiểm tra 3 phút tại lớp kỳ này.</div>';

  root.innerHTML = buildImpersonateBarHtml() + renderV4TesterOmnibarHtml_() +
    '<div class="ph4-shell">' +
      '<div class="ph4-head">' +
        '<div><div style="font-size:16.5px;font-weight:800;">📊 HỒ SƠ HỌC TẬP HỌC SINH (PHỤ HUYNH · CHỈ ĐỌC)</div>' +
        '<div style="font-size:13px;color:#cbd5e1;">Học sinh: <b style="color:#facc15;">' + escapeHtml(AppState.studentName) + ' (' + escapeHtml(AppState.studentId) + ')</b> · Khối ' + escapeHtml(AppState.grade) + '</div></div>' +
        '<div style="display:flex;gap:6px;"><button type="button" class="btn v4-btn-ico btn-yellow" data-act="v4GoWorldA">📘 Học</button><button type="button" class="btn v4-btn-ico btn-red" data-act="logout">🚪</button></div>' +
      '</div>' +
      '<div style="padding:14px;">' +
        (typeof renderStrictDeficitTickerHtml_ === 'function' ? renderStrictDeficitTickerHtml_('parent') : '') +
        '<div style="background:#eff6ff;border:1px solid #93c5fd;border-radius:8px;padding:7px 10px;margin-bottom:12px;font-size:12.5px;color:#1e3a8a;font-weight:700;">🎯 L1 thi 1 lượt · 0 bùa/trợ giúp &nbsp;·&nbsp; ✍️ Tự giác viết phạt AI chấm &nbsp;·&nbsp; 🎬 Video Ngữ pháp Thầy Tiến &nbsp;·&nbsp; 🏯 Thế Giới B tách riêng</div>' +
        '<div class="ph4-spider-hero">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
            '<b style="font-size:15.5px;color:#0f172a;">🕸️ BIỂU ĐỒ MẠNG NHỆN NĂNG LỰC 6 TRỤC (CON vs CHUẨN LỚP)</b>' +
            '<button type="button" class="btn v4-btn-ico btn-blue" data-act="v4ZoomSpider">🔍 Phóng To</button></div>' +
          '<div class="ph4-spider-box"><canvas id="s16V4SpiderChart"></canvas></div>' +
        '</div>' +
        '<div class="grid-2" style="gap:12px;margin-bottom:14px;">' +
          '<div class="neo-card" style="margin:0;"><b style="font-size:14px;color:#0f172a;display:block;margin-bottom:6px;">📅 BẢN ĐỒ NHIỆT CHUYÊN CẦN 30 NGÀY</b>' +
            '<div class="ph4-heat-grid">' + heatCells.join('') + '</div>' +
            '<div style="font-size:11.5px;color:#475569;margin-top:6px;">🟢 Học sạch · 🟡 Có cảnh báo hành vi · ⬜ Chưa học</div></div>' +
          '<div class="neo-card" style="margin:0;"><b style="font-size:14px;color:#0f172a;display:block;margin-bottom:6px;">⚖️ ĐỐI CHỨNG THỰC LỰC (Ở NHÀ vs TẠI LỚP)</b>' + cmpHtml + '</div>' +
        '</div>' +
        '<div class="neo-card" style="margin:0;"><div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px;">' +
          '<b style="font-size:14.5px;color:#0f172a;">📋 NHẬT KÝ HỌC TẬP &amp; HÀNH VI (' + logs.length + ' PHIÊN GẦN NHẤT)</b>' +
          '<button type="button" class="btn btn-sm btn-blue" data-act="v4OpenAcadLog">🔍 Lọc theo chế độ (L1 / L2+ / Sổ Đen)</button></div>' +
          '<div class="tbl-wrap ph4-log-pc"><table class="s16-tbl"><thead><tr><th style="text-align:left;">Bài &amp; Chế độ</th><th>Ngày giờ &amp; T.Gian</th><th>Điểm</th><th>Hành vi</th><th>Chi tiết</th></tr></thead><tbody>' + buildAcademicLogRowsHtml_(logs.slice(0, 20), 'ALL') + '</tbody></table></div>' +
          '<div class="ph4-log-mob">' + (logs.slice(0, 15).map(function (lg, idx) {
            var dur = Math.floor((lg.sec || 0) / 60) + 'p' + ((lg.sec || 0) % 60) + 's';
            return '<div class="ph4-log-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:6px;"><b>' + escapeHtml(lg.unit || '') + ' · ' + escapeHtml(String(lg.subj || '').toUpperCase()) + '</b><b style="color:' + (lg.score >= 8 ? '#15803d' : '#dc2626') + ';font-size:15px;">' + lg.score + '/10</b></div>' +
              '<div style="font-size:11.5px;color:#475569;margin:3px 0 6px 0;">' + escapeHtml(lg.time || '') + ' · ' + dur + ' · Đúng ' + lg.c + '/Sai ' + lg.w + '</div>' +
              '<button type="button" class="btn v4-btn-ico btn-blue" data-act="viewParentLog" data-idx="' + idx + '">👁️ Xem câu sai</button></div>';
          }).join('') || '<div style="font-size:12.5px;color:#64748b;text-align:center;padding:12px;">Chưa có phiên học nào.</div>') + '</div></div>' +
      '</div></div>';
  setTimeout(function () { drawV4SpiderCanvas_('s16V4SpiderChart', false); }, 50);
  return true;
}

async function handleV4ParentLogClick(act, el) {
  if (act === 'v4LogFilt') { V4ParentState.logFilter = el.getAttribute('data-val') || 'ALL'; openV4AcademicLogModal_(); return true; }
  if (act === 'v4ZoomSpider') {
    AppUI.openModal('🕸️ BIỂU ĐỒ MẠNG NHỆN 6 TRỤC — TOÀN MÀN HÌNH', '<div style="position:relative;width:100%;height:72vh;min-height:380px;"><canvas id="s16V4SpiderZoom"></canvas></div>', '#0f172a', '#fff', '<button type="button" class="btn btn-sm" data-act="closeModal">ĐÓNG</button>');
    setTimeout(function () { drawV4SpiderCanvas_('s16V4SpiderZoom', true); }, 60);
    return true;
  }
  if (act === 'v4SaveTest3p') {
    var sid = String((document.getElementById('v4T3Sid') || {}).value || '').trim().toUpperCase();
    var sc = String((document.getElementById('v4T3Score') || {}).value || '').trim();
    if (!sid || !sc) { AppUI.toast('Nhập Mã HS và Điểm 3p (0..10)!'); return true; }
    var r3 = await ApiClient.post({ mode: 'adminAction', cmd: 'saveClassTest3p', targetGrade: AppState.grade, studentId: sid, score: parseFloat(sc) });
    AppUI.toast((r3 && r3.message) || 'Đã lưu!');
    return true;
  }
  return false;
}
