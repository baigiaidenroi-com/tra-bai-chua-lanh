// =========================================================================
// FILE: 10D_Cloud_KeyHub_Probe.gs | S16 v3.38 — FAST BATCH FORENSIC PROBER
// MO TA: 1. Doc TRON ErrorInfo.metadata (quota_limit_value, quota_location)
//           + QuotaFailure.violations -> phan biet chinh xac HAN=0 vs RPM/RPD!
//        2. probeBatch gom 3 cot/1 luot GAS (1 lan ghi Drive) -> nhanh gap 3x!
//        3. Xep hang Model nghiem ngat tu XIN NHAT (S+) den DOM NHAT (D).
// =========================================================================

var CloudKeyHubProbeS16 = (function () {
  var GROQ_MODELS_URL = 'https://api.groq.com/openai/v1/models';
  var GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';
  var GROQ_PREFERRED = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'qwen/qwen3-32b', 'openai/gpt-oss-120b', 'meta-llama/llama-4-scout-17b-16e-instruct'];
  var GROQ_NON_CHAT_RX = /(?:whisper|tts|playai|orpheus|guard|safeguard|embed|audio|speech|moderation)/i;
  var GEMINI_SKIP_RX = /(?:tts|image|live|embed|transcribe|robotics|audio|aqa|bison|gecko|imagen|veo|lyria|computer-use|decision|nano-banana|genie|research|neon|carbon|omni|-pro\b|gemini-2\.0|gemini-2-|gemini-1\.|^gemini-2\.5-flash$|^gemini-2\.5-flash-(?:preview|001)$|^gemini-flash-latest$|^gemini-flash-lite-latest$)/i;
  var GEMINI_KEEP_RX = /^(?:gemini-|gemma-4)/i;

  function gatewayUrl_(gw, model, apiKey) {
    var base = gw === 'VERTEX_V1'
      ? 'https://aiplatform.googleapis.com/v1/publishers/google/models/'
      : (gw === 'VERTEX_V1B1'
        ? 'https://aiplatform.googleapis.com/v1beta1/publishers/google/models/'
        : 'https://generativelanguage.googleapis.com/v1beta/models/');
    return base + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(apiKey);
  }

  function inspectGoogleError_(raw) {
    var obj = CoreHub.safeJsonParse(raw, null);
    var err = obj && obj.error && typeof obj.error === 'object' ? obj.error : null;
    var msg = err && err.message ? String(err.message).replace(/\s+/g, ' ').trim() : String(raw || '').replace(/\s+/g, ' ').trim();
    var gStatus = err && err.status ? String(err.status) : '';
    var quotaIds = [], quotaMetrics = [], quotaVals = [], retryDelay = '', reason = '', loc = '';

    var details = err && Array.isArray(err.details) ? err.details : [];
    details.forEach(function (d) {
      if (!d || typeof d !== 'object') return;
      if (d.retryDelay) retryDelay = String(d.retryDelay);
      if (d.reason) reason = String(d.reason);
      if (d.metadata && typeof d.metadata === 'object') {
        var md = d.metadata;
        if (md.quota_limit_value !== undefined && md.quota_limit_value !== null) quotaVals.push(String(md.quota_limit_value));
        if (md.quota_limit) quotaIds.push(String(md.quota_limit));
        if (md.quota_metric) quotaMetrics.push(String(md.quota_metric));
        if (md.quota_location) loc = String(md.quota_location);
      }
      if (Array.isArray(d.violations)) {
        d.violations.forEach(function (v) {
          if (!v || typeof v !== 'object') return;
          if (v.quotaId) quotaIds.push(String(v.quotaId));
          if (v.quotaMetric) quotaMetrics.push(String(v.quotaMetric));
          if (v.quotaValue !== undefined && v.quotaValue !== null) quotaVals.push(String(v.quotaValue));
        });
      }
    });

    var fullSearch = [msg, gStatus, reason, quotaIds.join(' '), quotaMetrics.join(' '), quotaVals.join(' '), loc].join(' ');
    var tags = [];
    if (reason) tags.push('reason=' + reason);
    if (quotaVals.length) tags.push('limit=' + quotaVals[0]);
    if (loc) tags.push('loc=' + loc);
    if (quotaIds.length) tags.push('quota=' + quotaIds[0]);
    if (retryDelay) tags.push('retry=' + retryDelay);
    var summary = (tags.length ? ('[' + tags.join(' | ') + '] ') : '') + msg;
    return {
      msg: msg.slice(0, 220), summary: summary.slice(0, 260), fullSearch: fullSearch,
      quotaId: quotaIds[0] || '', quotaValue: quotaVals[0] || '', retryDelay: retryDelay, reason: reason, loc: loc
    };
  }

  function classifyHttp_(code, info) {
    var s = String((info && info.fullSearch) || '').toLowerCase();
    var qv = String((info && info.quotaValue) || '').trim();
    if (code === 200) return { status: 'OK', badge: '200' };
    if (code === 500 || code === 502 || code === 503 || code === 504) return { status: 'OVERLOAD', badge: String(code) };
    if (code === 429) {
      if (qv === '0' || /limit[:=]\s*0\b|"limit"\s*:\s*0|quota_limit_value["']?\s*[:=]\s*["']?0\b/.test(s)) return { status: 'LIMIT0', badge: 'HẠN=0' };
      if (/perday|per_day|per day|\brpd\b|\btpd\b|daily|requestsperday|tokens per day/.test(s)) return { status: 'RPD', badge: 'RPD' };
      if (/perminute|per_minute|per minute|\brpm\b|\btpm\b|requestsperminute|tokens per minute/.test(s)) return { status: 'RPM', badge: 'RPM' };
      return { status: 'QUOTA_429', badge: '429' };
    }
    if (code === 401 || code === 403 || (code === 400 && /api key not valid|api_key_invalid|invalid api key/.test(s))) return { status: 'INVALID', badge: String(code) };
    if (code === 404 || (code === 400 && /model.*(?:not found|decommissioned|does not exist)/.test(s))) return { status: 'NOT_FOUND', badge: '404' };
    return { status: 'ERR', badge: String(code || 'ERR') };
  }

  function extractGeminiProbeOk_(rawBody) {
    var obj = CoreHub.safeJsonParse(rawBody, null), cands = obj && obj.candidates;
    if (!Array.isArray(cands) || !cands.length) return { ok: false, text: '' };
    var parts = (cands[0].content && cands[0].content.parts) || [], vis = [], th = [];
    parts.forEach(function (pt) { if (!pt || !pt.text) return; if (pt.thought === true) th.push(String(pt.text)); else vis.push(String(pt.text)); });
    return { ok: true, text: vis.length ? vis.join(' ').trim() : (th.length ? 'OK (thinking)' : 'OK') };
  }

  function fetchBatchSafe_(reqs) {
    if (!reqs.length) return [];
    if (typeof UrlFetchApp.fetchAll === 'function') { try { return UrlFetchApp.fetchAll(reqs); } catch (eAll) {} }
    return reqs.map(function (r) {
      try {
        var opt = { method: r.method || 'post', muteHttpExceptions: true };
        if (r.contentType) opt.contentType = r.contentType;
        if (r.headers) opt.headers = r.headers;
        if (r.payload !== undefined) opt.payload = r.payload;
        return UrlFetchApp.fetch(r.url, opt);
      } catch (eOne) { return { getResponseCode: function () { return 0; }, getContentText: function () { return String(eOne && eOne.message || eOne); } }; }
    });
  }

  function discoverGroqLiveModels_(groqKey) {
    try {
      var resp = UrlFetchApp.fetch(GROQ_MODELS_URL, { method: 'get', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + groqKey, Accept: 'application/json' } });
      var code = resp.getResponseCode(), body = resp.getContentText();
      if (code !== 200) return { ok: false, code: code, models: [], error: inspectGoogleError_(body).summary };
      var data = (CoreHub.safeJsonParse(body, {}) || {}).data || [];
      var chat = data.map(function (m) { return String((m && m.id) || '').trim(); }).filter(function (id) { return id && !GROQ_NON_CHAT_RX.test(id); });
      var ranked = GROQ_PREFERRED.filter(function (p) { return chat.indexOf(p) >= 0; });
      chat.forEach(function (id) { if (ranked.indexOf(id) < 0) ranked.push(id); });
      return { ok: true, code: 200, models: ranked.slice(0, 8), error: '' };
    } catch (e) { return { ok: false, code: 0, models: [], error: String(e && e.message || e) }; }
  }

  function listAiStudioModels_(apiKey) {
    try {
      var rs = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models?key=' + encodeURIComponent(apiKey), { method: 'get', muteHttpExceptions: true });
      var code = rs.getResponseCode(), body = rs.getContentText();
      if (code !== 200) return { ok: false, code: code, models: [], error: inspectGoogleError_(body).summary };
      var rawMods = ((CoreHub.safeJsonParse(body, {}) || {}).models || []), out = [];
      rawMods.forEach(function (m) {
        var methods = Array.isArray(m && m.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
        var id = String((m && m.name) || '').replace(/^models\//, '').trim();
        if (methods.indexOf('generateContent') < 0 || !id || GEMINI_SKIP_RX.test(id) || !GEMINI_KEEP_RX.test(id)) return;
        out.push({ id: id, displayName: String(m.displayName || id) });
      });
      return { ok: true, code: 200, totalRaw: rawMods.length, models: out, error: '' };
    } catch (e) { return { ok: false, code: 0, models: [], error: String(e && e.message || e) }; }
  }

  function modelFamilyKey_(id) {
    return String(id || '').toLowerCase().replace(/-(?:preview|latest|exp|it|001|002|09-2025|\d{4,8})$/g, '').replace(/-a\d+b$/g, '');
  }

  function labelAndTierFor_(id, disp) {
    var tm = CloudKeyHubStoreS16.tierMetaFor_(id);
    var lbl = String(disp || id || '').replace(/^Gemini\s+/i, '').replace(/\s+Preview$/i, '').replace(/^gemini-/, '').replace(/-preview$/, '').replace(/-it$/, '').replace(/Flash Lite/i, 'Lite').replace(/flash-lite/i, 'Lite').replace(/flash/i, 'Flash').trim().slice(0, 14);
    return { id: id, label: lbl, tierCode: tm.tierCode, tierRank: tm.tierRank, tier: tm.tier };
  }

  function probeGroqColumn_(groqRecs, vault) {
    var outMap = {}, liveModels = Array.isArray(vault.groqLiveModels) ? vault.groqLiveModels.slice() : [];
    for (var gi = 0; gi < Math.min(3, groqRecs.length); gi++) {
      var disc = discoverGroqLiveModels_(groqRecs[gi].key);
      if (disc.ok && disc.models.length) { liveModels = disc.models; break; }
    }
    var mdl = liveModels.length ? liveModels[0] : GROQ_PREFERRED[0];
    var payloadStr = JSON.stringify({ model: mdl, messages: [{ role: 'user', content: '1' }], temperature: 0, max_tokens: 12 });
    var reqs = groqRecs.map(function (r) {
      return { url: GROQ_CHAT_URL, method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + r.key, Accept: 'application/json' }, payload: payloadStr };
    });
    var t0 = Date.now(), resps = fetchBatchSafe_(reqs), elapsed = Date.now() - t0, nowStr = CoreHub.formatDateVN(new Date(), true);
    groqRecs.forEach(function (r, idx) {
      var resp = resps[idx], code = resp ? resp.getResponseCode() : 0, body = resp ? resp.getContentText() : '';
      var info = code === 200 ? { summary: 'Model sống: ' + mdl, fullSearch: '' } : inspectGoogleError_(body);
      var cl = classifyHttp_(code, info);
      outMap[r.id] = { status: cl.status, badge: cl.badge, code: code, gateway: 'GROQ', model: mdl, ms: elapsed, message: info.summary.slice(0, 220), checked_at: nowStr };
    });
    return { cells: outMap, liveModels: liveModels };
  }

  function buildGeminiPayload_(modelId, noThinkCfg) {
    var m = String(modelId || ''), isV3 = /gemini-(?:3|4|helium|argon|hydrogen)/i.test(m);
    var genCfg = { temperature: 0, maxOutputTokens: isV3 ? 32 : 16 };
    if (!noThinkCfg && /gemini-(?:2\.5|3|4|helium|argon|hydrogen)/i.test(m) && !/^gemma/i.test(m)) genCfg.thinkingConfig = { thinkingBudget: 0 };
    return JSON.stringify({ contents: [{ role: 'user', parts: [{ text: '1' }] }], generationConfig: genCfg });
  }

  function gatewayOrderFor_(rec) {
    var allGws = ['AI_STUDIO', 'VERTEX_V1', 'VERTEX_V1B1'];
    var best = String((rec && rec.bestGw) || '').trim();
    if (best && allGws.indexOf(best) >= 0) return [best];
    return ['AI_STUDIO', 'VERTEX_V1'];
  }

  function probeGeminiColumn_(gemRecs, modelId) {
    var outMap = {}, payloadStr = buildGeminiPayload_(modelId), nowStr = CoreHub.formatDateVN(new Date(), true), colStart = Date.now();
    var pending = gemRecs.map(function (r) { return { rec: r, gws: gatewayOrderFor_(r) }; });
    for (var pass = 0; pass < 2 && pending.length; pass++) {
      if (pass > 0 && (Date.now() - colStart) > 8000) break;
      var t0 = Date.now();
      var reqs = pending.map(function (x) {
        return { url: gatewayUrl_(x.gws[pass], modelId, x.rec.key), method: 'post', contentType: 'application/json', payload: x.noThink ? buildGeminiPayload_(modelId, true) : payloadStr, muteHttpExceptions: true };
      });
      var resps = fetchBatchSafe_(reqs), nextPending = [];
      pending.forEach(function (x, i) {
        var resp = resps[i], code = resp ? resp.getResponseCode() : 0, body = resp ? resp.getContentText() : '';
        var gw = x.gws[pass], ms = Date.now() - t0;
        if (code === 200 && extractGeminiProbeOk_(body).ok) {
          outMap[x.rec.id] = { status: 'OK', badge: '200', code: 200, gateway: gw, model: modelId, ms: ms, message: 'OK (' + gw + ')', checked_at: nowStr };
          return;
        }
        var info = inspectGoogleError_(body), cl = classifyHttp_(code, info), prev = outMap[x.rec.id];
        if (!prev || /^(RPM|RPD|LIMIT0|QUOTA_429|OVERLOAD)$/.test(cl.status) || (prev.status === 'INVALID' && cl.status === 'NOT_FOUND')) {
          outMap[x.rec.id] = {
            status: cl.status, badge: cl.badge, code: code, gateway: gw, model: modelId, ms: ms,
            quotaId: info.quotaId, quotaValue: info.quotaValue, retryDelay: info.retryDelay,
            message: info.summary.slice(0, 220), checked_at: nowStr
          };
        }
        if (code === 400 && /thinking|budget/i.test(String(body || '')) && !x.noThink) { x.noThink = true; x.gws = [gw, gw]; nextPending.push(x); return; }
        if (cl.status === 'INVALID' && pass + 1 < x.gws.length) nextPending.push(x);
      });
      pending = nextPending;
    }
    return outMap;
  }

  function runColumnsAndSave_(grade, colIds, onlyKeyIds) {
    var startMs = Date.now(), snap = CloudKeyHubStoreS16.readVaultRaw();
    var filterSet = null;
    if (Array.isArray(onlyKeyIds) && onlyKeyIds.length) {
      filterSet = {}; onlyKeyIds.forEach(function (id) { filterSet[String(id)] = true; });
    }
    var active = (snap.keys || []).filter(function (r) { return r.enabled !== false && r.key && (!filterSet || filterSet[r.id]); });
    var groqs = active.filter(function (r) { return CloudKeyHubStoreS16.detectKind_(r.key) === 'GROQ'; });
    var gems = active.filter(function (r) { return CloudKeyHubStoreS16.detectKind_(r.key) !== 'GROQ'; });

    var byCol = {}, newGroqModels = null, gemDone = 0;
    for (var ci = 0; ci < colIds.length; ci++) {
      var colId = String(colIds[ci] || '').trim();
      if (!colId) continue;
      if (ci > 0 && (Date.now() - startMs) > 22000) break;
      if (colId === 'GROQ') {
        var gRes = probeGroqColumn_(groqs, snap);
        byCol.GROQ = gRes.cells;
        if (gRes.liveModels && gRes.liveModels.length) newGroqModels = gRes.liveModels;
      } else {
        if (gemDone > 0) Utilities.sleep(250);
        var gmMap = probeGeminiColumn_(gems, colId);
        byCol[colId] = gmMap;
        // Propagate learned bestGw to next column in SAME batch so col 2 & 3 run 1-pass!
        gems.forEach(function (r) {
          var c = gmMap[r.id];
          if (c && c.gateway && /^(OK|RPM|RPD|LIMIT0|QUOTA_429|OVERLOAD)$/.test(String(c.status || ''))) r.bestGw = c.gateway;
        });
        gemDone++;
      }
    }

    return CoreHub.withGradeLock(CoreHub.normalizeGrade(grade || 'SANDBOX'), function () {
      var v = CloudKeyHubStoreS16.readVaultRaw();
      if (newGroqModels) v.groqLiveModels = newGroqModels;
      var doneCols = Object.keys(byCol);
      (v.keys || []).forEach(function (r) {
        doneCols.forEach(function (cid) {
          var cell = byCol[cid] && byCol[cid][r.id];
          if (!cell) return;
          if (!r.probe || typeof r.probe !== 'object') r.probe = {};
          r.probe[cid] = cell;
          if (cid !== 'GROQ' && cell.gateway && /^(OK|RPM|RPD|LIMIT0|QUOTA_429|OVERLOAD)$/.test(String(cell.status || ''))) r.bestGw = cell.gateway;
        });
      });
      v.lastProbeAt = CoreHub.formatDateVN(new Date(), true);
      CloudKeyHubStoreS16.writeVaultRaw(v);
      return { status: 'ok', columns: doneCols, savedAtMs: Date.now(), elapsedMs: Date.now() - startMs, vault: CloudKeyHubStoreS16.buildPublicView(v) };
    });
  }

  function probeColumn(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    return runColumnsAndSave_(grade, [String(params.modelId || params.column || 'GROQ').trim()], params.onlyKeyIds);
  }

  function probeBatch(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    var arr = Array.isArray(params.modelIds) ? params.modelIds.slice(0, 4) : [];
    if (!arr.length) return { status: 'error', message: 'Thiếu danh sách modelIds!' };
    return runColumnsAndSave_(grade, arr, params.onlyKeyIds);
  }

  function inspectKey(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    var kid = String(params.id || '').trim(), v = CloudKeyHubStoreS16.readVaultRaw(), rec = null;
    (v.keys || []).forEach(function (r) { if (r.id === kid) rec = r; });
    if (!rec) return { status: 'error', message: 'Không tìm thấy key cần soi sâu!' };
    var kind = CloudKeyHubStoreS16.detectKind_(rec.key);
    if (kind === 'GROQ') {
      var dg = discoverGroqLiveModels_(rec.key), gCell = probeGroqColumn_([rec], v).cells[rec.id];
      return { status: 'ok', email: rec.email, kind: 'GROQ', modelsCount: dg.models.length, modelsSample: dg.models.slice(0, 6), checks: [{ gateway: 'GROQ', code: gCell.code, status: gCell.status, badge: gCell.badge, detail: gCell.message }] };
    }
    var disc = listAiStudioModels_(rec.key), testModel = String(params.modelId || 'gemini-3.5-flash-lite'), payloadStr = buildGeminiPayload_(testModel);
    var resps = fetchBatchSafe_([
      { url: gatewayUrl_('AI_STUDIO', testModel, rec.key), method: 'post', contentType: 'application/json', payload: payloadStr, muteHttpExceptions: true },
      { url: gatewayUrl_('VERTEX_V1', testModel, rec.key), method: 'post', contentType: 'application/json', payload: payloadStr, muteHttpExceptions: true }
    ]);
    var checks = ['AI_STUDIO', 'VERTEX_V1'].map(function (gw, idx) {
      var rp = resps[idx], code = rp ? rp.getResponseCode() : 0, body = rp ? rp.getContentText() : '';
      var info = code === 200 ? { summary: 'HTTP 200 OK — Key sống hoàn toàn trên ' + gw } : inspectGoogleError_(body);
      var cl = classifyHttp_(code, info);
      return { gateway: gw, model: testModel, code: code, status: cl.status, badge: cl.badge, quotaValue: info.quotaValue || '', detail: info.summary };
    });
    return { status: 'ok', email: rec.email, kind: kind, masked_key: CloudKeyHubStoreS16.maskKey_(rec.key), aiStudioModelsOk: disc.ok, aiStudioModelsCount: disc.models.length, modelsSample: disc.models.slice(0, 10).map(function (m) { return m.id; }), modelsErr: disc.error || '', checks: checks };
  }

  function syncModels(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    var snap = CloudKeyHubStoreS16.readVaultRaw(), active = (snap.keys || []).filter(function (r) { return r.enabled !== false && r.key; });
    var groqAdded = [], gemDisc = [];
    for (var i = 0; i < active.length; i++) {
      var r = active[i], kd = CloudKeyHubStoreS16.detectKind_(r.key);
      if (kd === 'GROQ' && !groqAdded.length) { var dg = discoverGroqLiveModels_(r.key); if (dg.ok && dg.models.length) groqAdded = dg.models; }
      else if (kd !== 'GROQ' && !gemDisc.length) { var dm = listAiStudioModels_(r.key); if (dm.ok && dm.models.length) gemDisc = dm.models; }
    }
    return CoreHub.withGradeLock(CoreHub.normalizeGrade(grade || 'SANDBOX'), function () {
      var v = CloudKeyHubStoreS16.readVaultRaw(), discoveredIds = [];
      if (groqAdded.length) v.groqLiveModels = groqAdded;
      if (gemDisc.length) {
        var famSeen = {}, deduped = [];
        gemDisc.sort(function (a, b) {
          var ra = CloudKeyHubStoreS16.tierMetaFor_(a.id).tierRank, rb = CloudKeyHubStoreS16.tierMetaFor_(b.id).tierRank;
          return ra - rb || a.id.length - b.id.length;
        });
        gemDisc.forEach(function (m) {
          var fk = modelFamilyKey_(m.id);
          if (!famSeen[fk]) { famSeen[fk] = true; deduped.push(labelAndTierFor_(m.id, m.displayName)); }
        });
        v.allDiscoveredModels = deduped.slice(0, 20);
        v.models = deduped.slice(0, 10);
        v.models.forEach(function (m) { discoveredIds.push(m.id); });
        v.modelsSynced = true;
      }
      CloudKeyHubStoreS16.writeVaultRaw(v);
      return { status: 'ok', groqModels: v.groqLiveModels, discoveredGeminiModels: discoveredIds, vault: CloudKeyHubStoreS16.buildPublicView(v) };
    });
  }

  function testRotation(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    var snap = CloudKeyHubStoreS16.readVaultRaw(), active = (snap.keys || []).filter(function (r) { return r.enabled !== false && r.key; });
    if (!active.length) return { status: 'error', message: 'Chưa có key nào đang bật!' };
    var groqs = active.filter(function (r) { return CloudKeyHubStoreS16.detectKind_(r.key) === 'GROQ'; });
    var gems = active.filter(function (r) { return CloudKeyHubStoreS16.detectKind_(r.key) !== 'GROQ'; });
    var win = null, tried = 0, lastErr = '';
    if (groqs.length) {
      var gRes = probeGroqColumn_(groqs.slice(0, 3), snap);
      for (var gi = 0; gi < Math.min(3, groqs.length); gi++) {
        tried++; var gc = gRes.cells[groqs[gi].id];
        if (gc && gc.status === 'OK') { win = { rec: groqs[gi], col: 'GROQ', cell: gc }; break; }
        if (gc) lastErr = groqs[gi].email + ' (GROQ): ' + gc.badge + ' ' + gc.message;
      }
    }
    if (!win && gems.length) {
      var mods = (snap.models || CloudKeyHubStoreS16.DEFAULT_MODELS).slice(0, 3);
      for (var mi = 0; mi < mods.length && !win; mi++) {
        var gmRes = probeGeminiColumn_(gems.slice(0, 4), mods[mi].id);
        for (var j = 0; j < Math.min(4, gems.length); j++) {
          tried++; var mc = gmRes[gems[j].id];
          if (mc && mc.status === 'OK') { win = { rec: gems[j], col: mods[mi].id, cell: mc }; break; }
          if (mc) lastErr = gems[j].email + ' (' + mods[mi].id + '): ' + mc.badge + ' ' + mc.message;
        }
      }
    }
    if (!win) return { status: 'error', tried: tried, message: 'Đã thử ' + tried + ' lượt đều bận/lỗi: ' + lastErr };
    return CoreHub.withGradeLock(CoreHub.normalizeGrade(grade || 'SANDBOX'), function () {
      var v = CloudKeyHubStoreS16.readVaultRaw();
      (v.keys || []).forEach(function (r) { if (r.id === win.rec.id) { r.uses = (parseInt(r.uses, 10) || 0) + 1; r.probe = r.probe || {}; r.probe[win.col] = win.cell; } });
      CloudKeyHubStoreS16.writeVaultRaw(v);
      return { status: 'ok', email: win.rec.email, masked_key: CloudKeyHubStoreS16.maskKey_(win.rec.key), gateway: win.cell.gateway, model: win.cell.model, ms: win.cell.ms, tried: tried, vault: CloudKeyHubStoreS16.buildPublicView(v) };
    });
  }

  function clearCooldowns(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    return CoreHub.withGradeLock(CoreHub.normalizeGrade(grade || 'SANDBOX'), function () {
      var v = CloudKeyHubStoreS16.readVaultRaw(), cleared = 0;
      (v.keys || []).forEach(function (r) {
        delete r.bestGw; var pr = r.probe || {};
        Object.keys(pr).forEach(function (k) { if (pr[k] && /^(RPM|RPD|LIMIT0|QUOTA_429|OVERLOAD|INVALID|ERR)$/.test(String(pr[k].status || ''))) { delete pr[k]; cleared++; } });
      });
      CloudKeyHubStoreS16.writeVaultRaw(v);
      return { status: 'ok', cleared: cleared, vault: CloudKeyHubStoreS16.buildPublicView(v) };
    });
  }

  return {
    inspectGoogleError_: inspectGoogleError_, classifyHttp_: classifyHttp_,
    probeColumn: probeColumn, probeBatch: probeBatch, inspectKey: inspectKey,
    syncModels: syncModels, testRotation: testRotation, clearCooldowns: clearCooldowns
  };
})();
