// =========================================================================
// FILE: js_ai_diff_studio.js | S16 v3.54 — DIFF SONG SONG & SUPER PROMPT
// MO TA: 1. So sanh SONG SONG Ban Cu vs Ban Moi (AI Chay Lai / Super Prompt)
//           kem Kiem dinh 5 Cong + Chon ghep tung truong (Cherry-Pick).
//        2. Xuat Super Prompt (Don le & Hang loat) mang ra Chat Neon/Pro
//           xu ly chuan chinh -> Dan JSON vao -> So sanh -> Luu Drive Live!
//        3. Hoan tac 1 cham (Rollback) & Gan co (Flag) dong bo Drive 100%.
// =========================================================================

var S16DiffState = { kind: '', ctx: '', targetQ: null, oldObj: null, newObj: null, picks: {}, meta: {}, spQuestions: [], spText: '', batchItems: [] };

function auditTs10Candidate5Gates_(baseQ, cand) {
  var warns = [], tid = String((baseQ && baseQ.topic) || '03');
  if (!String((cand && cand.answer) || '').trim()) warns.push('Thiếu Đáp án (answer)');
  if (String((cand && cand.explain_vi) || '').trim().length < 15) warns.push('Giải thích (explain_vi) quá ngắn');
  if (tid === '01' || tid === '02') {
    if (!Array.isArray(cand.ipa) || cand.ipa.length !== 4 || cand.ipa.some(function (x) { return !String(x || '').trim(); })) {
      warns.push('Chuyên đề ' + tid + ' cần đủ 4 phiên âm IPA chuẩn');
    }
    if (!String(cand.formula || '').trim()) warns.push('Thiếu quy tắc / công thức (formula)');
  }
  if (tid === '05' || tid === '06' || tid === '08') {
    var pas = String((baseQ && baseQ.passage) || '').toLowerCase().replace(/\s+/g, ' ');
    var qt = String((cand && cand.evidence_quote) || '').toLowerCase().replace(/\s+/g, ' ').trim();
    if (!qt) warns.push('Thiếu trích dẫn bằng chứng (evidence_quote)');
    else if (pas && pas.indexOf(qt) === -1) warns.push('evidence_quote KHÔNG khớp nguyên văn trong đoạn văn (nguy cơ AI tự bịa!)');
  }
  return warns;
}

function buildTs10SuperPrompt_(qList) {
  var isBatch = qList.length > 1;
  var head = [
    'BẠN LÀ GIÁO VIÊN TIẾNG ANH CHUYÊN LUYỆN THI TUYỂN SINH 10 TP.HCM (CHƯƠNG TRÌNH GLOBAL SUCCESS).',
    'Hãy thẩm định kỹ đáp án và nâng cấp lời giải cực chuẩn, dễ hiểu, sắc bén cho ' + (isBatch ? (qList.length + ' câu hỏi') : 'câu hỏi') + ' dưới đây.',
    '',
    'QUY TẮC BẮT BUỘC (KIỂM ĐỊNH 5 CỔNG — KHÔNG ĐƯỢC VI PHẠM):',
    '1. Tiếng Việt có dấu đầy đủ, giải thích súc tích 2–3 câu đi thẳng vào dấu hiệu nhận biết & vì sao các phương án còn lại sai.',
    '2. Với Chuyên đề 01 (Phát âm) hoặc 02 (Trọng âm): BẮT BUỘC trả đủ mảng "ipa" gồm ĐÚNG 4 phiên âm chuẩn Oxford/Cambridge theo đúng thứ tự A, B, C, D và ghi rõ quy tắc trong "formula".',
    '3. Với Chuyên đề 05 (Đọc hiểu), 06 (Đọc điền), 08 (Từ điển): BẮT BUỘC trích nguyên văn 100% câu gốc từ "passage" vào "evidence_quote" (KHÔNG đổi từ, KHÔNG tự viết lại).',
    '4. Ghi rõ bẫy thường gặp của Sở GD TP.HCM vào "trap_note".',
    '5. CHỈ TRẢ VỀ ĐÚNG ' + (isBatch ? '1 JSON ARRAY [ {...}, {...} ]' : '1 JSON OBJECT { ... }') + ' hợp lệ (không giải thích ngoài JSON).',
    '',
    'CẤU TRÚC JSON ĐẦU RA:',
    isBatch
      ? '[{"id":"...","q_hash":"...","answer":"...","explain_vi":"...","formula":"...","trap_note":"...","ipa":["/.../","/.../","/.../","/.../"],"evidence_quote":"..."}]'
      : '{"id":"...","q_hash":"...","answer":"...","explain_vi":"...","formula":"...","trap_note":"...","ipa":["/.../","/.../","/.../","/.../"],"evidence_quote":"..."}',
    '',
    'DỮ LIỆU CÂU HỎI HIỆN TẠI CẦN NÂNG CẤP:'
  ].join('\n');
  var payload = qList.map(function (q) {
    var o = { id: q.id || '', q_hash: q.q_hash || '', topic: q.topic || '', level: q.level || 1, prompt: q.prompt || '', options: q.options || [], answer: q.answer || '', explain_vi: q.explain_vi || '', formula: q.formula || '', trap_note: q.trap_note || '' };
    if (q.passage) o.passage = q.passage;
    if (Array.isArray(q.ipa) && q.ipa.length) o.ipa = q.ipa;
    if (q.evidence_quote) o.evidence_quote = q.evidence_quote;
    return o;
  });
  return head + '\n' + JSON.stringify(isBatch ? payload : payload[0], null, 2);
}

function parseExternalAiJson_(rawText) {
  var s = String(rawText || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  if (!s) return null;
  try { return JSON.parse(s); } catch (e1) {}
  var mArr = s.match(/\[[\s\S]*\]/), mObj = s.match(/\{[\s\S]*\}/);
  var cand = (mArr && (!mObj || s.indexOf('[') < s.indexOf('{'))) ? mArr[0] : (mObj ? mObj[0] : '');
  if (!cand) return null;
  try { return JSON.parse(cand); } catch (e2) { return null; }
}

function renderTs10DiffModal_() {
  var q = S16DiffState.targetQ, oldO = S16DiffState.oldObj || {}, newO = S16DiffState.newObj || {};
  var fields = [
    { k: 'answer', l: 'Đáp án chuẩn' },
    { k: 'explain_vi', l: 'Giải thích (explain_vi)' },
    { k: 'formula', l: 'Công thức / Quy tắc' },
    { k: 'trap_note', l: 'Bẫy Sở GD (trap_note)' }
  ];
  var tid = String((q && q.topic) || '');
  if (tid === '01' || tid === '02' || Array.isArray(newO.ipa)) fields.push({ k: 'ipa', l: '4 Phiên âm IPA' });
  if (tid === '05' || tid === '06' || tid === '08' || newO.evidence_quote) fields.push({ k: 'evidence_quote', l: 'Trích dẫn gốc (evidence_quote)' });

  var fmtV = function (v) { return Array.isArray(v) ? v.join(' | ') : String(v || '—'); };
  var mergedPreview = {};
  ['answer', 'explain_vi', 'formula', 'trap_note', 'ipa', 'evidence_quote'].forEach(function (k) {
    mergedPreview[k] = (S16DiffState.picks[k] !== false && newO[k] !== undefined) ? newO[k] : oldO[k];
  });
  var warns = auditTs10Candidate5Gates_(q, mergedPreview);
  var auditHtml = warns.length
    ? '<div class="neo-card" style="background:#fef2f2;border-color:#dc2626;color:#991b1b;font-size:12px;font-weight:800;margin-bottom:8px;">⚠️ KIỂM ĐỊNH 5 CỔNG CẢNH BÁO: ' + escapeHtml(warns.join(' · ')) + '</div>'
    : '<div class="neo-card" style="background:#f0fdf4;border-color:#16a34a;color:#14532d;font-size:12px;font-weight:800;margin-bottom:8px;">✅ ĐẠT CHUẨN 5/5 CỔNG CHẤT LƯỢNG — Sẵn sàng lưu lên Drive Live!</div>';

  var rows = fields.map(function (f) {
    var ov = fmtV(oldO[f.k]), nv = fmtV(newO[f.k]), diff = ov !== nv, picked = S16DiffState.picks[f.k] !== false;
    var bgN = diff ? (picked ? '#f0fdf4' : '#f8fafc') : '#fff';
    return '<tr>' +
      '<td style="text-align:left;width:130px;"><b>' + escapeHtml(f.l) + '</b><br>' +
        '<button type="button" class="btn btn-sm ' + (picked ? 'btn-green' : '') + '" style="padding:1px 6px;font-size:10px;margin-top:3px;" data-act="aiDiffToggleField" data-f="' + f.k + '">' + (picked ? '☑ Lấy bản mới' : '☐ Giữ bản cũ') + '</button></td>' +
      '<td style="text-align:left;background:#fff7ed;font-size:12px;white-space:pre-wrap;">' + escapeHtml(ov) + '</td>' +
      '<td style="text-align:left;background:' + bgN + ';font-size:12px;white-space:pre-wrap;font-weight:' + (diff ? '800' : '500') + ';">' + escapeHtml(nv) + (diff ? ' <span class="pill" style="background:#dbeafe;color:#1d4ed8;font-size:9px;">MỚI</span>' : '') + '</td></tr>';
  }).join('');

  var retryBar = '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:8px;padding:6px 8px;background:#f8fafc;border:1.5px solid #cbd5e1;border-radius:8px;">' +
    '<div style="font-size:11.5px;font-weight:800;">Câu: <b>' + escapeHtml((q && q.id) || '') + '</b> (CĐ' + escapeHtml(tid) + ' · Lv' + ((q && q.level) || 1) + ')</div>' +
    '<div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;">' +
      renderAiModelSelectHtml_('diffRetryModelSel', 'AUTO', { visionOnly: false }) +
      '<button type="button" class="btn btn-sm btn-blue" data-act="aiDiffRetryOther">🔄 CHẠY LẠI MODEL KHÁC</button></div></div>';

  var body = auditHtml + retryBar +
    '<div class="tbl-wrap"><table class="s16-tbl"><thead><tr>' +
      '<th>Trường (Chọn ghép)</th>' +
      '<th style="background:#9a3412;">🟠 BẢN CŨ (' + escapeHtml(oldO.ai_model || 'Bộ đề gốc') + ')</th>' +
      '<th style="background:#166534;">🟢 BẢN MỚI (' + escapeHtml(newO.ai_model || 'AI') + (S16DiffState.meta.ms ? (' · ' + S16DiffState.meta.ms + 'ms') : '') + ')</th>' +
    '</tr></thead><tbody>' + rows + '</tbody></table></div>';

  var foot = '<div style="display:flex;gap:6px;flex-wrap:wrap;width:100%;justify-content:space-between;">' +
    '<button type="button" class="btn btn-sm" data-act="aiDiffKeepOld">↩️ GIỮ BẢN CŨ (HỦY)</button>' +
    '<button type="button" class="btn btn-sm btn-green" data-act="aiDiffSaveDrive">✅ CHỌN &amp; LƯU BẢN MỚI LÊN DRIVE (HS NHẬN NGAY)</button></div>';
  AppUI.openModal('⚖️ SO SÁNH SONG SONG: BẢN CŨ vs BẢN MỚI (CHỌN LƯU DRIVE)', body, '#0f172a', '#facc15', foot);
}

function openTs10DiffStudio_(q, cand, ctx, meta) {
  S16DiffState.kind = 'ts10'; S16DiffState.ctx = ctx; S16DiffState.targetQ = q;
  S16DiffState.oldObj = { answer: q.answer, explain_vi: q.explain_vi, formula: q.formula, trap_note: q.trap_note, ipa: q.ipa, evidence_quote: q.evidence_quote, ai_model: q.ai_model || '' };
  S16DiffState.newObj = cand;
  S16DiffState.meta = meta || {};
  S16DiffState.picks = { answer: true, explain_vi: true, formula: true, trap_note: true, ipa: true, evidence_quote: true };
  renderTs10DiffModal_();
}

function openPenaltyDiffStudio_(oldSub, newCand, metaObj) {
  var m = (typeof metaObj === 'string') ? { ctx: 'penInbox', eventId: metaObj, ms: 0 } : (metaObj || {});
  S16DiffState.kind = 'penalty'; S16DiffState.ctx = m.ctx || 'penInbox';
  S16DiffState.oldObj = oldSub; S16DiffState.newObj = newCand; S16DiffState.meta = m;
  var fmtItems = function (arr) {
    return (arr || []).map(function (it) { return '• ' + (it.en || '') + ': ' + (it.validCount !== undefined ? it.validCount : (it.totalWritten || 0)) + ' lần [' + (it.status || '') + '] ' + (it.note || ''); }).join('\n') || '—';
  };
  var normView = function (obj) {
    var rp = (obj && obj.report) ? obj.report : (obj || {});
    return {
      model: (obj && obj.model) || '', passed: (obj && obj.passed !== undefined) ? !!obj.passed : !!rp.overallPass,
      legib: (obj && obj.legibilityScore !== undefined) ? obj.legibilityScore : (rp.legibilityScore || 0),
      summary: (obj && obj.summary) || rp.summary || '', items: (obj && obj.items) || rp.items || []
    };
  };
  var oV = normView(oldSub), nV = normView(newCand);
  var body = '<div class="grid-2">' +
    '<div class="neo-card" style="background:#fff7ed;border-color:#ea580c;">' +
      '<div style="font-weight:900;color:#9a3412;margin-bottom:5px;">🟠 BẢN CHẤM CŨ (' + escapeHtml(oV.model || 'Cũ') + ')</div>' +
      '<div><b>Kết luận:</b> ' + (oV.passed ? '🟢 ĐẠT' : '🔴 CHƯA ĐẠT') + ' · Chữ tay: <b>' + oV.legib + '/10</b></div>' +
      '<div style="font-size:12px;margin:4px 0;">' + escapeHtml(oV.summary) + '</div>' +
      '<pre style="font-size:11px;white-space:pre-wrap;margin:0;background:#fff;padding:6px;border-radius:6px;">' + escapeHtml(fmtItems(oV.items)) + '</pre></div>' +
    '<div class="neo-card" style="background:#f0fdf4;border-color:#16a34a;">' +
      '<div style="font-weight:900;color:#14532d;margin-bottom:5px;">🟢 BẢN CHẤM MỚI (' + escapeHtml(nV.model || '') + (m.ms ? (' · ' + m.ms + 'ms') : '') + ')</div>' +
      '<div><b>Kết luận:</b> ' + (nV.passed ? '🟢 ĐẠT' : '🔴 CHƯA ĐẠT') + ' · Chữ tay: <b>' + nV.legib + '/10</b></div>' +
      '<div style="font-size:12px;margin:4px 0;">' + escapeHtml(nV.summary) + '</div>' +
      '<pre style="font-size:11px;white-space:pre-wrap;margin:0;background:#fff;padding:6px;border-radius:6px;">' + escapeHtml(fmtItems(nV.items)) + '</pre></div></div>';
  var saveLbl = S16DiffState.ctx === 'penInbox' ? '✅ CHỌN &amp; LƯU BẢN CHẤM MỚI LÊN DRIVE' : '✅ CHỌN DÙNG BẢN CHẤM MỚI NÀY';
  var foot = '<div style="display:flex;gap:6px;width:100%;justify-content:space-between;">' +
    '<button type="button" class="btn btn-sm" data-act="aiDiffKeepOld">↩️ GIỮ BẢN CŨ</button>' +
    '<button type="button" class="btn btn-sm btn-green" data-act="aiDiffCommitPenalty">' + saveLbl + '</button></div>';
  AppUI.openModal('⚖️ SO SÁNH SONG SONG AI CHẤM VIẾT PHẠT (CŨ vs MỚI)', body, '#7c3aed', '#fff', foot);
}

function openTs10SuperPromptModal_(qList, ctx) {
  S16DiffState.spQuestions = qList;
  S16DiffState.ctx = ctx;
  S16DiffState.spText = buildTs10SuperPrompt_(qList);
  var isBatch = qList.length > 1;
  var body =
    '<div style="font-size:12px;font-weight:800;color:#1e3a8a;margin-bottom:5px;">Bước 1: Copy Super Prompt bên dưới dán sang <b>Gemini 4 Neon / Claude / ChatGPT Pro</b> bên ngoài (' + qList.length + ' câu):</div>' +
    '<textarea id="s16SpOutTxt" class="inp" readonly style="height:130px;font-family:monospace;font-size:11px;background:#f8fafc;margin-bottom:6px;">' + escapeHtml(S16DiffState.spText) + '</textarea>' +
    '<div style="margin-bottom:10px;"><button type="button" class="btn btn-sm btn-blue" data-act="aiCopySuperPrompt">📋 COPY SUPER PROMPT NGAY</button></div>' +
    '<div style="font-size:12px;font-weight:800;color:#14532d;margin-bottom:5px;">Bước 2: Dán kết quả JSON trả về từ AI ngoài vào ô dưới để So Sánh Song Song &amp; Lưu Drive Live:</div>' +
    '<input id="s16SpExtModel" class="inp" style="padding:5px 8px;font-size:11.5px;margin-bottom:6px;" value="Gemini 4 Neon (Super Prompt)" placeholder="Tên AI ngoài (vd: Gemini 4 Neon, Claude Pro, GPT Pro)...">' +
    '<textarea id="s16SpPasteIn" class="inp" style="height:115px;font-family:monospace;font-size:11.5px;" placeholder="Dán JSON trả về từ AI ngoài vào đây (tự lọc bỏ ```json)..."></textarea>';
  var foot = '<div style="display:flex;gap:6px;width:100%;justify-content:space-between;">' +
    '<button type="button" class="btn btn-sm" data-act="closeModal">ĐÓNG</button>' +
    '<button type="button" class="btn btn-sm btn-green" data-act="aiParseSuperPrompt">' + (isBatch ? ('⚡ KIỂM ĐỊNH &amp; LƯU HÀNG LOẠT (' + qList.length + ' CÂU) LÊN DRIVE') : '⚖️ SO SÁNH SONG SONG VỚI BẢN CŨ') + '</button></div>';
  AppUI.openModal('⚡ SUPER PROMPT STUDIO — MANG RA CHAT NEON / AI PRO (' + qList.length + ' CÂU)', body, '#6d28d9', '#fef08a', foot);
}

function syncAdminEdFormToQ_(qObj) {
  if (!qObj) return;
  var gV = function (id) { var el = document.getElementById(id); return el ? String(el.value || '').trim() : ''; };
  var p = gV('admTs10EdPrompt'), a = gV('admTs10EdAns'), qt = gV('admTs10EdQuote'), ex = gV('admTs10EdExp'), tr = gV('admTs10EdTrap');
  if (p) qObj.prompt = p; if (a) qObj.answer = a; if (qt) qObj.evidence_quote = qt; if (ex) qObj.explain_vi = ex; if (tr) qObj.trap_note = tr;
}

function renderBatchSuperPromptPreview_() {
  var list = S16DiffState.batchItems || [], selCnt = list.filter(function (x) { return x.keep; }).length;
  var rows = list.map(function (x, i) {
    var stPill = x.warns.length
      ? '<span class="pill" style="background:#fee2e2;color:#b91c1c;font-size:10px;">⚠️ ' + escapeHtml(x.warns[0]) + '</span>'
      : '<span class="pill" style="background:#dcfce7;color:#14532d;font-size:10px;">✅ 5/5 Cổng</span>';
    return '<tr><td><button type="button" class="btn btn-sm ' + (x.keep ? 'btn-green' : '') + '" style="padding:1px 6px;font-size:10px;" data-act="aiBatchToggleItem" data-idx="' + i + '">' + (x.keep ? '☑ Lưu' : '☐ Bỏ') + '</button></td>' +
      '<td style="text-align:left;"><b>' + escapeHtml(x.q.id || ('#' + (i + 1))) + '</b><br>' + stPill + '</td>' +
      '<td style="text-align:left;background:#fff7ed;font-size:11px;"><b>' + escapeHtml(x.q.answer || '') + '</b><br>' + escapeHtml(String(x.q.explain_vi || '—').slice(0, 120)) + '</td>' +
      '<td style="text-align:left;background:#f0fdf4;font-size:11px;"><b>' + escapeHtml(x.entry.answer || '') + '</b><br>' + escapeHtml(String(x.entry.explain_vi || '—').slice(0, 120)) + '</td></tr>';
  }).join('');
  var body = '<div class="neo-card" style="background:#eff6ff;border-color:#2563eb;font-size:12px;font-weight:800;margin-bottom:8px;">⚖️ Đã kiểm định 5 Cổng cho <b>' + list.length + ' câu</b> từ Super Prompt — chọn câu đạt chuẩn để lưu lên Drive Live (HS nhận ngay):</div>' +
    '<div class="tbl-wrap"><table class="s16-tbl"><thead><tr><th>Chọn</th><th>Câu &amp; 5 Cổng</th><th style="background:#9a3412;">🟠 Bản Cũ</th><th style="background:#166534;">🟢 Bản Mới</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  var foot = '<div style="display:flex;gap:6px;width:100%;justify-content:space-between;">' +
    '<button type="button" class="btn btn-sm" data-act="closeModal">HỦY</button>' +
    '<button type="button" class="btn btn-sm btn-green" data-act="aiBatchCommitDrive"' + (!selCnt ? ' disabled' : '') + '>✅ LƯU ' + selCnt + ' CÂU ĐÃ CHỌN LÊN DRIVE LIVE</button></div>';
  AppUI.openModal('⚖️ DUYỆT HÀNG LOẠT SUPER PROMPT (' + selCnt + '/' + list.length + ' CÂU)', body, '#0f172a', '#facc15', foot);
}

async function handleAiInspectorClick_(act, el) {
  if (act === 'aiDiffToggleField') {
    var fk = el.getAttribute('data-f');
    if (fk) { S16DiffState.picks[fk] = (S16DiffState.picks[fk] === false); renderTs10DiffModal_(); }
    return true;
  }
  if (act === 'aiDiffKeepOld') {
    if (S16DiffState.kind === 'penalty' && S16DiffState.ctx === 'penAdmin' && typeof renderPenaltyAiModalBody_ === 'function') { renderPenaltyAiModalBody_(); AppUI.toast('↩️ Đã giữ bản chấm cũ.'); return true; }
    if (S16DiffState.kind === 'penalty' && S16DiffState.ctx === 'penStu' && typeof renderStudentPenaltyModal_ === 'function') { renderStudentPenaltyModal_(); AppUI.toast('↩️ Đã giữ bản chấm cũ.'); return true; }
    AppUI.closeModal(); AppUI.toast('↩️ Đã giữ nguyên bản cũ.'); return true;
  }
  if (act === 'aiDiffSaveDrive') {
    var q = S16DiffState.targetQ, oldO = S16DiffState.oldObj || {}, newO = S16DiffState.newObj || {};
    if (!q) return true;
    var entry = { id: q.id || '', q_hash: q.q_hash || '', topic: q.topic || '', prompt: q.prompt || '', ai_model: newO.ai_model || 'AI', ai_tier: newO.ai_tier || '', ai_gateway: newO.ai_gateway || 'DRIVE_LIVE' };
    ['answer', 'explain_vi', 'formula', 'trap_note', 'ipa', 'evidence_quote'].forEach(function (k) {
      var val = (S16DiffState.picks[k] !== false && newO[k] !== undefined) ? newO[k] : oldO[k];
      if (val !== undefined) entry[k] = val;
    });
    try {
      var rS = await ApiClient.post({ mode: 'ts10Action', cmd: 'khSaveTs10Override', studentId: AppState.studentId || '', entry: entry }, 25000);
      if (rS && rS.status === 'ok') {
        if (rS.liveOverrides) setTs10LiveOverrides_(rS.liveOverrides);
        Object.assign(q, entry, { _fromDrive: true, _flagged: false, ai_updated_at: (rS.liveOverrides && rS.liveOverrides.updatedAtVN) || 'Vừa lưu' });
        if (S16DiffState.ctx === 'admin' && typeof AdmTs10State !== 'undefined') AdmTs10State.dirty = true;
        if (S16DiffState.ctx === 'play' && typeof Ts10State !== 'undefined' && Ts10State.session && Ts10State.session.checked) {
          var ss = Ts10State.session, isMcqS = Array.isArray(q.options) && q.options.length > 0;
          ss.isRight = isMcqS ? (String(ss.picked || '').toUpperCase() === String(q.answer || '').toUpperCase()) : (typeof matchSmartFE === 'function' ? matchSmartFE(ss.userText, q.answer) : ss.isRight);
          if (ss.answers && ss.answers[ss.idx]) ss.answers[ss.idx].isRight = ss.isRight;
          if (typeof Ts10DraftMgr !== 'undefined') Ts10DraftMgr.save(ss);
        }
        AppUI.closeModal();
        AppUI.toast('✅ Đã lưu bản mới lên Drive Live! Học sinh mở bài sẽ nhận ngay bản này.');
        renderCurrentScreen();
      } else { AppUI.toast('❌ Lỗi lưu Drive: ' + ((rS && rS.message) || 'Không rõ')); }
    } catch (eS) { AppUI.toast('❌ Lỗi GAS: ' + eS.message); }
    return true;
  }
  if (act === 'aiDiffCommitPenalty') {
    if (S16DiffState.ctx === 'penAdmin') {
      if (typeof PenaltyState !== 'undefined') PenaltyState.aiReport = S16DiffState.newObj;
      if (typeof renderPenaltyAiModalBody_ === 'function') renderPenaltyAiModalBody_();
      AppUI.toast('✅ Đã chọn áp dụng bản chấm AI mới (' + ((S16DiffState.newObj && S16DiffState.newObj.model) || '') + ')!');
      return true;
    }
    if (S16DiffState.ctx === 'penStu') {
      if (typeof StuPenState !== 'undefined') StuPenState.lastResult = S16DiffState.newObj;
      if (typeof renderStudentPenaltyModal_ === 'function') renderStudentPenaltyModal_();
      AppUI.toast('✅ Đã chọn hiển thị bản chấm mới (' + ((S16DiffState.newObj && S16DiffState.newObj.model) || '') + ')!');
      return true;
    }
    var evId = S16DiffState.meta && S16DiffState.meta.eventId;
    try {
      var rC = await ApiClient.post({ mode: 'ts10Action', cmd: 'khCommitPenaltyRerun', eventId: evId, candidate: S16DiffState.newObj }, 25000);
      if (rC && rC.status === 'ok') {
        AppUI.closeModal(); AppUI.toast('✅ Đã lưu bản chấm AI mới (' + rC.model + ') lên Drive!');
        if (typeof loadPenaltyMatrix === 'function') await loadPenaltyMatrix(true);
      } else { AppUI.toast('❌ ' + ((rC && rC.message) || 'Lỗi lưu bản chấm')); }
    } catch (eC) { AppUI.toast('❌ Lỗi GAS: ' + eC.message); }
    return true;
  }
  if (act === 'aiDiffRetryOther' || act === 'aiRerunTs10Play' || act === 'aiRerunTs10Admin') {
    if (!isS16AiInspector_()) return true;
    var isRetry = act === 'aiDiffRetryOther', isAdm = isRetry ? (S16DiffState.ctx === 'admin') : (act === 'aiRerunTs10Admin');
    var qR = isRetry ? S16DiffState.targetQ : (isAdm ? ((AdmTs10State.topicData && AdmTs10State.topicData.items) || [])[AdmTs10State.editIdx] : (Ts10State.session && Ts10State.session.items && Ts10State.session.items[Ts10State.session.idx]));
    if (isAdm && qR && !isRetry) syncAdminEdFormToQ_(qR);
    if (!qR) { AppUI.toast('Chưa chọn câu hỏi để chạy lại AI!'); return true; }
    var selR = document.getElementById(isRetry ? 'diffRetryModelSel' : (isAdm ? 'admTs10RerunModelSel' : 'ts10PlayRerunModelSel'));
    var ovM = selR ? selR.value : 'AUTO';
    S16AiInspState.busyKey = act; if (!isRetry) renderCurrentScreen();
    AppUI.toast('⏳ Đang gọi AI (' + ovM + ') tạo bản mới để so sánh song song...');
    try {
      var rR = await ApiClient.post({ mode: 'ts10Action', cmd: 'khRerunTs10Question', studentId: AppState.studentId || '', overrideModel: ovM, question: qR }, 50000);
      if (rR && rR.status === 'ok' && rR.candidate) {
        openTs10DiffStudio_(qR, rR.candidate, isAdm ? 'admin' : 'play', { ms: rR.ms || 0 });
      } else { AppUI.toast('❌ Lỗi AI Chạy Lại: ' + ((rR && rR.message) || 'Không rõ')); }
    } catch (eR) { AppUI.toast('❌ Lỗi AI: ' + eR.message); }
    finally { S16AiInspState.busyKey = ''; if (!isRetry) renderCurrentScreen(); }
    return true;
  }
  if (act === 'aiOpenSuperPrompt' || act === 'aiOpenSuperPromptBatch') {
    if (!isS16AiInspector_()) return true;
    if (act === 'aiOpenSuperPromptBatch') {
      if ((!AdmTs10State.topicData || !Array.isArray(AdmTs10State.topicData.items)) && typeof loadAdminTs10TopicFile_ === 'function') await loadAdminTs10TopicFile_(AdmTs10State.selTopic);
      var allIt = (AdmTs10State.topicData && AdmTs10State.topicData.items) || [];
      var pick = allIt.filter(function (x) { return x._flagged || /\[OCCLUDED\]/i.test(String(x.prompt || '')); });
      if (!pick.length) pick = allIt.filter(function (x) { return ((x.topic === '01' || x.topic === '02') && (!Array.isArray(x.ipa) || x.ipa.length !== 4)) || ((x.topic === '05' || x.topic === '06' || x.topic === '08') && !x.evidence_quote); });
      if (!pick.length) pick = allIt.slice(0, 5);
      if (!pick.length) { AppUI.toast('Chưa có câu hỏi nào trong chuyên đề này!'); return true; }
      openTs10SuperPromptModal_(pick.slice(0, 10), 'admin');
      return true;
    }
    var cCtx = el.getAttribute('data-ctx') || 'play';
    var qSp = cCtx === 'admin' ? ((AdmTs10State.topicData && AdmTs10State.topicData.items) || [])[AdmTs10State.editIdx] : (Ts10State.session && Ts10State.session.items && Ts10State.session.items[Ts10State.session.idx]);
    if (!qSp) { AppUI.toast('Chưa chọn câu hỏi!'); return true; }
    if (cCtx === 'admin') syncAdminEdFormToQ_(qSp);
    openTs10SuperPromptModal_([qSp], cCtx);
    return true;
  }
  if (act === 'aiCopySuperPrompt') { copyPlainText(S16DiffState.spText || ((document.getElementById('s16SpOutTxt') || {}).value || ''), '📋 Đã copy Super Prompt! Dán ngay vào Chat Neon / Claude / GPT Pro.'); return true; }
  if (act === 'aiParseSuperPrompt') {
    var rawP = (document.getElementById('s16SpPasteIn') || {}).value || '';
    var extM = String((document.getElementById('s16SpExtModel') || {}).value || 'Web AI Pro (Super Prompt)').trim();
    var parsed = parseExternalAiJson_(rawP);
    if (!parsed) { AppUI.toast('❌ Không đọc được JSON hợp lệ! Hãy copy đúng khối JSON từ AI ngoài.'); return true; }
    var qs = S16DiffState.spQuestions || [];
    var arr = Array.isArray(parsed) ? parsed : [parsed];
    if (qs.length === 1 && arr.length >= 1 && arr[0] && typeof arr[0] === 'object') {
      var one = Object.assign({}, arr[0], { ai_model: extM, ai_tier: 'PRO', ai_gateway: 'SUPER_PROMPT' });
      openTs10DiffStudio_(qs[0], one, S16DiffState.ctx, { ms: 0 });
      return true;
    }
    var batchList = [];
    arr.forEach(function (it, idx) {
      if (!it || typeof it !== 'object') return;
      var matchQ = qs.find(function (q0) { return (it.q_hash && q0.q_hash === it.q_hash) || (it.id && q0.id === it.id); }) || qs[idx];
      if (!matchQ) return;
      var en = Object.assign({}, it, { id: matchQ.id || '', q_hash: matchQ.q_hash || '', topic: matchQ.topic || '', ai_model: extM, ai_tier: 'PRO', ai_gateway: 'SUPER_PROMPT' });
      var w5 = auditTs10Candidate5Gates_(matchQ, en);
      batchList.push({ q: matchQ, entry: en, warns: w5, keep: w5.length === 0 });
    });
    if (!batchList.length) { AppUI.toast('❌ Không khớp được câu nào với danh sách xuất!'); return true; }
    S16DiffState.batchItems = batchList;
    renderBatchSuperPromptPreview_();
    return true;
  }
  if (act === 'aiBatchToggleItem') {
    var bi = parseInt(el.getAttribute('data-idx'), 10);
    if (!isNaN(bi) && S16DiffState.batchItems[bi]) { S16DiffState.batchItems[bi].keep = !S16DiffState.batchItems[bi].keep; renderBatchSuperPromptPreview_(); }
    return true;
  }
  if (act === 'aiBatchCommitDrive') {
    var entries = (S16DiffState.batchItems || []).filter(function (x) { return x.keep; }).map(function (x) { return x.entry; });
    if (!entries.length) { AppUI.toast('Hãy chọn ít nhất 1 câu để lưu!'); return true; }
    try {
      var rB = await ApiClient.post({ mode: 'ts10Action', cmd: 'khSaveTs10Override', studentId: AppState.studentId || '', entries: entries }, 30000);
      if (rB && rB.status === 'ok') {
        if (rB.liveOverrides) setTs10LiveOverrides_(rB.liveOverrides);
        if (typeof AdmTs10State !== 'undefined' && AdmTs10State.topicData) applyTs10LiveOverrides_(AdmTs10State.topicData.items);
        AppUI.closeModal(); AppUI.toast('✅ Đã lưu hàng loạt ' + rB.savedCount + ' câu lên Drive Live! HS nhận ngay.');
        renderCurrentScreen();
      } else { AppUI.toast('❌ Lỗi lưu hàng loạt: ' + ((rB && rB.message) || 'Không rõ')); }
    } catch (eB) { AppUI.toast('❌ Lỗi GAS: ' + eB.message); }
    return true;
  }
  if (act === 'aiFlagTs10Q' || act === 'aiRollbackTs10Q') {
    var kF = el.getAttribute('data-key') || '', cF = el.getAttribute('data-ctx') || 'play';
    var qF = cF === 'admin' ? ((AdmTs10State.topicData && AdmTs10State.topicData.items) || []).find(function (x) { return (x.q_hash || x.id) === kF; }) : (Ts10State.session && Ts10State.session.items && Ts10State.session.items[Ts10State.session.idx]);
    try {
      var rF = await ApiClient.post({ mode: 'ts10Action', cmd: act === 'aiFlagTs10Q' ? 'khFlagTs10Question' : 'khRollbackTs10Override', studentId: AppState.studentId || '', key: kF, id: (qF && qF.id) || '', q_hash: (qF && qF.q_hash) || '', topic: (qF && qF.topic) || '' }, 20000);
      if (rF && rF.status === 'ok') {
        if (rF.liveOverrides) setTs10LiveOverrides_(rF.liveOverrides);
        if (qF && act === 'aiFlagTs10Q') qF._flagged = !!rF.flagged;
        AppUI.toast(act === 'aiFlagTs10Q' ? (rF.flagged ? '🚩 Đã gắn cờ câu này để xuất Super Prompt hàng loạt!' : 'Đã gỡ cờ.') : ('⏮️ ' + (rF.message || 'Đã hoàn tác!')));
        if (act === 'aiRollbackTs10Q') {
          if (cF === 'admin' && typeof AdmTs10State !== 'undefined' && AdmTs10State.topicData) await loadAdminTs10TopicFile_(AdmTs10State.selTopic);
          else {
            if (qF && typeof restoreTs10Origin_ === 'function') { restoreTs10Origin_(qF); if (typeof applyTs10LiveOverrides_ === 'function') applyTs10LiveOverrides_([qF]); }
            renderCurrentScreen();
          }
        } else renderCurrentScreen();
      } else { AppUI.toast('❌ ' + ((rF && rF.message) || 'Thao tác thất bại')); }
    } catch (eF) { AppUI.toast('❌ Lỗi GAS: ' + eF.message); }
    return true;
  }
  if (act === 'aiRerunPenAdmin') { var sA = document.getElementById('penAdmRerunModelSel'); if (typeof runAdminPenaltyAiGrade_ === 'function') await runAdminPenaltyAiGrade_(sA ? sA.value : 'AUTO', true); return true; }
  if (act === 'aiRerunPenStu') { var sS = document.getElementById('penStuRerunModelSel'); if (typeof submitStudentPenaltyImages_ === 'function') await submitStudentPenaltyImages_(sS ? sS.value : 'AUTO', true); return true; }
  if (act === 'aiRerunPenInbox') {
    var evI = el.getAttribute('data-ev') || '', sI = document.getElementById('penInboxRerunModelSel'), ovI = sI ? sI.value : 'AUTO';
    var oldSub = ((typeof PenaltyState !== 'undefined' && PenaltyState.inbox && PenaltyState.inbox.submissions) || []).find(function (x) { return x.eventId === evI; });
    S16AiInspState.busyKey = act; AppUI.toast('⏳ Đang gọi AI (' + ovI + ') chấm lại ảnh trên Drive để so sánh song song...');
    try {
      var rI = await ApiClient.post({ mode: 'ts10Action', cmd: 'khRerunPenaltySubmission', eventId: evI, overrideModel: ovI }, 60000);
      if (rI && rI.status === 'ok' && rI.candidate && oldSub) openPenaltyDiffStudio_(oldSub, rI.candidate, { ctx: 'penInbox', eventId: evI, ms: rI.ms || 0 });
      else AppUI.toast('❌ ' + ((rI && rI.message) || 'Chấm lại thất bại'));
    } catch (eI) { AppUI.toast('❌ Lỗi GAS: ' + eI.message); }
    finally { S16AiInspState.busyKey = ''; }
    return true;
  }
  return false;
}

async function handleAiInspectorChange_(target) {
  var kind = target && target.getAttribute('data-in');
  if (kind === 'admKhTaskModel') {
    var taskId = target.getAttribute('data-task') || '', modelId = String(target.value || 'AUTO');
    if (!taskId) return true;
    if (typeof AdmKeyHubState !== 'undefined') { AdmKeyHubState.busy = true; renderCurrentScreen(); }
    try {
      var r = await ApiClient.post({ mode: 'ts10Action', cmd: 'khSaveTaskModel', taskId: taskId, modelId: modelId }, 25000);
      if (r && r.status === 'ok' && r.vault && typeof AdmKeyHubState !== 'undefined') {
        AdmKeyHubState.vault = r.vault; AppUI.toast('✅ Đã gán [' + modelId + '] cho công đoạn ' + taskId + '!');
      } else { AppUI.toast('❌ Lỗi lưu model công đoạn: ' + ((r && r.message) || 'Không rõ')); }
    } catch (e) { AppUI.toast('❌ Lỗi GAS: ' + e.message); }
    finally { if (typeof AdmKeyHubState !== 'undefined') { AdmKeyHubState.busy = false; renderCurrentScreen(); } }
    return true;
  }
  return false;
}
