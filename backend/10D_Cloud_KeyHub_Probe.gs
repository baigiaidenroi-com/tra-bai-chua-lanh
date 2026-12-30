// =========================================================================
// FILE: 10D_Cloud_KeyHub_Probe.gs | S16 v3.28 — FORENSIC CLOUD LIVE PROBER
// MO TA: 1. Phan tich NGUYEN VAN error.details (QuotaFailure.violations,
//           quotaId, quotaValue, RetryInfo.retryDelay) KHONG CAT CUT!
//        2. Phan loai 429 TRUNG THUC 100%: LIMIT0 (HẠN=0) | RPD | RPM | 429
//           (tuyet doi KHONG doan mo thanh RPM neu Google khong ghi PerMinute).
//        3. Dong bo model THAT tu GET /v1beta/models (0 token) & Soi Sau 1 Key.
// =========================================================================

var CloudKeyHubProbeS16 = (function () {
  var GROQ_MODELS_URL = 'https://api.groq.com/openai/v1/models';
  var GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';
  var GROQ_PREFERRED = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'qwen/qwen3-32b', 'openai/gpt-oss-120b', 'meta-llama/llama-4-scout-17b-16e-instruct'];
  var GROQ_NON_CHAT_RX = /(?:whisper|tts|playai|orpheus|guard|safeguard|embed|audio|speech|moderation)/i;
  var GEMINI_SKIP_RX = /(?:tts|image|live|embed|transcribe|robotics|audio|aqa|bison|gecko|imagen|veo|lyria|computer-use|decision|nano-banana|genie|research|neon|carbon|omni|-pro\b|gemini-2\.0|gemini-2-|gemini-1\.|^gemini-2\.5-flash$|^gemini-2\.5-flash-(?:preview|001)$)/i;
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
    var quotaIds = [], quotaMetrics = [], quotaVals = [], retryDelay = '', reason = '';

    var details = err && Array.isArray(err.details) ? err.details : [];
    details.forEach(function (d) {
      if (!d || typeof d !== 'object') return;
      if (d.retryDelay) retryDelay = String(d.retryDelay);
      if (d.reason) reason = String(d.reason);
      if (Array.isArray(d.violations)) {
        d.violations.forEach(function (v) {
          if (!v || typeof v !== 'object') return;
          if (v.quotaId) quotaIds.push(String(v.quotaId));
          if (v.quotaMetric) quotaMetrics.push(String(v.quotaMetric));
          if (v.quotaValue !== undefined && v.quotaValue !== null) quotaVals.push(String(v.quotaValue));
        });
      }
    });

    var fullSearch = [msg, gStatus, reason, quotaIds.join(' '), quotaMetrics.join(' '), quotaVals.join(' ')].join(' ');
    var tags = [];
    if (reason) tags.push('reason=' + reason);
    if (quotaIds.length) tags.push('quotaId=' + quotaIds[0]);
    if (quotaVals.length) tags.push('limit=' + quotaVals[0]);
    if (retryDelay) tags.push('retry=' + retryDelay);
    var summary = (tags.length ? ('[' + tags.join(' | ') + '] ') : '') + msg;
    return {
      msg: msg.slice(0, 220),
      summary: summary.slice(0, 260),
      fullSearch: fullSearch,
      quotaId: quotaIds[0] || '',
      quotaValue: quotaVals[0] || '',
      retryDelay: retryDelay,
      reason: reason,
      gStatus: gStatus
    };
  }

  function classifyHttp_(code, info) {
    var s = String((info && info.fullSearch) || '').toLowerCase();
    var qv = String((info && info.quotaValue) || '').trim();
    if (code === 200) return { status: 'OK', badge: '200' };
    if (code === 500 || code === 502 || code === 503 || code === 504) return { status: 'OVERLOAD', badge: String(code) };
    if (code === 429) {
      if (qv === '0' || /limit:\s*0\b|"limit"\s*:\s*0|quota_limit_value["']?\s*[:=]\s*["']?0\b/.test(s)) {
        return { status: 'LIMIT0', badge: 'HẠN=0' };
      }
      if (/perday|per_day|per day|\brpd\b|\btpd\b|daily|requestsperday|tokens per day/.test(s)) {
        return { status: 'RPD', badge: 'RPD' };
      }
      if (/perminute|per_minute|per minute|\brpm\b|\btpm\b|requestsperminute|tokens per minute/.test(s)) {
        return { status: 'RPM', badge: 'RPM' };
      }
      return { status: 'QUOTA_429', badge: '429' };
    }
    if (code === 401 || code === 403 || (code === 400 && /api key not valid|api_key_invalid|invalid api key/.test(s))) {
      return { status: 'INVALID', badge: String(code) };
    }
    if (code === 404 || (code === 400 && /model.*(?:not found|decommissioned|does not exist)/.test(s))) {
      return { status: 'NOT_FOUND', badge: '404' };
    }
    return { status: 'ERR', badge: String(code || 'ERR') };
  }

  function extractGeminiProbeOk_(rawBody) {
    var obj = CoreHub.safeJsonParse(rawBody, null);
    var cands = obj && obj.candidates;
    if (!Array.isArray(cands) || !cands.length) return { ok: false, text: '' };
    var parts = (cands[0].content && cands[0].content.parts) || [];
    var vis = [], th = [];
    parts.forEach(function (pt) {
      if (!pt || !pt.text) return;
      if (pt.thought === true) th.push(String(pt.text)); else vis.push(String(pt.text));
    });
    return { ok: true, text: vis.length ? vis.join(' ').trim() : (th.length ? 'OK (thinking)' : 'OK') };
  }

  function fetchBatchSafe_(reqs) {
    if (!reqs.length) return [];
    if (typeof UrlFetchApp.fetchAll === 'function') {
      try { return UrlFetchApp.fetchAll(reqs); } catch (eAll) {}
    }
    return reqs.map(function (r) {
      try {
        var opt = { method: r.method || 'post', muteHttpExceptions: true };
        if (r.contentType) opt.contentType = r.contentType;
        if (r.headers) opt.headers = r.headers;
        if (r.payload !== undefined) opt.payload = r.payload;
        return UrlFetchApp.fetch(r.url, opt);
      } catch (eOne) {
        return { getResponseCode: function () { return 0; }, getContentText: function () { return String(eOne && eOne.message || eOne); } };
      }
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
    } catch (e) {
      return { ok: false, code: 0, models: [], error: String(e && e.message || e) };
    }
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
        if (methods.indexOf('generateContent') < 0) return;
        if (!id || GEMINI_SKIP_RX.test(id) || !GEMINI_KEEP_RX.test(id)) return;
        out.push({ id: id, displayName: String(m.displayName || id), inputLimit: parseInt(m.inputTokenLimit, 10) || 0 });
      });
      return { ok: true, code: 200, totalRaw: rawMods.length, models: out, error: '' };
    } catch (e) {
      return { ok: false, code: 0, models: [], error: String(e && e.message || e) };
    }
  }

  function scoreModelPriority_(id) {
    var s = String(id || '').toLowerCase();
    if (s.indexOf('3.5-flash-lite') >= 0) return 10;
    if (s.indexOf('3.1-flash-lite') >= 0) return 11;
    if (s.indexOf('hydrogen') >= 0) return 14;
    if (s.indexOf('3.8-flash') >= 0) return 16;
    if (s.indexOf('3.6-flash') >= 0) return 18;
    if (s.indexOf('3-flash') >= 0) return 20;
    if (s.indexOf('gemma-4-31b') >= 0) return 22;
    if (s.indexOf('gemma-4-26b') >= 0) return 24;
    if (s.indexOf('helium') >= 0) return 26;
    if (s.indexOf('2.5-flash-lite') >= 0) return 28;
    return 50;
  }
  function modelFamilyKey_(id) {
    return String(id || '').toLowerCase().replace(/-(?:preview|latest|exp|it|001|002|09-2025|\d{4,8})$/g, '').replace(/-a\d+b$/g, '');
  }
  function labelAndTierFor_(id, disp) {
    var s = String(id || '').toLowerCase(), tier = '20/ngày';
    if (s.indexOf('gemma-4') >= 0) tier = '14.4K/ngày';
    else if (s.indexOf('3.5-flash-lite') >= 0 || s.indexOf('3.1-flash-lite') >= 0) tier = '500/ngày';
    var lbl = String(disp || id || '').replace(/^Gemini\s+/i, '').replace(/\s+Preview$/i, '').replace(/^gemini-/, '').replace(/-preview$/, '').replace(/-it$/, '').replace(/Flash Lite/i, 'Lite').replace(/flash-lite/i, 'Lite').replace(/flash/i, 'Flash').trim().slice(0, 14);
    return { id: id, label: lbl, tier: tier };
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

  function buildGeminiPayload_(modelId) {
    var isV3 = /gemini-(?:3|4|helium)/i.test(String(modelId || ''));
    return JSON.stringify({ contents: [{ role: 'user', parts: [{ text: '1' }] }], generationConfig: { temperature: 0, maxOutputTokens: isV3 ? 32 : 16 } });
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
      if (pass > 0 && (Date.now() - colStart) > 12000) break;
      var t0 = Date.now();
      var reqs = pending.map(function (x) {
        return { url: gatewayUrl_(x.gws[pass], modelId, x.rec.key), method: 'post', contentType: 'application/json', payload: payloadStr, muteHttpExceptions: true };
      });
      var resps = fetchBatchSafe_(reqs), nextPending = [];
      pending.forEach(function (x, i) {
        var resp = resps[i], code = resp ? resp.getResponseCode() : 0, body = resp ? resp.getContentText() : '';
        var gw = x.gws[pass], ms = Date.now() - t0;
        if (code === 200 && extractGeminiProbeOk_(body).ok) {
          outMap[x.rec.id] = { status: 'OK', badge: '200', code: 200, gateway: gw, model: modelId, ms: ms, message: 'OK (' + gw + ')', checked_at: nowStr };
          return;
        }
        var info = inspectGoogleError_(body), cl = classifyHttp_(code, info);
        var prev = outMap[x.rec.id];
        if (!prev || /^(RPM|RPD|LIMIT0|QUOTA_429|OVERLOAD)$/.test(cl.status) || (prev.status === 'INVALID' && cl.status === 'NOT_FOUND')) {
          outMap[x.rec.id] = {
            status: cl.status, badge: cl.badge, code: code, gateway: gw, model: modelId, ms: ms,
            quotaId: info.quotaId, quotaValue: info.quotaValue, retryDelay: info.retryDelay,
            message: info.summary.slice(0, 220), checked_at: nowStr
          };
        }
        if (cl.status === 'INVALID' && pass + 1 < x.gws.length) nextPending.push(x);
      });
      pending = nextPending;
    }
    return outMap;
  }

  function probeColumn(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    var colStartMs = Date.now(), colId = String(params.modelId || params.column || 'GROQ').trim();
    var snap = CloudKeyHubStoreS16.readVaultRaw();
    var active = (snap.keys || []).filter(function (r) { return r.enabled !== false && r.key; });
    var groqs = active.filter(function (r) { return CloudKeyHubStoreS16.detectKind_(r.key) === 'GROQ'; });
    var gems = active.filter(function (r) { return CloudKeyHubStoreS16.detectKind_(r.key) !== 'GROQ'; });

    var cellMap = {}, newGroqModels = null;
    if (colId === 'GROQ') {
      var gRes = probeGroqColumn_(groqs, snap);
      cellMap = gRes.cells;
      if (gRes.liveModels && gRes.liveModels.length) newGroqModels = gRes.liveModels;
    } else {
      cellMap = probeGeminiColumn_(gems, colId);
    }

    return CoreHub.withGradeLock(CoreHub.normalizeGrade(grade || 'SANDBOX'), function () {
      var v = CloudKeyHubStoreS16.readVaultRaw();
      if (newGroqModels) v.groqLiveModels = newGroqModels;
      (v.keys || []).forEach(function (r) {
        if (cellMap[r.id]) {
          if (!r.probe || typeof r.probe !== 'object') r.probe = {};
          r.probe[colId] = cellMap[r.id];
          if (colId !== 'GROQ' && cellMap[r.id].gateway && /^(OK|RPM|RPD|LIMIT0|QUOTA_429|OVERLOAD)$/.test(String(cellMap[r.id].status || ''))) {
            r.bestGw = cellMap[r.id].gateway;
          }
        }
      });
      v.lastProbeAt = CoreHub.formatDateVN(new Date(), true);
      CloudKeyHubStoreS16.writeVaultRaw(v);
      return { status: 'ok', column: colId, probedCount: Object.keys(cellMap).length, elapsedMs: Date.now() - colStartMs, vault: CloudKeyHubStoreS16.buildPublicView(v) };
    });
  }

  function inspectKey(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    var kid = String(params.id || '').trim(), v = CloudKeyHubStoreS16.readVaultRaw(), rec = null;
    (v.keys || []).forEach(function (r) { if (r.id === kid) rec = r; });
    if (!rec) return { status: 'error', message: 'Không tìm thấy key cần soi sâu!' };
    var kind = CloudKeyHubStoreS16.detectKind_(rec.key);
    if (kind === 'GROQ') {
      var dg = discoverGroqLiveModels_(rec.key);
      var gCell = probeGroqColumn_([rec], v).cells[rec.id];
      return { status: 'ok', email: rec.email, kind: 'GROQ', modelsCount: dg.models.length, modelsSample: dg.models.slice(0, 6), checks: [{ gateway: 'GROQ', code: gCell.code, status: gCell.status, detail: gCell.message }] };
    }
    var disc = listAiStudioModels_(rec.key);
    var testModel = String(params.modelId || 'gemini-3.5-flash-lite');
    var payloadStr = buildGeminiPayload_(testModel);
    var resps = fetchBatchSafe_([
      { url: gatewayUrl_('AI_STUDIO', testModel, rec.key), method: 'post', contentType: 'application/json', payload: payloadStr, muteHttpExceptions: true },
      { url: gatewayUrl_('VERTEX_V1', testModel, rec.key), method: 'post', contentType: 'application/json', payload: payloadStr, muteHttpExceptions: true }
    ]);
    var checks = ['AI_STUDIO', 'VERTEX_V1'].map(function (gw, idx) {
      var rp = resps[idx], code = rp ? rp.getResponseCode() : 0, body = rp ? rp.getContentText() : '';
      var info = code === 200 ? { summary: 'HTTP 200 OK — Key sống hoàn toàn trên ' + gw } : inspectGoogleError_(body);
      var cl = classifyHttp_(code, info);
      return { gateway: gw, model: testModel, code: code, status: cl.status, badge: cl.badge, quotaId: info.quotaId || '', quotaValue: info.quotaValue || '', retryDelay: info.retryDelay || '', detail: info.summary };
    });
    return {
      status: 'ok', email: rec.email, kind: kind, masked_key: CloudKeyHubStoreS16.maskKey_(rec.key),
      aiStudioModelsOk: disc.ok, aiStudioModelsCount: disc.models.length,
      modelsSample: disc.models.slice(0, 10).map(function (m) { return m.id; }),
      modelsErr: disc.error || '', checks: checks
    };
  }

  function syncModels(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    var snap = CloudKeyHubStoreS16.readVaultRaw(), active = (snap.keys || []).filter(function (r) { return r.enabled !== false && r.key; });
    var groqAdded = [], gemDisc = [];
    for (var i = 0; i < active.length; i++) {
      var r = active[i], kd = CloudKeyHubStoreS16.detectKind_(r.key);
      if (kd === 'GROQ' && !groqAdded.length) {
        var dg = discoverGroqLiveModels_(r.key);
        if (dg.ok && dg.models.length) groqAdded = dg.models;
      } else if (kd !== 'GROQ' && !gemDisc.length) {
        var dm = listAiStudioModels_(r.key);
        if (dm.ok && dm.models.length) gemDisc = dm.models;
      }
    }
    return CoreHub.withGradeLock(CoreHub.normalizeGrade(grade || 'SANDBOX'), function () {
      var v = CloudKeyHubStoreS16.readVaultRaw();
      if (groqAdded.length) v.groqLiveModels = groqAdded;
      var discoveredIds = [];
      if (gemDisc.length) {
        gemDisc.sort(function (a, b) { return scoreModelPriority_(a.id) - scoreModelPriority_(b.id) || a.id.length - b.id.length; });
        var famSeen = {}, deduped = [];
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
    if (!active.length) return { status: 'error', message: 'Chưa có key nào đang bật trong Cloud Key Hub!' };
    var groqs = active.filter(function (r) { return CloudKeyHubStoreS16.detectKind_(r.key) === 'GROQ'; });
    var gems = active.filter(function (r) { return CloudKeyHubStoreS16.detectKind_(r.key) !== 'GROQ'; });
    var win = null, tried = 0, lastErr = '';

    if (groqs.length) {
      var gRes = probeGroqColumn_(groqs.slice(0, 3), snap);
      for (var gi = 0; gi < Math.min(3, groqs.length); gi++) {
        tried++;
        var gc = gRes.cells[groqs[gi].id];
        if (gc && gc.status === 'OK') { win = { rec: groqs[gi], col: 'GROQ', cell: gc }; break; }
        if (gc) lastErr = groqs[gi].email + ' (GROQ): ' + gc.badge + ' ' + gc.message;
      }
    }
    if (!win && gems.length) {
      var mods = (snap.models || CloudKeyHubStoreS16.DEFAULT_MODELS).slice(0, 3);
      for (var mi = 0; mi < mods.length && !win; mi++) {
        var gmRes = probeGeminiColumn_(gems.slice(0, 4), mods[mi].id);
        for (var j = 0; j < Math.min(4, gems.length); j++) {
          tried++;
          var mc = gmRes[gems[j].id];
          if (mc && mc.status === 'OK') { win = { rec: gems[j], col: mods[mi].id, cell: mc }; break; }
          if (mc) lastErr = gems[j].email + ' (' + mods[mi].id + '): ' + mc.badge + ' ' + mc.message;
        }
      }
    }
    if (!win) return { status: 'error', tried: tried, message: 'Đã thử ' + tried + ' lượt đều bận/lỗi. Chi tiết: ' + lastErr };
    return CoreHub.withGradeLock(CoreHub.normalizeGrade(grade || 'SANDBOX'), function () {
      var v = CloudKeyHubStoreS16.readVaultRaw();
      (v.keys || []).forEach(function (r) {
        if (r.id === win.rec.id) {
          r.uses = (parseInt(r.uses, 10) || 0) + 1;
          if (!r.probe) r.probe = {};
          r.probe[win.col] = win.cell;
        }
      });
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
        Object.keys(pr).forEach(function (k) {
          if (pr[k] && /^(RPM|RPD|LIMIT0|QUOTA_429|OVERLOAD|INVALID|ERR)$/.test(String(pr[k].status || ''))) { delete pr[k]; cleared++; }
        });
      });
      CloudKeyHubStoreS16.writeVaultRaw(v);
      return { status: 'ok', cleared: cleared, vault: CloudKeyHubStoreS16.buildPublicView(v) };
    });
  }

  return {
    inspectGoogleError_: inspectGoogleError_, classifyHttp_: classifyHttp_,
    probeColumn: probeColumn, inspectKey: inspectKey, syncModels: syncModels,
    testRotation: testRotation, clearCooldowns: clearCooldowns
  };
})();
