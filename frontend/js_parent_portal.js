// =========================================================================
// FILE: js_parent_portal.js | DU AN: TRA BAI CHUA LANH S16 (BLD-20261214-S16-V8.3)
// MO TA: Cong Phu Huynh day du 100% nhu giao dien cu: Tuyen ngon IELTS + Pie,
//        3 Bieu Do (Bar/Radar/Area 1.25x DPR), So Tay Viet Phat 4 trang thai
//        + Canh bao thieu bai, Sao ke thoi gian tung ngay, Sa ban 3 canh bao,
//        Bang Nhat Ky 7 cot kem nut XEM BAO CAO chi tiet tung bai.
// =========================================================================

var _activeChartTab = 'bar';
var _parentPieChart = null;

function destroyParentCharts_() {
  AppUI.destroyActiveChart();
  if (_parentPieChart && typeof _parentPieChart.destroy === 'function') {
    try { _parentPieChart.destroy(); } catch (e) {}
  }
  _parentPieChart = null;
}

function renderParentScreen(root) { if (typeof renderV4ParentPortalScreen_ === 'function' && renderV4ParentPortalScreen_(root)) return;
  destroyParentCharts_();
  var p = AppState.profile || { gold: 0, blackbook: { errors: [], fixed: [] }, startUnit: 1, penaltyChecked: '' };
  var logs = AppState.recentLogs || [], semStart = AppState.semesterStartUnit || 7, tgtU = Math.max(AppState.targetUnit || semStart, semStart);
  var startU = AppState.showHk1Penalty ? 1 : Math.max(p.startUnit || 1, semStart);
  var vst = typeof calcBankVocabStats === 'function' ? calcBankVocabStats() : { total: 0, b1: 0, b2: 0, c: 0 };

  // 1. Tinh so sanh 2 Unit & So Tay Viet Phat 4 trang thai
  var uScores = {}, doneSet = {}, errByUnit = {}, cheat7d = 0, cut7d = Date.now() - 7 * 86400000;
  var dailyMap = {}, dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  for (var di = 13; di >= 0; di--) {
    var dObj = new Date(Date.now() - di * 86400000);
    var dk = String(dObj.getDate()).padStart(2, '0') + '/' + String(dObj.getMonth() + 1).padStart(2, '0');
    dailyMap[dk] = { label: '[' + dayNames[dObj.getDay()] + ' - ' + dk + ']', sec: 0, items: [] };
  }

  logs.forEach(function (lg) {
    var validDone = lg.anXa || (lg.secStatus !== 'SURRENDER' && lg.secStatus !== 'ABORT' && lg.secStatus !== 'KICKED_2DEV');
    if ((lg.act === 'TEST_L1' || lg.act === 'TEST_FARM') && validDone) {
      doneSet[lg.subj + '|' + String(lg.unit || '').trim()] = true;
    }
    if (lg.act === 'TEST_L1' && (lg.anXa || lg.secStatus === 'OK')) {
      var um = String(lg.unit || '').match(/Unit\s*(\d+)/i);
      if (um) {
        var uN = parseInt(um[1], 10);
        (uScores[uN] = uScores[uN] || []).push(lg.score);
        if (lg.errors) {
          errByUnit[uN] = errByUnit[uN] || [];
          String(lg.errors).split(';;').filter(Boolean).forEach(function (it) {
            var sp = it.split('::'), vn = (sp[0] || '').replace(/[\*~]/g, '').trim(), en = (sp[1] || '').replace(/[\*~]/g, '').trim();
            if (!vn || !en) return;
            var dup = errByUnit[uN].some(function (x) { return x.subj === lg.subj.toUpperCase() && x.vn.toLowerCase() === vn.toLowerCase(); });
            if (!dup) errByUnit[uN].push({ subj: lg.subj.toUpperCase(), vn: vn, en: en, typed: sp[4] || '(Trống)' });
          });
        }
      }
    }
    var dm = String(lg.time || '').match(/^(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}:\d{2})/);
    if (dm) {
      var dMs = new Date(parseInt(dm[3], 10), parseInt(dm[2], 10) - 1, parseInt(dm[1], 10)).getTime();
      if (dMs >= cut7d && !lg.anXa && (lg.secStatus === 'TAB_WARN' || lg.secStatus === 'SPAM' || lg.secStatus === 'KICKED_2DEV' || (lg.secStatus === 'ABORT' && lg.act !== 'FLASHCARD' && lg.act !== 'REVIEW_FLASHCARD'))) cheat7d++;
      var keyD = dm[1] + '/' + dm[2];
      if (dailyMap[keyD]) {
        dailyMap[keyD].sec += (lg.sec || 0);
        dailyMap[keyD].items.push(dm[4] + ': ' + lg.act + ' ' + lg.unit + ' (' + lg.score + 'đ, ' + (lg.sec || 0) + 's)');
      }
    }
  });

  var avgU = function (u) { var a = uScores[u]; return (a && a.length) ? +(a.reduce(function (x, y) { return x + y; }, 0) / a.length).toFixed(1) : null; };
  var curAvg = avgU(tgtU), prevAvg = tgtU > 1 ? avgU(tgtU - 1) : null;
  var delta = (curAvg !== null && prevAvg !== null) ? +(curAvg - prevAvg).toFixed(1) : null;
  var trendBadge = delta !== null ? '<span class="pill" style="background:' + (delta >= 0 ? '#dcfce7;color:#166534;' : '#fef2f2;color:#b91c1c;') + '">' + (delta >= 0 ? 'Tăng +' : 'Giảm ') + delta + 'đ so với U' + (tgtU - 1) + '</span>' : '';

  // 2. So Tay Viet Phat 4 trang thai (gom startU..tgtU + TU DONG HIEN MOI UNIT CO LOI L1!)
  var pChecked = String(p.penaltyChecked || '').split(',').map(function (x) { return x.trim().toUpperCase(); }).filter(Boolean);
  var unitMapShow = {};
  for (var u0 = startU; u0 <= Math.max(tgtU, startU); u0++) unitMapShow[u0] = true;
  Object.keys(errByUnit).forEach(function (k) { var n = parseInt(k, 10); if (n >= 1 && n <= 12 && errByUnit[k].length) unitMapShow[n] = true; });
  var showUnits = Object.keys(unitMapShow).map(function (k) { return parseInt(k, 10); }).sort(function (a, b) { return a - b; });

  var penaltyCards = '';
  showUnits.forEach(function (u) {
    var missSubs = [];
    [{ k: 'vocab', n: 'VOCAB' }, { k: 'wordform', n: 'WF' }, { k: 'prep', n: 'PREP' }].forEach(function (sb) {
      var mp = [];
      if (!doneSet[sb.k + '|Unit ' + u + ' - P1'] && !doneSet[sb.k + '|Unit ' + u]) mp.push('P1');
      if (!doneSet[sb.k + '|Unit ' + u + ' - P2']) mp.push('P2');
      if (mp.length) missSubs.push(sb.n + ' (' + mp.join(', ') + ')');
    });
    var errs = errByUnit[u] || [], ticked = pChecked.indexOf('U' + u) > -1;
    var stBadge = ticked ? '<span class="pill" style="background:#dcfce7;color:#166534;">HOÀN THÀNH VIẾT PHẠT</span>'
      : (missSubs.length ? '<span class="pill" style="background:#fffbeb;color:#b45309;">NỢ BÀI + NỢ VIẾT PHẠT</span>'
        : (errs.length ? '<span class="pill" style="background:#fef2f2;color:#b91c1c;">ĐANG NỢ VIẾT PHẠT</span>'
          : '<span class="pill" style="background:#dcfce7;color:#166534;">KHÔNG NỢ VIẾT PHẠT</span>'));
    var missWarn = missSubs.length ? '<div style="background:#fef2f2;border:2px dashed #ef4444;border-radius:8px;padding:9px;margin:8px 0;font-size:12px;color:#b91c1c;font-weight:800;"><b>CẢNH BÁO: BẢNG LỖI CHƯA ĐẦY ĐỦ!</b><br>Con vẫn còn thiếu bài kiểm tra: ' + escapeHtml(missSubs.join(' | ')) + '</div>' : '';
    var errLines = errs.length ? errs.map(function (e, i) {
      return '<div style="font-size:12px;padding:3px 0;border-bottom:1px dashed #f1f5f9;">' + (i + 1) + '. <b>[' + e.subj + '] ' + escapeHtml(e.vn) + ':</b> <span style="color:#dc2626;text-decoration:line-through;">' + escapeHtml(e.typed) + '</span> =&gt; <b style="color:#16a34a;">' + escapeHtml(e.en) + '</b></div>';
    }).join('') : '<div style="font-size:12px;color:#64748b;font-style:italic;">Chưa ghi nhận lỗi sai ở Unit ' + u + '.</div>';
    var submitBar = (!ticked && errs.length > 0)
      ? '<div style="margin-top:10px;padding-top:8px;border-top:2px dashed #fdba74;"><button class="btn btn-red" style="width:100%;background:#ea580c;font-size:13.5px;" data-act="openStuPen" data-u="' + u + '">📸 CHỤP / TẢI ẢNH CHÉP PHẠT UNIT ' + u + ' (' + errs.length + ' TỪ — AI TỰ CHẤM)</button></div>'
      : (ticked ? '<div style="margin-top:8px;font-size:12.5px;font-weight:900;color:#16a34a;">✓ Đã hoàn thành &amp; AI tự tick nghiệm thu viết phạt Unit ' + u + '!</div>'
        : '<div style="margin-top:8px;"><button class="btn btn-sm" style="background:#FFF7ED;color:#C2410C;border-color:#FDBA74;width:100%;" data-act="openStuPen" data-u="' + u + '">📸 NỘP ẢNH CHÉP PHẠT UNIT ' + u + ' (AI TỰ CHẤM)</button></div>');
    penaltyCards += '<div style="background:#fff;border:2.5px solid ' + (ticked ? '#16a34a' : (errs.length ? '#ea580c' : '#fcd34d')) + ';border-radius:10px;padding:12px;margin-bottom:10px;"><div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;"><b style="font-size:14px;">UNIT ' + u + (u < semStart ? ' (HK1 / Test)' : '') + ':</b>' + stBadge + '</div>' + missWarn + errLines + submitBar + '</div>';
  });

  // 3. Sao ke thoi gian tuong tac (14 ngay gan nhat)
  var totalSec = 0, saoKeList = Object.keys(dailyMap).map(function (k) {
    var d = dailyMap[k]; totalSec += d.sec;
    var mins = Math.round(d.sec / 60);
    var sub = d.items.length ? '<div style="margin-left:14px;font-size:11px;color:#475569;border-left:2px dashed #cbd5e1;padding-left:8px;">' + d.items.map(escapeHtml).join('<br>') + '</div>' : '';
    return '<li style="margin-bottom:4px;font-size:12px;font-weight:700;">' + d.label + ': <b style="color:' + (mins ? '#dc2626' : '#64748b') + ';">' + mins + ' phút</b>' + sub + '</li>';
  }).join('');
  var totMins = Math.round(totalSec / 60), avgMins = (totMins / 14).toFixed(1);

  // 4. Sa ban 3 canh bao
  var bbCnt = (p.blackbook && p.blackbook.errors) ? p.blackbook.errors.length : 0;
  var missDlCnt = (AppState.deadlines || []).filter(function (dl) {
    var up = 'Unit ' + dl.unit + (dl.part !== '0' ? (' - P' + dl.part) : '');
    return !doneSet[dl.type + '|' + up];
  }).length;

  // 5. Bang Nhat Ky 7 cot kem nut XEM BAO CAO
  var rowsHtml = logs.map(function (lg, idx) {
    var tag = lg.act === 'REVENGE' ? '<span class="pill" style="background:#111;color:#fff;font-size:10px;">PHỤC THÙ</span>' : (lg.act === 'TEST_L1' ? '<span class="pill" style="background:#ef4444;color:#fff;font-size:10px;">THI CHUẨN</span>' : '<span class="pill" style="background:#facc15;font-size:10px;">' + escapeHtml(lg.act) + '</span>');
    var durTxt = Math.floor((lg.sec || 0) / 60) + 'p ' + ((lg.sec || 0) % 60) + 's';
    return '<tr><td style="text-align:left;"><b>' + escapeHtml(lg.unit) + '</b> ' + (idx === 0 ? '<span class="pill" style="background:#facc15;font-size:9px;">NEW</span>' : '') + '<br>' + tag + ' <small style="color:var(--blue);font-weight:900;">' + escapeHtml(lg.subj.toUpperCase()) + '</small><br><button class="btn btn-sm btn-blue" style="margin-top:4px;padding:3px 8px;font-size:10px;" data-act="viewParentLog" data-idx="' + idx + '">XEM BÁO CÁO</button></td>' +
      '<td style="font-size:11px;">' + escapeHtml(lg.time || 'Không rõ') + '</td><td><b>Lần ' + lg.att + '</b></td><td style="font-size:11px;">' + durTxt + '</td><td style="color:' + (lg.score >= 8 ? '#16a34a' : '#dc2626') + ';font-weight:900;font-size:14px;">' + lg.score + '</td><td style="color:#16a34a;font-weight:900;">' + lg.c + '</td><td style="color:#dc2626;font-weight:900;">' + lg.w + '</td></tr>';
  }).join('') || '<tr><td colspan="7" style="padding:16px;">Chưa có dữ liệu bài kiểm tra nào.</td></tr>';
  var mobLogCards = logs.map(function (lg, idx) {
    var tag = lg.act === 'REVENGE' ? '<span class="pill" style="background:#111;color:#fff;font-size:10.5px;">PHỤC THÙ</span>' : (lg.act === 'TEST_L1' ? '<span class="pill" style="background:#ef4444;color:#fff;font-size:10.5px;">THI CHUẨN</span>' : '<span class="pill" style="background:#facc15;font-size:10.5px;">' + escapeHtml(lg.act) + '</span>');
    var durTxt = Math.floor((lg.sec || 0) / 60) + 'p ' + ((lg.sec || 0) % 60) + 's';
    return '<div class="parent-log-card">' +
      '<div class="plog-top"><div><b>' + escapeHtml(lg.unit) + '</b> ' + (idx === 0 ? '<span class="pill" style="background:#facc15;font-size:9.5px;">NEW</span>' : '') + ' ' + tag + ' <span style="color:var(--blue);font-weight:900;font-size:12px;">' + escapeHtml(lg.subj.toUpperCase()) + '</span></div>' +
      '<b class="plog-score" style="color:' + (lg.score >= 8 ? '#15803d' : '#dc2626') + ';">' + lg.score + 'đ</b></div>' +
      '<div class="plog-meta"><span>🕒 ' + escapeHtml(lg.time || 'Không rõ') + '</span><span>Lần ' + lg.att + ' · ' + durTxt + '</span><span>Đúng <b style="color:#15803d;">' + lg.c + '</b> · Sai <b style="color:#dc2626;">' + lg.w + '</b></span></div>' +
      '<button class="btn btn-sm btn-blue" style="width:100%;margin-top:6px;" data-act="viewParentLog" data-idx="' + idx + '">📄 XEM CHI TIẾT BÁO CÁO</button></div>';
  }).join('') || '<div style="padding:14px;text-align:center;color:var(--muted);font-weight:700;">Chưa có dữ liệu bài kiểm tra nào.</div>';
  var moreBtn = logs.length < AppState.totalLogs ? '<button class="btn btn-sm btn-blue" style="width:100%;margin-top:8px;" data-act="loadMoreLogs">MỞ RỘNG TOÀN BỘ LỊCH SỬ (' + logs.length + '/' + AppState.totalLogs + ' BÀI)</button>' : '';

  root.innerHTML = buildImpersonateBarHtml() +
    '<div class="royal-frame">' +
      '<div class="royal-header"><div style="display:flex;align-items:center;gap:8px;">' + (typeof s16ArtImg === 'function' ? s16ArtImg('ic_parent_report', 'station-art-img', 'Học Bạ', '🎓') : '') + '<div><div style="font-size:16px;font-weight:900;">LONG MẠCH TÔNG ĐỒ — CỔNG PHỤ HUYNH</div><div style="font-size:11px;font-weight:800;color:#b91c1c;">Báo cáo học bạ minh bạch theo thời gian thực</div></div></div><button class="btn btn-sm btn-dark" data-act="goDash">VỀ SẢNH CHÍNH</button></div>' +
      '<div class="royal-body">' + (typeof renderStrictDeficitTickerHtml_ === 'function' ? renderStrictDeficitTickerHtml_('parent') : '') +
        '<div class="neo-card" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">' +
          '<div style="display:flex;align-items:center;gap:12px;"><div style="width:70px;height:70px;display:flex;align-items:center;justify-content:center;">' + (typeof s16PetAvatarHtml === 'function' ? s16PetAvatarHtml(null, 'dash-pet-medallion') : (AppState.petIcon || '🦊')) + '</div><div><div style="font-size:17px;font-weight:900;text-transform:uppercase;">' + escapeHtml(AppState.studentName) + ' (' + escapeHtml(AppState.studentId) + ')</div><div style="font-size:12px;font-weight:800;color:var(--red);">Tùy tùng: ' + escapeHtml(AppState.petName || 'Linh Vệ Sĩ') + '</div></div></div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;"><span class="pill" style="background:#facc15;">ĐTB U' + tgtU + ': ' + (curAvg !== null ? (curAvg + '/10') : '--') + '</span>' + trendBadge + '<span class="pill" style="background:#fef08a;">Ví: ' + fmtGold(p.gold) + 'V</span></div>' +
        '</div>' +
        '<div class="ielts-hero">' +
          '<div style="font-size:17px;font-weight:900;color:#9a3412;border-bottom:3px dashed #d97706;padding-bottom:8px;margin-bottom:10px;">DẤU ẤN CHUYỂN MÌNH &amp; TẦM NHÌN CHINH PHỤC IELTS</div>' +
          '<div style="font-size:13px;font-weight:700;margin-bottom:10px;">Sự tiến bộ không sinh ra từ phép màu, mà rèn giũa từ kỷ luật! Chỉ cần Ba/Mẹ đảm bảo con duy trì việc học <span class="pill" style="background:#dc2626;color:#fff;border:none;">NGHIÊM TÚC</span> và làm bài <span class="pill" style="background:#dc2626;color:#fff;border:none;">ĐÚNG QUY TRÌNH</span>, não bộ con đã hấp thụ bứt phá với:</div>' +
          '<div style="background:#fff;border:3px solid #111;border-radius:12px;padding:14px;display:flex;flex-wrap:wrap;gap:14px;align-items:center;">' +
            '<div style="flex:1 1 200px;"><div style="font-size:32px;font-weight:900;color:#dc2626;margin-bottom:8px;">' + vst.total + ' TỪ VỰNG</div>' +
              '<div style="font-size:13px;font-weight:900;color:#dc2626;margin-bottom:4px;">● [ ' + vst.c + ' ] từ C-Level (~IELTS 7.0+)</div>' +
              '<div style="font-size:13px;font-weight:900;color:#d97706;margin-bottom:4px;">● [ ' + vst.b2 + ' ] từ B2 (~IELTS 5.5=&gt;6.5)</div>' +
              '<div style="font-size:13px;font-weight:900;color:#64748b;">● [ ' + vst.b1 + ' ] từ A1-B1 (~IELTS &lt;= 5.0)</div></div>' +
            '<div style="width:170px;height:170px;margin:0 auto;position:relative;"><canvas id="s16PieChart"></canvas></div>' +
          '</div></div>' +
        '<div class="neo-card">' +
          '<div style="font-weight:900;font-size:15px;margin-bottom:8px;">BÁO CÁO NĂNG LỰC TRỰC QUAN (3 BIỂU ĐỒ)</div>' +
          '<div class="tab-bar">' +
            '<button class="btn btn-sm ' + (_activeChartTab === 'bar' ? 'btn-blue' : '') + '" data-act="swChart" data-val="bar">1. PHONG ĐỘ UNIT</button>' +
            '<button class="btn btn-sm ' + (_activeChartTab === 'radar' ? 'btn-blue' : '') + '" data-act="swChart" data-val="radar">2. RADAR SO VỚI LỚP</button>' +
            '<button class="btn btn-sm ' + (_activeChartTab === 'line' ? 'btn-blue' : '') + '" data-act="swChart" data-val="line">3. TÍCH LŨY 7 NGÀY</button>' +
          '</div><div style="position:relative;width:100%;height:260px;"><canvas id="s16SingleChart"></canvas></div></div>' +
        '<div class="neo-card" style="background:#fffbeb;border:2.5px dashed #b45309;"><div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px;"><b style="font-size:14.5px;color:#b45309;">📸 SỔ TAY VIẾT PHẠT &amp; AI TỰ CHẤM (UNIT ' + startU + ' – UNIT ' + tgtU + ')</b><div style="display:flex;gap:5px;flex-wrap:wrap;"><button class="btn btn-sm btn-red" style="background:#ea580c;" data-act="openStuPen" data-u="' + tgtU + '">📸 NỘP ẢNH VIẾT PHẠT (AI CHẤM)</button>' + (semStart > 1 ? '<button class="btn btn-sm" data-act="toggleHk1Pen">' + (AppState.showHk1Penalty ? 'ẨN HK1' : 'XEM HK1') + '</button>' : '') + '</div></div>' + penaltyCards + '</div>' +
        '<div class="neo-card"><div style="font-weight:900;font-size:14px;margin-bottom:6px;">SAO KÊ THỜI GIAN TƯƠNG TÁC (14 NGÀY GẦN NHẤT)</div><div style="font-size:13px;font-weight:800;margin-bottom:8px;">Tổng thời lượng: <b style="color:#dc2626;">' + totMins + ' PHÚT</b> (Trung bình: ' + avgMins + ' phút/ngày)</div><ul style="margin:0;padding-left:18px;max-height:220px;overflow-y:auto;">' + saoKeList + '</ul></div>' +
        '<div class="grid-3" style="margin-bottom:12px;">' +
          '<div class="neo-card" style="margin:0;background:' + (missDlCnt ? '#fffbeb;border-color:#d97706;' : '#f0fdf4;border-color:#16a34a;') + 'font-size:12px;font-weight:900;">' + (missDlCnt ? ('TRỄ TIẾN ĐỘ: Đang nợ ' + missDlCnt + ' bài Deadline!') : 'TIẾN ĐỘ: Đã nộp đủ bài tập!') + '</div>' +
          '<div class="neo-card" style="margin:0;background:' + (cheat7d ? '#fef2f2;border-color:#dc2626;' : '#f0fdf4;border-color:#16a34a;') + 'font-size:12px;font-weight:900;">' + (cheat7d ? ('AN NINH: ' + cheat7d + ' cảnh báo 7 ngày qua!') : 'AN NINH: Trung thực tuyệt đối!') + '</div>' +
          '<div class="neo-card" style="margin:0;background:' + (bbCnt >= 5 ? '#fff7ed;border-color:#ea580c;' : '#f0fdf4;border-color:#16a34a;') + 'font-size:12px;font-weight:900;">' + (bbCnt >= 5 ? ('SỔ ĐEN: Đang tồn ' + bbCnt + ' từ chưa Phục Thù!') : ('SỔ ĐEN: Sạch sẽ (' + bbCnt + ' từ).')) + '</div>' +
        '</div>' +
        '<div class="neo-card"><div style="font-weight:900;font-size:14.5px;color:var(--blue);margin-bottom:8px;">NHẬT KÝ HỌC TẬP + KIỂM TRA + PHỤC THÙ HÌNH BỘ (' + AppState.totalLogs + ' BÀI)</div>' +
          '<div class="tbl-wrap parent-log-pc"><table class="s16-tbl"><thead><tr><th>Nhiệm vụ</th><th>Làm bài lúc</th><th>Lần Thi</th><th>T.Gian</th><th>Điểm</th><th>Đúng</th><th>Sai</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>' +
          '<div class="parent-log-mob">' + mobLogCards + '</div>' + moreBtn + '</div>' +
      '</div></div>';

  setTimeout(function () { drawParentCharts_(vst); }, 60);
}

var _s16ChartJsLoading = false;
function ensureChartJsLoaded_(cb) {
  if (typeof Chart === 'function') { cb(); return; }
  if (_s16ChartJsLoading) return;
  _s16ChartJsLoading = true;
  var sc = document.createElement('script');
  sc.src = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js';
  sc.async = true;
  sc.onload = function () { _s16ChartJsLoading = false; cb(); };
  sc.onerror = function () { _s16ChartJsLoading = false; };
  document.head.appendChild(sc);
}
function drawParentCharts_(vst) {
  destroyParentCharts_();
  if (typeof Chart !== 'function') { ensureChartJsLoaded_(function () { if (AppState.screen === 'parent') drawParentCharts_(vst); }); return; }
  var dpr = Math.min(window.devicePixelRatio || 1, 1.25);
  var cvPie = document.getElementById('s16PieChart');
  if (cvPie && vst && vst.total > 0) {
    _parentPieChart = new Chart(cvPie.getContext('2d'), {
      type: 'pie',
      data: { labels: ['C-Level', 'B2', 'A1-B1'], datasets: [{ data: [vst.c, vst.b2, vst.b1], backgroundColor: ['#ef4444', '#facc15', '#94a3b8'], borderColor: '#fff', borderWidth: 2 }] },
      options: { responsive: true, maintainAspectRatio: false, devicePixelRatio: dpr, plugins: { legend: { display: false } } }
    });
  }
  var cv = document.getElementById('s16SingleChart'); if (!cv) return;
  var logs = AppState.recentLogs || [], tgtU = AppState.targetUnit || 1, cfg = null;
  if (_activeChartTab === 'bar' || _activeChartTab === 'radar') {
    var u1 = Math.max(1, tgtU - 2), units = ['U' + u1, 'U' + (u1 + 1), 'U' + (u1 + 2)];
    var mV = {}, mW = {}, mP = {}; units.forEach(function (u) { mV[u] = []; mW[u] = []; mP[u] = []; });
    logs.forEach(function (lg) {
      if (lg.act !== 'TEST_L1') return;
      var um = String(lg.unit || '').match(/Unit\s*(\d+)/i); if (!um) return;
      var uk = 'U' + um[1]; if (!mV[uk]) return;
      if (lg.subj === 'vocab') mV[uk].push(lg.score); else if (lg.subj === 'wordform') mW[uk].push(lg.score); else if (lg.subj === 'prep') mP[uk].push(lg.score);
    });
    var av = function (a) { return a.length ? +(a.reduce(function (x, y) { return x + y; }, 0) / a.length).toFixed(1) : 0; };
    var dV = units.map(function (u) { return av(mV[u]); }), dW = units.map(function (u) { return av(mW[u]); }), dP = units.map(function (u) { return av(mP[u]); });
    if (_activeChartTab === 'bar') {
      cfg = { type: 'bar', data: { labels: units, datasets: [{ label: 'VOCAB', data: dV, backgroundColor: '#16a34a' }, { label: 'WF', data: dW, backgroundColor: '#2563eb' }, { label: 'PREP', data: dP, backgroundColor: '#f59e0b' }] }, options: { responsive: true, maintainAspectRatio: false, devicePixelRatio: dpr, scales: { y: { min: 0, max: 10 } } } };
    } else {
      var topMap = (AppState.dashboardCache && AppState.dashboardCache.classSummary && AppState.dashboardCache.classSummary.topScoresByUnit) || {};
      var tU = topMap['U' + tgtU] || { v: 9, w: 9, p: 9 }, bb = (AppState.profile && AppState.profile.blackbook) || { errors: [], fixed: [] };
      var fixSc = (bb.errors.length + bb.fixed.length) ? +((bb.fixed.length / (bb.errors.length + bb.fixed.length)) * 10).toFixed(1) : 10;
      cfg = { type: 'radar', data: { labels: ['VOCAB', 'WF', 'PREP', 'CHUYÊN CẦN', 'SỬA SAI'], datasets: [{ label: 'Con', data: [av(dV.filter(Boolean)), av(dW.filter(Boolean)), av(dP.filter(Boolean)), Math.min(10, logs.length), fixSc], backgroundColor: 'rgba(239,68,68,0.3)', borderColor: '#ef4444' }, { label: 'TOP Lớp', data: [tU.v || 9, tU.w || 9, tU.p || 9, 9, 9], backgroundColor: 'rgba(37,99,235,0.12)', borderColor: '#2563eb', borderDash: [4, 4] }] }, options: { responsive: true, maintainAspectRatio: false, devicePixelRatio: dpr, scales: { r: { min: 0, max: 10 } } } };
    }
  } else {
    var days = [], counts = {};
    for (var i = 6; i >= 0; i--) { var d = new Date(Date.now() - i * 86400000); var k = String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); days.push(k); counts[k] = 0; }
    logs.forEach(function (lg) { var k = String(lg.time || '').substring(0, 5); if (counts[k] !== undefined) counts[k] += (lg.t || 0); });
    var run = 0, pts = days.map(function (k) { run += counts[k]; return run; });
    cfg = { type: 'line', data: { labels: days, datasets: [{ label: 'Tổng câu tích lũy (7 ngày)', data: pts, borderColor: '#16a34a', backgroundColor: 'rgba(22,163,74,0.2)', fill: true }] }, options: { responsive: true, maintainAspectRatio: false, devicePixelRatio: dpr } };
  }
  AppState.activeChart = new Chart(cv.getContext('2d'), cfg);
}

function openParentLogDetailModal(idx) {
  var lg = (AppState.recentLogs || [])[idx]; if (!lg) return;
  var errs = String(lg.errors || '').split(';;').filter(Boolean);
  var detail = lg.act === 'REVENGE'
    ? ('<b style="color:#16a34a;">Từ đã tiêu diệt thành công:</b> ' + (errs.length ? escapeHtml(errs.join(', ')) : 'Không có'))
    : (errs.length ? errs.map(function (e, i) { var p = e.split('::'); return '<div style="padding:5px 0;border-bottom:1px dashed #cbd5e1;"><b>Câu ' + (i + 1) + ' (' + escapeHtml(p[0] || '') + '):</b> Gõ <span style="color:#dc2626;">' + escapeHtml(p[4] || '(Trống)') + '</span> =&gt; <b style="color:#16a34a;">' + escapeHtml(p[1] || '') + '</b></div>'; }).join('') : '<b style="color:#16a34a;">Hoàn hảo, không có lỗi sai nào!</b>');
  var html = '<div style="text-align:center;font-size:38px;font-weight:900;color:' + (lg.score >= 8 ? '#16a34a' : '#dc2626') + ';">' + lg.score + '/10</div>' +
    '<div style="font-size:13px;font-weight:700;margin:8px 0;">Bài: <b>' + escapeHtml(lg.unit + ' (' + lg.act + ' • ' + lg.subj + ')') + '</b> | Lần ' + lg.att + ' | ' + escapeHtml(lg.time) + ' | An ninh: <b>' + escapeHtml((lg.secLabel || lg.secStatus)) + '</b></div>' +
    '<div class="neo-card" style="background:#f8fafc;">' + detail + '</div>';
  AppUI.openModal('CHI TIẾT BÀI LÀM', html, '#facc15', '#111', '');
}
