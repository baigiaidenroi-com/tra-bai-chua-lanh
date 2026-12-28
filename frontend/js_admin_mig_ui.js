// =========================================================================
// FILE: js_admin_mig_ui.js | DU AN: TRA BAI CHUA LANH S16 (BLD-20261223-S16-V10.0-P4)
// MO TA: Trung tam Di Cu 1-Click 4 File Cu (Luu 4 link, Dry-Run Audit 0 ghi,
//        Auto A-Z 4 Khoi, Copy DS PIN moi) + Nhan ban 100% HS That sang Sandbox
//        & 8 Nut Hoa Than Hinh Mau Tieu Bieu (Personas) ngay tren Admin Tab 5.
// =========================================================================

var MigState = {
  loaded: false,
  seasonId: 'HK2_2026_2027',
  oldLinks: { '6': '', '7': '', '8': '', '9': '' },
  dryResults: [],
  migResults: [],
  personas: [],
  mirrorSrc: 'ALL',
  busy: false,
  statusText: ''
};

async function loadMigrationState_(force) {
  if (MigState.loading || (MigState.loaded && !force)) return;
  MigState.loading = true;
  try {
    var r1 = await ApiClient.post({ mode: 'deployAction', cmd: 'getOldLinks' }, 15000);
    if (r1 && r1.status === 'ok') {
      MigState.oldLinks = Object.assign({ '6': '', '7': '', '8': '', '9': '' }, r1.oldLinks || {});
      if (r1.seasonId) MigState.seasonId = r1.seasonId;
    }
    var r2 = await ApiClient.post({ mode: 'deployAction', cmd: 'getSandboxPersonas' }, 15000);
    if (r2 && r2.status === 'ok') MigState.personas = r2.personas || [];
    MigState.loaded = true;
    if (AppState.screen === 'admin') renderCurrentScreen();
  } catch (e) {}
  finally { MigState.loading = false; }
}

function renderRealPersonasPanelHtml() {
  var list = MigState.personas || [];
  var btns = list.length ? list.map(function (p) {
    return '<button class="btn btn-sm btn-blue" style="flex-direction:column;align-items:flex-start;text-align:left;padding:7px 9px;" data-act="admImp" data-id="' + escapeHtml(p.id) + '">' +
      '<span style="font-size:11px;">' + escapeHtml(p.role) + '</span>' +
      '<span style="font-size:10px;opacity:0.95;font-weight:700;">' + escapeHtml(p.id + ' • ' + p.name + ' (' + fmtGold(p.gold) + 'V)') + '</span></button>';
  }).join('') : '<div style="font-size:12px;color:var(--muted);font-weight:700;">Chưa nhân bản HS thật sang Sandbox. Vào <b>Tab 6 (GITHUB &amp; HK2)</b> bấm nút <b>NHÂN BẢN 100% HS THẬT → SANDBOX</b> để tự chấm sẵn 8 Hình Mẫu tiêu biểu!</div>';
  return '<div class="neo-card" style="background:#eff6ff;border-color:#2563eb;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
      '<b style="font-size:13px;color:#1e3a8a;">🎭 8 HÌNH MẪU HỌC SINH THẬT TRÊN SANDBOX (HÓA THÂN 1 CHẠM)</b>' +
      '<button class="btn btn-sm btn-blue" data-act="migMirrorSb" data-src="ALL">🔄 NHÂN BẢN LẠI 100% HS THẬT</button>' +
    '</div>' + (list.length ? ('<div class="grid-2">' + btns + '</div>') : btns) + '</div>';
}

function renderMigrationCenterHtml() {
  var ol = MigState.oldLinks || {};
  var busyBar = MigState.busy ? '<div style="background:#fef08a;border:2px dashed #b45309;border-radius:8px;padding:9px;margin:8px 0;font-weight:900;color:#78350f;text-align:center;">⏳ ' + escapeHtml(MigState.statusText || 'Đang xử lý...') + '</div>' : '';

  var dryHtml = '';
  if (MigState.dryResults && MigState.dryResults.length) {
    var dRows = MigState.dryResults.map(function (d) {
      if (d.error) return '<tr style="background:#fef2f2;"><td><b>Khối ' + d.grade + '</b></td><td colspan="6" style="color:#b91c1c;text-align:left;">LỖI: ' + escapeHtml(d.error) + '</td></tr>';
      return '<tr><td><b>Khối ' + d.grade + '</b><br><small>' + escapeHtml(d.sheetName) + '</small></td>' +
        '<td><b>' + d.activeCount + '</b> học<br><small>(' + d.pausedCount + ' nghỉ)</small></td>' +
        '<td style="color:#16a34a;"><b>' + d.posCount + ' HS</b><br><small>' + fmtGold(d.sumPosGold) + 'V</small></td>' +
        '<td style="color:#dc2626;"><b>' + d.negCount + ' HS</b><br><small>' + fmtGold(d.sumNegDebt) + 'V</small></td>' +
        '<td style="text-align:left;font-size:11px;">Trùng ID: <b>' + d.dupIds.length + '</b> | Thiếu PIN: <b>' + d.missingPins.length + '</b>' + (d.topDebt.length ? ('<br><span style="color:#b91c1c;">Âm sâu: ' + escapeHtml(d.topDebt.slice(0, 2).join(', ')) + '</span>') : '') + '</td>' +
        '<td>U1-6: <b>' + d.vocabU16 + '</b> · U7+: <b>' + d.vocabU7p + '</b>' + (d.dupsRemoved ? ('<br><small style="color:#0f766e;">Dọn ' + d.dupsRemoved + ' trùng</small>') : '') + (d.wfMismatch ? ('<br><small style="color:#d97706;">⚠️ ' + d.wfMismatch + ' WF lệch |</small>') : '') + '</td>' +
        '<td>Lọc <b>' + d.hk1DeadlinesFiltered + '</b> DL cũ</td></tr>';
    }).join('');
    dryHtml = '<div class="neo-card" style="background:#fffbeb;border-color:#d97706;">' +
      '<b style="font-size:13px;color:#92400e;">📋 BẢNG ĐỐI SOÁT TIỀN DI CƯ (DRY-RUN — CHƯA GHI GÌ)</b>' +
      '<div class="tbl-wrap" style="margin-top:8px;"><table class="s16-tbl"><thead><tr><th>Khối</th><th>Sĩ Số</th><th>Dương Vàng</th><th>Âm Vàng</th><th>Cảnh Báo &amp; Nợ Sâu</th><th>Từ Vựng</th><th>Deadline HK1</th></tr></thead><tbody>' + dRows + '</tbody></table></div></div>';
  }

  var migHtml = '';
  if (MigState.migResults && MigState.migResults.length) {
    var allPins = [];
    var mLines = MigState.migResults.map(function (m) {
      if (m.generatedPins && m.generatedPins.length) allPins = allPins.concat(['--- KHỐI ' + m.grade + ' ---'].concat(m.generatedPins));
      return '<div style="padding:5px 0;border-bottom:1px dashed #86efac;font-size:12px;"><b>Khối ' + m.grade + ':</b> ' + escapeHtml(m.message || m.error || '') + (m.newSheetUrl ? (' <a href="' + escapeHtml(m.newSheetUrl) + '" target="_blank" style="color:#1d4ed8;font-weight:900;">[Mở File HK2]</a>') : '') + '</div>';
    }).join('');
    migHtml = '<div class="neo-card" style="background:#dcfce7;border-color:#16a34a;color:#166534;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;"><b>✅ KẾT QUẢ DI CƯ 1-CLICK AUTO A–Z</b>' +
      (allPins.length ? '<button class="btn btn-sm btn-yellow" data-act="migCopyGenPins">COPY ' + allPins.length + ' PIN MỚI SINH</button>' : '') + '</div>' + mLines + '</div>';
  }

  return '<div class="neo-card" style="border-color:#0f766e;background:#f0fdfa;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
      '<b style="font-size:14px;color:#0f766e;">🚀 TRUNG TÂM DI CƯ HK2 AUTO A–Z &amp; NHÂN BẢN 100% HS THẬT → SANDBOX</b>' +
      '<div style="display:flex;gap:5px;flex-wrap:wrap;"><button class="btn btn-sm btn-disabled" disabled title="Đã khóa xóa Drive tự động theo Chính sách Audit R2">🔒 DỌN DRIVE (KHÓA)</button><button class="btn btn-sm btn-dark" data-act="migSaveLinks">💾 LƯU 4 LINK</button></div>' +
    '</div>' +
    '<div style="font-size:12px;color:#334155;font-weight:700;margin-bottom:8px;">Dán 4 link Google Sheet cũ (Khối 6–9) đúng 1 lần rồi bấm <b>BƯỚC 1 (Quét Thử 0 Ghi)</b> để soi trùng ID / thiếu PIN / HS nghỉ / Âm Vàng sâu → Duyệt xong bấm <b>BƯỚC 2 (Di Cư Auto A–Z)</b> → Bấm <b>BƯỚC 3 (Nhân Bản 100% HS Thật → Sandbox)</b>!</div>' +
    '<div class="grid-2" style="margin-bottom:8px;">' +
      '<input id="migSeason" class="inp" style="padding:8px;font-size:13px;" value="' + escapeHtml(MigState.seasonId) + '" placeholder="Mã Học Kỳ (HK2_2026_2027)">' +
      '<input id="migL6" class="inp" style="padding:8px;font-size:12px;" value="' + escapeHtml(ol['6'] || '') + '" placeholder="Link/ID GSheet cũ Khối 6">' +
      '<input id="migL7" class="inp" style="padding:8px;font-size:12px;" value="' + escapeHtml(ol['7'] || '') + '" placeholder="Link/ID GSheet cũ Khối 7">' +
      '<input id="migL8" class="inp" style="padding:8px;font-size:12px;" value="' + escapeHtml(ol['8'] || '') + '" placeholder="Link/ID GSheet cũ Khối 8">' +
      '<input id="migL9" class="inp" style="padding:8px;font-size:12px;" value="' + escapeHtml(ol['9'] || '') + '" placeholder="Link/ID GSheet cũ Khối 9">' +
      '<select id="migMirrorSrc" class="inp" style="padding:8px;font-size:12px;"><option value="ALL">Nhân bản Sandbox: GỘP CẢ 4 KHỐI 6–9</option><option value="6">Chỉ Khối 6</option><option value="7">Chỉ Khối 7</option><option value="8">Chỉ Khối 8</option><option value="9">Chỉ Khối 9</option></select>' +
    '</div>' + busyBar +
    '<div class="grid-3">' +
      '<button class="btn btn-yellow" ' + (MigState.busy ? 'disabled' : '') + ' data-act="migDryRun">BƯỚC 1: QUÉT THỬ DRY-RUN (0 GHI)</button>' +
      '<button class="btn btn-green" ' + (MigState.busy ? 'disabled' : '') + ' data-act="migAutoAZ">BƯỚC 2: DI CƯ AUTO A–Z (4 KHỐI)</button>' +
      '<button class="btn btn-blue" ' + (MigState.busy ? 'disabled' : '') + ' data-act="migMirrorSb">BƯỚC 3: NHÂN BẢN 100% → SANDBOX</button>' +
    '</div></div>' + dryHtml + migHtml;
}

function readMigInputs_() {
  MigState.seasonId = String((document.getElementById('migSeason') || {}).value || MigState.seasonId || 'HK2_2026_2027').trim();
  ['6', '7', '8', '9'].forEach(function (g) {
    var el = document.getElementById('migL' + g);
    if (el) MigState.oldLinks[g] = String(el.value || '').trim();
  });
  var sel = document.getElementById('migMirrorSrc');
  if (sel) MigState.mirrorSrc = sel.value || 'ALL';
}

async function handleMigrationClick(act, el) {
  if (act === 'migPurgeDrive') { if (!(await AppUI.confirm('DỌN SẠCH FILE TRÙNG TRÊN DRIVE', 'Xóa vào Thùng Rác tất cả các file DATA_KHOI cũ/trùng trong thư mục 02_DATA_LIVE_HK2, chỉ giữ lại đúng 4 file đang hoạt động trên Fleet_Registry?'))) return true; var rPg = await ApiClient.post({ mode: 'deployAction', cmd: 'purgeOldLiveDuplicates' }, 30000); await AppUI.alert('KẾT QUẢ DỌN DRIVE', (rPg && rPg.message) || 'Xong!'); return true; }
  if (act === 'admBeautifyG') { var bg = el.getAttribute('data-g') || AppState.grade; AppUI.toast('🎨 Đang làm đẹp & sắp xếp VocabBank Khối ' + bg + '...'); var rBt = await ApiClient.post({ mode: 'adminAction', grade: bg, cmd: 'beautifyVocabBank' }, 45000); await AppUI.alert('CHUẨN HÓA BẢNG KHỐI ' + bg, (rBt && rBt.message) || 'Hoàn tất!'); return true; }
  if (act === 'migSaveLinks') {
    readMigInputs_();
    var rSv = await ApiClient.post({ mode: 'deployAction', cmd: 'saveOldLinks', oldLinks: MigState.oldLinks, seasonId: MigState.seasonId }, 20000);
    AppUI.toast((rSv && rSv.message) || 'Đã lưu!'); return true;
  }
  if (act === 'migDryRun') {
    readMigInputs_();
    var gs = ['6', '7', '8', '9'].filter(function (g) { return MigState.oldLinks[g]; });
    if (!gs.length) { AppUI.toast('Hãy dán ít nhất 1 đường link Google Sheet cũ vào ô Khối 6–9!'); return true; }
    MigState.busy = true; MigState.dryResults = [];
    try {
      await ApiClient.post({ mode: 'deployAction', cmd: 'saveOldLinks', oldLinks: MigState.oldLinks, seasonId: MigState.seasonId }, 15000);
      for (var i = 0; i < gs.length; i++) {
        MigState.statusText = 'Đang quét đối soát 0 ghi Khối ' + gs[i] + ' (' + (i + 1) + '/' + gs.length + ')...'; renderCurrentScreen();
        var r = await ApiClient.post({ mode: 'deployAction', cmd: 'dryRunAuditGrade', targetGrade: gs[i], oldSheetUrl: MigState.oldLinks[gs[i]] }, 50000);
        MigState.dryResults.push((r && r.status === 'ok') ? r : { grade: gs[i], error: (r && r.message) || 'Lỗi đọc file cũ' });
      }
      AppUI.toast('Quét thử Dry-Run hoàn tất cho ' + gs.length + ' khối (0 byte bị thay đổi)!');
    } finally { MigState.busy = false; MigState.statusText = ''; renderCurrentScreen(); }
    return true;
  }
  if (act === 'migAutoAZ') {
    readMigInputs_();
    var gs2 = ['6', '7', '8', '9'].filter(function (g) { return MigState.oldLinks[g]; });
    if (!gs2.length) { AppUI.toast('Hãy dán ít nhất 1 link Google Sheet cũ!'); return true; }
    if (!(await AppUI.confirm('DI CƯ & CHUẨN HÓA 1-CLICK AUTO A–Z', 'Chạy di cư tự động cho ' + gs2.length + ' khối (' + gs2.join(', ') + ')?\n• Sao lưu lạnh file cũ vào 03_ARCHIVE (0 sửa 1 ô file cũ!)\n• Bỏ cột thừa Ngữ pháp, tự dọn trùng, chia Phần 1/2 & làm đẹp cả 6 Tab\n• Cấp lại mã đăng nhập riêng sau di cư · Giữ 100% số dư HK1 · Âm Vàng => 0V\n• Tự khóa trạng thái PREVIEW (Chỉ Flashcard — ẩn số Vàng) & tạo sẵn T1/T2 tàng hình\n• Tự kiểm toán Sổ Cái 100% lệch 0V!', 'CHẠY AUTO A–Z', 'HỦY'))) return true;
    MigState.busy = true; MigState.migResults = [];
    try {
      await ApiClient.post({ mode: 'deployAction', cmd: 'saveOldLinks', oldLinks: MigState.oldLinks, seasonId: MigState.seasonId }, 15000);
      for (var j = 0; j < gs2.length; j++) {
        MigState.statusText = 'Đang di cư Auto A-Z Khối ' + gs2[j] + ' (' + (j + 1) + '/' + gs2.length + ')...'; renderCurrentScreen();
        var rm = await ApiClient.post({ mode: 'deployAction', cmd: 'migrateGradeAutoAZ', targetGrade: gs2[j], oldSheetUrl: MigState.oldLinks[gs2[j]], seasonId: MigState.seasonId }, 90000);
        MigState.migResults.push((rm && rm.status === 'ok') ? rm : { grade: gs2[j], error: (rm && rm.message) || 'Lỗi di cư' });
      }
      AppUI.toast('HOÀN TẤT DI CƯ AUTO A–Z! Bấm Bước 3 để Nhân Bản sang Sandbox test ngay!');
      loadAdminTabData(true);
    } finally { MigState.busy = false; MigState.statusText = ''; renderCurrentScreen(); }
    return true;
  }
  if (act === 'migMirrorSb') {
    readMigInputs_();
    var srcG = el.getAttribute('data-src') || MigState.mirrorSrc || 'ALL';
    if (!(await AppUI.confirm('NHÂN BẢN 100% HS THẬT → SANDBOX', 'Sao chép 100% học sinh thật (' + (srcG === 'ALL' ? 'Cả 4 khối 6–9' : ('Khối ' + srcG)) + ') sang DATA_SANDBOX_S16 và tự chấm sẵn 8 Hình Mẫu tiêu biểu để Hóa Thân test?'))) return true;
    MigState.busy = true; MigState.statusText = 'Đang nhân bản 100% HS thật & chấm 8 Hình Mẫu sang Sandbox...'; renderCurrentScreen();
    try {
      var rMir = await ApiClient.post({ mode: 'deployAction', cmd: 'mirrorRealToSandbox', sourceGrade: srcG }, 60000);
      if (rMir && rMir.status === 'ok') {
        MigState.personas = rMir.personas || [];
        await AppUI.alert('NHÂN BẢN SANDBOX THÀNH CÔNG', rMir.message + '\n\nVào Tab 5 (LAB) để bấm Hóa Thân 1 chạm vào 8 Hình Mẫu HS thật ngay!');
      } else AppUI.alert('THÔNG BÁO', (rMir && rMir.message) || 'Chưa nhân bản được!');
    } finally { MigState.busy = false; MigState.statusText = ''; renderCurrentScreen(); }
    return true;
  }
  if (act === 'migCopyGenPins') {
    var lines = ['DANH SACH PIN PHU HUYNH MOI SINH (HK2)'];
    (MigState.migResults || []).forEach(function (m) {
      if (m.generatedPins && m.generatedPins.length) lines = lines.concat(['=== KHOI ' + m.grade + ' ==='].concat(m.generatedPins));
    });
    copyPlainText(lines.join('\n'), 'Đã copy danh sách PIN mới sinh gửi Zalo Phụ Huynh!'); return true;
  }
  return false;
}
