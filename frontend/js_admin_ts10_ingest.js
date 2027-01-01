// =========================================================================
// FILE: js_admin_ts10_ingest.js | S16 v3.53 — ADMIN TAB 7.4: XUONG OCR & DRIVE
// MO TA: Giam sat tien do nap de Zero-DOM-Text (Stepper 4 Tram + Progress 2 Tang
//        + Nut [Mo Drive] da khoa URL + Doi chieu Manifest Drive/Local vs Vercel).
// =========================================================================

var AdmTs10IngestState = {
  data: null,
  loadedGrade: '',
  selectedJobId: '',
  syncing: false,
  lastError: ''
};

function safeDriveUrl_(rawUrl) {
  var u = String(rawUrl || '').trim();
  return /^https:\/\/drive\.google\.com\/[A-Za-z0-9_./?=&%-]+$/i.test(u) ? u : '';
}

async function loadAdminTs10Ingest_(force) {
  if (typeof pingPcStudio_ === 'function') pingPcStudio_(false);
  var curG = String(AppState.grade || 'SANDBOX');
  if (!force && AdmTs10IngestState.data && AdmTs10IngestState.loadedGrade === curG) { if (AppState.screen === 'admin' && AdminState.tab === 'ts10') renderCurrentScreen(); return AdmTs10IngestState.data; }
  try {
    var res = await ApiClient.get('ts10Action', { cmd: 'getIngestStatus' }, 20000);
    if (res && res.status === 'ok') {
      AdmTs10IngestState.data = res;
      AdmTs10IngestState.loadedGrade = curG;
      AdmTs10IngestState.lastError = '';
    } else {
      AdmTs10IngestState.lastError = String((res && res.message) || 'Chưa nhận được phản hồi hợp lệ từ GAS.');
    }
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
    { id: 1, label: '1. Gác Cổng & OpenCV' },
    { id: 2, label: '2. OCR Lai (Flash/CPU)' },
    { id: 3, label: '3. Ép Khuôn & 5 Cổng' },
    { id: 4, label: '4. Cầu Nối TS10 & Word' }
  ];
  var curP = parseInt(phase, 10) || 1;
  var isDone = status === 'DONE';
  return '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:6px;margin:8px 0;">' +
    steps.map(function (st) {
      var reached = isDone || st.id < curP;
      var active = !isDone && st.id === curP;
      var bg = reached ? '#dcfce7' : (active ? '#fef9c3' : '#f1f5f9');
      var bd = reached ? '#16a34a' : (active ? '#d97706' : '#cbd5e1');
      var ic = reached ? '✅ ' : (active ? '⏳ ' : '○ ');
      return '<div style="border:2px solid ' + bd + ';background:' + bg + ';padding:6px 8px;border-radius:8px;font-size:11.5px;font-weight:900;color:#0f172a;">' + ic + st.label + '</div>';
    }).join('') + '</div>';
}

function renderAdmTs10IngestHtml_() {
  var st = AdmTs10IngestState.data;
  var mf = AdmTs10State.manifest || { total_questions: 0, updated_at: 'Chưa đồng bộ' };
  var sync = (st && st.manifestSync) || null;
  var jobs = (st && Array.isArray(st.jobs)) ? st.jobs : [];
  var rootUrl = safeDriveUrl_(st && st.rootDriveUrl);

  var localTot = parseInt(mf.total_questions, 10) || 0;
  var driveTot = sync ? (parseInt(sync.total_questions, 10) || 0) : -1;
  var inSync = sync && driveTot === localTot && String(sync.updated_at || '') === String(mf.updated_at || '');
  var syncBadge = !sync
    ? '<span class="pill" style="background:#e2e8f0;color:#334155;">CHƯA CÓ BẢN ĐỒNG BỘ DRIVE</span>'
    : (inSync
      ? '<span class="pill" style="background:#16a34a;color:#fff;">✅ ĐÃ KHỚP DRIVE ↔ VERCEL (' + localTot + ' câu)</span>'
      : '<span class="pill" style="background:#d97706;color:#fff;">⚠️ LỆCH KHO: DRIVE ' + driveTot + ' câu · VERCEL ' + localTot + ' câu</span>');

  var errBanner = AdmTs10IngestState.lastError
    ? '<div class="neo-card" style="background:#fef2f2;border-color:#dc2626;color:#991b1b;font-size:12px;font-weight:800;">⚠️ Cảnh báo GAS Drive Sync: ' + escapeHtml(AdmTs10IngestState.lastError) + '</div>'
    : '';

  var topCard = '<div class="neo-card" style="background:#f8fafc;border-color:#0f172a;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '<div><b style="font-size:14px;color:#0f172a;">🏭 XƯỞNG NẠP ĐỀ OCR &amp; ĐỒNG BỘ GOOGLE DRIVE (ZERO-DOM-TEXT)</b>' +
      '<div style="font-size:11.5px;font-weight:700;color:#475569;margin-top:3px;">' + syncBadge +
      (sync ? (' · Drive cập nhật: ' + escapeHtml(sync.syncedAtVN || sync.updated_at || '—')) : '') + '</div></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
        (rootUrl ? '<a class="btn btn-sm btn-blue" href="' + escapeHtml(rootUrl) + '" target="_blank" rel="noopener noreferrer">📂 MỞ DRIVE</a>' : '') +
        '<button class="btn btn-sm btn-green" data-act="admTs10SyncManifest"' + (AdmTs10IngestState.syncing ? ' disabled' : '') + '>☁️ ĐỒNG BỘ MANIFEST</button>' +
        '<button class="btn btn-sm btn-yellow" data-act="admTs10ReloadIngest">🔄 LÀM MỚI</button>' +
      '</div></div></div>';

  var activeJob = null;
  if (jobs.length) {
    activeJob = jobs.find(function (j) { return j.jobId === AdmTs10IngestState.selectedJobId; }) || jobs[0];
  }

  var monitorCard = '';
  if (activeJob) {
    var pct = Math.max(0, Math.min(100, parseInt(activeJob.pct, 10) || 0));
    var bPct = activeJob.batchesTotal > 0 ? Math.min(100, Math.round((activeJob.batchesDone * 100) / activeJob.batchesTotal)) : pct;
    var aud = activeJob.audit5Gates || { passed: 0, failed: 0, passRatePct: 0 };
    var actDriveUrl = safeDriveUrl_(activeJob.driveUrl);
    monitorCard = '<div class="neo-card" style="background:#eff6ff;border-color:#2563eb;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
        '<div><b style="font-size:13.5px;color:#1e3a8a;">📦 JOB HIỆN TẠI: ' + escapeHtml(activeJob.jobId) + '</b> ' +
        '<span class="pill" style="background:#111;color:#facc15;">' + escapeHtml(activeJob.status || 'DONE') + '</span> ' +
        '<span class="pill" style="background:#dbeafe;color:#1e40af;">' + escapeHtml(activeJob.mode || 'HYBRID') + '</span></div>' +
        (actDriveUrl ? '<a class="btn btn-sm btn-blue" href="' + escapeHtml(actDriveUrl) + '" target="_blank" rel="noopener noreferrer">📂 MỞ MẺ TRÊN DRIVE</a>' : '') +
      '</div>' +
      renderAdmTs10StepperHtml_(activeJob.phase, activeJob.status) +
      '<div style="font-size:12px;font-weight:800;color:#0f172a;margin-top:4px;">Tầng 1 — Tổng tiến độ: <b>' + pct + '%</b> · Trạm ' + (activeJob.phase || 4) + '/4 · ' + escapeHtml(activeJob.step || '—') + ' · ETA: <b>' + fmtIngestEta_(activeJob.etaSec) + '</b></div>' +
      '<div style="height:12px;background:#e2e8f0;border:2px solid #0f172a;border-radius:6px;overflow:hidden;margin:4px 0 8px 0;"><div style="height:100%;width:' + pct + '%;background:#16a34a;"></div></div>' +
      '<div style="font-size:11.5px;font-weight:800;color:#334155;">Tầng 2 — Mẻ/Trang: <b>' + (activeJob.batchesDone || 0) + '/' + (activeJob.batchesTotal || 0) + ' mẻ</b> · <b>' + (activeJob.pagesDone || 0) + '/' + (activeJob.pagesTotal || 0) + ' trang</b> · Câu sạch: <b>' + (activeJob.uniqueQuestions || 0) + '</b> (&lt;u&gt;: ' + (activeJob.underlineCount || 0) + ')</div>' +
      '<div style="height:8px;background:#e2e8f0;border:1.5px solid #0f172a;border-radius:5px;overflow:hidden;margin:4px 0 8px 0;"><div style="height:100%;width:' + bPct + '%;background:#2563eb;"></div></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;font-size:11.5px;font-weight:800;">' +
        '<span class="pill" style="background:#dcfce7;color:#14532d;">✅ Kiểm toán 5 Cổng: ' + (aud.passed || 0) + '/' + ((aud.passed || 0) + (aud.failed || 0)) + ' (' + (aud.passRatePct || 0) + '%)</span>' +
        '<span class="pill" style="background:#dbeafe;color:#1e3a8a;">🎯 Sẵn sàng nạp TS10: ' + (activeJob.ts10Ready || 0) + '</span>' +
        '<span class="pill" style="background:#fef3c7;color:#92400e;">📝 Đường Ray 2 cần bổ sung: ' + (activeJob.ts10Review || 0) + '</span>' +
        (activeJob.citationStats ? ('<span class="pill" style="background:#fef3c7;color:#92400e;border:1px solid #d97706;">🏛️ Đề Sở GD: ' + (activeJob.citationStats.officialCited || 0) + ' · Bài tập thường: ' + (activeJob.citationStats.unofficialBlank || 0) + '</span>') : '') +
        (activeJob.citationStats && (activeJob.citationStats.listeningFlagged || 0) > 0 ? ('<span class="pill" style="background:#f1f5f9;color:#475569;">🔇 Đã lọc Nghe: ' + activeJob.citationStats.listeningFlagged + '</span>') : '') +
        (activeJob.qualityStats ? ('<span class="pill" style="background:#ede9fe;color:#5b21b6;">🧪 Tự chuẩn hóa AI/Từ điển: ' + ((activeJob.qualityStats.edFixed || 0) + (activeJob.qualityStats.stressFixed || 0) + (activeJob.qualityStats.vowelFixed || 0) + (activeJob.qualityStats.crosscheckFixed || 0)) + ' câu</span>') : '') +
        (activeJob.splitDocx && ((activeJob.splitDocx.byTopic || 0) + (activeJob.splitDocx.bySource || 0) > 0) ? ('<span class="pill" style="background:#e0f2fe;color:#0369a1;">📂 Tách Word: ' + (activeJob.splitDocx.byTopic || 0) + ' CĐ · ' + (activeJob.splitDocx.bySource || 0) + ' nguồn</span>') : '') +
      '</div>' +
      ((activeJob.failedCount || 0) > 0 || activeJob.errorSummary
        ? ('<div style="margin-top:8px;padding:7px 9px;background:#fef2f2;border:1.5px solid #dc2626;border-radius:8px;font-size:11.5px;font-weight:800;color:#991b1b;">⚠️ Hộp Đen PC (_LOGS_HE_THONG): ' + (activeJob.failedCount || 0) + ' tệp lỗi — ' + escapeHtml(activeJob.errorSummary || 'Xem chi tiết trong _LOGS_HE_THONG/LATEST_OCR_ERROR.txt trên máy tính.') + '</div>') : '') +
      '</div>';
  } else {
    monitorCard = '<div class="neo-card" style="background:#fefce8;border-color:#d97706;">' +
      '<b>Chưa có lịch sử mẻ chạy từ máy tính gửi lên Drive.</b>' +
      '<div style="font-size:12px;margin-top:4px;">Trên máy Windows, thầy chạy <b>6_NAP_DE_OCR_TS10.bat</b> chọn mục <b>[6]</b> (hoặc thêm cờ <code>--sync-gas</code>) để đẩy báo cáo mẻ OCR &amp; Manifest TS10 lên Google Drive <code>S16_INGEST_JOBS/</code>.</div></div>';
  }

  var rows = jobs.map(function (j) {
    var sel = activeJob && activeJob.jobId === j.jobId;
    var aud = j.audit5Gates || { passRatePct: 0 };
    var jDrive = safeDriveUrl_(j.driveUrl);
    return '<tr style="background:' + (sel ? '#eff6ff' : '#fff') + ';">' +
      '<td style="text-align:left;"><button class="btn btn-sm ' + (sel ? 'btn-yellow' : '') + '" data-act="admTs10SelectJob" data-job="' + escapeHtml(j.jobId) + '">' + escapeHtml(j.jobId) + '</button><br><small>' + escapeHtml(j.sourceName || '') + '</small></td>' +
      '<td><span class="pill" style="background:' + (j.status === 'DONE' ? '#16a34a;color:#fff;' : '#d97706;color:#fff;') + '">' + escapeHtml(j.status || 'DONE') + ' (' + (j.pct || 0) + '%)</span></td>' +
      '<td>' + (j.batchesDone || 0) + '/' + (j.batchesTotal || 0) + ' mẻ · ' + (j.pagesDone || 0) + '/' + (j.pagesTotal || 0) + ' tr</td>' +
      '<td><b>' + (j.uniqueQuestions || 0) + '</b> câu · 5C: ' + (aud.passRatePct || 0) + '% · TS10: +' + (j.ts10Ready || 0) + '</td>' +
      '<td>' + escapeHtml(String(j.updatedAtVN || '').slice(0, 16)) + (jDrive ? ('<br><a href="' + escapeHtml(jDrive) + '" target="_blank" rel="noopener noreferrer" style="font-size:11px;font-weight:900;">📂 Drive</a>') : '') + '</td></tr>';
  }).join('') || '<tr><td colspan="5" style="color:var(--muted);">Chưa có job nào trong S16_INGEST_JOBS/INDEX.json.</td></tr>';

  var histCard = '<div class="neo-card"><div style="font-weight:900;font-size:13px;margin-bottom:6px;">🗂️ LỊCH SỬ MẺ OCR TRÊN GOOGLE DRIVE (' + jobs.length + ' JOB)</div>' +
    '<div class="tbl-wrap"><table class="s16-tbl"><thead><tr><th>JobID &amp; Nguồn</th><th>Trạng Thái</th><th>Mẻ / Trang</th><th>Kết Quả &amp; 5 Cổng</th><th>Cập Nhật</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';

  var pcStudioCard = (typeof renderPcStudioCockpitHtml_ === 'function') ? renderPcStudioCockpitHtml_() : '';
  return errBanner + pcStudioCard + topCard + monitorCard + histCard;
}

async function handleAdminTs10IngestClick_(act, el) {
  if (act === 'admTs10ReloadIngest') {
    await loadAdminTs10Ingest_(true);
    AppUI.toast('🔄 Đã tải lại trạng thái Xưởng OCR từ Google Drive!');
    return true;
  }
  if (act === 'admTs10SelectJob') {
    AdmTs10IngestState.selectedJobId = String(el.getAttribute('data-job') || '');
    renderCurrentScreen();
    return true;
  }
  if (act === 'admTs10SyncManifest') {
    if (!AdmTs10State.manifest) {
      AppUI.toast('Chưa tải được data/ts10/MANIFEST_TS10.json để đồng bộ!');
      return true;
    }
    AdmTs10IngestState.syncing = true;
    renderCurrentScreen();
    try {
      var res = await ApiClient.post({
        mode: 'ts10Action',
        cmd: 'syncTs10Manifest',
        source: 'WEB_ADMIN_TAB7',
        manifest: AdmTs10State.manifest
      }, 25000);
      if (res && res.status === 'ok') {
        await loadAdminTs10Ingest_(true);
        AppUI.toast('☁️ Đã đồng bộ Manifest TS10 (' + (AdmTs10State.manifest.total_questions || 0) + ' câu) lên Google Drive!');
      } else {
        AppUI.toast('Lỗi đồng bộ Manifest: ' + ((res && res.message) || 'Không rõ'));
      }
    } catch (e) {
      AppUI.toast('Lỗi kết nối GAS khi đồng bộ Manifest: ' + e.message);
    } finally {
      AdmTs10IngestState.syncing = false;
      renderCurrentScreen();
    }
    return true;
  }
  return false;
}
