// =========================================================================
// FILE: 10D_Cloud_KeyHub_Probe.gs | S16 v3.25 — CLOUD LIVE PROBER (24/7 GAS)
// MO TA: 1. Soi LIVE tung cot Model bang UrlFetchApp.fetchAll (1 request/key
//           song song -> 0 tu ban 429 RPM, 0 timeout 35s, 0 giu ScriptLock!).
//        2. Tu dong do GET /openai/v1/models cho GROQ (het 404 gia!).
//        3. Tu dinh tuyen AQ. (VERTEX_V1 -> VERTEX_V1B1 -> AI_STUDIO) & AIza.
//        4. Ho tro model Thinking Gemini 3 (maxOutputTokens=64, nhan thought).
// =========================================================================

var CloudKeyHubProbeS16 = (function () {
  var GROQ_MODELS_URL = 'https://api.groq.com/openai/v1/models';
  var GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';
  var GROQ_PREFERRED = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'qwen/qwen3-32b', 'openai/gpt-oss-120b', 'meta-llama/llama-4-scout-17b-16e-instruct'];
  var GROQ_NON_CHAT_RX = /(?:whisper|tts|playai|orpheus|guard|safeguard|embed|audio|speech|moderation)/i;
  var LIMIT0_RX = /(?:limit:\s*0\b|"limit"\s*:\s*0|quota_limit_value["']?\s*[:=]\s*["']?0\b|free_tier.*\b0\b)/i;
  var RPD_RX = /(?:perday|per_day|per day|daily|requestsperday|tokens per day|rpd|tpd|exceeded your current quota)/i;

  function gatewayUrl_(gw, model, apiKey) {
    var base = gw === 'VERTEX_V1'
      ? 'https://aiplatform.googleapis.com/v1/publishers/google/models/'
      : (gw === 'VERTEX_V1B1'
        ? 'https://aiplatform.googleapis.com/v1beta1/publishers/google/models/'
        : 'https://generativelanguage.googleapis.com/v1beta/models/');
    return base + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(apiKey);
  }

  function parseErr_(raw) {
    var obj = CoreHub.safeJsonParse(raw, null);
    if (obj && obj.error && obj.error.message) {
      var extra = obj.error.details ? (' ' + JSON.stringify(obj.error.details).slice(0, 140)) : '';
      return String(obj.error.message + extra).replace(/\s+/g, ' ').trim().slice(0, 220);
    }
    return String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  }

  function classifyCode_(code, errMsg) {
    var low = String(errMsg || '').toLowerCase();
    if (code === 200) return { status: 'OK', badge: '200' };
    if (code === 500 || code === 502 || code === 503 || code === 504) return { status: 'OVERLOAD', badge: String(code) };
    if (code === 429) return LIMIT0_RX.test(low) ? { status: 'LIMIT0', badge: 'HẠN=0' } : (RPD_RX.test(low) ? { status: 'RPD', badge: 'RPD' } : { status: 'RPM', badge: 'RPM' });
    if (code === 401 || code === 403 || (code === 400 && /api key not valid|api_key_invalid|invalid api key/i.test(low))) return { status: 'INVALID', badge: String(code) };
    if (code === 404 || (code === 400 && /model.*(?:not found|decommissioned|does not exist)/i.test(low))) return { status: 'NOT_FOUND', badge: '404' };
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
    var txt = vis.length ? vis.join(' ').trim() : (th.length ? 'OK (thinking)' : 'OK');
    return { ok: true, text: txt };
  }

  function fetchBatchSafe_(reqs) {
    if (!reqs.length) return [];
    if (typeof UrlFetchApp.fetchAll === 'function') {
      try {
        return UrlFetchApp.fetchAll(reqs);
      } catch (eAll) {}
    }
    return reqs.map(function (r) {
      try {
        var opt = { method: r.method || 'post', muteHttpExceptions: true };
        if (r.contentType) opt.contentType = r.contentType;
        if (r.headers) opt.headers = r.headers;
        if (r.payload !== undefined) opt.payload = r.payload;
        return UrlFetchApp.fetch(r.url, opt);
      } catch (eOne) {
        return {
          getResponseCode: function () { return 0; },
          getContentText: function () { return String(eOne && eOne.message || eOne); }
        };
      }
    });
  }

  function discoverGroqLiveModels_(groqKey) {
    try {
      var resp = UrlFetchApp.fetch(GROQ_MODELS_URL, {
        method: 'get', muteHttpExceptions: true,
        headers: { Authorization: 'Bearer ' + groqKey, Accept: 'application/json' }
      });
      var code = resp.getResponseCode(), body = resp.getContentText();
      if (code !== 200) return { ok: false, code: code, models: [], error: parseErr_(body) };
      var data = (CoreHub.safeJsonParse(body, {}) || {}).data || [];
      var chat = data.map(function (m) { return String((m && m.id) || '').trim(); }).filter(function (id) { return id && !GROQ_NON_CHAT_RX.test(id); });
      var ranked = GROQ_PREFERRED.filter(function (p) { return chat.indexOf(p) >= 0; });
      chat.forEach(function (id) { if (ranked.indexOf(id) < 0) ranked.push(id); });
      return { ok: true, code: 200, models: ranked.slice(0, 8), error: '' };
    } catch (e) {
      return { ok: false, code: 0, models: [], error: String(e && e.message || e) };
    }
  }

  function probeGroqColumn_(groqRecs, vault) {
    var outMap = {}, liveModels = Array.isArray(vault.groqLiveModels) ? vault.groqLiveModels.slice() : [];
    for (var gi = 0; gi < Math.min(3, groqRecs.length); gi++) {
      var disc = discoverGroqLiveModels_(groqRecs[gi].key);
      if (disc.ok && disc.models.length) { liveModels = disc.models; break; }
    }
    var mdl = liveModels.length ? liveModels[0] : GROQ_PREFERRED[0];
    var payloadStr = JSON.stringify({ model: mdl, messages: [{ role: 'user', content: 'Reply OK' }], temperature: 0, max_tokens: 16 });
    var reqs = groqRecs.map(function (r) {
      return {
        url: GROQ_CHAT_URL, method: 'post', contentType: 'application/json', muteHttpExceptions: true,
        headers: { Authorization: 'Bearer ' + r.key, Accept: 'application/json' },
        payload: payloadStr
      };
    });
    var t0 = Date.now(), resps = fetchBatchSafe_(reqs), elapsed = Date.now() - t0;
    var nowStr = CoreHub.formatDateVN(new Date(), true);
    groqRecs.forEach(function (r, idx) {
      var resp = resps[idx], code = resp ? resp.getResponseCode() : 0, body = resp ? resp.getContentText() : '';
      var err = code === 200 ? ('Model sống: ' + mdl) : parseErr_(body);
      var cl = classifyCode_(code, err);
      outMap[r.id] = { status: cl.status, badge: cl.badge, code: code, gateway: 'GROQ', model: mdl, ms: elapsed, message: err.slice(0, 140), checked_at: nowStr };
    });
    return { cells: outMap, liveModels: liveModels };
  }

  function buildGeminiPayload_(modelId) {
    var isV3 = /gemini-3/i.test(String(modelId || ''));
    return JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: '1' }] }],
      generationConfig: { temperature: 0, maxOutputTokens: isV3 ? 32 : 16 }
    });
  }

  function gatewayOrderFor_(rec) {
    // Full 3-gateway list ['AI_STUDIO', 'VERTEX_V1', 'VERTEX_V1B1']: once bestGw is verified, run 1 SINGLE PASS (3x faster, 0 timeouts!)
    var allGws = ['AI_STUDIO', 'VERTEX_V1', 'VERTEX_V1B1'];
    var best = String((rec && rec.bestGw) || '').trim();
    if (best && allGws.indexOf(best) >= 0) return [best];
    // Brand-new key: try AI_STUDIO first, only fallback to VERTEX_V1 if 401/403 (never waste Pass 3 on 404!)
    return ['AI_STUDIO', 'VERTEX_V1'];
  }

  function probeGeminiColumn_(gemRecs, modelId) {
    var outMap = {}, payloadStr = buildGeminiPayload_(modelId), nowStr = CoreHub.formatDateVN(new Date(), true);
    var colStart = Date.now();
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
        var err = parseErr_(body), cl = classifyCode_(code, err);
        var prev = outMap[x.rec.id];
        if (!prev || /^(RPM|RPD|LIMIT0|OVERLOAD)$/.test(cl.status) || (prev.status === 'INVALID' && cl.status === 'NOT_FOUND')) {
          outMap[x.rec.id] = { status: cl.status, badge: cl.badge, code: code, gateway: gw, model: modelId, ms: ms, message: err.slice(0, 180), checked_at: nowStr };
        }
        // Only try alternate gateway on auth rejection (401/403) when bestGw is not yet known; 404/429/503 stops immediately!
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

    // Acquire ScriptLock ONLY for ~50ms merge & Drive write (NEVER during HTTP!)
    return CoreHub.withGradeLock(CoreHub.normalizeGrade(grade || 'SANDBOX'), function () {
      var v = CloudKeyHubStoreS16.readVaultRaw();
      if (newGroqModels) v.groqLiveModels = newGroqModels;
      (v.keys || []).forEach(function (r) {
        if (cellMap[r.id]) {
          if (!r.probe || typeof r.probe !== 'object') r.probe = {};
          r.probe[colId] = cellMap[r.id];
          if (colId !== 'GROQ' && cellMap[r.id].gateway && /^(OK|RPM|RPD|LIMIT0|OVERLOAD)$/.test(String(cellMap[r.id].status || ''))) {
            r.bestGw = cellMap[r.id].gateway;
          }
        }
      });
      v.lastProbeAt = CoreHub.formatDateVN(new Date(), true);
      CloudKeyHubStoreS16.writeVaultRaw(v);
      return { status: 'ok', column: colId, probedCount: Object.keys(cellMap).length, elapsedMs: Date.now() - colStartMs, vault: CloudKeyHubStoreS16.buildPublicView(v) };
    });
  }

  function syncModels(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    var snap = CloudKeyHubStoreS16.readVaultRaw();
    var active = (snap.keys || []).filter(function (r) { return r.enabled !== false && r.key; });
    var groqAdded = [], studioDisc = [];
    for (var i = 0; i < active.length; i++) {
      var r = active[i], kd = r.kind || CloudKeyHubStoreS16.detectKind_(r.key);
      if (kd === 'GROQ' && !groqAdded.length) {
        var dg = discoverGroqLiveModels_(r.key);
        if (dg.ok && dg.models.length) groqAdded = dg.models;
      } else if (kd !== 'GROQ' && !studioDisc.length) {
        try {
          var rs = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models?key=' + encodeURIComponent(r.key), { method: 'get', muteHttpExceptions: true });
          if (rs.getResponseCode() === 200) {
            ((CoreHub.safeJsonParse(rs.getContentText(), {}) || {}).models || []).forEach(function (m) {
              var nm = String(m.name || '').replace(/^models\//, '');
              if (/gemini-(?:2|3).*flash|gemma-(?:3|4)/i.test(nm) && studioDisc.indexOf(nm) < 0) studioDisc.push(nm);
            });
          }
        } catch (e) {}
      }
    }
    return CoreHub.withGradeLock(CoreHub.normalizeGrade(grade || 'SANDBOX'), function () {
      var v = CloudKeyHubStoreS16.readVaultRaw();
      if (groqAdded.length) v.groqLiveModels = groqAdded;
      var exist = {}; (v.models || []).forEach(function (m) { exist[m.id] = true; });
      var addedM = 0;
      studioDisc.slice(0, 4).forEach(function (nm) {
        if (!exist[nm]) {
          v.models.push({ id: nm, label: nm.replace(/^gemini-/, '').replace(/-preview$/, '').slice(0, 14), tier: /^gemma/i.test(nm) ? 'Tầng B' : 'Tầng A' });
          exist[nm] = true; addedM++;
        }
      });
      CloudKeyHubStoreS16.writeVaultRaw(v);
      return { status: 'ok', groqModels: v.groqLiveModels, addedGeminiModels: addedM, vault: CloudKeyHubStoreS16.buildPublicView(v) };
    });
  }

  function testRotation(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    var snap = CloudKeyHubStoreS16.readVaultRaw();
    var active = (snap.keys || []).filter(function (r) { return r.enabled !== false && r.key; });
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
      return {
        status: 'ok', email: win.rec.email, masked_key: CloudKeyHubStoreS16.maskKey_(win.rec.key),
        gateway: win.cell.gateway, model: win.cell.model, ms: win.cell.ms, tried: tried,
        vault: CloudKeyHubStoreS16.buildPublicView(v)
      };
    });
  }

  function clearCooldowns(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    return CoreHub.withGradeLock(CoreHub.normalizeGrade(grade || 'SANDBOX'), function () {
      var v = CloudKeyHubStoreS16.readVaultRaw(), cleared = 0;
      (v.keys || []).forEach(function (r) {
        delete r.bestGw; var pr = r.probe || {};
        Object.keys(pr).forEach(function (k) {
          if (pr[k] && /^(RPM|RPD|LIMIT0|OVERLOAD|INVALID|ERR)$/.test(String(pr[k].status || ''))) { delete pr[k]; cleared++; }
        });
      });
      CloudKeyHubStoreS16.writeVaultRaw(v);
      return { status: 'ok', cleared: cleared, vault: CloudKeyHubStoreS16.buildPublicView(v) };
    });
  }

  return {
    probeColumn: probeColumn, syncModels: syncModels,
    testRotation: testRotation, clearCooldowns: clearCooldowns
  };
})();
