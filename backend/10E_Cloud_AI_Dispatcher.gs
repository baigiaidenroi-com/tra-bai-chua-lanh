// =========================================================================
// FILE: 10E_Cloud_AI_Dispatcher.gs | S16 v3.64 — CLOUD AI RERUN & DRIVE LIVE
// MO TA: 1. Luu tru ban nang cap cau hoi TS10 LIVE tren Google Drive
//           (04_DRIVE_JSON_VAULT/TS10_LIVE_OVERRIDES.json) + CacheService RAM:
//           -> Hoc sinh LUON nhan ban moi nhat tu Drive (0 lo ten model AI!).
//           -> T1, T2, T11 thay ro ai_model, ai_tier, lich su & co nut Hoan tac.
//        2. Chay lai AI KHONG GHI DE (tra ve candidate de so sanh SONG SONG)
//           cho ca TS10 lan Cham Anh Viet Phat, chi luu Drive khi thay chon Save!
// =========================================================================

var CloudAiDispatcherS16 = (function () {
  var GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';
  var OV_FILENAME = 'TS10_LIVE_OVERRIDES.json';
  var OV_CACHE_KEY = 'S16_TS10_LIVE_OV_V1';
  var INSPECTOR_RX = /^(T1|T2|T11)$/i;

  function isInspector_(params) {
    if (S16Security.isAdmin(params && params.adminToken)) return true;
    return INSPECTOR_RX.test(String((params && params.studentId) || '').trim());
  }

  function getVaultDir_() {
    return CoreHub.getOrCreateFolder(CoreHub.getRootFolder(), S16_META.vaultFolderName);
  }

  function readOverridesRaw_() {
    try {
      var cached = CacheService.getScriptCache().get(OV_CACHE_KEY);
      if (cached) {
        var cObj = CoreHub.safeJsonParse(cached, null);
        if (cObj && typeof cObj === 'object' && cObj.items) return cObj;
      }
    } catch (eC) {}
    try {
      var dir = getVaultDir_(), it = dir.getFilesByName(OV_FILENAME);
      if (!it.hasNext()) return { schema: 'S16_TS10_LIVE_OVERRIDES_V1', version: 0, updatedAtVN: '', items: {} };
      var parsed = CoreHub.safeJsonParse(it.next().getBlob().getDataAsString('UTF-8'), null);
      if (parsed && typeof parsed === 'object' && parsed.items) {
        try {
          var rawS = JSON.stringify(parsed);
          if (rawS.length < 90000) CacheService.getScriptCache().put(OV_CACHE_KEY, rawS, 600);
        } catch (eP) {}
        return parsed;
      }
    } catch (eR) {}
    return { schema: 'S16_TS10_LIVE_OVERRIDES_V1', version: 0, updatedAtVN: '', items: {} };
  }

  function writeOverridesRaw_(obj) {
    obj.schema = 'S16_TS10_LIVE_OVERRIDES_V1';
    obj.version = Date.now();
    obj.updatedAtVN = CoreHub.formatDateVN(new Date(), true);
    var dir = getVaultDir_(), it = dir.getFilesByName(OV_FILENAME);
    while (it.hasNext()) { try { it.next().setTrashed(true); } catch (e) {} }
    var rawS = JSON.stringify(obj);
    dir.createFile(OV_FILENAME, rawS);
    try {
      CacheService.getScriptCache().remove(OV_CACHE_KEY);
      if (rawS.length < 90000) CacheService.getScriptCache().put(OV_CACHE_KEY, rawS, 600);
    } catch (eC) {}
    return obj;
  }

  function getLiveOverridesForClient(isInspector) {
    var raw = readOverridesRaw_(), items = raw.items || {}, out = {};
    Object.keys(items).forEach(function (k) {
      var r = items[k];
      if (!r || typeof r !== 'object') return;
      var clean = {};
      ['prompt', 'answer', 'explain_vi', 'formula', 'trap_note', 'evidence_quote'].forEach(function (f) {
        if (r[f] !== undefined && r[f] !== null && String(r[f]).trim() !== '') clean[f] = String(r[f]);
      });
      if (r.source_citation !== undefined && r.source_citation !== null) clean.source_citation = String(r.source_citation).trim();
      if (Array.isArray(r.ipa) && r.ipa.length === 4) clean.ipa = r.ipa;
      if (Array.isArray(r.accepted_answers) && r.accepted_answers.length) clean.accepted_answers = r.accepted_answers;
      if (r.id) clean.id = String(r.id);
      if (r.q_hash) clean.q_hash = String(r.q_hash);
      if (r.topic) clean.topic = String(r.topic);
      if (isInspector) {
        if (r.ai_model) clean.ai_model = String(r.ai_model);
        if (r.ai_tier) clean.ai_tier = String(r.ai_tier);
        if (r.ai_gateway) clean.ai_gateway = String(r.ai_gateway);
        if (r.ai_updated_at) clean.ai_updated_at = String(r.ai_updated_at);
        if (r.flagged) clean.flagged = true;
        if (Array.isArray(r.history) && r.history.length) clean.history = r.history;
      }
      if (Object.keys(clean).length) out[k] = clean;
    });
    return { version: raw.version || 0, updatedAtVN: raw.updatedAtVN || '', count: Object.keys(out).length, items: out };
  }

  function getLiveOverrides(grade, params) {
    return { status: 'ok', liveOverrides: getLiveOverridesForClient(isInspector_(params)) };
  }

  function saveTs10Override(grade, params) {
    if (!isInspector_(params)) return { status: 'error', authRequired: true, message: 'Chỉ T1, T2 hoặc Admin T11 được lưu bản nâng cấp lên Drive!' };
    var entries = Array.isArray(params.entries) ? params.entries : (params.entry ? [params.entry] : []);
    if (!entries.length) return { status: 'error', message: 'Thiếu dữ liệu câu hỏi cần lưu!' };
    return CoreHub.withGradeLock(CoreHub.normalizeGrade(grade || 'SANDBOX'), function () {
      var ov = readOverridesRaw_(), saved = 0, nowStr = CoreHub.formatDateVN(new Date(), true);
      entries.slice(0, 30).forEach(function (en) {
        if (!en || typeof en !== 'object') return;
        var key = String(en.q_hash || en.id || '').trim().slice(0, 48);
        if (!key) return;
        var prev = ov.items[key] || null;
        var hist = (prev && Array.isArray(prev.history)) ? prev.history.slice(0, 2) : [];
        if (prev && (prev.explain_vi || prev.answer)) {
          hist.unshift({
            savedAt: prev.ai_updated_at || nowStr, ai_model: prev.ai_model || 'Bản trước', ai_tier: prev.ai_tier || '',
            answer: prev.answer || '', explain_vi: prev.explain_vi || '', formula: prev.formula || '',
            trap_note: prev.trap_note || '', evidence_quote: prev.evidence_quote || '', ipa: prev.ipa || null
          });
        }
        var rec = Object.assign({}, prev || {}, {
          id: String(en.id || (prev && prev.id) || '').slice(0, 48),
          q_hash: String(en.q_hash || (prev && prev.q_hash) || '').slice(0, 48),
          topic: String(en.topic || (prev && prev.topic) || '').slice(0, 8),
          ai_model: String(en.ai_model || (prev && prev.ai_model) || 'Manual').slice(0, 80),
          ai_tier: String(en.ai_tier || (prev && prev.ai_tier) || '').slice(0, 16),
          ai_gateway: String(en.ai_gateway || (prev && prev.ai_gateway) || 'DRIVE_LIVE').slice(0, 32),
          ai_updated_at: nowStr,
          flagged: false,
          history: hist.slice(0, 3)
        });
        ['prompt', 'answer', 'explain_vi', 'formula', 'trap_note', 'evidence_quote', 'source_citation'].forEach(function (f) {
          if (en[f] !== undefined && en[f] !== null) rec[f] = String(en[f]).trim().slice(0, 2500);
        });
        if (Array.isArray(en.ipa) && en.ipa.length === 4) rec.ipa = en.ipa.map(function (x) { return String(x || '').trim().slice(0, 64); });
        if (Array.isArray(en.accepted_answers) && en.accepted_answers.length) rec.accepted_answers = en.accepted_answers.slice(0, 8).map(function (x) { return String(x || '').trim().slice(0, 240); });
        ov.items[key] = rec;
        saved++;
      });
      writeOverridesRaw_(ov);
      return { status: 'ok', savedCount: saved, liveOverrides: getLiveOverridesForClient(true) };
    });
  }

  function rollbackTs10Override(grade, params) {
    if (!isInspector_(params)) return { status: 'error', authRequired: true, message: 'Chỉ T1, T2 hoặc Admin T11 được hoàn tác!' };
    var key = String(params.key || params.q_hash || params.id || '').trim();
    var toOrigin = params.toOrigin === true || params.toOrigin === '1';
    if (!key) return { status: 'error', message: 'Thiếu mã câu hỏi cần hoàn tác!' };
    return CoreHub.withGradeLock(CoreHub.normalizeGrade(grade || 'SANDBOX'), function () {
      var ov = readOverridesRaw_(), cur = ov.items[key];
      if (!cur) return { status: 'error', message: 'Câu hỏi này đang dùng bản gốc, chưa có bản lưu trên Drive!' };
      if (toOrigin || !Array.isArray(cur.history) || !cur.history.length) {
        delete ov.items[key];
        writeOverridesRaw_(ov);
        return { status: 'ok', mode: 'ORIGIN', message: 'Đã hoàn tác về bản gốc ban đầu!', liveOverrides: getLiveOverridesForClient(true) };
      }
      var prev = cur.history.shift();
      ['answer', 'explain_vi', 'formula', 'trap_note', 'evidence_quote'].forEach(function (f) { if (prev[f] !== undefined) cur[f] = prev[f]; });
      if (Array.isArray(prev.ipa) && prev.ipa.length === 4) cur.ipa = prev.ipa;
      cur.ai_model = prev.ai_model || 'Bản trước';
      cur.ai_tier = prev.ai_tier || '';
      cur.ai_updated_at = CoreHub.formatDateVN(new Date(), true) + ' (Hoàn tác)';
      ov.items[key] = cur;
      writeOverridesRaw_(ov);
      return { status: 'ok', mode: 'PREV', message: 'Đã khôi phục về phiên bản trước đó trên Drive!', liveOverrides: getLiveOverridesForClient(true) };
    });
  }

  function toggleFlagTs10Question(grade, params) {
    if (!isInspector_(params)) return { status: 'error', authRequired: true, message: 'Chỉ T1, T2 hoặc Admin T11 được gắn cờ!' };
    var key = String(params.key || params.q_hash || params.id || '').trim();
    if (!key) return { status: 'error', message: 'Thiếu mã câu hỏi!' };
    return CoreHub.withGradeLock(CoreHub.normalizeGrade(grade || 'SANDBOX'), function () {
      var ov = readOverridesRaw_(), cur = ov.items[key] || { id: String(params.id || ''), q_hash: String(params.q_hash || ''), topic: String(params.topic || '') };
      cur.flagged = !cur.flagged;
      ov.items[key] = cur;
      writeOverridesRaw_(ov);
      return { status: 'ok', key: key, flagged: cur.flagged, liveOverrides: getLiveOverridesForClient(true) };
    });
  }

  function getPublicModelCatalog(grade, params) {
    if (!isInspector_(params)) return { status: 'error', authRequired: true, message: 'Chỉ tài khoản quản lý (T1, T2, T11) mới được xem danh mục AI.' };
    var v = CloudKeyHubStoreS16.readVaultRaw();
    return { status: 'ok', routing_mode: v.routingMode || 'SAVE_GEMINI_GROQ_FIRST', task_models: v.taskModels || {}, catalog: CloudKeyHubStoreS16.buildAllModelsCatalog_(v) };
  }

  function callGroqJson_(apiKey, model, sysInst, promptText) {
    var t0 = Date.now();
    var resp = UrlFetchApp.fetch(GROQ_CHAT_URL, {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + apiKey, Accept: 'application/json' },
      payload: JSON.stringify({ model: model, temperature: 0.1, max_tokens: 950, messages: [{ role: 'system', content: sysInst }, { role: 'user', content: promptText }] })
    });
    var code = resp.getResponseCode(), txt = resp.getContentText(), ms = Date.now() - t0;
    if (code !== 200) return { ok: false, code: code, ms: ms, message: 'Groq HTTP ' + code + ': ' + txt.slice(0, 120) };
    var obj = CoreHub.safeJsonParse(txt, {}), ch = obj && obj.choices && obj.choices[0];
    var raw = String((ch && ch.message && ch.message.content) || '').replace(/<think>[\s\S]*?<\/think>\s*/gi, '').trim();
    var clean = raw.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
    var parsed = CoreHub.safeJsonParse(clean, null);
    if (!parsed) { var m = clean.match(/\{[\s\S]*\}/); if (m) parsed = CoreHub.safeJsonParse(m[0], null); }
    if (!parsed) return { ok: false, code: 200, ms: ms, message: 'Groq trả JSON không hợp lệ.' };
    return { ok: true, provider: 'GROQ', gateway: 'GROQ', model: 'groq:' + model, tierCode: 'GROQ', ms: ms, data: parsed };
  }

  function callGeminiJson_(apiKey, model, sysInst, promptText, bestGw) {
    var isGemma = /^gemma/i.test(model), genCfg = { temperature: 0.1, maxOutputTokens: 1200 };
    if (!isGemma) genCfg.responseMimeType = 'application/json';
    var payload = { contents: [{ role: 'user', parts: [{ text: isGemma ? (sysInst + '\n\n' + promptText) : promptText }] }], generationConfig: genCfg };
    if (!isGemma && sysInst) payload.systemInstruction = { parts: [{ text: sysInst }] };
    var gws = bestGw ? [bestGw, 'AI_STUDIO', 'VERTEX_V1'] : ['AI_STUDIO', 'VERTEX_V1'], seen = {}, lastErr = '';
    for (var gi = 0; gi < gws.length; gi++) {
      var gw = gws[gi]; if (!gw || seen[gw]) continue; seen[gw] = true;
      var base = gw === 'VERTEX_V1' ? 'https://aiplatform.googleapis.com/v1/publishers/google/models/' : 'https://generativelanguage.googleapis.com/v1beta/models/';
      var t0 = Date.now(), resp = UrlFetchApp.fetch(base + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(apiKey), { method: 'post', contentType: 'application/json', muteHttpExceptions: true, payload: JSON.stringify(payload) });
      var code = resp.getResponseCode(), body = resp.getContentText(), ms = Date.now() - t0;
      if (code === 200) {
        var obj = CoreHub.safeJsonParse(body, {}), parts = (obj && obj.candidates && obj.candidates[0] && obj.candidates[0].content && obj.candidates[0].content.parts) || [];
        var vis = parts.filter(function (pt) { return pt && pt.text && pt.thought !== true; }).map(function (pt) { return pt.text; }).join('').trim();
        var clean = vis.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
        var parsed = CoreHub.safeJsonParse(clean, null);
        if (!parsed) { var m = clean.match(/\{[\s\S]*\}/); if (m) parsed = CoreHub.safeJsonParse(m[0], null); }
        if (parsed) return { ok: true, provider: 'GEMINI', gateway: gw, model: model, tierCode: CloudKeyHubStoreS16.tierMetaFor_(model).tierCode, ms: ms, data: parsed };
        lastErr = 'JSON rỗng (' + model + ')';
      } else { lastErr = gw + ' HTTP ' + code; if (code === 429 || code === 503) break; }
    }
    return { ok: false, message: lastErr || 'Gemini lỗi' };
  }

  function sortHealthyPool_(recs, modelId) {
    var score = function (r) {
      var pr = (r && r.probe) || {}, c = pr[modelId] || pr.GROQ;
      if (c && c.status === 'OK') return 0;
      var ks = Object.keys(pr);
      if (!ks.length) return 2;
      if (ks.some(function (m) { return pr[m] && pr[m].status === 'OK'; })) return 1;
      if (ks.some(function (m) { return pr[m] && (pr[m].status === 'LIMIT0' || pr[m].status === 'INVALID'); })) return 8;
      return 4;
    };
    var arr = recs.slice().sort(function (a, b) { return score(a) - score(b); });
    var good = arr.filter(function (r) { return score(r) < 8; });
    return good.length ? good : arr;
  }

  function invokeSmartTextJson_(taskId, sysInst, promptText, overrideModel) {
    var v = CloudKeyHubStoreS16.readVaultRaw(), order = CloudKeyHubStoreS16.getTaskModelOrder(taskId, overrideModel);
    var active = (v.keys || []).filter(function (r) { return r.enabled !== false && r.key; });
    var groqs = active.filter(function (r) { return CloudKeyHubStoreS16.detectKind_(r.key) === 'GROQ'; });
    var gems = active.filter(function (r) { return CloudKeyHubStoreS16.detectKind_(r.key) !== 'GROQ'; });
    var isStrictOv = !!(overrideModel && overrideModel !== 'AUTO' && overrideModel !== 'GROQ_AUTO');
    function tryProv_(prov, models, strictOne) {
      var rawPool = prov === 'GROQ' ? groqs : gems, errs = [];
      if (!rawPool.length) return { ok: false, message: 'Chưa có key ' + prov + ' đang bật.' };
      var mCap = strictOne ? 1 : Math.min(3, models.length);
      for (var mi = 0; mi < mCap; mi++) {
        var pool = sortHealthyPool_(rawPool, models[mi]);
        for (var ki = 0; ki < Math.min(6, pool.length); ki++) {
          var rec = pool[ki], res = prov === 'GROQ' ? callGroqJson_(rec.key, models[mi], sysInst, promptText) : callGeminiJson_(rec.key, models[mi], sysInst, promptText, rec.bestGw);
          if (res.ok) { res.keyEmail = rec.email; return res; }
          errs.push(models[mi] + ': ' + res.message);
        }
      }
      return { ok: false, message: errs.slice(0, 2).join(' | ') };
    }
    var r1 = tryProv_(order.provider, order.models, isStrictOv);
    if (r1.ok) return r1;
    if (!isStrictOv) {
      var r2 = tryProv_(order.fallbackProvider, order.fallbackModels, false);
      if (r2.ok) return r2;
      return { ok: false, message: r1.message + ' || ' + r2.message };
    }
    return { ok: false, message: 'Model ' + overrideModel + ' đang bận/lỗi (' + r1.message + '). Hãy chọn model xanh khác hoặc AUTO!' };
  }

  function rerunTs10Question(grade, params) {
    if (!isInspector_(params)) return { status: 'error', authRequired: true, message: 'Chỉ T1, T2 hoặc Admin T11 được dùng AI Chạy Lại!' };
    var q = params && params.question;
    if (!q || typeof q !== 'object') return { status: 'error', message: 'Thiếu dữ liệu câu hỏi TS10!' };
    var tid = String(q.topic || '03'), ov = String(params.overrideModel || 'AUTO').trim();
    var sys = 'Ban la giao vien Tieng Anh chuyen luyen thi vao lop 10 TP.HCM (Global Success). Chi tra ve 1 JSON Object hop le, KHONG markdown thua.';
    var reqF = ['"answer": "Dap an chuan (A/B/C/D hoac tu/cau dap an)"', '"explain_vi": "Giai thich ro rang, de hieu bang tieng Viet co dau (2-3 cau)"', '"formula": "Cong thuc / quy tac ngan gon"', '"trap_note": "Bay thuong gap cua So GD (1 cau ngan)"'];
    if (tid === '01' || tid === '02') reqF.push('"ipa": ["/phien-am-A/", "/phien-am-B/", "/phien-am-C/", "/phien-am-D/"]');
    if (tid === '05' || tid === '06' || tid === '08') reqF.push('"evidence_quote": "Trich dan NGUYEN VAN 1 cau tu passage chung minh dap an"');
    var prompt = 'Hay kiem tra ky dap an & nang cap loi giai cho cau hoi TS10 (Chuyen de ' + tid + ', Lv' + (q.level || 1) + '):\nPrompt: ' + String(q.prompt || '') + '\n' + (Array.isArray(q.options) && q.options.length ? ('Options: ' + JSON.stringify(q.options) + '\n') : '') + (q.passage ? ('Passage: ' + String(q.passage).slice(0, 1500) + '\n') : '') + 'Answer hien tai: ' + String(q.answer || '') + '\nTra ve duy nhat JSON: { ' + reqF.join(', ') + ' }';
    var ai = invokeSmartTextJson_('AUDIT_SURGICAL_REPAIR', sys, prompt, ov);
    if (!ai.ok) return { status: 'error', message: ai.message };
    var d = ai.data || {}, nowStr = CoreHub.formatDateVN(new Date(), true);
    var cand = {
      answer: String(d.answer || q.answer || '').trim(), explain_vi: String(d.explain_vi || q.explain_vi || '').trim(),
      formula: String(d.formula || q.formula || '').trim(), trap_note: String(d.trap_note || q.trap_note || '').trim(),
      ai_model: ai.model, ai_tier: ai.tierCode, ai_gateway: ai.gateway, ai_updated_at: nowStr
    };
    if ((tid === '01' || tid === '02') && Array.isArray(d.ipa) && d.ipa.length === 4) cand.ipa = d.ipa.map(function (x) { return String(x || '').trim(); });
    if ((tid === '05' || tid === '06' || tid === '08') && d.evidence_quote) cand.evidence_quote = String(d.evidence_quote).trim();
    return { status: 'ok', candidate: cand, model: ai.model, tierCode: ai.tierCode, gateway: ai.gateway, ms: ai.ms, email: ai.keyEmail || '', checked_at: nowStr };
  }

  function rerunPenaltySubmission(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    var g = CoreHub.normalizeGrade(grade), gSS = CoreHub.getGradeSS(g), evId = String(params.eventId || '').trim(), ov = String(params.overrideModel || 'AUTO').trim();
    var targetEv = PvPS16.readEvents(gSS).find(function (e) { return e && e.id === evId && e.type === 'PENALTY_SUBMIT'; });
    if (!targetEv) return { status: 'error', message: 'Không tìm thấy bài nộp phạt: ' + evId };
    var pl = targetEv.payload || {}, sid = String(targetEv.sender || '').trim(), uN = parseInt(pl.unit, 10) || 7;
    var imgs = [];
    (Array.isArray(pl.photos) ? pl.photos : []).slice(0, 6).forEach(function (ph) {
      if (!ph || !ph.fileId) return;
      try { var bl = DriveApp.getFileById(ph.fileId).getBlob(); imgs.push({ mimeType: bl.getContentType() || 'image/jpeg', data: Utilities.base64Encode(bl.getBytes()) }); } catch (eF) {}
    });
    if (!imgs.length) return { status: 'error', message: 'Không đọc được ảnh bài nộp trên Drive!' };
    if (!PenaltyAiS16.hasGeminiKey()) return { status: 'error', message: 'Chưa có Gemini API Key nào đang bật!' };
    var tasks = StudentPenaltyS16.getStudentTasks(g, sid), uObj = (tasks.units || []).find(function (x) { return Number(x.unit) === uN; }) || { errors: [] };
    var reqCount = parseInt(pl.reqCount, 10) || 5, wlArr = (uObj.errors && uObj.errors.length) ? uObj.errors : (pl.items || []);
    var wl = wlArr.map(function (w, i) { return (i + 1) + '. "' + (w.en || '') + '" (' + (w.vn || '') + ')'; }).join('\n');
    var strictness = parseInt(SchemaManager.readGlobalRules(false).PENALTY_STRICTNESS, 10) === 2 ? 2 : 1;
    var sName = pl.studentName || sid;
    var prompt = PenaltyAiS16.buildGradingPrompt({ studentName: sName, sid: sid, unit: uN, reqCount: reqCount, imgCount: imgs.length, wordCount: wlArr.length || 1, strictness: strictness, wordLines: wl });
    var t0 = Date.now(), aiRes = PenaltyAiS16.callGeminiVision(PenaltyAiS16.getApiKey(), prompt, imgs, ov);
    if (!aiRes.ok) return { status: 'error', message: 'Lỗi AI Chạy Lại (' + ov + '): ' + aiRes.message };
    var rep = PenaltyAiS16.evaluateVerdict(aiRes.data, sName, uN, reqCount, strictness, '');
    return { status: 'ok', eventId: evId, ms: Date.now() - t0, model: aiRes.model, tierCode: CloudKeyHubStoreS16.tierMetaFor_(aiRes.model).tierCode, candidate: { model: aiRes.model, passed: rep.overallPass === true, verdictTier: rep.verdictTier, legibilityScore: rep.legibilityScore, summary: rep.summary, items: rep.items } };
  }

  function commitPenaltyRerun(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    var g = CoreHub.normalizeGrade(grade), gSS = CoreHub.getGradeSS(g), evId = String(params.eventId || '').trim(), cand = params.candidate;
    if (!evId || !cand || typeof cand !== 'object') return { status: 'error', message: 'Thiếu dữ liệu bản chấm cần lưu!' };
    return CoreHub.withGradeLock(g, function () {
      var targetEv = PvPS16.readEvents(gSS).find(function (e) { return e && e.id === evId && e.type === 'PENALTY_SUBMIT'; });
      if (!targetEv) return { status: 'error', message: 'Không tìm thấy bài nộp phạt cần cập nhật!' };
      var pl = Object.assign({}, targetEv.payload || {});
      pl.model = String(cand.model || pl.model || '');
      pl.passed = !!cand.passed;
      pl.verdictTier = String(cand.verdictTier || pl.verdictTier || '');
      pl.legibilityScore = parseInt(cand.legibilityScore, 10) || 7;
      pl.summary = String(cand.summary || '');
      if (Array.isArray(cand.items)) pl.items = cand.items;
      pl.rerunAt = CoreHub.formatDateVN(new Date(), true);
      PvPS16.updateEvent(gSS, targetEv.rowNum, targetEv.state, null, pl);
      return { status: 'ok', eventId: evId, model: pl.model };
    }, 12000);
  }

  return {
    getLiveOverridesForClient: getLiveOverridesForClient, getLiveOverrides: getLiveOverrides,
    saveTs10Override: saveTs10Override, rollbackTs10Override: rollbackTs10Override, toggleFlagTs10Question: toggleFlagTs10Question,
    getPublicModelCatalog: getPublicModelCatalog, rerunTs10Question: rerunTs10Question,
    rerunPenaltySubmission: rerunPenaltySubmission, commitPenaltyRerun: commitPenaltyRerun
  };
})();
