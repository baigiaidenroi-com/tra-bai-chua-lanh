// FILE: 00_Core_Hub.gs | S16 V11.1-FINAL (COL_MAP, Mutex, Vault, SecLabels, Auth)
var S16_META = {
  appName: 'TRẢ BÀI CHỮA LÀNH S16 (EdTech Master - Mr. Tiến)',
  buildId: 'BLD-20261230-S16-v3.03',
  clientVersion: 'v3.03',
  tz: 'Asia/Ho_Chi_Minh',
  rootFolderName: 'app TRA BAI NEW 2k7',
  vaultFolderName: '04_DRIVE_JSON_VAULT',
  archiveFolderName: '03_ARCHIVE_HK1_VA_BACKUP',
  errorDigestFolderName: '06_BAO_CAO_LOI_TU_DONG',
  cellCharLimitSafe: 45000,
  validGrades: ['SANDBOX', '6', '7', '8', '9']
};
// KHOA CUNG CHI SO COT (0-BASED) — TUYET DOI KHONG DO TEN COT
var COL_MAP = {
  FLEET: { GRADE: 0, SHEET_ID: 1, SHEET_URL: 2, SEASON_ID: 3, STATUS: 4, ARCHIVE_URL: 5, LAST_HOUSEKEEP: 6, DASH_CACHE: 7, META_JSON: 8 },
  RULES: { ID: 0, GROUP: 1, NAME: 2, TYPE: 3, VALUE: 4, UNIT: 5, DEFAULT_VAL: 6 },
  CONTENT: { ID: 0, TYPE: 1, GROUP: 2, TITLE: 3, BODY: 4, STATUS: 5 },
  RELEASE: { ID: 0, TIME: 1, BUILD: 2, CLIENT_VER: 3, TARGET: 4, SCORE: 5, NOTE: 6 },
  STUDENTS: { ID: 0, NAME: 1, PIN: 2, LOP: 3, ZALO: 4, START_UNIT: 5, STATUS: 6, GOLD: 7, LAST_ATTEND: 8, LAST_TAX: 9, LAST_REVENGE: 10, FARM_JSON: 11, INV_JSON: 12, BB_JSON: 13, MEM_JSON: 14, PENALTY_CHK: 15 },
  BANK: { UNIT: 0, TYPE: 1, PART: 2, VN: 3, EN: 4, MEANING: 5, CEFR: 6, EXAMPLES: 7 },
  CONFIG: { KEY: 0, VAL: 1, DL_TYPE: 3, DL_UNIT: 4, DL_PART: 5, DL_DISP: 6, DL_ISO: 7 },
  LOGS: { TIME: 0, TX_ID: 1, SID: 2, NAME: 3, ACT_TYPE: 4, SUBJECT: 5, UNIT_PART: 6, ATTEMPT: 7, SCORE: 8, CORRECT: 9, WRONG: 10, TOTAL: 11, DUR_SEC: 12, MAX_COMBO: 13, SEC_STATUS: 14, ERRORS: 15, AN_XA: 16 },
  LEDGER: { TX_ID: 0, TIME: 1, SID: 2, NAME: 3, CATEGORY: 4, DESC: 5, DELTA: 6, BAL_AFTER: 7 },
  EVENTS: { ID: 0, TIME: 1, TYPE: 2, SENDER: 3, TARGET: 4, ANON: 5, STATE: 6, EXPIRES: 7, PAYLOAD: 8 },
  ERROR_INBOX: { TIME: 0, GRADE: 1, SID: 2, SCREEN: 3, CATEGORY: 4, FINGERPRINT: 5, CLIENT_VER: 6, DEVICE: 7, COUNT: 8, MESSAGE: 9, BREADCRUMBS: 10 }
};
// MENU GOOGLE SHEETS TINH GON (CHI 7 MUC CHUYEN SAU, 0 TRUNG LAP WEB ADMIN)
function onOpen() {
  var ui = SpreadsheetApp.getUi();
  ui.createMenu('TRẢ BÀI S16')
    .addItem('1. Tổ Chức Cây Thư Mục [app TRA BAI NEW 2k7] & Đủ 5 Kho (1-Click)', 'organizeAllFoldersAndFleet1ClickUI')
    .addItem('2. Chạy Smoke Test Phase 1 (Kiểm định 8 hạng mục)', 'runPhase1SmokeTestUI')
    .addItem('3. Đặt Mật Khẩu Admin (SHA-256) & GitHub Token', 'openAdminSecurityPromptUI')
    .addSeparator()
    .addItem('4. AI Soạn Từ Vựng IELTS (Bước 1-2-3 & CEFR)', 's16MenuAiPlaceholder_')
    .addItem('5. Xuất Báo Cáo Zalo & Ma Trận Group', 's16MenuZaloPlaceholder_')
    .addItem('6. Cài Đặt Lịch Chạy Ngầm (Cache 10p, Log 1h & Dọn Kho 2h)', 's16MenuCronPlaceholder_')
    .addItem('7. Chuyển Giao Học Kỳ 2 (Clean Slate 4 Khối)', 's16MenuHk2Placeholder_')
    .addItem('8. Soi Bộ Nhớ GAS Properties (500 KB)', 'auditS16PropertiesUI')
    .addItem('9. Gắn Bảng Chú Thích Full (Tab + Note Cột) Cho 5 Kho', 'installAllSheetGuidesUI')
    .addItem('10. 🎨 Chuẩn Hóa & Làm Đẹp Bảng 5 Kho (1-Click)', 'beautifyAll5GradesUI')
    .addItem('11. 🧹 Dọn Sạch File Cũ Trùng Trong 02_DATA_LIVE_HK2', 'purgeOldLiveDuplicatesUI')
    .addItem('12. Cấp mã PIN phụ huynh (Thi L1)', 's16AuditIssueCodesUI')
    .addItem('13. Kiểm tra cấu hình bản Audit', 's16AuditReadinessUI')
    .addToUi();
}
function s16MenuAiPlaceholder_() {
  if (typeof openAiVocabToolsModal === 'function') { openAiVocabToolsModal(); return; }
  SpreadsheetApp.getUi().alert('Công cụ AI IELTS sẽ được nạp đầy đủ ở Phase 3 (file 08_Visual_Sim_And_AI.gs).');
}
function s16MenuZaloPlaceholder_() {
  if (typeof openZaloReportsModal === 'function') { openZaloReportsModal(); return; }
  SpreadsheetApp.getUi().alert('Báo cáo Zalo sẽ được nạp đầy đủ ở Phase 3 (file 06_Reports_Zalo_Word.gs).');
}
function s16MenuCronPlaceholder_() {
  if (typeof setupS16Triggers === 'function') { setupS16Triggers(); return; }
  SpreadsheetApp.getUi().alert('Lịch chạy ngầm 10 phút & 2h sáng sẽ được nạp ở Phase 3 (file 07_Admin_Deploy_HK2.gs).');
}
function s16MenuHk2Placeholder_() {
  if (typeof openHk2CleanSlateUI === 'function') { openHk2CleanSlateUI(); return; }
  SpreadsheetApp.getUi().alert('Công cụ Chuyển giao HK2 Clean Slate sẽ được nạp ở Phase 3 (file 07_Admin_Deploy_HK2.gs).');
}
function openAdminSecurityPromptUI() {
  var ui = SpreadsheetApp.getUi();
  var r1 = ui.prompt('THIẾT LẬP MẬT KHẨU ADMIN (SHA-256)', 'Nhập mật khẩu Quản trị mới (>= 12 ký tự, bỏ trống nếu giữ nguyên):', ui.ButtonSet.OK_CANCEL);
  if (r1.getSelectedButton() !== ui.Button.OK) return;
  var pw = String(r1.getResponseText() || '').trim();
  if (pw) {
    if (pw.length < 12) { ui.alert('Mật khẩu phải dài ít nhất 12 ký tự!'); return; }
    CoreHub.setAdminPassword(pw);
  }
  var r2 = ui.prompt('GITHUB FINE-GRAINED TOKEN (TÙY CHỌN)', 'Dán GitHub Token để bật 1-Click Auto-Deploy (bỏ trống nếu chưa cấu hình):', ui.ButtonSet.OK_CANCEL);
  if (r2.getSelectedButton() === ui.Button.OK) {
    var tk = String(r2.getResponseText() || '').trim();
    if (tk) PropertiesService.getScriptProperties().setProperty('S16_GITHUB_TOKEN', tk);
  }
  var r3 = ui.prompt('GEMINI API KEY (AI CHẤM ẢNH VIẾT PHẠT)', 'Dán Gemini API Key từ Google AI Studio (bỏ trống nếu giữ nguyên):', ui.ButtonSet.OK_CANCEL);
  if (r3.getSelectedButton() === ui.Button.OK) {
    var gk = String(r3.getResponseText() || '').trim();
    if (gk) PropertiesService.getScriptProperties().setProperty('S16_GEMINI_API_KEY', gk);
  }
  ui.alert('Đã lưu an toàn cấu hình bảo mật vào ScriptProperties!');
}
// COREHUB: DINH TUYEN 5 KHO, KHOA PER-GRADE, VAULT, PARSERS & BAO MAT
var CoreHub = (function () {
  var DRIVE_REF = 'DRIVE_VAULT_REF::';
  var PROP_MASTER_ID = 'S16_MASTER_SS_ID';
  var PROP_ADMIN_HASH = 'S16_ADMIN_SHA256';
  var _ssCache = {}, _heldLocks = {};
  function normalizeGrade(raw) {
    var g = String(raw || 'SANDBOX').trim().toUpperCase().replace(/^L|^KHOI\s*/i, '');
    return S16_META.validGrades.indexOf(g) > -1 ? g : 'SANDBOX';
  }
  function extractSheetId_(raw) {
    var s = String(raw || '').trim(); if (!s) return '';
    var m = s.match(/\/d\/([a-zA-Z0-9_-]{20,})/); if (m) return m[1];
    return (/^[a-zA-Z0-9_-]{25,}$/.test(s) && s.indexOf('http') !== 0) ? s : '';
  }
  function findFileInFolders_(folders, nameExact, namePrefix) {
    for (var i = 0; i < folders.length; i++) {
      if (!folders[i]) continue;
      if (nameExact) { var it = folders[i].getFilesByName(nameExact); if (it.hasNext()) return it.next(); }
      if (namePrefix) { var it2 = folders[i].getFiles(); while (it2.hasNext()) { var f = it2.next(); if (f.getName().indexOf(namePrefix) === 0) return f; } }
    }
    return null;
  }
  function getMasterSS() {
    if (_ssCache.MASTER) return _ssCache.MASTER;
    var active = null;
    try { active = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
    if (active) {
      PropertiesService.getScriptProperties().setProperty(PROP_MASTER_ID, active.getId());
      _ssCache.MASTER = active; return active;
    }
    var savedId = extractSheetId_(PropertiesService.getScriptProperties().getProperty(PROP_MASTER_ID));
    if (savedId) { try { _ssCache.MASTER = SpreadsheetApp.openById(savedId); return _ssCache.MASTER; } catch (e) {} }
    var rDir = getRootFolder(), mDir = getOrCreateFolder(rDir, '00_MASTER_BRAIN');
    var found = findFileInFolders_([mDir, rDir], 'TRA_BAI_S16_MASTER_BRAIN', 'TRA_BAI_S16_MASTER');
    if (found) {
      PropertiesService.getScriptProperties().setProperty(PROP_MASTER_ID, found.getId());
      _ssCache.MASTER = SpreadsheetApp.openById(found.getId()); return _ssCache.MASTER;
    }
    throw new Error('Chưa khởi tạo Master Brain! Hãy mở file TRA_BAI_S16_MASTER_BRAIN và chạy mục 1 trong menu TRẢ BÀI S16.');
  }
  function getFleetMap(forceRefresh) {
    var cache = CacheService.getScriptCache();
    if (!forceRefresh) {
      var hit = cache.get('S16_FLEET_MAP_V1');
      if (hit) { try { return JSON.parse(hit); } catch (e) {} }
    }
    var mSS = getMasterSS(), sh = mSS.getSheetByName('Fleet_Registry'), map = {};
    if (sh && sh.getLastRow() > 1) {
      var vals = sh.getDataRange().getValues(), F = COL_MAP.FLEET;
      for (var i = 1; i < vals.length; i++) {
        var g = normalizeGrade(vals[i][F.GRADE]);
        var sid = String(vals[i][F.SHEET_ID] || '').trim();
        if (!vals[i][F.GRADE]) continue;
        map[g] = {
          row: i + 1, grade: g, sheetId: sid, sheetUrl: String(vals[i][F.SHEET_URL] || ''),
          seasonId: String(vals[i][F.SEASON_ID] || 'HK2_2026'),
          status: String(vals[i][F.STATUS] || 'LIVE').trim().toUpperCase(),
          archiveUrl: String(vals[i][F.ARCHIVE_URL] || ''),
          lastHousekeep: String(vals[i][F.LAST_HOUSEKEEP] || '')
        };
      }
    }
    try { cache.put('S16_FLEET_MAP_V1', JSON.stringify(map), 600); } catch (e) {}
    return map;
  }
  function safeCachePut(key, val, ttlSec) {
    try {
      var s = typeof val === 'string' ? val : JSON.stringify(val);
      if (Utilities.newBlob(s).getBytes().length <= 95000) { CacheService.getScriptCache().put(key, s, ttlSec || 300); return true; }
      CacheService.getScriptCache().remove(key);
    } catch (e) { try { CacheService.getScriptCache().remove(key); } catch (ig) {} }
    return false;
  }
  function invalidateFleetCache() {
    try { CacheService.getScriptCache().remove('S16_FLEET_MAP_V1'); } catch (e) {}
    _ssCache = {};
  }
  function getGradeSS(rawGrade) {
    var g = normalizeGrade(rawGrade);
    S16Security.assertGrade(g);
    if (_ssCache[g]) return _ssCache[g];
    var fleet = getFleetMap(false), rec = fleet[g];
    if (!rec || !extractSheetId_(rec.sheetId)) { fleet = getFleetMap(true); rec = fleet[g]; }
    var cleanId = rec ? (extractSheetId_(rec.sheetId) || extractSheetId_(rec.sheetUrl)) : '';
    if (cleanId) {
      try {
        var ssOk = SpreadsheetApp.openById(cleanId);
        if (rec && rec.row && rec.sheetId !== cleanId) {
          var fl0 = getMasterSS().getSheetByName('Fleet_Registry');
          fl0.getRange(rec.row, COL_MAP.FLEET.SHEET_ID + 1).setValue(cleanId);
          fl0.getRange(rec.row, COL_MAP.FLEET.SHEET_URL + 1).setValue(ssOk.getUrl());
          invalidateFleetCache();
        }
        _ssCache[g] = ssOk; return ssOk;
      } catch (e) {}
    }
    // TU CHUA LANH (AUTO-HEAL) KHI O SHEET_ID BI DAN NHAM LINK VERCEL HOAC TRONG
    var rDir = getRootFolder(), dirSb = getOrCreateFolder(rDir, '01_SANDBOX_THU_NGHIEM'), dirLive = getOrCreateFolder(rDir, '02_DATA_LIVE_HK2');
    var healedFile = (g === 'SANDBOX')
      ? findFileInFolders_([dirSb, rDir], 'DATA_SANDBOX_S16', 'DATA_SANDBOX')
      : findFileInFolders_([dirLive, rDir], '', 'DATA_KHOI_' + g + '_');
    var healedSS = healedFile ? SpreadsheetApp.openById(healedFile.getId()) : null;
    if (!healedSS && g === 'SANDBOX') {
      healedSS = SpreadsheetApp.create('DATA_SANDBOX_S16');
      try { DriveApp.getFileById(healedSS.getId()).moveTo(dirSb); } catch (eM) {}
      if (typeof SchemaManager !== 'undefined') SchemaManager.ensureGradeTabs(healedSS, 'SANDBOX', 'HK2_2026_SANDBOX');
    }
    if (!healedSS) throw new Error('Kho [' + g + '] chưa có Sheet hợp lệ trong Fleet_Registry (hãy vào Tab 6 bấm Tổ chức 5 Kho).');
    var flSh = getMasterSS().getSheetByName('Fleet_Registry'), F = COL_MAP.FLEET;
    if (flSh && flSh.getLastRow() > 1) {
      var fv = flSh.getDataRange().getValues();
      for (var r = 1; r < fv.length; r++) {
        if (normalizeGrade(fv[r][F.GRADE]) === g) {
          flSh.getRange(r + 1, F.SHEET_ID + 1).setValue(healedSS.getId());
          flSh.getRange(r + 1, F.SHEET_URL + 1).setValue(healedSS.getUrl());
          break;
        }
      }
    }
    invalidateFleetCache();
    _ssCache[g] = healedSS;
    return healedSS;
  }
  // KHOA RIENG TUNG KHOI (PER-GRADE MUTEX): KHOI 6 KHONG CHAN KHOI 9
  function withGradeLock(rawGrade, fn, timeoutMs) {
    // One real script lock: cache eviction must never release a transaction.
    var g = normalizeGrade(rawGrade);
    if (_heldLocks.__script) return fn();
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(timeoutMs || 12000)) throw new Error('Kho \u0111ang b\u1eadn. Ch\u01b0a ghi d\u1eef li\u1ec7u; h\u00e3y th\u1eed l\u1ea1i.');
    _heldLocks.__script = true;
    try { return fn(); }
    finally {
      try { SpreadsheetApp.flush(); }
      finally { delete _heldLocks.__script; lock.releaseLock(); }
    }
  }
  // CHUAN HOA NGAY GIO MAY CHU (100% MUI GIO VIET NAM)
  function nowVN() { return new Date(); }
  function todayVN() { return Utilities.formatDate(new Date(), S16_META.tz, 'yyyy-MM-dd'); }
  function todayKeyCompact() { return Utilities.formatDate(new Date(), S16_META.tz, 'yyyyMMdd'); }
  function formatDateVN(raw, withTime) {
    var d = parseDateSafe(raw);
    if (!d) return '';
    return Utilities.formatDate(d, S16_META.tz, withTime === false ? 'dd/MM/yyyy' : 'dd/MM/yyyy HH:mm:ss');
  }
  function parseDateSafe(raw) {
    if (raw === null || raw === undefined || raw === '') return null;
    if (Object.prototype.toString.call(raw) === '[object Date]') return isNaN(raw.getTime()) ? null : raw;
    if (typeof raw === 'number' && raw > 30000 && raw < 70000) {
      var utcMs = Math.round((raw - 25569) * 86400000);
      return new Date(utcMs + (new Date(utcMs).getTimezoneOffset() * 60000));
    }
    var s = String(raw).trim();
    if (!s) return null;
    if (/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:?\d{2})$/i.test(s)) { var zoned = new Date(s); return isNaN(zoned.getTime()) ? null : zoned; }
    var iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s]+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
    if (iso) return new Date(parseInt(iso[1], 10), parseInt(iso[2], 10) - 1, parseInt(iso[3], 10), iso[4] ? parseInt(iso[4], 10) : 0, iso[5] ? parseInt(iso[5], 10) : 0, iso[6] ? parseInt(iso[6], 10) : 0);
    var vn = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})(?:[,\s]+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
    if (vn) {
      var y = parseInt(vn[3], 10); if (y < 100) y += 2000;
      return new Date(y, parseInt(vn[2], 10) - 1, parseInt(vn[1], 10), vn[4] ? parseInt(vn[4], 10) : 0, vn[5] ? parseInt(vn[5], 10) : 0, vn[6] ? parseInt(vn[6], 10) : 0);
    }
    var fb = new Date(s);
    return isNaN(fb.getTime()) ? null : fb;
  }
  function parseDateMs(raw) { var d = parseDateSafe(raw); return d ? d.getTime() : 0; }
  function stripAccents(str) { return String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd'); }
  function safeJsonParse(raw, fallback) {
    if (raw === null || raw === undefined || raw === '') return fallback;
    if (typeof raw === 'object') return raw;
    try { return JSON.parse(String(raw)); } catch (e) { return fallback; }
  }
  // DRIVE JSON VAULT CHONG TRAN 50.000 KY TU / 1 O GOOGLE SHEETS
  function getOrCreateFolder(parent, name) {
    var it = parent ? parent.getFoldersByName(name) : DriveApp.getFoldersByName(name);
    return it.hasNext() ? it.next() : (parent ? parent.createFolder(name) : DriveApp.createFolder(name));
  }
  function getRootFolder() {
    var customRoot = String(PropertiesService.getScriptProperties().getProperty('S16_ROOT_FOLDER_NAME') || '').trim();
    return getOrCreateFolder(null, customRoot || S16_META.rootFolderName);
  }
  function safeWriteVault(sheet, row, col, rawStr, tag) {
    var str = rawStr === undefined || rawStr === null ? '' : String(rawStr);
    if (str.length <= S16_META.cellCharLimitSafe) {
      sheet.getRange(row, col).setValue(str);
      return { offloaded: false, length: str.length };
    }
    var vDir = getOrCreateFolder(getRootFolder(), S16_META.vaultFolderName);
    var fname = (tag || 'DATA') + '_' + Utilities.formatDate(new Date(), S16_META.tz, 'yyyyMMdd_HHmmss') + '.json';
    var file = vDir.createFile(fname, str, MimeType.PLAIN_TEXT);
    sheet.getRange(row, col).setValue(DRIVE_REF + file.getId() + '::' + fname);
    return { offloaded: true, fileId: file.getId(), length: str.length };
  }
  function safeReadVault(cellVal) {
    var str = cellVal === undefined || cellVal === null ? '' : String(cellVal);
    if (str.indexOf(DRIVE_REF) !== 0) return str;
    var fid = str.split('::')[1];
    if (!fid) throw new Error('Tham chi\u1ebfu Vault kh\u00f4ng h\u1ee3p l\u1ec7.');
    return DriveApp.getFileById(fid).getBlob().getDataAsString('UTF-8');
  }
  function safeNormalizeBlackbook(rawBb) {
    var parsed = safeJsonParse(safeReadVault(rawBb), { errors: [], fixed: [] });
    var errs = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.errors) ? parsed.errors : []);
    var fixed = (!Array.isArray(parsed) && Array.isArray(parsed.fixed)) ? parsed.fixed : [];
    var fixSet = {}, uFixed = [], errSet = {}, uErrs = [];
    var canon = function (raw) { return String(raw || '').split('::')[0].replace(/[\*~]/g, '').replace(/\s+/g, ' ').trim().toLowerCase(); };
    fixed.forEach(function (w) {
      var k = canon(w);
      if (k && !fixSet[k]) { fixSet[k] = true; uFixed.push(k); }
    });
    errs.forEach(function (e) {
      if (typeof e !== 'string') return;
      var k = canon(e);
      if (k && !errSet[k] && !fixSet[k]) { errSet[k] = true; uErrs.push(e.trim()); }
    });
    return { errors: uErrs, fixed: uFixed };
  }
  function safeNormalizeMemoryBox(rawMem) {
    var p = rawMem && typeof rawMem === 'object' ? rawMem : safeJsonParse(safeReadVault(rawMem), null);
    if (!p || typeof p !== 'object' || Array.isArray(p)) return { vocab: [], prep: [], wordform: [] };
    return {
      vocab: Array.isArray(p.vocab) ? p.vocab : [],
      prep: Array.isArray(p.prep) ? p.prep : [],
      wordform: Array.isArray(p.wordform) ? p.wordform : []
    };
  }
  // BAO MAT ADMIN SHA-256 & BO QUET LO KHOA BI MAT
  function sha256Hex(rawText) {
    var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(rawText), Utilities.Charset.UTF_8);
    return digest.map(function (b) { var v = (b < 0 ? b + 256 : b).toString(16); return v.length === 1 ? '0' + v : v; }).join('');
  }
  function setAdminPassword(pw) {
    var clean = String(pw || '').trim();
    if (clean.length < 12) throw new Error('Mật khẩu Admin phải dài >= 12 ký tự.');
    var hash = sha256Hex('S16_SALT_V1::' + clean);
    PropertiesService.getScriptProperties().setProperty(PROP_ADMIN_HASH, hash);
    return hash;
  }
  function getAdminHash() { return String(PropertiesService.getScriptProperties().getProperty(PROP_ADMIN_HASH) || '').trim(); }
  function hasAdminPassword() { return !!getAdminHash(); }
  function verifyAdminPassword(inputPw) { return S16Security.adminLogin(inputPw); }
  function verifyAdminToken(token) { return { ok: S16Security.isAdmin(token), configured: hasAdminPassword() }; }
  function detectSecretLeak(src, fileName) {
    var text = String(src || ''), found = [];
    var pats = [
      { t: 'Google API Key', rx: new RegExp('AI' + 'za[0-9A-Za-z_\\-]{30,}', 'g') },
      { t: 'Google AQ Key', rx: new RegExp('AQ\\.[0-9A-Za-z_\\-\\.]{20,}', 'g') },
      { t: 'GitHub Token', rx: new RegExp('gh' + '[pousr]_[0-9A-Za-z]{20,}', 'g') },
      { t: 'Secret Key', rx: new RegExp('sk' + '-[0-9A-Za-z]{20,}', 'g') }
    ];
    pats.forEach(function (p) { if (p.rx.test(text)) found.push({ file: fileName || 'unknown', type: p.t }); });
    return found;
  }
  function scrubSecrets(text) {
    var out = String(text || '');
    out = out.replace(new RegExp('AI' + 'za[0-9A-Za-z_\\-]{20,}', 'g'), '[DA_CHE_KEY]').replace(new RegExp('AQ\\.[0-9A-Za-z_\\-\\.]{15,}', 'g'), '[DA_CHE_AQ_KEY]');
    out = out.replace(new RegExp('gh' + '[pousr]_[0-9A-Za-z]{15,}', 'g'), '[DA_CHE_TOKEN]');
    out = out.replace(new RegExp('sk' + '-[0-9A-Za-z]{15,}', 'g'), '[DA_CHE_SECRET]');
    out = out.replace(new RegExp('github' + '_pat_[0-9A-Za-z_]{20,}', 'g'), '[DA_CHE_TOKEN]');
    out = out.replace(/((?:adminToken|studentToken|parentToken|password|pin)\s*[:=]\s*)[^\s,}]+/gi, '$1[DA_CHE]');
    return out;
  }
  var SHEET_NAMES = {
    FLEET: 'Fleet_Registry', RULES: 'Global_Rules', CONTENT: 'Global_Content', RELEASE: 'Release_Log', ERROR_INBOX: 'Error_Inbox',
    STUDENTS: 'Students', BANK: 'VocabBank', CONFIG: 'Config_LichHoc', LOGS: 'Logs', LEDGER: 'Ledger', EVENTS: 'Events'
  };
  var SEC_LABELS = { OK: 'Hợp lệ', PARTIAL: 'Chưa xong (Thoát thẻ)', SURRENDER: 'Đầu hàng (0đ)', TAB_WARN: 'Cảnh cáo rời tab (-50%V)', ABORT: 'Hủy bài (Rời tab 3x)', SPAM: 'Spam tốc độ (0V)', KICKED_2DEV: 'Bị đá (2 thiết bị)' };
  function secCode(raw) {
    var s = String(raw || '').trim().toUpperCase();
    if (!s || s === 'OK' || s.indexOf('HỢP LỆ') === 0) return 'OK';
    if (s === 'PARTIAL' || s.indexOf('CHƯA XONG') === 0) return 'PARTIAL';
    if (s === 'SURRENDER' || s.indexOf('ĐẦU HÀNG') === 0) return 'SURRENDER';
    if (s === 'TAB_WARN' || s.indexOf('CẢNH CÁO') === 0) return 'TAB_WARN';
    if (s === 'ABORT' || s.indexOf('HỦY BÀI') === 0) return 'ABORT';
    if (s === 'SPAM' || s.indexOf('SPAM') === 0) return 'SPAM';
    return (s === 'KICKED_2DEV' || s.indexOf('BỊ ĐÁ') === 0) ? 'KICKED_2DEV' : s;
  }
  function secLabel(code) { return SEC_LABELS[secCode(code)] || String(code || 'Hợp lệ'); }
  function isTestBypassId(sid) { var s = String(sid || '').trim().toUpperCase(); return s === 'T11' || s === 'T1' || s === 'T2'; }
  function isStealthTestId(sid) { var s = String(sid || '').trim().toUpperCase(); return s === 'T1' || s === 'T2'; }
  function isPreviewLocked(grade, sid) {
    if (isTestBypassId(sid)) return false;
    var fl = getFleetMap(false)[normalizeGrade(grade)];
    return !!(fl && fl.status === 'PREVIEW');
  }
  function getEpochBoot() { return String(PropertiesService.getScriptProperties().getProperty('S16_EPOCH_BOOT') || 'EP_V10_1').trim(); }
  function auditProperties() {
    var all = PropertiesService.getScriptProperties().getProperties() || {}, ks = Object.keys(all), totalB = 0, items = [], warnK = [];
    ks.forEach(function (k) {
      var b = Utilities.newBlob(k + String(all[k] || '')).getBytes().length; totalB += b;
      var st = b >= 7500 ? 'CRIT' : (b >= 5500 ? 'WARN' : 'OK');
      if (st !== 'OK') warnK.push(k + ' (' + (b / 1024).toFixed(1) + ' KB)');
      items.push({ key: k, bytes: b, kb: +(b / 1024).toFixed(2), status: st, isSecret: /TOKEN|KEY|SHA256/i.test(k) });
    });
    items.sort(function (a, b) { return b.bytes - a.bytes; });
    return { status: 'ok', count: ks.length, totalKB: +(totalB / 1024).toFixed(1), limitKB: 500, usedPct: +(totalB * 100 / 512000).toFixed(1), warnKeys: warnK, items: items, message: 'ScriptProperties: ' + ks.length + ' khóa · ' + (totalB / 1024).toFixed(1) + '/500 KB' + (warnK.length ? (' | Cảnh báo: ' + warnK.join(', ')) : ' | Khỏe mạnh 100%!') };
  }
  return {
    SHEET_NAMES: SHEET_NAMES, secCode: secCode, secLabel: secLabel, isTestBypassId: isTestBypassId, isStealthTestId: isStealthTestId, isPreviewLocked: isPreviewLocked, getEpochBoot: getEpochBoot, auditProperties: auditProperties,
    normalizeGrade: normalizeGrade, getMasterSS: getMasterSS, getFleetMap: getFleetMap,
    safeCachePut: safeCachePut, invalidateFleetCache: invalidateFleetCache, getGradeSS: getGradeSS, withGradeLock: withGradeLock,
    nowVN: nowVN, todayVN: todayVN, todayKeyCompact: todayKeyCompact, formatDateVN: formatDateVN,
    parseDateSafe: parseDateSafe, parseDateMs: parseDateMs, stripAccents: stripAccents,
    safeJsonParse: safeJsonParse, getOrCreateFolder: getOrCreateFolder, getRootFolder: getRootFolder,
    safeWriteVault: safeWriteVault, safeReadVault: safeReadVault,
    safeNormalizeBlackbook: safeNormalizeBlackbook, safeNormalizeMemoryBox: safeNormalizeMemoryBox,
    sha256Hex: sha256Hex, getAdminHash: getAdminHash, setAdminPassword: setAdminPassword, hasAdminPassword: hasAdminPassword,
    verifyAdminPassword: verifyAdminPassword, verifyAdminToken: verifyAdminToken,
    detectSecretLeak: detectSecretLeak, scrubSecrets: scrubSecrets
  };
})();
function auditS16PropertiesUI() {
  var r = CoreHub.auditProperties();
  var lines = [r.message, ''].concat((r.items || []).map(function (it) { return '- ' + it.key + ': ' + it.kb + ' KB [' + it.status + ']'; }));
  SpreadsheetApp.getUi().alert(lines.join('\n'));
}
