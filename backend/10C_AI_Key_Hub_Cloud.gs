// =========================================================================
// FILE: 10C_AI_Key_Hub_Cloud.gs | S16 v3.22 — CLOUD AI KEY HUB PRO (NO .BAT)
// MO TA: 1. Luu dan key AQ./AIza/GROQ (gsk_) kem Gmail trong Drive rieng
//           (00_MASTER_BRAIN/S16_AI_KEY_VAULT_PRIVATE.json — 0 lo raw key!).
//        2. Soi LIVE song song bang UrlFetchApp.fetchAll theo song tung model
//           (tu do AI_STUDIO vs VERTEX_V1 + Groq /models -> 0 loi 401/404/EMPTY/RPM gia!).
//        3. Cung cap be key Gemini song truc tiep cho 09_Penalty_And_VisionAI.gs.
// =========================================================================

var S16KeyHubCloud = (function () {
  var VAULT_FILENAME = 'S16_AI_KEY_VAULT_PRIVATE.json';
  var GW_BASES = {
    AI_STUDIO: 'https://generativelanguage.googleapis.com/v1beta/models/',
    VERTEX_V1: 'https://aiplatform.googleapis.com/v1/publishers/google/models/',
    VERTEX_V1B1: 'https://aiplatform.googleapis.com/v1beta1/publishers/google/models/'
  };
  var GROQ_MODELS_URL = 'https://api.groq.com/openai/v1/models';
  var GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';
  var DEFAULT_MODELS = [
    { id: 'gemini-3.1-flash-lite-preview', label: '3.1-Lite', tier: 'Tầng S' },
    { id: 'gemini-3-flash-preview', label: '3-Flash', tier: 'Tầng S' },
    { id: 'gemini-3.5-flash-lite', label: '3.5-Lite', tier: 'Tầng A' },
    { id: 'gemini-2.5-flash', label: '2.5-Flash', tier: 'Tầng A' },
    { id: 'gemini-2.5-flash-lite', label: '2.5-Lite', tier: 'Tầng A' },
    { id: 'gemma-4-31b-it', label: 'gemma-4-31b', tier: 'Tầng B' }
  ];
  var GROQ_PREF = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'qwen/qwen3-32b', 'openai/gpt-oss-120b', 'meta-llama/llama-4-scout-17b-16e-instruct'];

  function nowStr_() { return CoreHub.formatDateVN(new Date(), true); }
  function detectKind_(k) {
    var s = String(k || '').trim();
    if (s.indexOf('gsk_') === 0) return 'GROQ';
    if (s.indexOf('AQ.') === 0) return 'AQ_VERTEX';
    if (s.indexOf('AIza') === 0) return 'AIZA_STUDIO';
    return 'OTHER';
  }
  function maskKey_(k) {
    var s = String(k || '').trim();
    if (!s) return '';
    return s.length <= 12 ? (s.slice(0, 3) + '...' + s.slice(-2)) : (s.slice(0, 6) + '...' + s.slice(-4));
  }
  function keyId_(k) { return 'K_' + CoreHub.sha256Hex(String(k || '').trim()).slice(0, 12); }

  function getVaultDir_() { return CoreHub.getOrCreateFolder(CoreHub.getRootFolder(), '00_MASTER_BRAIN'); }
  function loadVault_() {
    var def = { schema: 'S16_CLOUD_KEY_HUB_V1', updated_at: nowStr_(), last_probe_at: '', models: DEFAULT_MODELS.slice(), groq_live_models: [], keys: [] };
    try {
      var it = getVaultDir_().getFilesByName(VAULT_FILENAME);
      if (!it.hasNext()) return def;
      var obj = CoreHub.safeJsonParse(it.next().getBlob().getDataAsString('UTF-8'), null);
      if (!obj || typeof obj !== 'object' || !Array.isArray(obj.keys)) return def;
      if (!Array.isArray(obj.models) || !obj.models.length) obj.models = DEFAULT_MODELS.slice();
      if (!Array.isArray(obj.groq_live_models)) obj.groq_live_models = [];
      return obj;
    } catch (e) { return def; }
  }
  function saveVault_(v) {
    v.updated_at = nowStr_();
    var dir = getVaultDir_(), it = dir.getFilesByName(VAULT_FILENAME);
    while (it.hasNext()) { try { it.next().setTrashed(true); } catch (e) {} }
    dir.createFile(VAULT_FILENAME, JSON.stringify(v, null, 2));
  }

  function parseBulk_(rawText) {
    var txt = String(rawText || '').trim(), out = [], seen = {};
    if (!txt) return out;
    function pushItem(k, em, nt) {
      var ks = String(k || '').trim();
      if (!ks || ks.length < 16 || seen[ks] || /DAN_KEY|KEY_CUA_THAY/i.test(ks)) return;
      seen[ks] = true;
      out.push({ key: ks, email: String(em || '').trim(), note: String(nt || '').trim() });
    }
    if (txt.charAt(0) === '[' || txt.charAt(0) === '{') {
      var p = CoreHub.safeJsonParse(txt, null);
      var arr = Array.isArray(p) ? p : (p && (p.keys || p.items));
      if (Array.isArray(arr)) {
        arr.forEach(function (o) {
          if (o && typeof o === 'object') pushItem(o.key || o.apiKey || o.api_key || o.value, o.email || o.gmail || o.account || o.label, o.note);
          else if (typeof o === 'string') pushItem(o, '', '');
        });
        if (out.length) return out;
      }
    }
    var emailRx = /([A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,})/;
    var keyRx = /\b((?:AQ\.[A-Za-z0-9_\-\.]{16,}|AIza[0-9A-Za-z_\-]{25,}|gsk_[A-Za-z0-9]{20,}))\b/;
    var pendEmail = '';
    txt.split(/\r?\n/).forEach(function (rawLn) {
      var ln = rawLn.trim();
      if (!ln || ln.charAt(0) === '#') return;
      var mk = ln.match(keyRx), me = ln.match(emailRx);
      if (mk) {
        var parts = ln.split('|').map(function (s) { return s.trim(); });
        pushItem(mk[1], me ? me[1] : pendEmail, parts.length >= 3 ? parts[2] : '');
        pendEmail = '';
      } else if (me) {
        pendEmail = me[1];
      }
    });
    return out;
  }

  function parseErr_(raw) {
    var obj = CoreHub.safeJsonParse(raw, null);
    if (obj && obj.error && obj.error.message) return String(obj.error.message).slice(0, 220);
    return String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  }
  function classifyCode_(code, msg) {
    var low = String(msg || '').toLowerCase();
    if (code === 200) return { st: 'OK', badge: '200' };
    if (code === 500 || code === 502 || code === 503 || code === 504) return { st: 'OVERLOAD', badge: String(code) };
    if (code === 429) {
      var isDay = /perday|per_day|daily|rpd|tpd|tokens per day|requests per day/.test(low);
      return { st: isDay ? 'RPD' : 'RPM', badge: isDay ? 'RPD' : 'RPM' };
    }
    if (code === 401 || code === 403 || (code === 400 && /api key not valid|invalid api key|api_key_invalid/.test(low))) return { st: 'INVALID', badge: String(code) };
    if (code === 404 || (code === 400 && /model.*(not found|decommissioned|does not exist)/.test(low))) return { st: 'NOT_FOUND', badge: '404' };
    return { st: 'ERR', badge: String(code || 'ERR') };
  }

  function fetchAllSafe_(reqs) {
    if (!reqs.length) return [];
    if (typeof UrlFetchApp !== 'undefined' && typeof UrlFetchApp.fetchAll === 'function') return UrlFetchApp.fetchAll(reqs);
    return reqs.map(function (rq) {
      var opts = Object.assign({}, rq); delete opts.url;
      return UrlFetchApp.fetch(rq.url, opts);
    });
  }

  function extractGeminiProbeOk_(rawText) {
    var obj = CoreHub.safeJsonParse(rawText, null);
    return !!(obj && Array.isArray(obj.candidates) && obj.candidates.length > 0);
  }

  function discoverGatewaysAndModels_(vault) {
    var active = vault.keys.filter(function (r) { return r.enabled !== false && r.key; });
    var gemRecs = active.filter(function (r) { return detectKind_(r.key) !== 'GROQ'; });
    var groqRecs = active.filter(function (r) { return detectKind_(r.key) === 'GROQ'; });
    var reqs = [], meta = [];
    gemRecs.forEach(function (r) {
      reqs.push({ url: 'https://generativelanguage.googleapis.com/v1beta/models?key=' + encodeURIComponent(r.key), method: 'get', muteHttpExceptions: true });
      meta.push({ rec: r, isGroq: false });
    });
    groqRecs.forEach(function (r) {
      reqs.push({ url: GROQ_MODELS_URL, method: 'get', headers: { Authorization: 'Bearer ' + r.key }, muteHttpExceptions: true });
      meta.push({ rec: r, isGroq: true });
    });
    var aiModelsFound = [], groqModelsFound = [];
    if (!reqs.length) return { aiModels: aiModelsFound, groqModels: groqModelsFound };
    var resps = fetchAllSafe_(reqs);
    resps.forEach(function (resp, i) {
      var m = meta[i], code = resp.getResponseCode(), body = resp.getContentText();
      if (m.isGroq) {
        if (code === 200) {
          var gObj = CoreHub.safeJsonParse(body, {}), rawIds = (gObj.data || []).map(function (x) { return String(x && x.id || ''); });
          var chat = rawIds.filter(function (id) { return id && !/whisper|tts|playai|orpheus|guard|embed|audio|speech|moderation/i.test(id); });
          var ranked = GROQ_PREF.filter(function (id) { return chat.indexOf(id) >= 0; }).concat(chat.filter(function (id) { return GROQ_PREF.indexOf(id) < 0; }));
          if (ranked.length && !groqModelsFound.length) groqModelsFound = ranked.slice(0, 8);
          m.rec.gateway = 'GROQ';
        } else {
          m.rec._discErr = { code: code, msg: parseErr_(body) };
        }
      } else {
        if (code === 200) {
          m.rec.gateway = 'AI_STUDIO';
          if (!aiModelsFound.length) {
            var aObj = CoreHub.safeJsonParse(body, {});
            (aObj.models || []).forEach(function (x) {
              var nm = String((x && x.name) || '').replace(/^models\//, '');
              var mths = (x && x.supportedGenerationMethods) || [];
              if (mths.indexOf('generateContent') >= 0 && /gemini-(?:2\.5|3|4)|gemma-(?:3|4)/i.test(nm) && aiModelsFound.indexOf(nm) < 0) aiModelsFound.push(nm);
            });
          }
        } else {
          m.rec.gateway = 'VERTEX_V1';
        }
      }
    });
    if (groqModelsFound.length) vault.groq_live_models = groqModelsFound;
    return { aiModels: aiModelsFound, groqModels: groqModelsFound };
  }

  function buildPublicView_(vault) {
    var models = vault.models || DEFAULT_MODELS;
    var modelAlive = {}, gemEn = 0, groqEn = 0, groqAlive = 0, enTot = 0;
    models.forEach(function (m) { modelAlive[m.id] = 0; });
    var pubKeys = (vault.keys || []).map(function (r, idx) {
      var en = r.enabled !== false, kind = r.kind || detectKind_(r.key), pr = r.probe || {};
      if (en) { enTot++; if (kind === 'GROQ') groqEn++; else gemEn++; }
      var alive = 0, totM = kind === 'GROQ' ? 1 : models.length;
      if (kind === 'GROQ') {
        alive = (pr.GROQ && pr.GROQ.status === 'OK') ? 1 : 0;
        if (en && alive) groqAlive++;
      } else {
        models.forEach(function (m) { if (pr[m.id] && pr[m.id].status === 'OK') { alive++; if (en) modelAlive[m.id]++; } });
      }
      return {
        index: idx + 1, id: r.id, email: r.email || '', masked_key: maskKey_(r.key),
        kind: kind, gateway: r.gateway || (kind === 'GROQ' ? 'GROQ' : 'AI_STUDIO'),
        enabled: en, note: r.note || '', uses: parseInt(r.uses, 10) || 0,
        alive_count: alive, total_models: totM, probe: pr
      };
    });
    return {
      updated_at: vault.updated_at || '', last_probe_at: vault.last_probe_at || '',
      total_keys: pubKeys.length, enabled_keys: enTot, gemini_enabled: gemEn,
      groq_enabled: groqEn, groq_alive: groqAlive, groq_live_models: vault.groq_live_models || [],
      models: models.map(function (m) { return { id: m.id, label: m.label, tier: m.tier || 'Tầng A', alive: modelAlive[m.id] || 0, total: gemEn }; }),
      keys: pubKeys
    };
  }

  function getState(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    return { status: 'ok', source: 'CLOUD_GAS', vault: buildPublicView_(loadVault_()) };
  }

  function importKeys(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    return CoreHub.withGradeLock(CoreHub.normalizeGrade(grade || 'SANDBOX'), function () {
      var v = loadVault_(), items = parseBulk_(params.raw_text || params.rawText || '');
      if (params.single_key) items.unshift({ key: String(params.single_key).trim(), email: String(params.email || '').trim(), note: String(params.note || '').trim() });
      var added = 0, updated = 0;
      items.forEach(function (it) {
        var kid = keyId_(it.key), existing = v.keys.find(function (x) { return x.id === kid || x.key === it.key; });
        if (existing) {
          if (it.email) existing.email = it.email;
          if (it.note) existing.note = it.note;
          existing.kind = detectKind_(it.key);
          updated++;
        } else {
          v.keys.push({ id: kid, email: it.email || ('gmail_' + (v.keys.length + 1) + '@chua-gan'), key: it.key, kind: detectKind_(it.key), gateway: '', enabled: true, note: it.note || '', uses: 0, probe: {} });
          added++;
        }
      });
      saveVault_(v);
      return { status: 'ok', added: added, updated: updated, total: v.keys.length, vault: buildPublicView_(v) };
    });
  }

  function updateKey(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    return CoreHub.withGradeLock(CoreHub.normalizeGrade(grade || 'SANDBOX'), function () {
      var v = loadVault_(), rec = v.keys.find(function (x) { return x.id === params.id; });
      if (!rec) return { status: 'error', message: 'Không tìm thấy key!' };
      if (params.email !== undefined && params.email !== null) rec.email = String(params.email).trim();
      if (params.note !== undefined && params.note !== null) rec.note = String(params.note).trim();
      if (params.enabled !== undefined && params.enabled !== null) rec.enabled = !!params.enabled;
      saveVault_(v);
      return { status: 'ok', vault: buildPublicView_(v) };
    });
  }

  function deleteKey(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    return CoreHub.withGradeLock(CoreHub.normalizeGrade(grade || 'SANDBOX'), function () {
      var v = loadVault_();
      v.keys = v.keys.filter(function (x) { return x.id !== params.id; });
      saveVault_(v);
      return { status: 'ok', vault: buildPublicView_(v) };
    });
  }

  function syncModels(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    var v = loadVault_(), disc = discoverGatewaysAndModels_(v), added = 0;
    var have = {}; v.models.forEach(function (m) { have[m.id] = true; });
    disc.aiModels.slice(0, 6).forEach(function (nm) {
      if (!have[nm]) {
        var tier = /^gemma/i.test(nm) ? 'Tầng B' : (/3\.1-flash-lite|3-flash|3\.5-flash/i.test(nm) ? 'Tầng S' : 'Tầng A');
        v.models.push({ id: nm, label: nm.replace(/^gemini-/, '').replace(/-preview$/, '').slice(0, 14), tier: tier });
        have[nm] = true; added++;
      }
    });
    if (v.models.length > 8) v.models = v.models.slice(0, 8);
    saveVault_(v);
    return { status: 'ok', discovered: disc.aiModels.length, groqDiscovered: disc.groqModels.length, added: added, vault: buildPublicView_(v) };
  }

  function probeLive(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    var v = loadVault_(), disc = discoverGatewaysAndModels_(v);
    var active = v.keys.filter(function (r) { return r.enabled !== false && r.key; });
    var gemRecs = active.filter(function (r) { return detectKind_(r.key) !== 'GROQ'; });
    var groqRecs = active.filter(function (r) { return detectKind_(r.key) === 'GROQ'; });
    var models = v.models || DEFAULT_MODELS, probedCells = 0, ts = nowStr_();

    // Wave 0: Probe all Groq keys in 1 parallel fetchAll using live discovered model
    var gMdl = (disc.groqModels[0] || (v.groq_live_models || [])[0] || GROQ_PREF[0]);
    if (groqRecs.length) {
      var gReqs = groqRecs.map(function (r) {
        return {
          url: GROQ_CHAT_URL, method: 'post', contentType: 'application/json', muteHttpExceptions: true,
          headers: { Authorization: 'Bearer ' + r.key },
          payload: JSON.stringify({ model: gMdl, messages: [{ role: 'user', content: 'Reply OK' }], temperature: 0, max_tokens: 16 })
        };
      });
      fetchAllSafe_(gReqs).forEach(function (resp, i) {
        var rec = groqRecs[i], code = resp.getResponseCode(), body = resp.getContentText();
        var msg = code === 200 ? ('Model sống: ' + gMdl) : parseErr_(body), cl = classifyCode_(code, msg);
        rec.probe = rec.probe || {};
        rec.probe.GROQ = { status: cl.st, badge: cl.badge, code: code, gateway: 'GROQ', model: gMdl, message: msg, checked_at: ts };
        probedCells++;
      });
    }

    // Waves 1..M: 1 wave per model across all Gemini keys (1 req/key/wave + 450ms pause -> 0 self-DDoS RPM!)
    var bodyStr = JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Reply OK' }] }], generationConfig: { temperature: 0, maxOutputTokens: 64 } });
    var deadIds = {};
    models.forEach(function (m, wIdx) {
      if (wIdx > 0) Utilities.sleep(450);
      var waveRecs = gemRecs.filter(function (r) { return !deadIds[r.id]; });
      if (!waveRecs.length) return;
      var reqs = waveRecs.map(function (r) {
        var gw = GW_BASES[r.gateway] ? r.gateway : 'AI_STUDIO';
        return { url: GW_BASES[gw] + encodeURIComponent(m.id) + ':generateContent?key=' + encodeURIComponent(r.key), method: 'post', contentType: 'application/json', payload: bodyStr, muteHttpExceptions: true };
      });
      fetchAllSafe_(reqs).forEach(function (resp, i) {
        var rec = waveRecs[i], gw = GW_BASES[rec.gateway] ? rec.gateway : 'AI_STUDIO';
        var code = resp.getResponseCode(), body = resp.getContentText();
        var ok200 = code === 200 && extractGeminiProbeOk_(body);
        var msg = ok200 ? ('OK (' + gw + ')') : (code === 200 ? 'EMPTY' : parseErr_(body));
        var cl = ok200 ? { st: 'OK', badge: '200' } : classifyCode_(code, msg);
        rec.probe = rec.probe || {};
        rec.probe[m.id] = { status: cl.st, badge: cl.badge, code: code, gateway: gw, model: m.id, message: msg, checked_at: ts };
        probedCells++;
        if (cl.st === 'INVALID') {
          deadIds[rec.id] = rec.probe[m.id];
          models.slice(wIdx + 1).forEach(function (nm) { rec.probe[nm.id] = Object.assign({}, rec.probe[m.id], { model: nm.id }); });
        }
      });
    });

    v.last_probe_at = ts;
    saveVault_(v);
    return { status: 'ok', probed_keys: active.length, probed_cells: probedCells, last_probe_at: ts, vault: buildPublicView_(v) };
  }

  function testRotation(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    var v = loadVault_(), active = v.keys.filter(function (r) { return r.enabled !== false && r.key; });
    if (!active.length) return { status: 'error', message: 'Chưa có key nào đang bật!' };
    var groqs = active.filter(function (r) { return detectKind_(r.key) === 'GROQ'; });
    var gems = active.filter(function (r) { return detectKind_(r.key) !== 'GROQ'; });
    var gMdl = (v.groq_live_models || [])[0] || GROQ_PREF[0], ts = nowStr_();
    for (var i = 0; i < groqs.length; i++) {
      var gr = groqs[i], t0 = Date.now();
      var rG = UrlFetchApp.fetch(GROQ_CHAT_URL, { method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + gr.key }, payload: JSON.stringify({ model: gMdl, messages: [{ role: 'user', content: 'Reply S16 OK' }], max_tokens: 16 }) });
      if (rG.getResponseCode() === 200) {
        gr.uses = (parseInt(gr.uses, 10) || 0) + 1;
        gr.probe = gr.probe || {}; gr.probe.GROQ = { status: 'OK', badge: '200', code: 200, gateway: 'GROQ', model: gMdl, message: 'Test OK', checked_at: ts };
        saveVault_(v);
        return { status: 'ok', ok: true, email: gr.email, masked_key: maskKey_(gr.key), gateway: 'GROQ', model: gMdl, ms: Date.now() - t0, vault: buildPublicView_(v) };
      }
    }
    var models = v.models || DEFAULT_MODELS;
    for (var mIdx = 0; mIdx < models.length; mIdx++) {
      for (var j = 0; j < gems.length; j++) {
        var gm = gems[j], gw = GW_BASES[gm.gateway] ? gm.gateway : 'AI_STUDIO', t1 = Date.now();
        var rM = UrlFetchApp.fetch(GW_BASES[gw] + encodeURIComponent(models[mIdx].id) + ':generateContent?key=' + encodeURIComponent(gm.key), { method: 'post', contentType: 'application/json', muteHttpExceptions: true, payload: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Reply S16 OK' }] }], generationConfig: { maxOutputTokens: 64 } }) });
        if (rM.getResponseCode() === 200 && extractGeminiProbeOk_(rM.getContentText())) {
          gm.uses = (parseInt(gm.uses, 10) || 0) + 1;
          gm.probe = gm.probe || {}; gm.probe[models[mIdx].id] = { status: 'OK', badge: '200', code: 200, gateway: gw, model: models[mIdx].id, message: 'Test OK', checked_at: ts };
          saveVault_(v);
          return { status: 'ok', ok: true, email: gm.email, masked_key: maskKey_(gm.key), gateway: gw, model: models[mIdx].id, ms: Date.now() - t1, vault: buildPublicView_(v) };
        }
      }
    }
    return { status: 'error', ok: false, message: 'Tất cả key đang bật đều bận/lỗi!' };
  }

  function clearCooldown(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    var v = loadVault_(), cleared = 0;
    v.keys.forEach(function (r) {
      var pr = r.probe || {};
      Object.keys(pr).forEach(function (k) { if (pr[k] && /^(RPM|RPD|OVERLOAD)$/.test(pr[k].status)) { delete pr[k]; cleared++; } });
    });
    saveVault_(v);
    return { status: 'ok', cleared: cleared, vault: buildPublicView_(v) };
  }

  function getLiveGeminiKeys() {
    try {
      var v = loadVault_();
      return (v.keys || []).filter(function (r) { return r.enabled !== false && r.key && detectKind_(r.key) !== 'GROQ'; }).map(function (r) { return String(r.key).trim(); });
    } catch (e) { return []; }
  }

  return {
    getState: getState, importKeys: importKeys, updateKey: updateKey, deleteKey: deleteKey,
    syncModels: syncModels, probeLive: probeLive, testRotation: testRotation, clearCooldown: clearCooldown,
    getLiveGeminiKeys: getLiveGeminiKeys
  };
})();
