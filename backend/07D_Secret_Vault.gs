// =========================================================================
// FILE: 07D_Secret_Vault.gs | DU AN: TRA BAI CHUA LANH S16 (V16.10.2-FINAL)
// MO TA: Ket Sat Bi Mat Admin (Luu tru Token & API Key trong ScriptProperties,
//        KHONG luu ra Google Sheets/HTML):
//        - Dong bo 2 chieu voi S16_GITHUB_TOKEN, S16_GITHUB_REPO, S16_GEMINI_API_KEY.
//        - Ho tro them/sua/xoa Key/Token phu (Groq, Backup Gemini, Vercel, v.v.).
//        - Dem nguoc han dung (EXP date) & Canh bao som tren moi Tab Admin.
//        - Test truc tiep GitHub Token & 1-Click xem/copy khi can (co oauth2:).
// =========================================================================

var SecretVaultS16 = (function () {
  var PROP_META = 'S16_VAULT_META_JSON';
  var MAX_META_BYTES = 8200;

  function props_() { return PropertiesService.getScriptProperties(); }

  function maskSecret_(raw) {
    var s = String(raw || '').trim();
    if (!s) return '';
    if (s.length <= 10) return s.substring(0, 2) + '••••' + s.slice(-2);
    return s.substring(0, 8) + '••••••••' + s.slice(-4);
  }

  function detectKeyKind_(raw) {
    var s = String(raw || '').trim();
    if (!s) return 'CHƯA CÀI';
    if (s.indexOf('github_pat_') === 0) return 'GitHub Fine-grained';
    if (s.indexOf('ghp_') === 0) return 'GitHub Classic';
    if (s.indexOf('AIza') === 0) return 'Gemini AI Studio';
    if (s.indexOf('AQ.') === 0) return 'Vertex Express (AQ)';
    if (s.indexOf('gsk_') === 0) return 'Groq API Key';
    return 'Custom Secret';
  }

  function calcExpiry_(expDateStr) {
    var exp = String(expDateStr || '').trim();
    if (!exp) return { expDate: '', daysLeft: null, status: 'NO_EXP', label: 'Không giới hạn (∞)' };
    var m = exp.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return { expDate: exp, daysLeft: null, status: 'NO_EXP', label: 'Ngày không hợp lệ' };
    var todayStr = CoreHub.todayVN();
    var tParts = todayStr.split('-');
    var tUtc = Date.UTC(parseInt(tParts[0], 10), parseInt(tParts[1], 10) - 1, parseInt(tParts[2], 10));
    var eUtc = Date.UTC(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
    var days = Math.round((eUtc - tUtc) / 86400000);
    if (days < 0) return { expDate: exp, daysLeft: days, status: 'EXPIRED', label: 'ĐÃ HẾT HẠN ' + Math.abs(days) + ' NGÀY!' };
    if (days === 0) return { expDate: exp, daysLeft: 0, status: 'EXPIRED', label: 'HẾT HẠN HÔM NAY!' };
    if (days <= 7) return { expDate: exp, daysLeft: days, status: 'URGENT', label: 'CÒN ' + days + ' NGÀY (KHẨN CẤP!)' };
    if (days <= 30) return { expDate: exp, daysLeft: days, status: 'SOON', label: 'Còn ' + days + ' ngày (Sắp hết hạn)' };
    return { expDate: exp, daysLeft: days, status: 'OK', label: 'Còn ' + days + ' ngày' };
  }

  function readMeta_() {
    var raw = props_().getProperty(PROP_META);
    var obj = CoreHub.safeJsonParse(raw, null);
    if (!obj || typeof obj !== 'object') obj = { coreMeta: {}, extras: [] };
    if (!obj.coreMeta || typeof obj.coreMeta !== 'object') obj.coreMeta = {};
    if (!Array.isArray(obj.extras)) obj.extras = [];
    return obj;
  }

  function writeMeta_(obj) {
    var json = JSON.stringify(obj);
    var bytes = Utilities.newBlob(json).getBytes().length;
    if (bytes > MAX_META_BYTES) {
      throw new Error('Két Sắt vượt ngưỡng an toàn 8.2 KB của GAS ScriptProperties (' + (bytes / 1024).toFixed(1) + ' KB). Hãy xóa bớt key cũ không dùng!');
    }
    props_().setProperty(PROP_META, json);
    return +(bytes / 1024).toFixed(2);
  }

  function buildVaultItems_() {
    var p = props_(), meta = readMeta_();
    var ghTok = String(p.getProperty('S16_GITHUB_TOKEN') || '').trim();
    var ghRepo = String(p.getProperty('S16_GITHUB_REPO') || '').trim();
    var gmKey = String(p.getProperty('S16_GEMINI_API_KEY') || '').trim();
    var gmModel = String(p.getProperty('S16_GEMINI_MODEL') || 'AUTO').trim();
    var ghM = meta.coreMeta.GITHUB_TOKEN || {};
    var gmM = meta.coreMeta.GEMINI_API_KEY || {};

    var ghExp = ghTok ? calcExpiry_(ghM.expDate) : { expDate: ghM.expDate || '', daysLeft: null, status: 'MISSING', label: 'Chưa gắn Token' };
    var gmExp = gmKey ? calcExpiry_(gmM.expDate) : { expDate: gmM.expDate || '', daysLeft: null, status: 'MISSING', label: 'Chưa gắn API Key' };

    var items = [
      {
        id: 'GITHUB_TOKEN', isCore: true, group: 'GITHUB', name: 'GitHub Token (1-Click Live & .BAT)',
        hasValue: !!ghTok, masked: maskSecret_(ghTok), kind: detectKeyKind_(ghTok),
        isFineGrained: ghTok.indexOf('github_pat_') === 0,
        repo: ghRepo, note: ghM.note || 'Dùng cho 1-Click Promote Live & file .BAT',
        updatedAt: ghM.updatedAt || '', renewUrl: 'https://github.com/settings/personal-access-tokens',
        expDate: ghExp.expDate, daysLeft: ghExp.daysLeft, status: ghExp.status, expLabel: ghExp.label
      },
      {
        id: 'GEMINI_API_KEY', isCore: true, group: 'AI_KEY', name: 'Gemini API Key (AI Chấm Viết Phạt)',
        hasValue: !!gmKey, masked: maskSecret_(gmKey), kind: detectKeyKind_(gmKey),
        model: gmModel, note: gmM.note || 'Chấm ảnh viết phạt & Soạn IELTS',
        updatedAt: gmM.updatedAt || '', renewUrl: 'https://aistudio.google.com/apikey',
        expDate: gmExp.expDate, daysLeft: gmExp.daysLeft, status: gmExp.status, expLabel: gmExp.label
      }
    ];

    meta.extras.forEach(function (ex) {
      var val = String(ex.value || '').trim();
      var exExp = val ? calcExpiry_(ex.expDate) : { expDate: ex.expDate || '', daysLeft: null, status: 'MISSING', label: 'Trống' };
      items.push({
        id: String(ex.id || ''), isCore: false, group: String(ex.group || 'OTHER').toUpperCase(),
        name: String(ex.name || 'Khóa phụ'), hasValue: !!val, masked: maskSecret_(val),
        kind: detectKeyKind_(val), isFineGrained: val.indexOf('github_pat_') === 0,
        note: String(ex.note || ''), updatedAt: String(ex.updatedAt || ''),
        renewUrl: String(ex.renewUrl || ''),
        expDate: exExp.expDate, daysLeft: exExp.daysLeft, status: exExp.status, expLabel: exExp.label
      });
    });
    return { items: items, metaBytes: Utilities.newBlob(JSON.stringify(meta)).getBytes().length };
  }

  function getExpiryAlerts() {
    var built = buildVaultItems_();
    return built.items.filter(function (it) {
      return it.hasValue && (it.status === 'EXPIRED' || it.status === 'URGENT' || (it.status === 'SOON' && it.daysLeft !== null && it.daysLeft <= 14));
    }).map(function (it) {
      return { id: it.id, name: it.name, expDate: it.expDate, daysLeft: it.daysLeft, status: it.status, expLabel: it.expLabel };
    });
  }

  function getVault() {
    var built = buildVaultItems_();
    var alerts = built.items.filter(function (it) {
      return it.hasValue && (it.status === 'EXPIRED' || it.status === 'URGENT' || (it.status === 'SOON' && it.daysLeft !== null && it.daysLeft <= 14));
    });
    return {
      status: 'ok',
      items: built.items,
      alerts: alerts,
      metaKB: +(built.metaBytes / 1024).toFixed(2),
      metaLimitKB: 8.2,
      todayVN: CoreHub.todayVN()
    };
  }

  function revealSecret() {
    return { status: 'error', locked: true, message: '🔒 Đã khóa xuất khóa gốc qua Web App khi T11 không mật khẩu. Xem trực tiếp trong GAS Script Properties.' };
  }
  function requireVaultAuth_(params) {
    if (!CoreHub.hasAdminPassword()) return { status: 'error', message: '🔒 Chưa đặt Mật khẩu Két Sắt trong GAS (openAdminSecurityPromptUI). Không cho phép ghi/xóa khóa từ Web App!' };
    if (!S16Security.verifyVaultPassword(params && params.vaultPassword)) return { status: 'error', message: '🔒 Sai Mật khẩu Két Sắt (tối thiểu 12 ký tự)!' };
    return null;
  }

  function saveCoreSecret(params) {
    var deny = requireVaultAuth_(params); if (deny) return deny;
    return CoreHub.withGradeLock('SANDBOX', function () {
      var id = String(params.keyId || '').trim(), rawVal = String(params.value || '').trim();
      var expDate = String(params.expDate || '').trim(), note = String(params.note || '').trim().substring(0, 160);
      var p = props_(), meta = readMeta_(), nowStr = CoreHub.formatDateVN(CoreHub.nowVN(), true);
      if (id === 'GITHUB_TOKEN') {
        var repo = String(params.repo || '').trim();
        if (repo && !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) return { status: 'error', message: 'Tên kho GitHub phải theo dạng owner/repo!' };
        if (rawVal && rawVal !== '__KEEP__') p.setProperty('S16_GITHUB_TOKEN', rawVal.replace(/^oauth2:/i, ''));
        if (repo) p.setProperty('S16_GITHUB_REPO', repo);
        meta.coreMeta.GITHUB_TOKEN = { expDate: expDate, note: note, updatedAt: nowStr };
        writeMeta_(meta);
        return { status: 'ok', message: 'Đã lưu GitHub Token & lịch đếm ngược EXP an toàn vào ScriptProperties!' };
      }
      if (id === 'GEMINI_API_KEY') {
        if (rawVal && rawVal !== '__KEEP__') {
          p.setProperty('S16_GEMINI_API_KEY', rawVal);
          try { p.deleteProperty('S16_GEMINI_BEST_ROUTE'); } catch (e) {}
        }
        var mdl = String(params.model || '').trim();
        if (mdl) p.setProperty('S16_GEMINI_MODEL', mdl);
        meta.coreMeta.GEMINI_API_KEY = { expDate: expDate, note: note, updatedAt: nowStr };
        writeMeta_(meta);
        return { status: 'ok', message: 'Đã lưu Gemini API Key & lịch nhắc EXP an toàn vào ScriptProperties!' };
      }
      return { status: 'error', message: 'Không nhận diện được khóa lõi: ' + id };
    }, 10000);
  }

  function saveExtraSecret(params) {
    var deny = requireVaultAuth_(params); if (deny) return deny;
    return CoreHub.withGradeLock('SANDBOX', function () {
      var id = String(params.id || '').trim();
      var name = String(params.name || '').trim().substring(0, 70);
      var group = String(params.group || 'AI_KEY').trim().toUpperCase();
      var val = String(params.value || '').trim();
      var expDate = String(params.expDate || '').trim();
      var note = String(params.note || '').trim().substring(0, 160);
      var renewUrl = String(params.renewUrl || '').trim().substring(0, 180);
      if (!name) return { status: 'error', message: 'Hãy nhập tên gợi nhớ cho Key/Token!' };
      var meta = readMeta_(), nowStr = CoreHub.formatDateVN(CoreHub.nowVN(), true);
      if (id) {
        var idx = meta.extras.findIndex(function (x) { return String(x.id) === id; });
        if (idx === -1) return { status: 'error', message: 'Không tìm thấy mục cần sửa!' };
        meta.extras[idx].name = name; meta.extras[idx].group = group;
        if (val && val !== '__KEEP__') meta.extras[idx].value = val;
        meta.extras[idx].expDate = expDate; meta.extras[idx].note = note; meta.extras[idx].renewUrl = renewUrl; meta.extras[idx].updatedAt = nowStr;
      } else {
        if (!val) return { status: 'error', message: 'Hãy dán chuỗi Key hoặc Token!' };
        meta.extras.push({ id: 'VK_' + Date.now().toString(36).toUpperCase(), name: name, group: group, value: val, expDate: expDate, note: note, renewUrl: renewUrl, updatedAt: nowStr });
      }
      var kb = writeMeta_(meta);
      return { status: 'ok', metaKB: kb, message: 'Đã lưu [' + name + '] vào Két Sắt Bí Mật (' + kb + '/8.2 KB)!' };
    }, 10000);
  }

  function deleteExtraSecret(params) {
    var deny = requireVaultAuth_(params); if (deny) return deny;
    return CoreHub.withGradeLock('SANDBOX', function () {
      var id = params && params.id, meta = readMeta_(), before = meta.extras.length;
      meta.extras = meta.extras.filter(function (x) { return String(x.id) !== String(id || ''); });
      if (meta.extras.length === before) return { status: 'error', message: 'Không tìm thấy mục cần xóa!' };
      writeMeta_(meta);
      return { status: 'ok', message: 'Đã xóa khóa khỏi Két Sắt!' };
    }, 10000);
  }

  function testGitHubToken(repoIn) {
    var p = props_(), tk = String(p.getProperty('S16_GITHUB_TOKEN') || '').trim();
    var repo = String(repoIn || p.getProperty('S16_GITHUB_REPO') || '').trim();
    if (!tk) return { status: 'error', message: 'Chưa lưu GitHub Token trong Két Sắt!' };
    if (!repo || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) return { status: 'error', message: 'Tên kho GitHub không hợp lệ (dạng owner/repo)!' };
    var resp = UrlFetchApp.fetch('https://api.github.com/repos/' + repo, {
      method: 'get', muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + tk, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }
    });
    var code = resp.getResponseCode(), data = CoreHub.safeJsonParse(resp.getContentText(), {});
    if (code === 200) {
      var canPush = !!(data.permissions && data.permissions.push);
      return {
        status: 'ok', code: 200, canPush: canPush,
        message: 'KẾT NỐI GITHUB THÀNH CÔNG 100%! Kho: ' + (data.full_name || repo) + ' | Quyền ghi tệp: ' + (canPush ? 'ĐẦY ĐỦ (Read & Write)' : 'CHỈ ĐỌC (Thiếu Contents: Write!)')
      };
    }
    return { status: 'error', code: code, message: 'GitHub trả về mã lỗi ' + code + ': ' + (data.message || 'Token hết hạn hoặc sai tên kho!') };
  }

  function handleAction(params) {
    var cmd = String(params.cmd || params.action || '').trim();
    if (cmd === 'getVault') return getVault();
    if (cmd === 'revealSecret') return revealSecret(params.keyId);
    if (cmd === 'saveCoreSecret') return saveCoreSecret(params);
    if (cmd === 'saveExtraSecret') return saveExtraSecret(params);
    if (cmd === 'deleteExtraSecret') return deleteExtraSecret(params);
    if (cmd === 'testGitHubToken') return testGitHubToken(params.repo);
    return { status: 'error', message: 'Lệnh vaultAction không hợp lệ: ' + cmd };
  }

  function getAiKeyPool() {
    var p = props_(), pool = [], seen = {}, addK = function (v) {
      var s = String(v || '').trim();
      if (s && /^(AIza|AQ\.)/i.test(s) && !seen[s]) { seen[s] = true; pool.push(s); }
    };
    addK(p.getProperty('S16_GEMINI_API_KEY'));
    readMeta_().extras.forEach(function (ex) {
      if (String(ex.group || '').toUpperCase() === 'AI_KEY' && calcExpiry_(ex.expDate).status !== 'EXPIRED') addK(ex.value);
    });
    return pool;
  }

  return { getVault: getVault, getExpiryAlerts: getExpiryAlerts, getAiKeyPool: getAiKeyPool, handleAction: handleAction };
})();
