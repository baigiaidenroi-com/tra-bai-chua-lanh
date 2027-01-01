// =========================================================================
// FILE: js_ai_inspector.js | S16 v3.57 — AI PROVENANCE & DRIVE LIVE MERGER
// MO TA: 1. AN 100% tren moi tai khoan hoc sinh thuong (0 lo ten model AI!).
//        2. CHI hien tren T1, T2 va Admin T11: hien ro model/tier tao noi dung,
//           menu chon ALL MODEL xep Tier S+ -> D + GROQ, nut [AI CHAY LAI],
//           [SUPER PROMPT], [GAN CO] & [HOAN TAC].
//        3. Tu dong gop TS10_LIVE_OVERRIDES tu Google Drive vao moi cau hoi
//           -> Hoc sinh LUON nhan ban moi nhat tu Drive!
// =========================================================================

var S16AiInspState = {
  catalog: [],
  loaded: false,
  loading: false,
  busyKey: '',
  liveOverrides: null
};

var S16_DEFAULT_MODEL_CATALOG = [
  { id: 'gemini-4-argon', label: '4 Argon', tierCode: 'S+', tierRank: 10, tier: '20/ngày', provider: 'GEMINI' },
  { id: 'gemini-4-hydrogen', label: '4 Hydrogen', tierCode: 'S+', tierRank: 12, tier: '20/ngày', provider: 'GEMINI' },
  { id: 'gemini-4-helium', label: '4 Helium', tierCode: 'S', tierRank: 15, tier: '20/ngày', provider: 'GEMINI' },
  { id: 'gemini-helium', label: 'Helium', tierCode: 'S', tierRank: 16, tier: '20/ngày', provider: 'GEMINI' },
  { id: 'gemini-3.8-flash', label: '3.8 Flash', tierCode: 'A+', tierRank: 20, tier: '20/ngày', provider: 'GEMINI' },
  { id: 'gemini-3.7-flash', label: '3.7 Flash', tierCode: 'A+', tierRank: 22, tier: '20/ngày', provider: 'GEMINI' },
  { id: 'gemini-3.6-flash', label: '3.6 Flash', tierCode: 'A', tierRank: 24, tier: '20/ngày', provider: 'GEMINI' },
  { id: 'gemini-3.5-flash', label: '3.5 Flash', tierCode: 'A', tierRank: 26, tier: '20/ngày', provider: 'GEMINI' },
  { id: 'gemini-3-flash-preview', label: '3 Flash', tierCode: 'A', tierRank: 28, tier: '20/ngày', provider: 'GEMINI' },
  { id: 'gemini-3.5-flash-lite', label: '3.5 Lite', tierCode: 'B', tierRank: 32, tier: '500/ngày', provider: 'GEMINI' },
  { id: 'gemini-3.1-flash-lite', label: '3.1 Lite', tierCode: 'B', tierRank: 34, tier: '500/ngày', provider: 'GEMINI' },
  { id: 'gemini-2.5-flash-lite', label: '2.5 Lite', tierCode: 'C', tierRank: 40, tier: '20/ngày', provider: 'GEMINI' },
  { id: 'gemma-4-31b-it', label: 'Gemma 4 31B', tierCode: 'C', tierRank: 42, tier: '14.4K/ngày', provider: 'GEMINI' },
  { id: 'gemma-4-26b-a4b-it', label: 'Gemma 4 26B', tierCode: 'D', tierRank: 48, tier: '14.4K/ngày', provider: 'GEMINI' }
];

function isS16AiInspector_() {
  if (typeof AppState === 'undefined' || !AppState) return false;
  if (AppState.screen === 'admin') return true;
  return /^(T1|T2|T11)$/i.test(String(AppState.studentId || '').trim());
}

function getAiModelCatalog_() {
  var fromHub = (typeof AdmKeyHubState !== 'undefined' && AdmKeyHubState.vault && Array.isArray(AdmKeyHubState.vault.all_models_catalog) && AdmKeyHubState.vault.all_models_catalog.length)
    ? AdmKeyHubState.vault.all_models_catalog : null;
  if (fromHub) return fromHub;
  if (S16AiInspState.catalog && S16AiInspState.catalog.length) return S16AiInspState.catalog;
  return S16_DEFAULT_MODEL_CATALOG;
}

function ensureAiCatalogLoaded_() {
  if (!isS16AiInspector_() || S16AiInspState.loaded || S16AiInspState.loading) return;
  if (typeof AdmKeyHubState !== 'undefined' && AdmKeyHubState.vault && AdmKeyHubState.vault.all_models_catalog) {
    S16AiInspState.catalog = AdmKeyHubState.vault.all_models_catalog;
    S16AiInspState.loaded = true;
    return;
  }
  S16AiInspState.loading = true;
  ApiClient.get('ts10Action', { cmd: 'khGetAllModelsPublic', studentId: AppState.studentId || '' }, 15000).then(function (r) {
    if (r && r.status === 'ok' && Array.isArray(r.catalog) && r.catalog.length) {
      S16AiInspState.catalog = r.catalog;
      S16AiInspState.loaded = true;
      if (AppState.screen === 'ts10' || AppState.screen === 'admin') renderCurrentScreen();
    }
  }).catch(function () {}).finally(function () { S16AiInspState.loading = false; });
}

function setTs10LiveOverrides_(ovObj) {
  if (!ovObj || typeof ovObj !== 'object' || !ovObj.items) return;
  S16AiInspState.liveOverrides = ovObj;
  try { S16Local.setItem('s16_ts10_live_ov', JSON.stringify(ovObj)); } catch (e) {}
}

function getTs10LiveOverrides_() {
  if (S16AiInspState.liveOverrides && S16AiInspState.liveOverrides.items) return S16AiInspState.liveOverrides;
  if (typeof Ts10State !== 'undefined' && Ts10State.server && Ts10State.server.liveOverrides && Ts10State.server.liveOverrides.items) {
    S16AiInspState.liveOverrides = Ts10State.server.liveOverrides;
    return S16AiInspState.liveOverrides;
  }
  try {
    var raw = S16Local.getItem('s16_ts10_live_ov');
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && parsed.items) { S16AiInspState.liveOverrides = parsed; return parsed; }
    }
  } catch (e) {}
  return { version: 0, count: 0, items: {} };
}

function snapshotTs10Origin_(q) {
  if (!q || typeof q !== 'object' || q._orig) return;
  q._orig = {
    prompt: q.prompt, answer: q.answer, explain_vi: q.explain_vi, formula: q.formula,
    trap_note: q.trap_note, evidence_quote: q.evidence_quote, source_citation: q.source_citation || '',
    ipa: Array.isArray(q.ipa) ? q.ipa.slice() : q.ipa,
    accepted_answers: Array.isArray(q.accepted_answers) ? q.accepted_answers.slice() : q.accepted_answers,
    ai_model: q.ai_model || ''
  };
}

function restoreTs10Origin_(q) {
  if (!q || !q._orig) return;
  var o = q._orig;
  q.prompt = o.prompt; q.answer = o.answer; q.explain_vi = o.explain_vi; q.formula = o.formula;
  q.trap_note = o.trap_note; q.evidence_quote = o.evidence_quote; q.source_citation = o.source_citation || '';
  if (o.ipa !== undefined) q.ipa = Array.isArray(o.ipa) ? o.ipa.slice() : o.ipa;
  if (o.accepted_answers !== undefined) q.accepted_answers = Array.isArray(o.accepted_answers) ? o.accepted_answers.slice() : o.accepted_answers;
  q.ai_model = o.ai_model || '';
  delete q.ai_tier; delete q.ai_gateway; delete q.ai_updated_at;
  q._fromDrive = false; q._flagged = false; q._history = [];
}

function applyTs10LiveOverrides_(items) {
  if (!Array.isArray(items) || !items.length) return items;
  var ov = getTs10LiveOverrides_(), map = (ov && ov.items) || {};
  var insp = isS16AiInspector_();
  items.forEach(function (q) {
    if (!q || typeof q !== 'object') return;
    snapshotTs10Origin_(q);
    var r = (q.q_hash && map[q.q_hash]) || (q.id && map[q.id]) || null;
    if (!r) { if (q._fromDrive || q._flagged) restoreTs10Origin_(q); return; }
    var hasContent = false;
    ['prompt', 'answer', 'explain_vi', 'formula', 'trap_note', 'evidence_quote'].forEach(function (f) {
      if (r[f] !== undefined && r[f] !== null && String(r[f]).trim() !== '') { q[f] = String(r[f]); hasContent = true; }
    });
    if (Array.isArray(r.ipa) && r.ipa.length === 4) { q.ipa = r.ipa.slice(); hasContent = true; }
    if (Array.isArray(r.accepted_answers) && r.accepted_answers.length) { q.accepted_answers = r.accepted_answers.slice(); hasContent = true; }
    if (r.source_citation !== undefined) { q.source_citation = String(r.source_citation || '').trim(); hasContent = true; }
    q._fromDrive = hasContent;
    if (insp) {
      if (r.ai_model) q.ai_model = r.ai_model;
      if (r.ai_tier) q.ai_tier = r.ai_tier;
      if (r.ai_gateway) q.ai_gateway = r.ai_gateway;
      if (r.ai_updated_at) q.ai_updated_at = r.ai_updated_at;
      q._flagged = !!r.flagged;
      if (Array.isArray(r.history)) q._history = r.history;
    }
  });
  return items;
}

function khDetectTierCodeFE_(modelId) {
  var s = String(modelId || '').toLowerCase();
  if (!s) return '';
  if (s.indexOf('groq') >= 0 || s.indexOf('llama') >= 0 || s.indexOf('qwen') >= 0 || s.indexOf('gpt-oss') >= 0) return 'GROQ';
  if (s.indexOf('neon') >= 0 || s.indexOf('ultra') >= 0 || s.indexOf('claude') >= 0 || s.indexOf('chatgpt') >= 0 || s.indexOf('super prompt') >= 0 || /\b(pro|gpt-5|gpt-4)\b/.test(s)) return 'PRO';
  if (s.indexOf('argon') >= 0 || s.indexOf('hydrogen') >= 0) return 'S+';
  if (s.indexOf('helium') >= 0) return 'S';
  if (s.indexOf('3.8-flash') >= 0 || s.indexOf('3.7-flash') >= 0) return 'A+';
  if (s.indexOf('3.6-flash') >= 0 || s.indexOf('3-flash') >= 0 || (s.indexOf('3.5-flash') >= 0 && s.indexOf('lite') < 0)) return 'A';
  if (s.indexOf('3.5-flash-lite') >= 0 || s.indexOf('3.1-flash-lite') >= 0) return 'B';
  if (s.indexOf('gemma-4-26b') >= 0) return 'D';
  return 'C';
}

function khFormatModelBadgeHtml_(rawModel, fallbackLabel) {
  var m = String(rawModel || '').trim();
  if (!m) return '<span class="pill" style="background:#f1f5f9;color:#475569;font-size:10px;">📦 ' + escapeHtml(fallbackLabel || 'Bộ đề gốc') + '</span>';
  var tc = khDetectTierCodeFE_(m);
  var badge = tc === 'GROQ'
    ? '<span class="pill" style="background:#059669;color:#fff;font-size:10px;">⚡ GROQ</span>'
    : (tc === 'PRO'
      ? '<span class="pill" style="background:#9333ea;color:#fef08a;font-size:10px;">🌟 WEB AI PRO</span>'
      : (typeof khTierBadgeHtml_ === 'function' ? khTierBadgeHtml_(tc) : '<span class="pill" style="background:#1e293b;color:#facc15;font-size:10px;">Hạng ' + escapeHtml(tc) + '</span>'));
  var cleanName = m.replace(/^groq:/i, '').replace(/^gemini:/i, '');
  return badge + ' <code style="font-size:10.5px;background:#e2e8f0;color:#0f172a;padding:1px 5px;border-radius:4px;">' + escapeHtml(cleanName) + '</code>';
}

function renderAiModelSelectHtml_(selectId, selectedVal, opts) {
  var o = opts || {}, visionOnly = !!o.visionOnly, dataAttr = o.dataAttr || '';
  var cur = String(selectedVal || 'AUTO'), cat = getAiModelCatalog_();
  var groqs = visionOnly ? [] : cat.filter(function (m) { return m.provider === 'GROQ'; });
  var gems = cat.filter(function (m) { return m.provider !== 'GROQ'; });
  var mkOpt = function (val, text) {
    return '<option value="' + escapeHtml(val) + '"' + (cur === val ? ' selected' : '') + '>' + escapeHtml(text) + '</option>';
  };
  var html = '<select' + (selectId ? (' id="' + escapeHtml(selectId) + '"') : '') + ' ' + dataAttr +
    ' class="inp" style="width:auto;max-width:255px;padding:3px 7px;font-size:11px;font-weight:800;background:#fff;color:#0f172a;">' +
    mkOpt('AUTO', '🤖 TỰ ĐỘNG KHOA HỌC (Khuyên dùng)');
  if (!visionOnly) {
    html += '<optgroup label="⚡ GROQ (BEST chữ/JSON — tiết kiệm 100% Gemini)">' +
      mkOpt('GROQ_AUTO', '⚡ GROQ TỰ ĐỘNG (nhanh nhất)');
    groqs.forEach(function (g) { html += mkOpt(g.id, g.label + ' (' + g.tier + ')'); });
    html += '</optgroup>';
  }
  var groups = [
    ['🏆 Hạng S+ / S (Đỉnh nhất · 20/ngày)', function (m) { return m.tierCode === 'S+' || m.tierCode === 'S'; }],
    ['⚡ Hạng A+ / A (Flash bố cục đề · 20/ngày)', function (m) { return m.tierCode === 'A+' || m.tierCode === 'A'; }],
    ['🔋 Hạng B (Chủ lực cày · 500/ngày)', function (m) { return m.tierCode === 'B'; }],
    ['📦 Hạng C / D (Gemma 14.4K/ngày · Nhẹ)', function (m) { return m.tierCode === 'C' || m.tierCode === 'D'; }]
  ];
  groups.forEach(function (gp) {
    var sub = gems.filter(gp[1]);
    if (!sub.length) return;
    html += '<optgroup label="' + escapeHtml(gp[0]) + '">';
    sub.forEach(function (m) { html += mkOpt(m.id, '[' + m.tierCode + '] ' + m.label + ' (' + m.tier + ')'); });
    html += '</optgroup>';
  });
  return html + '</select>';
}

function renderTs10InspectorBarHtml_(q, ctx, idxOpt) {
  if (!isS16AiInspector_() || !q) return '';
  ensureAiCatalogLoaded_();
  var isAdm = ctx === 'admin', selId = isAdm ? 'admTs10RerunModelSel' : 'ts10PlayRerunModelSel';
  var busy = S16AiInspState.busyKey === (isAdm ? 'aiRerunTs10Admin' : 'aiRerunTs10Play');
  var srcModel = q.ai_model || q.source_engine || '';
  var driveTag = q._fromDrive ? ' <span class="pill" style="background:#dcfce7;color:#14532d;font-size:9.5px;">☁️ Drive Live</span>' : '';
  var hasHist = q._fromDrive || (Array.isArray(q._history) && q._history.length > 0);
  var qKey = escapeHtml(q.q_hash || q.id || '');
  var rerunBtn = isAdm
    ? ('<button type="button" class="btn btn-sm btn-blue" data-act="aiRerunTs10Admin"' + (idxOpt !== undefined ? (' data-idx="' + idxOpt + '"') : '') + (busy ? ' disabled' : '') + '>' + (busy ? '⏳ ĐANG CHẠY...' : '🔄 AI CHẠY LẠI') + '</button>')
    : ('<button type="button" class="btn btn-sm btn-blue" data-act="aiRerunTs10Play"' + (busy ? ' disabled' : '') + '>' + (busy ? '⏳ ĐANG CHẠY...' : '🔄 AI CHẠY LẠI') + '</button>');
  return '<div style="margin-top:8px;padding:7px 9px;background:#f1f5f9;border:1.5px dashed #334155;border-radius:8px;display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;font-size:11px;">' +
    '<div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;">' +
      '<b style="color:#0f172a;">🕵️ [T1/T2/T11] Nguồn:</b> ' + khFormatModelBadgeHtml_(srcModel, 'Bộ đề gốc') + driveTag +
      (q.ai_updated_at ? (' <small style="color:#64748b;">(' + escapeHtml(q.ai_updated_at) + ')</small>') : '') + '</div>' +
    '<div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;">' +
      renderAiModelSelectHtml_(selId, 'AUTO', { visionOnly: false }) + rerunBtn +
      '<button type="button" class="btn btn-sm" style="background:#7c3aed;color:#fff;" data-act="aiOpenSuperPrompt" data-ctx="' + ctx + '"' + (idxOpt !== undefined ? (' data-idx="' + idxOpt + '"') : '') + '>⚡ SUPER PROMPT</button>' +
      '<button type="button" class="btn btn-sm ' + (q._flagged ? 'btn-red' : '') + '" data-act="aiFlagTs10Q" data-key="' + qKey + '" data-ctx="' + ctx + '">' + (q._flagged ? '🚩 ĐÃ GẮN CỜ' : '🏳️ GẮN CỜ') + '</button>' +
      (hasHist ? ('<button type="button" class="btn btn-sm btn-yellow" data-act="aiRollbackTs10Q" data-key="' + qKey + '" data-ctx="' + ctx + '">⏮️ HOÀN TÁC</button>') : '') +
    '</div></div>';
}

function renderPenaltyInspectorBarHtml_(modelId, selId, actName, extraAttr, visionOnly) {
  if (!isS16AiInspector_()) return '';
  ensureAiCatalogLoaded_();
  var busy = S16AiInspState.busyKey === actName, dis = busy ? ' disabled' : '';
  var lbl = busy ? '⏳ ĐANG CHẤM LẠI...' : '🔄 AI CHẠY LẠI (SO SÁNH)';
  var btnHtml = actName === 'aiRerunPenInbox'
    ? ('<button type="button" class="btn btn-sm btn-blue" data-act="aiRerunPenInbox" ' + (extraAttr || '') + dis + '>' + lbl + '</button>')
    : (actName === 'aiRerunPenStu'
      ? ('<button type="button" class="btn btn-sm btn-blue" data-act="aiRerunPenStu"' + dis + '>' + lbl + '</button>')
      : ('<button type="button" class="btn btn-sm btn-blue" data-act="aiRerunPenAdmin"' + dis + '>' + lbl + '</button>'));
  return '<div style="margin:6px 0;padding:6px 9px;background:#f1f5f9;border:1.5px dashed #1e293b;border-radius:8px;display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;font-size:11px;">' +
    '<div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">' +
      '<b style="color:#0f172a;">🕵️ [T1/T2/T11] AI Chấm:</b> ' + khFormatModelBadgeHtml_(modelId, 'Chưa chấm') + '</div>' +
    '<div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">' +
      renderAiModelSelectHtml_(selId, 'AUTO', { visionOnly: visionOnly !== false }) + btnHtml + '</div></div>';
}
