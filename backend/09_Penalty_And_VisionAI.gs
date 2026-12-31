// FILE: 09_Penalty_And_VisionAI.gs
// DU AN: TRA BAI CHUA LANH S16 (1 Nao Bo Trung Tam - 4 Kho Du Lieu + Sandbox)
// BUILD ID: BLD-20261214-S16-V8.3 | NANG CAP: SO VIET PHAT 12 UNIT & AI VISION
// MO TA: 1. Ma tran Quy hoach Tien do & So Viet Phat gon sach theo tung Unit

var PenaltyAiS16 = (function () {
  var PROP_GEMINI_KEY = 'S16_GEMINI_API_KEY';
  var PROP_GEMINI_MODEL = 'S16_GEMINI_MODEL';
  var PROP_GEMINI_ROUTE = 'S16_GEMINI_BEST_ROUTE';

  function getApiKey() { return String(PropertiesService.getScriptProperties().getProperty(PROP_GEMINI_KEY) || '').trim(); }
  function getPool_() { var p = (typeof CloudKeyHubStoreS16 !== 'undefined' && CloudKeyHubStoreS16.getGeminiKeyPool) ? CloudKeyHubStoreS16.getGeminiKeyPool().slice() : []; var vp = (typeof SecretVaultS16 !== 'undefined' && SecretVaultS16.getAiKeyPool) ? SecretVaultS16.getAiKeyPool() : []; vp.forEach(function (x) { if (x && p.indexOf(x) === -1) p.push(x); }); var k = getApiKey(); if (k && p.indexOf(k) === -1) p.unshift(k); return p; }
  function hasGeminiKey() { return getPool_().length > 0; }
  function cleanRawKey_(raw) {
    var k = String(raw || '').trim().replace(/^["'`\s]+|["'`\s]+$/g, '');
    k = k.replace(/^(?:GEMINI_API_KEY|API_KEY|KEY|Bearer)\s*[:= ]\s*/i, '').replace(/\s+/g, '');
    return k;
  }
  function getKeyInfo_() {
    var k = getApiKey(), sp = PropertiesService.getScriptProperties();
    var mask = k ? (k.substring(0, 6) + '...' + k.slice(-4) + ' (' + k.length + ' ký tự)') : '';
    var fmt = !k ? 'NONE' : (/^AQ/i.test(k) ? 'AQ (Dạng mới)' : (/^AIza/i.test(k) ? 'AIza (AI Studio)' : 'KHÁC (' + k.substring(0, 4) + '...)'));
    return {
      hasKey: !!k, maskedKey: mask, keyLength: k.length, keyFormat: fmt,
      customModel: String(sp.getProperty(PROP_GEMINI_MODEL) || 'AUTO'),
      bestRoute: String(sp.getProperty(PROP_GEMINI_ROUTE) || '')
    };
  }

  function saveGeminiKey(rawKey, customModel) {
    var sp = PropertiesService.getScriptProperties(), mod = String(customModel || 'AUTO').trim() || 'AUTO';
    sp.setProperty(PROP_GEMINI_MODEL, mod);
    sp.deleteProperty(PROP_GEMINI_ROUTE);
    if (String(rawKey || '').trim() === '__KEEP__') {
      return { status: 'ok', hasKey: hasGeminiKey(), keyInfo: getKeyInfo_(), message: 'Đã cập nhật Model AI: ' + mod };
    }
    var k = cleanRawKey_(rawKey);
    if (!k) {
      sp.deleteProperty(PROP_GEMINI_KEY);
      return { status: 'ok', hasKey: false, keyInfo: getKeyInfo_(), message: 'Đã xóa Gemini API Key khỏi ScriptProperties.' };
    }
    if (k.length < 16) return { status: 'error', message: 'API Key quá ngắn (' + k.length + ' ký tự). Vui lòng copy đầy đủ chuỗi khóa!' };
    sp.setProperty(PROP_GEMINI_KEY, k);
    var ki = getKeyInfo_();
    return { status: 'ok', hasKey: true, keyInfo: ki, message: 'Đã lưu kín khóa ' + ki.maskedKey + ' [' + ki.keyFormat + ']!' };
  }

  function isValidDone_(row) {
    var L = COL_MAP.LOGS, act = String(row[L.ACT_TYPE] || ''), ax = (row[L.AN_XA] === true || String(row[L.AN_XA]).toUpperCase() === 'TRUE'), sec = CoreHub.secCode(row[L.SEC_STATUS]);
    return (act === 'TEST_L1' || act === 'TEST_FARM') && (ax || (sec !== 'SURRENDER' && sec !== 'ABORT' && sec !== 'KICKED_2DEV'));
  }
  function isHonestL1_(row) {
    var L = COL_MAP.LOGS, ax = (row[L.AN_XA] === true || String(row[L.AN_XA]).toUpperCase() === 'TRUE');
    var sc9 = CoreHub.secCode(row[L.SEC_STATUS]); return String(row[L.ACT_TYPE] || '') === 'TEST_L1' && (ax || (sc9 !== 'SURRENDER' && sc9 !== 'ABORT' && sc9 !== 'KICKED_2DEV'));
  }

  // 1. LAY MA TRAN VIET PHAT & TIEN DO THEO DUNG 1 UNIT (1..12)
  function getUnitMatrix(grade, rawUnit) {
    var g = CoreHub.normalizeGrade(grade), gSS = CoreHub.getGradeSS(g);
    var cfg = SchemaManager.readGradeConfig(gSS);
    var maxU = parseInt(cfg.MAX_UNIT, 10) || (g === 'SANDBOX' ? 2 : 7);
    var semStart = parseInt(cfg.SEMESTER_START_UNIT, 10) || 7;
    var targetU = parseInt(cfg.REPORT_TARGET_UNIT, 10) || maxU;
    var unit = Math.max(1, Math.min(12, parseInt(rawUnit, 10) || targetU));
    var unitCode = 'U' + unit;

    var stuSh = gSS.getSheetByName('Students'), logSh = gSS.getSheetByName('Logs');
    var S = COL_MAP.STUDENTS, L = COL_MAP.LOGS;
    var sVals = (stuSh && stuSh.getLastRow() > 1) ? stuSh.getDataRange().getValues() : [];
    var lVals = (logSh && logSh.getLastRow() > 1) ? logSh.getDataRange().getValues() : [];

    var bySid = {};
    for (var i = 1; i < lVals.length; i++) {
      var sidL = String(lVals[i][L.SID] || '').trim().toUpperCase();
      var uPart = String(lVals[i][L.UNIT_PART] || '').trim();
      var um = uPart.match(/Unit\s*(\d+)/i);
      if (!sidL || !um || parseInt(um[1], 10) !== unit) continue;
      (bySid[sidL] = bySid[sidL] || []).push(lVals[i]);
    }

    var students = [], sum = { total: 0, done: 0, owed: 0, missingBoth: 0, clean: 0 };
    for (var r = 1; r < sVals.length; r++) {
      var sr = sVals[r], sid = String(sr[S.ID] || '').trim().toUpperCase();
      var st = String(sr[S.STATUS] || 'ACTIVE').trim().toUpperCase();
      if (!sid || sid === 'T11' || (g !== 'SANDBOX' && st !== 'ACTIVE') || st === 'PAUSED') continue;

      var myLogs = bySid[sid] || [], doneSet = {}, errMap = {}, errList = [];
      myLogs.forEach(function (lr) {
        var subj = String(lr[L.SUBJECT] || '').toLowerCase(), up = String(lr[L.UNIT_PART] || '').trim();
        if (isValidDone_(lr)) doneSet[subj + '|' + up] = true;
        if (isHonestL1_(lr) && lr[L.ERRORS]) {
          String(lr[L.ERRORS]).split(';;').map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (it) {
            var p = it.split('::');
            var vn = (p[0] || '').replace(/[\*~]/g, '').trim();
            var en = (p[1] || '').replace(/[\*~]/g, '').trim();
            var typed = (p[4] || '(Trống)').trim();
            if (!vn || !en) return;
            var k = subj + '||' + vn.toLowerCase();
            if (!errMap[k]) {
              errMap[k] = true;
              errList.push({ subj: subj.toUpperCase(), vn: vn, en: en, typed: typed });
            }
          });
        }
      });

      var tasks = {
        wf1: !!(doneSet['wordform|Unit ' + unit + ' - P1'] || doneSet['wordform|Unit ' + unit]),
        wf2: !!doneSet['wordform|Unit ' + unit + ' - P2'],
        tv1: !!(doneSet['vocab|Unit ' + unit + ' - P1'] || doneSet['vocab|Unit ' + unit]),
        tv2: !!doneSet['vocab|Unit ' + unit + ' - P2'],
        pr1: !!(doneSet['prep|Unit ' + unit + ' - P1'] || doneSet['prep|Unit ' + unit]),
        pr2: !!doneSet['prep|Unit ' + unit + ' - P2']
      };
      var doneCount = (tasks.wf1 ? 1 : 0) + (tasks.wf2 ? 1 : 0) + (tasks.tv1 ? 1 : 0) + (tasks.tv2 ? 1 : 0) + (tasks.pr1 ? 1 : 0) + (tasks.pr2 ? 1 : 0);
      var pArr = String(sr[S.PENALTY_CHK] || '').split(',').map(function (x) { return x.trim().toUpperCase(); }).filter(Boolean);
      var ticked = pArr.indexOf(unitCode) > -1;

      var status = 'CLEAN';
      if (ticked) { status = 'DONE'; sum.done++; }
      else if (doneCount < 6) { status = 'MISSING_BOTH'; sum.missingBoth++; }
      else if (errList.length > 0) { status = 'OWED'; sum.owed++; }
      else { status = 'CLEAN'; sum.clean++; }
      sum.total++;

      students.push({
        id: sid, name: String(sr[S.NAME] || sid), lop: String(sr[S.LOP] || ''),
        statusTag: st, tasks: tasks, doneCount: doneCount,
        errCount: errList.length, errors: errList, ticked: ticked, penaltyStatus: status
      });
    }

    var weight = { OWED: 0, MISSING_BOTH: 1, DONE: 2, CLEAN: 3 };
    students.sort(function (a, b) {
      return (weight[a.penaltyStatus] - weight[b.penaltyStatus]) || (b.errCount - a.errCount) || a.id.localeCompare(b.id);
    });
    return {
      status: 'ok', grade: g, unit: unit, maxUnit: maxU, targetUnit: targetU,
      semesterStartUnit: semStart, hasGeminiKey: hasGeminiKey(), keyInfo: getKeyInfo_(),
      summary: sum, students: students
    };
  }

  // 2. TICK / BO TICK NGHIEM THU VIET PHAT 1-CLICK (DONG BO NGAY CONG PHU HUYNH)
  function togglePenaltyTick(grade, studentId, rawUnit, ticked) {
    var g = CoreHub.normalizeGrade(grade), sid = String(studentId || '').trim().toUpperCase();
    var unit = Math.max(1, Math.min(12, parseInt(rawUnit, 10) || 1)), code = 'U' + unit;
    return CoreHub.withGradeLock(g, function () {
      var gSS = CoreHub.getGradeSS(g), stuSh = gSS.getSheetByName('Students'), S = COL_MAP.STUDENTS;
      var f = Ledger.findStudentRow_(stuSh, sid);
      if (!f) return { status: 'error', message: 'Không tìm thấy Mã HS: ' + sid };
      var arr = String(f.data[S.PENALTY_CHK] || '').split(',').map(function (x) { return x.trim().toUpperCase(); }).filter(Boolean);
      var idx = arr.indexOf(code);
      if (ticked && idx === -1) arr.push(code);
      else if (!ticked && idx > -1) arr.splice(idx, 1);
      var nextVal = arr.join(', ');
      stuSh.getRange(f.row, S.PENALTY_CHK + 1).setValue(nextVal);
      return {
        status: 'ok', studentId: sid, unit: unit, ticked: !!ticked, penaltyChecked: nextVal,
        message: (ticked ? 'Đã TICK hoàn thành viết phạt ' : 'Đã BỎ TICK viết phạt ') + code + ' cho ' + f.data[S.NAME] + ' (Cổng Phụ Huynh đã cập nhật)!'
      };
    }, 10000);
  }

  // 3. AI VISION AUTO-CHECK: HO TRO CA AQ... & AIza..., HIEN RO LOI TUNG CONG (0 AN LOI 400!)
  function parseApiErr_(rawText) {
    var j = CoreHub.safeJsonParse(rawText, null);
    if (j && j.error && j.error.message) return CoreHub.scrubSecrets(String(j.error.message).substring(0, 180));
    return CoreHub.scrubSecrets(String(rawText || '').substring(0, 160));
  }

  function discoverAiStudioModels_(apiKey) {
    var out = [], errMsg = '';
    try {
      var resp = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models?key=' + encodeURIComponent(apiKey), { method: 'get', muteHttpExceptions: true });
      var code = resp.getResponseCode();
      if (code === 200) {
        var data = CoreHub.safeJsonParse(resp.getContentText(), {});
        (data.models || []).forEach(function (m) {
          var nm = String(m.name || '').replace(/^models\//, '');
          var methods = m.supportedGenerationMethods || [];
          if (nm.indexOf('gemini') === 0 && methods.indexOf('generateContent') > -1 && !/(tts|live|embedding|image|robotics|audio)/i.test(nm)) out.push(nm);
        });
      } else { errMsg = 'HTTP ' + code + ': ' + parseApiErr_(resp.getContentText()); }
    } catch (e) { errMsg = e.message; }
    return { models: out, error: errMsg };
  }

  function invokeSingleRoute_(gateway, model, apiKey, body) {
    var base = gateway === 'VERTEX_V1' ? 'https://aiplatform.googleapis.com/v1/publishers/google/models/' : (gateway === 'VERTEX_V1B1' ? 'https://aiplatform.googleapis.com/v1beta1/publishers/google/models/' : 'https://generativelanguage.googleapis.com/v1beta/models/');
    var resp = UrlFetchApp.fetch(base + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(apiKey), { method: 'post', contentType: 'application/json', payload: JSON.stringify(body), muteHttpExceptions: true });
    return { code: resp.getResponseCode(), text: resp.getContentText() };
  }

  function extractJsonFromGemini_(rawText) {
    var json = CoreHub.safeJsonParse(rawText, {}), cand = json && json.candidates && json.candidates[0] && json.candidates[0].content && json.candidates[0].content.parts;
    var clean = (Array.isArray(cand) ? cand.map(function (pt) { return (pt && pt.text) ? pt.text : ''; }).join('') : '').replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
    var parsed = CoreHub.safeJsonParse(clean, null);
    if (!parsed) { var m = clean.match(/\{[\s\S]*\}/); if (m) parsed = CoreHub.safeJsonParse(m[0], null); }
    return parsed;
  }

  function callGeminiWithPool_(primaryKey, promptText, imagesArr, overrideModel) {
    var pool = getPool_(); if (primaryKey && pool.indexOf(primaryKey) === -1) pool.unshift(primaryKey);
    if (!pool.length) return { ok: false, message: 'Chưa có Gemini API Key nào!' };
    if (pool.length === 1) return callGeminiVision_(pool[0], promptText, imagesArr, overrideModel);
    var c = CacheService.getScriptCache(), idx = (parseInt(c.get('S16_AI_RR_IDX') || '0', 10) || 0) % pool.length, errs = [];
    try { c.put('S16_AI_RR_IDX', String((idx + 1) % pool.length), 21600); } catch (e) {}
    for (var k = 0; k < pool.length; k++) { var sl = (idx + k) % pool.length, r = callGeminiVision_(pool[sl], promptText, imagesArr, overrideModel); if (r.ok) { r.keySlot = (sl + 1) + '/' + pool.length; return r; } errs.push('Key#' + (sl + 1) + ': ' + r.message); }
    return { ok: false, message: 'Tất cả ' + pool.length + ' AI Key đều bận/lỗi: ' + errs.slice(0, 2).join(' || ') };
  }
  function callGeminiVision_(apiKey, promptText, imagesArr, overrideModel) {
    var parts = [{ text: promptText }];
    (imagesArr || []).forEach(function (img) {
      var b64 = String(img.data || '').replace(/^data:[^;]+;base64,/, '').trim();
      if (b64) parts.push({ inline_data: { mime_type: img.mimeType || 'image/jpeg', data: b64 } });
    });
    var body = { contents: [{ role: 'user', parts: parts }], generationConfig: { temperature: 0.1, responseMimeType: 'application/json' } };

    var sp = PropertiesService.getScriptProperties(), isAq = /^AQ/i.test(apiKey);
    var ovM = String(overrideModel || '').trim().replace(/^groq:/i, '');
    var taskOrd = (typeof CloudKeyHubStoreS16 !== 'undefined' && CloudKeyHubStoreS16.getTaskModelOrder) ? CloudKeyHubStoreS16.getTaskModelOrder('PENALTY_VISION', ovM) : null;
    var customModel = (ovM && ovM !== 'AUTO') ? ovM : String(sp.getProperty(PROP_GEMINI_MODEL) || 'AUTO').trim();
    var cachedRoute = (ovM && ovM !== 'AUTO') ? '' : String(sp.getProperty(PROP_GEMINI_ROUTE) || '').trim();
    var baseModels = (taskOrd && taskOrd.provider === 'GEMINI' && taskOrd.models.length) ? taskOrd.models.slice() : ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3-flash-preview', 'gemini-3.8-flash', 'gemini-4-hydrogen'];
    if (customModel && customModel !== 'AUTO' && baseModels.indexOf(customModel) !== 0) baseModels.unshift(customModel);

    // Chi quet du phong khi AUTO va danh sach it model — TUYET DOI KHONG unshift de len overrideModel!
    var hasExplicitOv = !!(ovM && ovM !== 'AUTO'), disc = { models: [], error: '' };
    if (hasExplicitOv) {
      baseModels = [ovM];
    } else if (baseModels.length < 3) {
      disc = discoverAiStudioModels_(apiKey);
      disc.models.filter(function (m) { return /flash-lite|flash/i.test(m); }).slice(0, 4).forEach(function (m) {
        if (baseModels.indexOf(m) === -1) baseModels.push(m);
      });
    }

    var gateways = isAq ? ['AI_STUDIO', 'VERTEX_V1', 'VERTEX_V1B1'] : ['AI_STUDIO', 'VERTEX_V1'];
    var routes = [], seen = {};
    var addRoute = function (gw, m) { var k = gw + '|' + m; if (gw && m && !seen[k]) { seen[k] = true; routes.push({ gw: gw, m: m }); } };
    if (cachedRoute && cachedRoute.indexOf('|') > -1 && (customModel === 'AUTO' || cachedRoute.split('|')[1] === customModel)) {
      var cp = cachedRoute.split('|'); addRoute(cp[0], cp[1]);
    }
    gateways.forEach(function (gw) { baseModels.forEach(function (m) { addRoute(gw, m); }); });

    var gwErrors = {}, tried = [];
    for (var i = 0; i < routes.length; i++) {
      var rt = routes[i], res = invokeSingleRoute_(rt.gw, rt.m, apiKey, body);
      tried.push(rt.gw + '/' + rt.m + ':' + res.code);
      if (res.code === 200) {
        var parsed = extractJsonFromGemini_(res.text);
        if (parsed && typeof parsed === 'object') {
          if (!hasExplicitOv) { try { sp.setProperty(PROP_GEMINI_ROUTE, rt.gw + '|' + rt.m); } catch (eS) {} }
          return { ok: true, gateway: rt.gw, model: rt.m, data: parsed };
        }
        gwErrors[rt.gw] = 'JSON không đọc được (' + rt.m + ')';
      } else {
        var eMsg = parseApiErr_(res.text);
        if (!gwErrors[rt.gw]) gwErrors[rt.gw] = 'HTTP ' + res.code + ' (' + rt.m + '): ' + eMsg;
        // Neu bi 401/403 hoac 400 API key not valid -> nhay ngay sang cong khac de khoi ton thoi gian
        if (res.code === 401 || res.code === 403 || (res.code === 400 && /api key not valid|invalid/i.test(eMsg))) {
          while (i + 1 < routes.length && routes[i + 1].gw === rt.gw) i++;
        }
      }
    }
    var summaryParts = Object.keys(gwErrors).map(function (g) { return '[' + g + '] ' + gwErrors[g]; });
    if (disc.error && !gwErrors.AI_STUDIO) summaryParts.push('[AI_STUDIO_LIST] ' + disc.error);
    return { ok: false, message: summaryParts.join(' || ') + ' | Đã thử: ' + tried.slice(0, 6).join(', ') };
  }

  function testGeminiKey() {
    var apiKey = getApiKey(), t0 = Date.now(), ki = getKeyInfo_();
    if (!apiKey) return { status: 'error', keyInfo: ki, message: 'Chưa lưu Gemini API Key nào!' };
    var res = callGeminiVision_(apiKey, 'Trả về duy nhất JSON: {"ok":true,"msg":"API_READY"}', []);
    if (!res.ok) return { status: 'error', keyInfo: ki, message: 'KHÓA ĐANG TEST: ' + ki.maskedKey + ' [' + ki.keyFormat + '] => ' + res.message };
    return {
      status: 'ok', keyInfo: getKeyInfo_(), gateway: res.gateway, model: res.model, ms: Date.now() - t0,
      message: 'API KEY CHẠY NGON LÀNH! Khóa: ' + ki.maskedKey + ' | Cổng: ' + res.gateway + ' | Model: ' + res.model + ' | Kho xoay vòng: ' + getPool_().length + ' AI Key (' + (Date.now() - t0) + 'ms)'
    };
  }

  function buildGradingPrompt(o) {
    var strictTxt = (o.strictness === 2)
      ? 'CHẾ ĐỘ NGHIÊM KHẮC: Yêu cầu chữ viết sạch đẹp (legibilityScore >= 7), đúng chính tả gần như tuyệt đối (>= 90% số lần viết).'
      : 'CHẾ ĐỘ HỢP TÌNH HỢP LÝ (CHỐNG BẮT OAN NÉT CHỮ TAY): Học sinh THCS Việt Nam viết tay thường có nét chữ e hơi hẹp giống c, t có nét móc giống h, i thiếu dấu chấm, u giống v/n, l sát o, a hở giống u. Nếu tổng thể từ đủ chữ cái và đúng cấu trúc từ đó => TÍNH LÀ VIẾT ĐÚNG (validCount), TUYỆT ĐỐI KHÔNG bắt lỗi chính tả vì nét chữ tay! Nếu HS viết nhiều lần (VD 15 lần) và có từ ' + o.reqCount + ' lần viết đúng trở lên (dù 1-2 dòng lỡ sơ suất nhỏ) => vẫn đánh status="PASS", chỉ góp ý nhẹ trong note. CHỈ đánh MISSPELLED khi sai chính tả hệ thống ở đa số dòng khiến validCount < ' + o.reqCount + '.';
    return [
      'Bạn là AI Giám Khảo chấm vở viết phạt tiếng Anh của Thầy Tiến (lớp 6-9 Việt Nam). HS: ' + o.studentName + ' (' + o.sid + ') | Unit ' + o.unit + '.',
      '1. CHỐNG GIAN LẬN & VIẾT NHĂNG CUỘI: Xác minh isHandwritten=true (vở viết tay thật, KHÔNG phải ảnh màn hình/chữ in). Chấm legibilityScore (1-10: <=5 là viết nhăng cuội/ngoáy ẩu không đọc ra từ, 6-7 là chữ tay bình thường đọc rõ, 8-10 là sạch đẹp) và isScribbled=true nếu viết đối phó/ngoáy giun/gạch xóa nhoe nhoét.',
      '2. ĐẾM THỰC TẾ THEO LƯỚI Ô LY (KHÔNG làm tròn tùy tiện thành 10!): Tự xoay ảnh nếu chụp ngang 90/180 độ. Đếm số cột x số hàng thực tế của MỖI từ trên cả ' + o.imgCount + ' trang ảnh (cộng dồn nếu 1 từ nối từ cuối trang trước sang đầu trang sau). Trả rõ totalWritten (tổng số lần viết) và validCount (số lần viết đúng/chấp nhận được). Yêu cầu mỗi từ >= ' + o.reqCount + ' lần đúng.',
      '3. ' + strictTxt,
      'DANH SÁCH ' + o.wordCount + ' TỪ BẮT BUỘC (' + o.reqCount + ' lần/từ):',
      o.wordLines,
      'TRẢ VỀ DUY NHẤT 1 JSON HỢP LỆ (không viết ngoài JSON):',
      '{"isHandwritten":true,"isScribbled":false,"legibilityScore":8,"confidence":"HIGH|MEDIUM|LOW","summary":"Tóm tắt 1-2 câu tiếng Việt có dấu","items":[{"en":"từ","vn":"nghĩa","expectedCount":' + o.reqCount + ',"totalWritten":15,"validCount":15,"foundCount":15,"status":"PASS|SHORT|MISSPELLED|MISSING","note":"nhận xét ngắn"}],"zaloReply":"Tin nhắn văn bản thuần (KHÔNG markdown, KHÔNG emoji) lịch sự gửi Phụ huynh."}'
    ].join('\n');
  }

  function evaluateVerdict(rawRep, studentName, unit, reqCount, strictness, dupOther) {
    var rep = Object.assign({}, rawRep || {}), items = Array.isArray(rep.items) ? rep.items : [];
    var isHand = rep.isHandwritten !== false;
    var legib = Math.max(1, Math.min(10, parseInt(rep.legibilityScore, 10) || 7));
    var minLegib = (strictness === 2) ? 7 : 6;
    var isScribbled = (rep.isScribbled === true) || (legib < minLegib);
    var rescuedCount = 0, failItems = [], softNotes = [];

    items.forEach(function (it) {
      var exp = parseInt(it.expectedCount, 10) || reqCount;
      var tot = Math.max(parseInt(it.totalWritten, 10) || 0, parseInt(it.foundCount, 10) || 0);
      var val = (it.validCount !== undefined && it.validCount !== null && !isNaN(parseInt(it.validCount, 10))) ? parseInt(it.validCount, 10) : tot;
      if (val > tot) tot = val;
      it.expectedCount = exp; it.totalWritten = tot; it.validCount = val; it.foundCount = val;
      var noteTxt = String(it.note || ''), st = String(it.status || 'PASS').toUpperCase();
      var strokeExcuse = /nét chữ|chưa chuẩn nét|hơi giống|giống chữ|nhầm thành h|employce|khó nhìn/i.test(noteTxt);

      if (strictness === 1 && st === 'MISSPELLED' && ((val >= exp) || (tot >= exp && strokeExcuse))) {
        it.status = 'PASS_NOTE'; if (val < exp) { it.validCount = tot; it.foundCount = tot; }
        it.note = (noteTxt ? (noteTxt + ' ') : '') + '[Đạt: đủ số lượng, châm chước nét chữ tay]';
        rescuedCount++; softNotes.push(it.en);
      } else if (tot === 0) it.status = 'MISSING';
      else if (tot < exp) it.status = 'SHORT';
      else if (val < exp) it.status = 'MISSPELLED';
      else it.status = (st === 'PASS_NOTE') ? 'PASS_NOTE' : 'PASS';
      if (it.status !== 'PASS' && it.status !== 'PASS_NOTE') failItems.push(it);
    });

    var allQtyEnough = items.length > 0 && items.every(function (it) { return (it.totalWritten || 0) >= (it.expectedCount || reqCount); });
    var tier = 'PASS', overallPass = false;
    if (dupOther || !isHand) { tier = 'FAIL_FRAUD'; }
    else if (isScribbled) { tier = 'FAIL_SCRIBBLE'; }
    else if (failItems.length === 0 && items.length > 0) { tier = softNotes.length ? 'PASS_WITH_NOTE' : 'PASS'; overallPass = true; }
    else if (String(rep.confidence || '').toUpperCase() === 'LOW' && allQtyEnough) { tier = 'PENDING_TEACHER'; }
    else { tier = 'FAIL_CONTENT'; }

    rep.items = items; rep.isHandwritten = isHand; rep.isScribbled = isScribbled;
    rep.legibilityScore = legib; rep.verdictTier = tier; rep.overallPass = overallPass;
    if (overallPass && rescuedCount > 0) {
      rep.summary = 'Đạt yêu cầu ' + items.length + '/' + items.length + ' từ (chữ rõ ' + legib + '/10). Đã châm chước nét chữ viết tay ở: ' + softNotes.join(', ') + '.';
      rep.zaloReply = 'Kinh chao Phu huynh em ' + studentName + '. Thay Tien xac nhan con da hoan thanh du bai viet phat Unit ' + unit + ' (' + items.length + '/' + items.length + ' tu, chu ro rang ' + legib + '/10) va da cap nhat Hoan Thanh tren Cong Phu Huynh. Lan sau con luu y viet ro net hon o cac tu: ' + softNotes.join(', ') + ' de bai sach dep hon nhe. Cam on gia dinh!';
    } else if (tier === 'FAIL_SCRIBBLE') {
      rep.summary = 'Chữ viết còn ẩu / khó đọc (' + legib + '/10) — cần viết lại nắn nót, rõ chữ hơn!';
      rep.zaloReply = 'Kinh chao Phu huynh em ' + studentName + '. Con da nop bai viet phat Unit ' + unit + ', tuy nhien net chu con kha au va kho doc (' + legib + '/10). Phu huynh nhac con chep lai nan not, ro rang hon roi chup nop lai de Thay duyet nhe. Cam on gia dinh!';
    } else if (tier === 'PENDING_TEACHER') {
      rep.summary = 'Đã viết đủ số dòng nhưng ảnh hơi mờ nên AI chuyển Thầy liếc nhanh 2 giây để duyệt!';
    }
    return rep;
  }

  function aiCheckPenaltyImages(grade, params) {
    var apiKey = getApiKey() || (getPool_()[0] || '');
    if (!apiKey) return { status: 'error', needKey: true, message: 'Chưa cài đặt Gemini API Key! Hãy bấm nút "CÀI API KEY" ở góc trên.' };
    var imgs = Array.isArray(params.images) ? params.images.slice(0, 8) : [];
    if (!imgs.length) return { status: 'error', message: 'Bạn chưa dán hoặc chọn ảnh viết phạt nào!' };
    var g = CoreHub.normalizeGrade(grade), sid = String(params.studentId || '').trim().toUpperCase();
    var unit = Math.max(1, Math.min(12, parseInt(params.unit, 10) || 7));
    var reqCount = Math.max(1, Math.min(30, parseInt(params.requiredCount, 10) || 5));
    var rules = SchemaManager.readGlobalRules(false), strictness = parseInt(params.strictness || rules.PENALTY_STRICTNESS, 10) === 2 ? 2 : 1;

    var mat = getUnitMatrix(g, unit), stu = (mat.students || []).find(function (x) { return x.id === sid; });
    if (!stu) return { status: 'error', message: 'Không tìm thấy HS ' + sid + ' ở Khối ' + g };
    var expected = (Array.isArray(params.customWords) && params.customWords.length) ? params.customWords : (stu.errors || []);
    if (!expected.length) return { status: 'error', message: stu.name + ' hiện chưa có từ sai L1 nào ở Unit ' + unit + ' để đối chiếu!' };

    var wordLines = expected.map(function (w, i) { return (i + 1) + '. [' + (w.subj || 'VOCAB') + '] "' + w.en + '" (' + w.vn + ')'; }).join('\n');
    var prompt = buildGradingPrompt({ studentName: stu.name, sid: sid, unit: unit, reqCount: reqCount, imgCount: imgs.length, wordCount: expected.length, wordLines: wordLines, strictness: strictness });
    var aiRes = callGeminiWithPool_(apiKey, prompt, imgs, params.overrideModel);
    if (!aiRes.ok) return { status: 'error', message: 'Lỗi AI Vision: ' + aiRes.message };

    var report = evaluateVerdict(aiRes.data, stu.name, unit, reqCount, strictness, '');
    var autoTicked = false;
    // Teacher confirmation is separate from the AI call.
    report.zaloReply = 'AI chỉ đưa ra gợi ý. Thầy xem ảnh, duyệt và tick riêng trước khi thông báo hoàn thành.';
    return { status: 'ok', model: aiRes.model, studentId: sid, studentName: stu.name, unit: unit, requiredCount: reqCount, strictness: strictness, autoTicked: autoTicked, report: report };
  }

  // 4. XUAT BANG BAO_CAO_TIEN_DO RA GOOGLE SHEETS THEO YEU CAU (DE IN AN)
  function exportUnitSheet(grade, rawUnit) {
    var mat = getUnitMatrix(grade, rawUnit), gSS = CoreHub.getGradeSS(mat.grade);
    var tabName = 'BAO_CAO_U' + mat.unit, sh = gSS.getSheetByName(tabName) || gSS.insertSheet(tabName);
    var headers = ['Mã HS', 'Họ Tên', 'WF1', 'WF2', 'TV1', 'TV2', 'PR1', 'PR2', 'Số Lỗi L1', 'Danh Sách Từ Phạt', 'Nghiệm Thu'];
    var rows = [headers];
    mat.students.forEach(function (s) {
      var t = s.tasks;
      rows.push([
        "'" + s.id, s.name, t.wf1 ? 'XONG' : 'THIẾU', t.wf2 ? 'XONG' : 'THIẾU',
        t.tv1 ? 'XONG' : 'THIẾU', t.tv2 ? 'XONG' : 'THIẾU', t.pr1 ? 'XONG' : 'THIẾU', t.pr2 ? 'XONG' : 'THIẾU',
        s.errCount, s.errors.map(function (e) { return '[' + e.subj + '] ' + e.vn + ' => ' + e.en; }).join('\n') || 'Sạch sẽ',
        s.ticked
      ]);
    });
    sh.clear();
    sh.getRange(1, 1, rows.length, headers.length).setValues(rows).setFontColor('#000000');
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#0f172a').setFontColor('#facc15');
    if (rows.length > 1) sh.getRange(2, 11, rows.length - 1, 1).insertCheckboxes();
    sh.setFrozenRows(1);
    return { status: 'ok', sheetUrl: gSS.getUrl(), tabName: tabName, message: 'Đã xuất bảng in [' + tabName + '] trên file Google Sheets Khối ' + mat.grade + '!' };
  }

  function handleAction(grade, params) {
    var cmd = String(params.cmd || '');
    if (cmd === 'getMatrix') return getUnitMatrix(grade, params.unit);
    if (cmd === 'toggleTick') return togglePenaltyTick(grade, params.studentId, params.unit, !!params.ticked);
    if (cmd === 'saveGeminiKey') return saveGeminiKey(params.apiKey, params.customModel);
    if (cmd === 'testGeminiKey') return testGeminiKey();
    if (cmd === 'aiCheckImages') return aiCheckPenaltyImages(grade, params);
    if (cmd === 'exportUnitSheet') return exportUnitSheet(grade, params.unit);
    if (cmd === 'getSubmissions' && typeof StudentPenaltyS16 !== 'undefined') return StudentPenaltyS16.getAdminInbox(grade, params.unit);
    if (cmd === 'reviewSubmission' && typeof StudentPenaltyS16 !== 'undefined') return StudentPenaltyS16.adminReviewSubmission(grade, params);
    if (cmd === 'importOldL1Errors' && typeof StudentPenaltyS16 !== 'undefined') return StudentPenaltyS16.importOldL1Errors(grade, params);
    if (cmd === 'seedDemoPenalty' && typeof StudentPenaltyS16 !== 'undefined') return StudentPenaltyS16.seedDemoPenalty(grade, params);
    if (cmd === 'clearDemoPenalty' && typeof StudentPenaltyS16 !== 'undefined') return StudentPenaltyS16.clearDemoPenalty(grade);
    return { status: 'error', message: 'Lệnh penaltyAction không hợp lệ: ' + cmd };
  }

  return { hasGeminiKey: hasGeminiKey, getApiKey: getApiKey, saveGeminiKey: saveGeminiKey, callGeminiVision: callGeminiWithPool_, buildGradingPrompt: buildGradingPrompt, evaluateVerdict: evaluateVerdict, getUnitMatrix: getUnitMatrix, togglePenaltyTick: togglePenaltyTick, handleAction: handleAction };
})();
