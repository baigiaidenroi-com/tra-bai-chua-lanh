// =========================================================================
// FILE: 10G_TS10_Drip_Vault.gs | S16 v3.60 (GĐ 4 — KHÓA KÍN KHO ĐỀ TS10 & CẤP PHÁT NHỎ GIỌT)
// MO TA: 1. Luu 01..09.json trong thu muc Google Drive rieng tu S16_TS10_PRIVATE_VAULT/.
//        2. startDripSession: rut 10-15 cau theo (topic, level), GO SACH dap an & giai thich!
//        3. gradeDripQuestion: cham 100% tren Server, CHI tra dap an & giai thich SAU KHI NOP!
// =========================================================================

var Ts10DripVaultS16 = (function () {
  var VAULT_FOLDER = 'S16_TS10_PRIVATE_VAULT';
  var TOPIC_FILES = {
    '01': '01_phonetics.json', '02': '02_stress.json', '03': '03_mcq_vocab_grammar.json',
    '04': '04_signs_notices.json', '05': '05_reading_tf_mcq.json', '06': '06_guided_cloze.json',
    '07': '07_word_formation.json', '08': '08_dictionary_entry.json', '09': '09_sentence_transform.json'
  };

  function normAns_(s) {
    return String(s || '').toLowerCase().replace(/[\u2018\u2019`]/g, "'").replace(/[.,!?;:"()]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function getVaultDir_() {
    var root = CoreHub.getOrCreateFolder(DriveApp.getRootFolder(), 'S16_MASTER_VAULT');
    return CoreHub.getOrCreateFolder(root, VAULT_FOLDER);
  }

  function readTopicBank_(topicId) {
    var tid = String(topicId || '01').padStart(2, '0'), fn = TOPIC_FILES[tid];
    if (!fn) return null;
    var cache = CacheService.getScriptCache(), cKey = 'S16_DRIP_BK_' + tid, hit = cache.get(cKey);
    if (hit) { try { return JSON.parse(hit); } catch (e) {} }
    try {
      var dir = getVaultDir_(), it = dir.getFilesByName(fn);
      if (!it.hasNext()) return null;
      var parsed = CoreHub.safeJsonParse(it.next().getBlob().getDataAsString('UTF-8'), null);
      if (parsed && Array.isArray(parsed.items)) {
        try { var raw = JSON.stringify(parsed); if (raw.length < 95000) cache.put(cKey, raw, 300); } catch (eC) {}
        return parsed;
      }
    } catch (e) {}
    return null;
  }

  function pushBankTopicToDrive(params) {
    if (!S16Security.isAdmin(params && params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    var tid = String(params.topicId || params.topic || '').padStart(2, '0'), fn = TOPIC_FILES[tid];
    if (!fn) return { status: 'error', message: 'Mã chuyên đề không hợp lệ: ' + tid };
    var payload = params.bankJson || params.data;
    var rawStr = (typeof payload === 'string') ? payload : JSON.stringify(payload || {});
    var parsed = CoreHub.safeJsonParse(rawStr, null);
    if (!parsed || !Array.isArray(parsed.items)) return { status: 'error', message: 'Dữ liệu JSON chuyên đề thiếu mảng items!' };
    var dir = getVaultDir_(), it = dir.getFilesByName(fn);
    if (it.hasNext()) it.next().setContent(rawStr);
    else dir.createFile(fn, rawStr, MimeType.PLAIN_TEXT);
    try { CacheService.getScriptCache().remove('S16_DRIP_BK_' + tid); } catch (e) {}
    return { status: 'ok', topic: tid, file: fn, count: parsed.items.length, message: '🔒 Đã khóa kín ' + parsed.items.length + ' câu (' + fn + ') vào Google Drive Riêng Tư!' };
  }

  function getDripVaultStatus(params) {
    if (!S16Security.isAdmin(params && params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị!' };
    var dir = getVaultDir_(), topics = {};
    Object.keys(TOPIC_FILES).forEach(function (tid) {
      var it = dir.getFilesByName(TOPIC_FILES[tid]);
      topics[tid] = { file: TOPIC_FILES[tid], synced: it.hasNext() };
    });
    var syncedCnt = Object.keys(topics).filter(function (k) { return topics[k].synced; }).length;
    return { status: 'ok', vaultFolder: VAULT_FOLDER, syncedCount: syncedCnt, totalTopics: 9, topics: topics };
  }

  function stripAnswersForClient_(it) {
    var out = {};
    Object.keys(it || {}).forEach(function (k) {
      if (['answer', 'accepted_answers', 'explain_vi', 'trap_note', 'evidence_quote', 'passage_vi', 'paraphrase_table'].indexOf(k) === -1) out[k] = it[k];
    });
    out._dripLocked = true;
    return out;
  }

  function startDripSession(grade, params) {
    var g = CoreHub.normalizeGrade(grade), sid = String(params.studentId || '').trim().toUpperCase();
    var tid = String(params.topic || params.topicId || '01').padStart(2, '0');
    var lv = Math.max(1, Math.min(3, parseInt(params.level, 10) || 1));
    var cnt = Math.max(5, Math.min(15, parseInt(params.count, 10) || 10));
    var bank = readTopicBank_(tid);
    if (!bank || !Array.isArray(bank.items) || !bank.items.length) {
      return { status: 'ok', dripMode: false, needsDriveSync: true, message: 'Kho kín Drive chưa có file ' + TOPIC_FILES[tid] + ' — đang dùng chế độ dự phòng!' };
    }
    var ovRes = (typeof CloudAiDispatcherS16 !== 'undefined' && CloudAiDispatcherS16.getLiveOverrides) ? CloudAiDispatcherS16.getLiveOverrides(g, {}) : null;
    var overrides = (ovRes && ovRes.liveOverrides && typeof ovRes.liveOverrides === 'object') ? ovRes.liveOverrides : {};
    var all = bank.items.map(function (it) {
      var ov = overrides[it.q_hash] || overrides[it.id];
      return ov ? Object.assign({}, it, ov) : Object.assign({}, it);
    });
    var byLv = all.filter(function (x) { return Number(x.level) === lv; });
    var pool = byLv.length ? byLv.slice() : all.slice();
    // Shuffle deterministically-random & draw small drip batch
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }
    var chosen = pool.slice(0, cnt);
    var sesId = 'DRP_' + sid + '_' + tid + '_' + Date.now() + '_' + Math.floor(Math.random() * 999);
    var keyMap = {};
    chosen.forEach(function (q, idx) {
      var qk = String(q.id || q.q_hash || ('Q' + idx));
      keyMap[qk] = {
        id: qk, q_hash: q.q_hash || qk, answer: String(q.answer || ''),
        accepted_answers: Array.isArray(q.accepted_answers) ? q.accepted_answers : [],
        explain_vi: String(q.explain_vi || ''), trap_note: String(q.trap_note || ''),
        evidence_quote: String(q.evidence_quote || ''), passage_vi: String(q.passage_vi || ''),
        paraphrase_table: Array.isArray(q.paraphrase_table) ? q.paraphrase_table : []
      };
    });
    try { CacheService.getScriptCache().put('S16_TS10_DRIP_' + sesId, JSON.stringify({ sid: sid, grade: g, topic: tid, level: lv, keys: keyMap }), 3600); } catch (eS) {}
    return {
      status: 'ok', dripMode: true, sessionId: sesId, topic: tid, level: lv,
      items: chosen.map(stripAnswersForClient_)
    };
  }

  function gradeDripQuestion(grade, params) {
    var sesId = String(params.sessionId || '').trim(), qKey = String(params.questionKey || '').trim();
    var raw = sesId ? CacheService.getScriptCache().get('S16_TS10_DRIP_' + sesId) : '';
    if (!raw) return { status: 'error', message: 'Phiên làm bài đã hết hạn (60 phút) — hãy mở cụm mới!' };
    var ses = CoreHub.safeJsonParse(raw, null), rec = ses && ses.keys && ses.keys[qKey];
    if (!rec) return { status: 'error', message: 'Không tìm thấy câu hỏi trong phiên hiện tại!' };
    var userVal = String(params.userVal || '').trim(), isMcq = !!params.isMcq, ok = false;
    if (isMcq) ok = userVal.toUpperCase() === String(rec.answer || '').trim().toUpperCase();
    else {
      var uN = normAns_(userVal), acc = [rec.answer].concat(rec.accepted_answers || []);
      ok = acc.some(function (a) { return normAns_(a) === uN; });
    }
    return {
      status: 'ok', ok: ok, answer: rec.answer, accepted_answers: rec.accepted_answers,
      explain_vi: rec.explain_vi, trap_note: rec.trap_note, evidence_quote: rec.evidence_quote,
      passage_vi: rec.passage_vi, paraphrase_table: rec.paraphrase_table
    };
  }

  return {
    TOPIC_FILES: TOPIC_FILES, pushBankTopicToDrive: pushBankTopicToDrive,
    getDripVaultStatus: getDripVaultStatus, startDripSession: startDripSession,
    gradeDripQuestion: gradeDripQuestion
  };
})();
