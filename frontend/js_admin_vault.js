// =========================================================================
// FILE: js_admin_vault.js | DU AN: TRA BAI CHUA LANH S16 (V16.10.2-FINAL)
// MO TA: Ket Sat Bi Mat Admin ngay trong Tab 6 (6. GITHUB & HK2):
//        - Luu tru & tra cuu nhanh GitHub Token, Gemini API Key + Key/Token phu.
//        - Dem nguoc ngay het han (EXP date) & Canh bao som tren moi Tab Admin.
//        - 1-Click Hien/An (tu an sau 45s), Copy nhanh, Copy kem oauth2: cho .BAT,
//          nut chon nhanh +90n / +180n / +1 nam & Test truc tiep GitHub/Gemini.
// =========================================================================

var VaultState = {
  loaded: false,
  data: null,
  revealed: {},
  hideTimers: {},
  busy: false
};

async function loadSecretVault_(force) {
  if (VaultState.loaded && !force) return;
  try {
    var r = await ApiClient.get('vaultAction', { cmd: 'getVault' }, 20000);
    if (r && r.status === 'ok') {
      VaultState.data = r;
      VaultState.loaded = true;
      if (AppState.screen === 'admin') renderCurrentScreen();
    }
  } catch (e) {}
}

function renderVaultTopAlertBannerHtml() {
  var alerts = (VaultState.data && VaultState.data.alerts) || (AdminState.cockpit && AdminState.cockpit.vaultAlerts) || [];
  if (!alerts.length) return '';
  var hasExp = alerts.some(function (a) { return a.status === 'EXPIRED' || a.status === 'URGENT'; });
  var bg = hasExp ? '#fef2f2;border-color:#dc2626;color:#991b1b;' : '#fffbeb;border-color:#d97706;color:#92400e;';
  var lines = alerts.map(function (a) {
    return '• <b>' + escapeHtml(a.name) + '</b>: <span style="color:#dc2626;font-weight:900;">' + escapeHtml(a.expLabel) + '</span>' + (a.expDate ? (' (Hạn: ' + escapeHtml(a.expDate) + ')') : '');
  }).join('<br>');
  return '<div class="neo-card" style="background:' + bg + 'margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">' +
    '<div style="font-size:12px;font-weight:800;">🚨 <b>NHẮC NHỞ GIA HẠN TOKEN / API KEY (TRÁNH CRASH APP):</b><br>' + lines + '</div>' +
    '<button class="btn btn-sm btn-red" data-act="vaultJumpTab6">🔐 MỞ KÉT SẮT GIA HẠN NGAY</button></div>';
}

function vaultBadgeHtml_(it) {
  var st = it.status || 'NO_EXP';
  if (st === 'EXPIRED') return '<span class="pill" style="background:#dc2626;color:#fff;">⛔ ' + escapeHtml(it.expLabel) + '</span>';
  if (st === 'URGENT') return '<span class="pill" style="background:#ea580c;color:#fff;">🔥 ' + escapeHtml(it.expLabel) + '</span>';
  if (st === 'SOON') return '<span class="pill" style="background:#facc15;color:#111;">⏳ ' + escapeHtml(it.expLabel) + '</span>';
  if (st === 'OK') return '<span class="pill" style="background:#dcfce7;color:#166534;">✅ ' + escapeHtml(it.expLabel) + '</span>';
  if (st === 'MISSING') return '<span class="pill" style="background:#e2e8f0;color:#475569;">CHƯA LƯU</span>';
  return '<span class="pill" style="background:#e0f2fe;color:#0369a1;">∞ KHÔNG HẠN</span>';
}

function renderSecretVaultHtml() {
  var d = VaultState.data;
  if (!d) return '<div class="neo-card" style="border-color:#0f172a;text-align:center;font-size:12px;font-weight:800;">🔐 Đang mở Két Sắt Token &amp; API Key (ScriptProperties)...</div>';
  var items = d.items || [];
  var rows = items.map(function (it) {
    var valDisp = !it.hasValue ? '<span style="color:#94a3b8;font-style:italic;">Chưa cấu hình — Bấm SỬA để dán vào</span>'
      : ('<code style="background:#f1f5f9;color:#334155;padding:2px 6px;border-radius:4px;font-size:11px;">' + escapeHtml(it.masked) + '</code> <span class="pill" style="background:#e2e8f0;color:#475569;font-size:9px;">🔒 CHỈ HIỆN CHE</span>');
    var rowBg = (it.status === 'EXPIRED' || it.status === 'URGENT') ? '#fef2f2' : (it.status === 'SOON' ? '#fffbeb' : '#fff');
    var extraBtns = '';
    if (it.id === 'GITHUB_TOKEN' && it.hasValue) extraBtns += ' <button class="btn btn-sm btn-green" data-act="vaultTestGh">TEST GH</button>';
    if (it.id === 'GEMINI_API_KEY' && it.hasValue) extraBtns += ' <button class="btn btn-sm btn-green" data-act="vaultTestAi">TEST AI</button>';
    if (!it.isCore) extraBtns += ' <button class="btn btn-sm btn-red" data-act="vaultDelExtra" data-id="' + escapeHtml(it.id) + '">XÓA</button>';
    var renewLnk = it.renewUrl ? (' <a href="' + escapeHtml(it.renewUrl) + '" target="_blank" style="color:#2563eb;font-size:10px;font-weight:900;text-decoration:none;">[Tạo/Gia hạn ↗]</a>') : '';
    return '<tr style="background:' + rowBg + ';">' +
      '<td style="text-align:left;"><span class="pill" style="background:' + (it.isCore ? '#0f172a;color:#facc15;' : '#e0f2fe;color:#0369a1;') + 'font-size:9px;">' + escapeHtml(it.group) + '</span> <b>' + escapeHtml(it.name) + '</b>' + renewLnk +
        '<div style="margin-top:4px;">' + valDisp + '</div>' +
        '<div style="font-size:10px;color:var(--muted);margin-top:2px;">' + escapeHtml(it.kind) + (it.repo ? (' • Repo: ' + escapeHtml(it.repo)) : '') + (it.note ? (' • ' + escapeHtml(it.note)) : '') + '</div></td>' +
      '<td>' + vaultBadgeHtml_(it) + (it.expDate ? ('<div style="font-size:10px;font-weight:800;color:#475569;margin-top:3px;">Hạn: ' + escapeHtml(it.expDate) + '</div>') : '') + '</td>' +
      '<td style="white-space:nowrap;">' +
        '<button class="btn btn-sm" data-act="vaultEdit" data-id="' + escapeHtml(it.id) + '">✏️ SỬA</button>' + extraBtns +
      '</td></tr>';
  }).join('');

  return '<div class="neo-card" style="border-color:#0f172a;background:#f8fafc;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
      '<div><b style="font-size:14px;color:#0f172a;">🔐 KÉT SẮT TOKEN &amp; API KEY + ĐẾM NGƯỢC HẠN DÙNG (EXP)</b>' +
      '<div style="font-size:11px;color:#475569;font-weight:700;">Lưu 100% trong <b>GAS ScriptProperties</b> (0 lộ ra Sheet/HTML • Dung lượng: ' + (d.metaKB || 0) + '/' + (d.metaLimitKB || 8.2) + ' KB) • Tự nhắc đếm ngược trên mọi Tab Admin khi còn &lt;= 14 ngày!</div></div>' +
      '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
        '<button class="btn btn-sm btn-green" data-act="vaultAddExtra">+ THÊM KEY / TOKEN KHÁC</button>' +
        '<button class="btn btn-sm btn-dark" data-act="cfgApi">🔗 LINK API (/EXEC)</button>' +
        '<button class="btn btn-sm" data-act="vaultReload">LÀM MỚI</button>' +
      '</div></div>' +
    '<div class="tbl-wrap"><table class="s16-tbl"><thead><tr><th style="text-align:left;">Tên Khóa / Token &amp; Giá Trị</th><th>Đếm Ngược Hạn Dùng (EXP)</th><th>Lấy Nhanh &amp; Gia Hạn</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
}

function addDaysIso_(days) {
  var d = new Date(Date.now() + days * 86400000);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function openVaultEditModal_(itemOrNull) {
  var isCore = !!(itemOrNull && itemOrNull.isCore);
  var isNew = !itemOrNull;
  var it = itemOrNull || { id: '', isCore: false, group: 'AI_KEY', name: '', expDate: '', note: '', renewUrl: '', repo: '', model: 'AUTO', hasValue: false };
  var title = isNew ? '🔐 THÊM KEY / TOKEN MỚI VÀO KÉT SẮT' : ('✏️ CẬP NHẬT & GIA HẠN: ' + it.name);

  var nameField = isCore ? '' : (
    '<div class="grid-2" style="margin-bottom:8px;">' +
      '<div><label style="font-size:11px;font-weight:900;">Tên gợi nhớ:</label><input id="s16VkName" class="inp" style="padding:7px;font-size:13px;" value="' + escapeHtml(it.name) + '" placeholder="VD: Groq API Key Gmail 2, Vercel Token..."></div>' +
      '<div><label style="font-size:11px;font-weight:900;">Nhóm:</label><select id="s16VkGroup" class="inp" style="padding:7px;font-size:13px;">' +
        ['AI_KEY', 'GITHUB', 'HOSTING', 'TELEGRAM', 'OTHER'].map(function (g) { return '<option value="' + g + '" ' + (it.group === g ? 'selected' : '') + '>' + g + '</option>'; }).join('') +
      '</select></div></div>'
  );
  var repoField = it.id === 'GITHUB_TOKEN'
    ? '<div style="margin-bottom:8px;"><label style="font-size:11px;font-weight:900;">Tên kho GitHub (owner/repo):</label><input id="s16VkRepo" class="inp" style="padding:7px;font-size:13px;" value="' + escapeHtml(it.repo || AdminState.ghRepo || 'baigiaidenroi-com/tra-bai-chua-lanh') + '"></div>' : '';
  var renewField = isCore ? ''
    : '<div style="margin-bottom:8px;"><label style="font-size:11px;font-weight:900;">Link trang tạo/gia hạn nhanh (tùy chọn):</label><input id="s16VkRenew" class="inp" style="padding:7px;font-size:12px;" value="' + escapeHtml(it.renewUrl || '') + '" placeholder="VD: https://console.groq.com/keys"></div>';

  var body = nameField + repoField +
    '<div style="margin-bottom:8px;"><label style="font-size:11px;font-weight:900;">Chuỗi Token / API Key' + (it.hasValue ? ' (để trống nếu giữ nguyên key cũ, chỉ đổi ngày EXP)' : '') + ':</label>' +
      '<input id="s16VkVal" type="text" class="inp" style="padding:7px;font-size:12px;font-family:Consolas,monospace;" placeholder="' + (it.hasValue ? 'Để trống nếu giữ khóa đang lưu...' : 'Dán chuỗi Token hoặc API Key vào đây...') + '" autocomplete="off"></div>' +
    '<div style="margin-bottom:8px;"><label style="font-size:11px;font-weight:900;">Ngày hết hạn (EXP Date — để trống nếu vô thời hạn):</label>' +
      '<div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;margin-top:4px;">' +
        '<input id="s16VkExp" type="date" class="inp" style="width:170px;padding:6px 8px;font-size:13px;" value="' + escapeHtml(it.expDate || '') + '">' +
        '<button class="btn btn-sm btn-yellow" data-act="vaultQuickExp" data-days="90">+90 NGÀY</button>' +
        '<button class="btn btn-sm btn-yellow" data-act="vaultQuickExp" data-days="180">+180 NGÀY</button>' +
        '<button class="btn btn-sm btn-green" data-act="vaultQuickExp" data-days="365">+1 NĂM</button>' +
        '<button class="btn btn-sm" data-act="vaultQuickExp" data-days="0">KHÔNG HẠN</button>' +
      '</div></div>' +
    renewField +
    '<div style="margin-bottom:8px;"><label style="font-size:11px;font-weight:900;">Ghi chú (Gmail nào, quyền gì...):</label>' +
      '<input id="s16VkNote" class="inp" style="padding:7px;font-size:12px;" value="' + escapeHtml(it.note || '') + '" placeholder="VD: Fine-grained repo tra-bai-chua-lanh, Gmail chinh..."></div>' +
    '<div><label style="font-size:11px;font-weight:900;color:#b91c1c;">🔐 Mật khẩu Két Sắt (bắt buộc khi T11 không mật khẩu):</label>' +
      '<input id="s16VkPass" type="password" class="inp" style="padding:7px;font-size:12px;" placeholder="Nhập Mật khẩu Két Sắt (>= 12 ký tự)..." autocomplete="new-password"></div>';

  AppUI.openModal(title, body, '#0f172a', '#facc15', '<button class="btn btn-green" style="width:100%;" data-act="vaultSave" data-id="' + escapeHtml(it.id) + '" data-core="' + (isCore ? '1' : '0') + '">💾 LƯU AN TOÀN VÀO KÉT SẮT</button>');
}

// Da khoa xuat khoa goc qua Web App o server (07D_Secret_Vault.gs) khi T11 khong mat khau.

async function handleVaultClick(act, el) {
  if (act === 'vaultJumpTab6') { AdminState.tab = 'deploy'; renderCurrentScreen(); loadAdminTabData(true); return true; }
  if (act === 'vaultReload') { await loadSecretVault_(true); AppUI.toast('Đã làm mới Két Sắt & đếm ngược EXP!'); return true; }
  if (act === 'vaultAddExtra') { openVaultEditModal_(null); return true; }
  if (act === 'vaultEdit') {
    var eid = el.getAttribute('data-id');
    var found = ((VaultState.data && VaultState.data.items) || []).find(function (x) { return x.id === eid; });
    if (found) openVaultEditModal_(found);
    return true;
  }
  if (act === 'vaultQuickExp') {
    var d = parseInt(el.getAttribute('data-days'), 10) || 0;
    var inpE = document.getElementById('s16VkExp');
    if (inpE) inpE.value = d > 0 ? addDaysIso_(d) : '';
    return true;
  }
  if (act === 'vaultSave') {
    var isCore = el.getAttribute('data-core') === '1', id = el.getAttribute('data-id') || '';
    var rawV = String((document.getElementById('s16VkVal') || {}).value || '').trim();
    var expV = String((document.getElementById('s16VkExp') || {}).value || '').trim();
    var noteV = String((document.getElementById('s16VkNote') || {}).value || '').trim();
    var vPw = String((document.getElementById('s16VkPass') || {}).value || '').trim();
    if (!vPw) { AppUI.toast('🔐 Vui lòng nhập Mật khẩu Két Sắt để lưu!'); return true; }
    var pay = isCore
      ? { mode: 'vaultAction', cmd: 'saveCoreSecret', keyId: id, value: rawV || '__KEEP__', expDate: expV, note: noteV, repo: (document.getElementById('s16VkRepo') || {}).value || '', vaultPassword: vPw }
      : { mode: 'vaultAction', cmd: 'saveExtraSecret', id: id, name: (document.getElementById('s16VkName') || {}).value || '', group: (document.getElementById('s16VkGroup') || {}).value || 'AI_KEY', value: rawV || (id ? '__KEEP__' : ''), expDate: expV, note: noteV, renewUrl: (document.getElementById('s16VkRenew') || {}).value || '', vaultPassword: vPw };
    var rSv = await ApiClient.post(pay, 20000);
    if (rSv && rSv.status === 'ok') {
      if (id === 'GITHUB_TOKEN' && pay.repo) { AdminState.ghRepo = pay.repo; S16Local.setItem('s16_gh_repo', pay.repo); }
      AppUI.closeModal(); AppUI.toast(rSv.message);
      await loadSecretVault_(true); loadAdminTabData(true);
    } else AppUI.toast((rSv && rSv.message) || 'Lỗi lưu vào Két Sắt!');
    return true;
  }
  if (act === 'vaultDelExtra') {
    var did = el.getAttribute('data-id');
    var htmlD = '<div style="font-size:13px;font-weight:800;margin-bottom:8px;">Xác nhận xóa vĩnh viễn khóa này khỏi Két Sắt ScriptProperties:</div>' +
      '<input id="s16VkDelPw" type="password" class="inp" placeholder="Nhập Mật khẩu Két Sắt (>= 12 ký tự)..." autocomplete="new-password">';
    AppUI.openModal('🔐 XÓA KHÓA KÉT SẮT', htmlD, '#dc2626', '#fff', '<button class="btn btn-red" style="width:100%;" data-act="vaultConfirmDel" data-id="' + escapeHtml(did) + '">XÓA VĨNH VIỄN</button>');
    return true;
  }
  if (act === 'vaultConfirmDel') {
    var did2 = el.getAttribute('data-id'), dPw = String((document.getElementById('s16VkDelPw') || {}).value || '').trim();
    if (!dPw) { AppUI.toast('🔐 Nhập Mật khẩu Két Sắt!'); return true; }
    var rD = await ApiClient.post({ mode: 'vaultAction', cmd: 'deleteExtraSecret', id: did2, vaultPassword: dPw }, 15000);
    AppUI.toast((rD && rD.message) || 'Đã xóa!');
    if (rD && rD.status === 'ok') { AppUI.closeModal(); await loadSecretVault_(true); }
    return true;
  }
  if (act === 'vaultTestGh') {
    AppUI.toast('Đang kiểm tra kết nối GitHub Token...');
    var rT = await ApiClient.post({ mode: 'vaultAction', cmd: 'testGitHubToken', repo: (document.getElementById('admGhRepo') || {}).value || '' }, 20000);
    await AppUI.alert(rT && rT.status === 'ok' ? '✅ GITHUB TOKEN HOẠT ĐỘNG TỐT!' : '⚠️ LỖI GITHUB TOKEN', (rT && rT.message) || 'Không kết nối được GitHub!');
    return true;
  }
  if (act === 'vaultTestAi') {
    AppUI.toast('Đang kiểm tra Gemini API Key...');
    var rAi = await ApiClient.post({ mode: 'penaltyAction', cmd: 'testGeminiKey' }, 45000);
    await AppUI.alert(rAi && rAi.status === 'ok' ? '✅ GEMINI API KEY HOẠT ĐỘNG TỐT!' : '⚠️ LỖI GEMINI API KEY', (rAi && rAi.message) || 'Không kết nối được Gemini!');
    return true;
  }
  return false;
}
