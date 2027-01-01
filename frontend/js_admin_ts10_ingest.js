// =========================================================================
// FILE: js_admin_ts10_ingest.js | S16 v3.58 — BUOC 3 (ZERO-DOM-TEXT DRIVE HOAN THIEN) & BUOC 4 (STAGING)
// =========================================================================

var AdmTs10IngestState = { data: null, loadedGrade: '', selectedJobId: '', syncing: false, lastError: '' };

function safeDriveUrl_(rawUrl) {
  var u = String(rawUrl || '').trim();
  return /^https:\/\/drive\.google\.com\/[A-Za-z0-9_./?=&%-]+$/i.test(u) ? u : '';
}

function normJobPct_(status, rawPct) {
  var st = String(status || 'DONE').toUpperCase();
  var p = Math.max(0, Math.min(100, parseInt(rawPct, 10) || 0));
  if (st === 'DONE') return 100;
  if (st === 'ERROR') return 0;
  return Math.min(99, p);
}

async function loadAdminTs10Ingest_(force) {
  if (typeof pingPcStudio_ === 'function') pingPcStudio_(false);
  var curG = String(AppState.grade || 'SANDBOX');
  if (!force && AdmTs10IngestState.data && AdmTs10IngestState.loadedGrade === curG) {
    if (AppState.screen === 'admin' && AdminState.tab === 'ts10') renderCurrentScreen();
    return AdmTs10IngestState.data;
  }
  try {
    var res = await ApiClient.get('ts10Action', { cmd: 'getIngestStatus' }, 20000);
    if (res && res.status === 'ok') { AdmTs10IngestState.data = res; AdmTs10IngestState.loadedGrade = curG; AdmTs10IngestState.lastError = ''; }
    else { AdmTs10IngestState.lastError = String((res && res.message) || 'Chưa nhận được phản hồi hợp lệ từ GAS.'); }
    if (AppState.screen === 'admin' && AdminState.tab === 'ts10') renderCurrentScreen();
    return AdmTs10IngestState.data;
  } catch (e) {
    AdmTs10IngestState.lastError = String((e && e.message) || 'Không kết nối được GAS.');
    if (AppState.screen === 'admin' && AdminState.tab === 'ts10') renderCurrentScreen();
    return null;
  }
}

function fmtIngestEta_(sec) {
  var s = parseInt(sec, 10) || 0;
  if (s <= 0) return 'Hoàn tất';
  if (s < 60) return s + ' giây';
  return Math.floor(s / 60) + 'p ' + (s % 60) + 's';
}

function renderAdmTs10StepperHtml_(phase, status) {
  var steps = [
    { id: 1, label: '1. Gác Cổng & OpenCV' }, { id: 2, label: '2. OCR Lai (Flash/CPU)' },
    { id: 3, label: '3. Ép Khuôn & 5 Cổng' }, { id: 4, label: '4. Cầu Nối TS10 & Word' }
  ];
  var curP = parseInt(phase, 10) || 1, isDone = status === 'DONE';
  return '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;margin:10px 0;">' +
    steps.map(function (st) {
      var reached = isDone || st.id < curP, active = !isDone && st.id === curP;
      var bg = reached ? '#dcfce7' : (active ? '#fef9c3' : '#f1f5f9');
      var bd = reached ? '#16a34a' : (active ? '#d97706' : '#cbd5e1');
      return '<div style="border:1.5px solid ' + bd + ';background:' + bg + ';padding:7px 10px;border-radius:8px;font-size:13.5px;font-weight:500;color:#0f172a;">' + (reached ? '✅ ' : (active ? '⏳ ' : '○ ')) + st.label + '</div>';
    }).join('') + '</div>';
}

function renderAdmTs10IngestHtml_() {
  var st = AdmTs10IngestState.data;
  var mf = AdmTs10State.manifest || { total_questions: 0, updated_at: '' };
  var sync = (st && st.manifestSync) || null;
  var jobs = (st && Array.isArray(st.jobs)) ? st.jobs : [];
  var rootUrl = safeDriveUrl_(st && st.rootDriveUrl);

  var localTot = parseInt(mf.total_questions, 10) || 0;
  var driveTot = sync ? (parseInt(sync.total_questions, 10) || 0) : -1;
  var inSync = sync && driveTot === localTot && localTot > 0;
  var syncBadge = !sync
    ? '<span class="pill" style="background:#e2e8f0;color:#334155;">Chưa có bản đồng bộ Drive</span>'
    : (inSync
      ? '<span class="pill" style="background:#dcfce7;color:#14532d;">✅ Đã khớp kho Drive ↔ Vercel (' + localTot + ' câu)</span>'
      : '<span class="pill" style="background:#fef3c7;color:#92400e;">⚠️ Chênh số câu: Drive ' + driveTot + ' · Vercel ' + localTot + '</span>');

  var errBanner = AdmTs10IngestState.lastError
    ? '<div class="neo-card" style="background:#fef2f2;border-color:#dc2626;color:#991b1b;">⚠️ Cảnh báo GAS Drive Sync: ' + escapeHtml(AdmTs10IngestState.lastError) + '</div>' : '';

  var activeJob = jobs.length ? (jobs.find(function (j) { return j.jobId === AdmTs10IngestState.selectedJobId; }) || jobs[0]) : null;
  var jobBody = '';
  if (activeJob) {
    var stCode = String(activeJob.status || 'DONE').toUpperCase();
    var pct = normJobPct_(stCode, activeJob.pct);
    var aud = activeJob.audit5Gates || { passed: 0, failed: 0, passRatePct: 0 };
    var actDriveUrl = safeDriveUrl_(activeJob.driveUrl);
    var artDirUrl = safeDriveUrl_(activeJob.artifactsDriveUrl) || actDriveUrl;
    var arts = Array.isArray(activeJob.artifacts) ? activeJob.artifacts : [];
    var artLinks = arts.length
      ? ('<div style="margin-top:10px;padding:10px 12px;background:#f0fdf4;border:1px solid #86efac;border-radius:8px;">' +
          '<div style="font-weight:700;color:#14532d;margin-bottom:6px;">📄 File hoàn thiện đã tự động lưu lên Google Drive (' + arts.length + ' tệp):</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' + arts.map(function (a) {
            var au = safeDriveUrl_(a.url);
            return au ? ('<a class="s16-file-chip" href="' + escapeHtml(au) + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none;border-color:#16a34a;color:#14532d;">📄 ' + escapeHtml(a.name) + ' <small>(' + (a.sizeKb || 0) + ' KB)</small></a>') : '';
          }).join('') + '</div></div>')
      : '<div style="margin-top:8px;color:#64748b;font-size:13.5px;">Các mẻ chạy từ bản v3.58 trở đi sẽ tự động tải toàn bộ file Word (.docx) &amp; Markdown (.md) hoàn thiện lên Google Drive để bấm mở ngay tại đây.</div>';

    jobBody = '<div style="background:#f8fafc;border:1.5px solid #93c5fd;border-radius:10px;padding:12px 14px;margin-top:10px;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
        '<div><b>Mẻ gần nhất: ' + escapeHtml(activeJob.jobId) + '</b> ' +
        '<span class="pill" style="background:' + (stCode === 'DONE' ? '#16a34a;color:#fff;' : '#d97706;color:#fff;') + '">' + escapeHtml(stCode) + ' (' + pct + '%)</span> ' +
        '<span class="pill" style="background:#dbeafe;color:#1e40af;">' + escapeHtml(activeJob.mode || 'HYBRID') + '</span></div>' +
        (artDirUrl ? '<a class="btn btn-sm btn-blue" href="' + escapeHtml(artDirUrl) + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">📂 MỞ THƯ MỤC FILE HOÀN THIỆN TRÊN DRIVE</a>' : '') +
      '</div>' +
      renderAdmTs10StepperHtml_(activeJob.phase, stCode) +
      '<div style="font-size:14px;color:#334155;">Tiến độ mẻ: ' + pct + '% · ' + (activeJob.batchesDone || 0) + '/' + (activeJob.batchesTotal || 0) + ' mẻ · ' + (activeJob.pagesDone || 0) + '/' + (activeJob.pagesTotal || 0) + ' trang · Câu sạch: ' + (activeJob.uniqueQuestions || 0) + ' (&lt;u&gt;: ' + (activeJob.underlineCount || 0) + ' · 5 Cổng: ' + (aud.passRatePct || 0) + '% · TS10: +' + (activeJob.ts10Ready || 0) + ')</div>' +
      '<div class="s16-prog-wrap" style="height:10px;"><div class="s16-prog-fill" style="width:' + pct + '%;"></div></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">' +
        (activeJob.citationStats ? ('<span class="pill" style="background:#fef3c7;color:#92400e;">🏛️ Đề Sở GD: ' + (activeJob.citationStats.officialCited || 0) + ' · Bài tập thường: ' + (activeJob.citationStats.unofficialBlank || 0) + '</span>') : '') +
        (activeJob.qualityStats ? ('<span class="pill" style="background:#ede9fe;color:#5b21b6;">🧪 Tự chuẩn hóa AI/Từ điển: ' + ((activeJob.qualityStats.edFixed || 0) + (activeJob.qualityStats.stressFixed || 0) + (activeJob.qualityStats.vowelFixed || 0) + (activeJob.qualityStats.crosscheckFixed || 0)) + ' câu</span>') : '') +
      '</div>' + artLinks +
      ((activeJob.failedCount || 0) > 0 || activeJob.errorSummary
        ? ('<div style="margin-top:8px;padding:8px 10px;background:#fef2f2;border:1px solid #dc2626;border-radius:8px;color:#991b1b;">⚠️ Hộp Đen PC (_LOGS_HE_THONG): ' + (activeJob.failedCount || 0) + ' tệp lỗi — ' + escapeHtml(activeJob.errorSummary || 'Tải Full Log ở Bước 2 để xem chi tiết.') + '</div>') : '') +
    '</div>';
  }

  var rows = jobs.map(function (j) {
    var sel = activeJob && activeJob.jobId === j.jobId, aud = j.audit5Gates || { passRatePct: 0 };
    var stJ = String(j.status || 'DONE').toUpperCase(), pctJ = normJobPct_(stJ, j.pct);
    var jDrive = safeDriveUrl_(j.artifactsDriveUrl || j.driveUrl);
    return '<tr style="background:' + (sel ? '#eff6ff' : '#fff') + ';">' +
      '<td style="text-align:left;"><button class="btn btn-sm ' + (sel ? 'btn-yellow' : '') + '" data-act="admTs10SelectJob" data-job="' + escapeHtml(j.jobId) + '">' + escapeHtml(j.jobId) + '</button><br><small>' + escapeHtml(j.sourceName || '') + '</small></td>' +
      '<td><span class="pill" style="background:' + (stJ === 'DONE' ? '#16a34a;color:#fff;' : '#d97706;color:#fff;') + '">' + escapeHtml(stJ) + ' (' + pctJ + '%)</span></td>' +
      '<td>' + (j.batchesDone || 0) + '/' + (j.batchesTotal || 0) + ' mẻ · ' + (j.pagesDone || 0) + '/' + (j.pagesTotal || 0) + ' tr</td>' +
      '<td>' + (j.uniqueQuestions || 0) + ' câu · 5C: ' + (aud.passRatePct || 0) + '% · TS10: +' + (j.ts10Ready || 0) + '</td>' +
      '<td>' + escapeHtml(String(j.updatedAtVN || '').slice(0, 16)) + (jDrive ? ('<br><a href="' + escapeHtml(jDrive) + '" target="_blank" rel="noopener noreferrer">📂 Mở Drive</a>') : '') + '</td></tr>';
  }).join('') || '<tr><td colspan="5" style="color:#64748b;">Chưa có lịch sử mẻ OCR trên Google Drive.</td></tr>';

  var step3Card = '<div class="s16-step-card">' +
    '<div class="s16-step-head">' +
      '<div><div class="s16-step-title">BƯỚC 3 — FILE HOÀN THIỆN &amp; KHO GOOGLE DRIVE</div><div class="s16-step-sub" style="margin-top:4px;">' + syncBadge + (sync ? (' · Cập nhật: ' + escapeHtml(sync.syncedAtVN || sync.updated_at || '—')) : '') + '</div></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
        (rootUrl ? '<a class="btn btn-sm btn-blue" href="' + escapeHtml(rootUrl) + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">📂 Mở kho gốc Drive</a>' : '') +
        '<button class="btn btn-sm" data-act="admTs10SyncManifest"' + (AdmTs10IngestState.syncing ? ' disabled' : '') + '>☁️ Đồng bộ Manifest</button>' +
        '<button class="btn btn-sm" data-act="admTs10ReloadIngest">🔄 Làm mới</button>' +
      '</div></div>' + jobBody +
    '<details style="margin-top:12px;"><summary style="cursor:pointer;color:#1e3a8a;font-size:14.5px;">Xem lịch sử các mẻ OCR trên Drive (' + jobs.length + ' mẻ)</summary>' +
    '<div class="tbl-wrap" style="margin-top:8px;"><table class="s16-tbl"><thead><tr><th>JobID &amp; Nguồn</th><th>Trạng thái</th><th>Mẻ / Trang</th><th>Kết quả</th><th>Drive</th></tr></thead><tbody>' + rows + '</tbody></table></div></details>' +
  '</div>';

  var step4Card = '<div class="s16-step-card" style="background:#f0fdf4;border-color:#16a34a;">' +
    '<div class="s16-step-head" style="border-bottom:none;margin-bottom:0;padding-bottom:0;">' +
      '<div><div class="s16-step-title">BƯỚC 4 — ĐẨY KHO ĐỀ MỚI LÊN WEB STAGING</div><div class="s16-step-sub">Sau khi Bước 2 xong, bấm nút bên phải để đồng bộ toàn bộ câu hỏi TS10 mới lên Staging để kiểm tra trước khi gộp lên App thật.</div></div>' +
      '<button class="btn btn-sm btn-green" data-act="pcStDeployStaging">☁️ ĐẨY KHO TS10 LÊN STAGING (1-CLICK)</button>' +
    '</div></div>';

  var pcStudioCard = (typeof renderPcStudioCockpitHtml_ === 'function') ? renderPcStudioCockpitHtml_() : '';
  return errBanner + pcStudioCard + step3Card + step4Card;
}

async function handleAdminTs10IngestClick_(act, el) {
  if (act === 'admTs10ReloadIngest') { await loadAdminTs10Ingest_(true); AppUI.toast('🔄 Đã làm mới dữ liệu Google Drive!'); return true; }
  if (act === 'admTs10SelectJob') { AdmTs10IngestState.selectedJobId = String(el.getAttribute('data-job') || ''); renderCurrentScreen(); return true; }
  if (act === 'admTs10SyncManifest') {
    if (!AdmTs10State.manifest) { AppUI.toast('Chưa tải được data/ts10/MANIFEST_TS10.json!'); return true; }
    AdmTs10IngestState.syncing = true; renderCurrentScreen();
    try {
      var res = await ApiClient.post({ mode: 'ts10Action', cmd: 'syncTs10Manifest', source: 'WEB_ADMIN_TAB7', manifest: AdmTs10State.manifest }, 25000);
      if (res && res.status === 'ok') { await loadAdminTs10Ingest_(true); AppUI.toast('☁️ Đã đồng bộ Manifest TS10 lên Google Drive!'); }
      else { AppUI.toast('Lỗi đồng bộ Manifest: ' + ((res && res.message) || 'Không rõ')); }
    } catch (e) { AppUI.toast('Lỗi kết nối GAS: ' + e.message); }
    finally { AdmTs10IngestState.syncing = false; renderCurrentScreen(); }
    return true;
  }
  return false;
}
