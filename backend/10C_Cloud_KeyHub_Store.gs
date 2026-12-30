// =========================================================================
// FILE: 10C_Cloud_KeyHub_Store.gs | S16 v3.28 — CLOUD AI KEY HUB VAULT (24/7)
// MO TA: 1. Luu vinh vien dan Key (AQ. Vertex + AIza Studio + GROQ gsk_)
//           kem Gmail vao 04_DRIVE_JSON_VAULT/S16_CLOUD_KEY_HUB_VAULT.json.
//        2. TUYET DOI KHONG luu ra Google Sheets, KHONG bao gio tra key goc
//           ve trinh duyet (chi tra key che dạng AQ.Ab8...NFAg / gsk_...EdEG).
//        3. Quan ly Bang Phan Cong Viec Thong Minh (Groq ganh Text/JSON/Va 5C,
//           Gemini AQ./AIza ganh Vision anh viet phat & anh scan mo).
// =========================================================================

var CloudKeyHubStoreS16 = (function () {
  var VAULT_FILENAME = 'S16_CLOUD_KEY_HUB_VAULT.json';
  var MAX_KEYS = 100;

  var DEFAULT_MODELS = [
    { id: 'gemini-3.5-flash-lite', label: '3.5-Lite', tier: '500/ngày' },
    { id: 'gemini-3.1-flash-lite-preview', label: '3.1-Lite', tier: '500/ngày' },
    { id: 'gemini-3-flash-preview', label: '3-Flash', tier: '20/ngày' },
    { id: 'gemini-2.5-flash-lite', label: '2.5-Lite', tier: '20/ngày' },
    { id: 'gemma-4-31b-it', label: 'gemma-4-31b', tier: '14.4K/ngày' }
  ];

  var DEFAULT_TASKS = [
    {
      id: 'PENALTY_VISION', name: '1. Chấm Ảnh Viết Phạt AI Vision (Cloud 24/7)',
      primary: 'GEMINI', primaryModels: ['gemini-3.5-flash-lite', 'gemini-3-flash-preview', 'gemini-3.1-flash-lite-preview', 'gemini-2.5-flash'],
      fallback: 'GROQ_VISION', note: 'Cần nhận diện chữ viết tay nét cao; dùng dòng Lite tiết kiệm quota.'
    },
    {
      id: 'OCR_SCAN_VISION', name: '2. OCR Ảnh Scan Mờ / 2 Cột / Gạch Chân <u> (Tầng 3)',
      primary: 'GEMINI', primaryModels: ['gemini-3-flash-preview', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite-preview', 'gemini-2.5-flash'],
      fallback: 'GROQ_VISION -> RAPIDOCR_CPU', note: 'Chỉ dành Gemini cho trang ảnh mờ/gạch chân; Word & PDF chữ tốn 0 token.'
    },
    {
      id: 'EXAM_JSON_EXTRACT', name: '3. Ép Khuôn JSON Ngân Hàng Đề (Tầng 4)',
      primary: 'GROQ', primaryModels: ['GROQ_LIVE_CHAT'],
      fallback: 'GEMINI (gemma-4-31b -> 3.1-Lite) -> REGEX', note: 'Groq gánh 100% xử lý chữ -> tiết kiệm 70-100% token Gemini.'
    },
    {
      id: 'AUDIT_SURGICAL_REPAIR', name: '4. Kiểm Toán 5 Cổng & Vá IPA / Trích Dẫn (Tầng 4C)',
      primary: 'GROQ', primaryModels: ['GROQ_LIVE_CHAT'],
      fallback: 'GEMINI (3.1-Lite -> gemma-4-31b) -> DUONG_RAY_2', note: 'Vá phẫu thuật <=2 lượt bằng Groq trước để không đốt RPD Gemini.'
    },
    {
      id: 'VOCAB_EXPLAIN_CLOUD', name: '5. Soạn Từ Vựng / Giải Thích Nhanh (Cloud 24/7)',
      primary: 'GROQ', primaryModels: ['GROQ_LIVE_CHAT'],
      fallback: 'GEMINI (gemma-4-31b -> 3.1-Lite)', note: 'Phản hồi <1 giây bằng dàn key Groq sống khỏe.'
    }
  ];

  function getVaultDir_() {
    return CoreHub.getOrCreateFolder(CoreHub.getRootFolder(), S16_META.vaultFolderName);
  }

  function detectKind_(rawKey) {
    var s = String(rawKey || '').trim();
    if (/^AQ\./i.test(s)) return 'AQ_VERTEX';
    if (/^AIza/.test(s)) return 'AIZA_STUDIO';
    if (/^gsk_/i.test(s)) return 'GROQ';
    return 'OTHER';
  }

  function maskKey_(rawKey) {
    var s = String(rawKey || '').trim();
    if (!s) return '';
    if (s.length <= 12) return s.substring(0, 3) + '...' + s.slice(-2);
    return s.substring(0, 6) + '...' + s.slice(-4);
  }

  function keyId_(rawKey) {
    return 'CK_' + CoreHub.sha256Hex(String(rawKey || '').trim()).substring(0, 12);
  }

  function defaultVault_() {
    return {
      schema: 'S16_CLOUD_KEY_HUB_V2',
      updatedAtVN: CoreHub.formatDateVN(new Date(), true),
      lastProbeAt: '',
      routingMode: 'SAVE_GEMINI_GROQ_FIRST',
      groqLiveModels: [],
      models: DEFAULT_MODELS.map(function (m) { return Object.assign({}, m); }),
      keys: []
    };
  }

  function readVaultRaw() {
    try {
      var dir = getVaultDir_(), it = dir.getFilesByName(VAULT_FILENAME);
      if (!it.hasNext()) return defaultVault_();
      var parsed = CoreHub.safeJsonParse(it.next().getBlob().getDataAsString('UTF-8'), null);
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.keys)) return defaultVault_();
      if (!Array.isArray(parsed.models) || !parsed.models.length) {
        parsed.models = DEFAULT_MODELS.map(function (m) { return Object.assign({}, m); });
      }
      if (!Array.isArray(parsed.groqLiveModels)) parsed.groqLiveModels = [];
      if (!parsed.routingMode) parsed.routingMode = 'SAVE_GEMINI_GROQ_FIRST';
      var hasDead25 = parsed.models.some(function (m) { return m && m.id === 'gemini-2.5-flash'; });
      if (hasDead25 && parsed.models.length <= 6 && !parsed.modelsSynced) {
        parsed.models = DEFAULT_MODELS.map(function (m) { return Object.assign({}, m); });
      }
      parsed.keys.forEach(function (r) { if (r && r.key) r.kind = detectKind_(r.key); });
      return parsed;
    } catch (e) {
      return defaultVault_();
    }
  }

  function writeVaultRaw(vault) {
    vault.updatedAtVN = CoreHub.formatDateVN(new Date(), true);
    var dir = getVaultDir_(), it = dir.getFilesByName(VAULT_FILENAME);
    while (it.hasNext()) {
      try { it.next().setTrashed(true); } catch (e) {}
    }
    dir.createFile(VAULT_FILENAME, JSON.stringify(vault));
    return vault;
  }

  function parseBulkText_(rawText) {
    var txt = String(rawText || '').trim();
    if (!txt) return [];
    var out = [], seen = {};
    var add = function (k, email, note) {
      var ks = String(k || '').trim();
      if (!ks || ks.length < 16 || seen[ks] || /DAN_KEY|KEY_CUA_THAY/i.test(ks)) return;
      seen[ks] = true;
      out.push({ key: ks, email: String(email || '').trim(), note: String(note || '').trim() });
    };
    if (txt.charAt(0) === '[' || txt.charAt(0) === '{') {
      var obj = CoreHub.safeJsonParse(txt, null);
      var arr = Array.isArray(obj) ? obj : (obj && (Array.isArray(obj.keys) ? obj.keys : (Array.isArray(obj.items) ? obj.items : null)));
      if (Array.isArray(arr)) {
        arr.forEach(function (it) {
          if (it && typeof it === 'object') {
            add(it.key || it.apiKey || it.api_key || it.value, it.email || it.gmail || it.account || it.label, it.note || '');
          } else if (typeof it === 'string') {
            add(it, '', '');
          }
        });
        if (out.length) return out;
      }
    }
    var emailRx = /([A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,})/;
    var keyRx = /\b((?:AQ\.[A-Za-z0-9_\-\.]{16,}|AIza[0-9A-Za-z_\-]{25,}|gsk_[A-Za-z0-9]{20,}))\b/;
    var pendingEmail = '';
    txt.split(/\r?\n/).forEach(function (rawLn) {
      var ln = rawLn.trim();
      if (!ln || ln.charAt(0) === '#') return;
      var mk = ln.match(keyRx), me = ln.match(emailRx);
      if (mk) {
        var em = me ? me[1] : pendingEmail;
        pendingEmail = '';
        var parts = ln.split('|');
        add(mk[1], em, parts.length >= 3 ? parts[2] : '');
      } else if (me) {
        pendingEmail = me[1];
      }
    });
    return out;
  }

  function upsertRec_(vault, rawKey, email, note) {
    var k = String(rawKey || '').trim(), kid = keyId_(k), kind = detectKind_(k);
    for (var i = 0; i < vault.keys.length; i++) {
      var r = vault.keys[i];
      if (r.id === kid || r.key === k) {
        if (email) r.email = String(email).trim().slice(0, 90);
        if (note) r.note = String(note).trim().slice(0, 120);
        r.kind = kind;
        return false;
      }
    }
    if (vault.keys.length >= MAX_KEYS) throw new Error('Tối đa ' + MAX_KEYS + ' API key trong Cloud Key Hub.');
    vault.keys.push({
      id: kid,
      email: (String(email || '').trim() || ('gmail_' + (vault.keys.length + 1) + '@chua-gan')).slice(0, 90),
      key: k,
      kind: kind,
      enabled: true,
      note: String(note || '').trim().slice(0, 120),
      uses: 0,
      createdAtVN: CoreHub.formatDateVN(new Date(), true),
      probe: {}
    });
    return true;
  }

  function buildPublicView(vault) {
    var v = vault || readVaultRaw();
    var models = Array.isArray(v.models) && v.models.length ? v.models : DEFAULT_MODELS;
    var modelAlive = {};
    models.forEach(function (m) { modelAlive[m.id] = 0; });
    var enabledCnt = 0, gemEn = 0, groqEn = 0, groqAlive = 0, pubKeys = [];

    (v.keys || []).forEach(function (r, idx) {
      var en = r.enabled !== false, kind = detectKind_(r.key), pr = r.probe || {};
      if (en) { enabledCnt++; if (kind === 'GROQ') groqEn++; else gemEn++; }
      var alive = 0, totM = kind === 'GROQ' ? 1 : models.length;
      if (kind === 'GROQ') {
        if (pr.GROQ && pr.GROQ.status === 'OK') { alive = 1; if (en) groqAlive++; }
      } else {
        models.forEach(function (m) {
          if (pr[m.id] && pr[m.id].status === 'OK') { alive++; if (en) modelAlive[m.id]++; }
        });
      }
      pubKeys.push({
        index: idx + 1, id: String(r.id || ''), email: String(r.email || ''),
        masked_key: maskKey_(r.key), kind: kind, enabled: en,
        note: String(r.note || ''), uses: parseInt(r.uses, 10) || 0,
        alive_count: alive, total_models: totM, probe: pr
      });
    });

    return {
      schema: v.schema || 'S16_CLOUD_KEY_HUB_V2',
      updated_at: v.updatedAtVN || '',
      last_probe_at: v.lastProbeAt || '',
      models_synced: !!v.modelsSynced,
      routing_mode: v.routingMode || 'SAVE_GEMINI_GROQ_FIRST',
      groq_live_models: v.groqLiveModels || [],
      all_discovered_models: Array.isArray(v.allDiscoveredModels) ? v.allDiscoveredModels : [],
      total_keys: pubKeys.length, enabled_keys: enabledCnt,
      gemini_enabled: gemEn, groq_enabled: groqEn, groq_alive: groqAlive,
      models: models.map(function (m) {
        return { id: m.id, label: m.label, tier: m.tier, alive: modelAlive[m.id] || 0, total: gemEn };
      }),
      keys: pubKeys,
      tasks: DEFAULT_TASKS
    };
  }

  function importKeys(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    var items = parseBulkText_(params.rawText || params.raw_text || '');
    var sk = String(params.singleKey || params.single_key || '').trim();
    if (sk) items.unshift({ key: sk, email: String(params.email || ''), note: String(params.note || '') });
    if (!items.length) return { status: 'error', message: 'Không tìm thấy key hợp lệ (AQ. / AIza / gsk_) trong nội dung vừa dán!' };
    return CoreHub.withGradeLock(CoreHub.normalizeGrade(grade || 'SANDBOX'), function () {
      var v = readVaultRaw(), added = 0, updated = 0;
      items.forEach(function (it) { if (upsertRec_(v, it.key, it.email, it.note)) added++; else updated++; });
      writeVaultRaw(v);
      return { status: 'ok', added: added, updated: updated, total: v.keys.length, vault: buildPublicView(v) };
    });
  }

  function updateKey(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    var kid = String(params.id || '').trim();
    return CoreHub.withGradeLock(CoreHub.normalizeGrade(grade || 'SANDBOX'), function () {
      var v = readVaultRaw(), hit = false;
      for (var i = 0; i < v.keys.length; i++) {
        if (v.keys[i].id === kid) {
          if (params.email !== undefined && params.email !== null) v.keys[i].email = String(params.email).trim().slice(0, 90);
          if (params.note !== undefined && params.note !== null) v.keys[i].note = String(params.note).trim().slice(0, 120);
          if (params.enabled !== undefined && params.enabled !== null) v.keys[i].enabled = (params.enabled === true || params.enabled === '1' || params.enabled === 1);
          hit = true; break;
        }
      }
      if (!hit) return { status: 'error', message: 'Không tìm thấy key cần sửa!' };
      writeVaultRaw(v);
      return { status: 'ok', vault: buildPublicView(v) };
    });
  }

  function deleteKey(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    var kid = String(params.id || '').trim();
    return CoreHub.withGradeLock(CoreHub.normalizeGrade(grade || 'SANDBOX'), function () {
      var v = readVaultRaw(), before = v.keys.length;
      v.keys = v.keys.filter(function (r) { return r.id !== kid; });
      if (v.keys.length === before) return { status: 'error', message: 'Không tìm thấy key cần xóa!' };
      writeVaultRaw(v);
      return { status: 'ok', vault: buildPublicView(v) };
    });
  }

  function saveTaskPolicy(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    var mode = String(params.routingMode || 'SAVE_GEMINI_GROQ_FIRST').trim();
    if (!/^(SAVE_GEMINI_GROQ_FIRST|BALANCED|GEMINI_PRIORITY)$/.test(mode)) mode = 'SAVE_GEMINI_GROQ_FIRST';
    return CoreHub.withGradeLock(CoreHub.normalizeGrade(grade || 'SANDBOX'), function () {
      var v = readVaultRaw(); v.routingMode = mode; writeVaultRaw(v);
      return { status: 'ok', routingMode: mode, vault: buildPublicView(v) };
    });
  }


  function toggleModelColumn(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    var mid = String(params.modelId || '').trim(), lbl = String(params.label || mid).trim().slice(0, 16), tier = String(params.tier || '20/ngày').trim().slice(0, 16);
    if (!mid) return { status: 'error', message: 'Thiếu mã model!' };
    return CoreHub.withGradeLock(CoreHub.normalizeGrade(grade || 'SANDBOX'), function () {
      var v = readVaultRaw();
      var list = Array.isArray(v.models) ? v.models : [];
      var idx = -1;
      for (var i = 0; i < list.length; i++) { if (list[i] && list[i].id === mid) { idx = i; break; } }
      var added = false;
      if (idx >= 0) {
        if (list.length <= 1) return { status: 'error', message: 'Phải giữ lại ít nhất 1 cột model!' };
        list.splice(idx, 1);
      } else {
        if (list.length >= 12) return { status: 'error', message: 'Tối đa 12 cột model trong bảng để soi nhanh!' };
        list.push({ id: mid, label: lbl, tier: tier });
        added = true;
      }
      v.models = list; v.modelsSynced = true;
      writeVaultRaw(v);
      return { status: 'ok', added: added, modelId: mid, vault: buildPublicView(v) };
    });
  }

  function getPoolForTask(taskId) {
    var v = readVaultRaw(), wantGroq = /^(EXAM_JSON_EXTRACT|AUDIT_SURGICAL_REPAIR|VOCAB_EXPLAIN_CLOUD)$/.test(String(taskId || ''));
    var gems = [], groqs = [];
    (v.keys || []).forEach(function (r) {
      if (r.enabled === false || !r.key) return;
      if (detectKind_(r.key) === 'GROQ') groqs.push(r.key);
      else gems.push(r.key);
    });
    return wantGroq ? { primary: groqs, fallback: gems, groqModels: v.groqLiveModels || [] } : { primary: gems, fallback: groqs, groqModels: v.groqLiveModels || [] };
  }

  function getGeminiKeyPool() {
    return getPoolForTask('PENALTY_VISION').primary;
  }

  return {
    DEFAULT_MODELS: DEFAULT_MODELS, DEFAULT_TASKS: DEFAULT_TASKS,
    detectKind_: detectKind_, maskKey_: maskKey_,
    readVaultRaw: readVaultRaw, writeVaultRaw: writeVaultRaw, buildPublicView: buildPublicView,
    importKeys: importKeys, updateKey: updateKey, deleteKey: deleteKey,
    saveTaskPolicy: saveTaskPolicy, toggleModelColumn: toggleModelColumn, getPoolForTask: getPoolForTask, getGeminiKeyPool: getGeminiKeyPool
  };
})();
