// =========================================================================
// FILE: 10F_Grammar_Academy_And_AI_Penalty.gs | S16 v3.58 (GĐ 2 V4 REBOOT)
// MO TA: 1. Hoc Vien Ngu Phap Video YouTube theo Khoi/Unit (0-code CRUD).
//        2. Test Ngu Phap rieng tung Khoi/Unit (+300V dung / -100V sai, max 3 bua/10 cau).
//        3. AI Vision Viet Phat Ngu Phap x5 (1 nut nop gop, Ma Phien #..., cham cuon chieu +250V/cau).
//        4. Duyet tay 2 giay (Full / Phan dat / Tu choi) + Ticker Thieu Sot cho PH & HS.
// =========================================================================

var GrammarAcademyS16 = (function () {
  var PROP_CATALOG = 'S16_V4_GRAMMAR_VIDEO_V1';
  var DEFAULT_TOPICS = [
    { id: 'GR01', order: 1, grade: 'ALL', unit: 1, title: '01. 6 Thì Cơ Bản & Dấu Hiệu Nhận Biết', youtubeId: '', formula: 'HTĐ: S + V(s/es) | HTTD: S + am/is/are + V-ing | QKĐ: S + V2/ed | HTHT: S + have/has + V3/ed', trap: 'Cẩn thận since (+ mốc) vs for (+ khoảng) và when/while chia QKTD!', unlistedOnly: false },
    { id: 'GR02', order: 2, grade: 'ALL', unit: 2, title: '02. Câu Bị Động (Passive Voice)', youtubeId: '', formula: 'S + be (chia thì) + V3/ed (+ by O). Modal: S + can/must/will + be + V3/ed.', trap: 'Chủ ngữ số ít/nhiều sau khi đảo tân ngữ lên đầu rất dễ chia sai to be!', unlistedOnly: false },
    { id: 'GR03', order: 3, grade: '9', unit: 7, title: '03. Câu Điều Kiện (If Loại 1, 2 & Unless)', youtubeId: '', formula: 'L1: If + S + V(s/es), S + will + V0 | L2: If + S + V2/ed (were), S + would + V0', trap: 'Unless = If ... not -> Sau Unless KHÔNG dùng thể phủ định!', unlistedOnly: false },
    { id: 'GR04', order: 4, grade: '9', unit: 8, title: '04. Mệnh Đề Quan Hệ (Who / Which / That / Whose)', youtubeId: '', formula: 'Người (S/O): who/that | Vật: which/that | Sở hữu: whose + N | Nơi chốn: where', trap: 'KHÔNG dùng THAT sau dấu phẩy (,) hoặc ngay sau giới từ (in/on/to which)!', unlistedOnly: false },
    { id: 'GR05', order: 5, grade: '9', unit: 9, title: '05. Câu Tường Thuật (Reported Speech)', youtubeId: '', formula: 'Lùi 1 thì (HTĐ->QKĐ, QKĐ->QKHT, will->would) + đổi đại từ & trạng từ thời gian.', trap: 'Câu hỏi Yes/No dùng if/whether + S + V (KHÔNG đảo trợ động từ lên trước S)!', unlistedOnly: false },
    { id: 'GR06', order: 6, grade: '8', unit: 7, title: '06. Câu So Sánh & Cấu Trúc Too / Enough / So...That', youtubeId: '', formula: 'So sánh hơn: adj-er / more adj + than | So + adj + that | Too + adj + to V0', trap: 'Adj + enough + to V0 (enough ĐỨNG SAU tính từ, ĐỨNG TRƯỚC danh từ)!', unlistedOnly: false },
    { id: 'GR07', order: 7, grade: '9', unit: 10, title: '07. Câu Ước (Wish) & Cấu Trúc Suggest', youtubeId: '', formula: 'Wish HT: S + wish + S + V2/ed (were) | Suggest + V-ing / that + S + (should) + V0', trap: 'Sau suggest KHÔNG dùng to V0; sau wish hiện tại luôn dùng WERE cho mọi ngôi!', unlistedOnly: false },
    { id: 'GR08', order: 8, grade: 'ALL', unit: 4, title: '08. Danh Động Từ (V-ing) & Động Từ Nguyên Mẫu (to V)', youtubeId: '', formula: 'Enjoy/avoid/mind/finish + V-ing | Decide/want/hope/manage + to V0', trap: 'Remember/stop/try + V-ing (đã làm/dừng hẳn/thử) khác hẳn + to V0 (sẽ làm/dừng để làm/cố)!', unlistedOnly: false },
    { id: 'GR09', order: 9, grade: '9', unit: 11, title: '09. Liên Từ & Mệnh Đề Nhượng Bộ (Although / Despite)', youtubeId: '', formula: 'Although/Though/Even though + S + V | Despite/In spite of + V-ing / Cụm N', trap: 'Tuyệt đối KHÔNG dùng cả Although và But trong cùng 1 câu!', unlistedOnly: false },
    { id: 'GR10', order: 10, grade: 'ALL', unit: 5, title: '10. Câu Hỏi Đuôi (Tag Questions) & Động Từ Khuyết Thiếu', youtubeId: '', formula: 'Vế trước khẳng định -> đuôi phủ định (và ngược lại). Let us -> shall we?', trap: 'I am -> aren\'t I? | Never/seldom/hardly mang nghĩa PHỦ ĐỊNH -> đuôi phải KHẲNG ĐỊNH!', unlistedOnly: false },
    { id: 'GR11', order: 11, grade: 'ALL', unit: 6, title: '11. Giới Từ & Cụm Động Từ Trọng Tâm (Phrasal Verbs)', youtubeId: '', formula: 'Look after (chăm sóc) | Look forward to + V-ing | Turn down (từ chối) | Put off (hoãn)', trap: 'Look forward to / Be used to / Get used to + V-ING (KHÔNG cộng V0)!', unlistedOnly: false },
    { id: 'GR12', order: 12, grade: '9', unit: 12, title: '12. Word Formation & Bẫy Đề Tuyển Sinh 10 TP.HCM', youtubeId: '', formula: 'Sau a/an/the/tính từ sở hữu + (Adj) + N | Trước Adj / bổ nghĩa V thường dùng Adv (-ly).', trap: 'Chú ý danh từ chỉ người (-er/-or/-ist) vs vật (-tion/-ment) và tiền tố phủ định (un-/im-/dis-)!', unlistedOnly: false }
  ];

  var DEFAULT_QS = {
    GR01: [
      { id: 'G1_1', q: 'She _____ to school by bike every morning.', opts: ['go', 'goes', 'is going', 'went'], ans: 'B', formula: 'HTĐ: ngôi thứ 3 số ít (She) + V-s/es (every morning).' },
      { id: 'G1_2', q: 'We _____ English in this center since 2024.', opts: ['learn', 'learned', 'have learned', 'are learning'], ans: 'C', formula: 'HTHT: since + mốc thời gian -> S + have/has + V3/ed.' },
      { id: 'G1_3', q: 'When I arrived, they _____ dinner together.', opts: ['have', 'were having', 'had', 'are having'], ans: 'B', formula: 'QKTD: 1 hành động đang xảy ra (were having) thì hành động khác xen vào (arrived).' },
      { id: 'G1_4', q: 'Listen! Someone _____ at the front door.', opts: ['knocks', 'knocked', 'is knocking', 'has knocked'], ans: 'C', formula: 'HTTD: sau mệnh lệnh Listen!/Look! -> am/is/are + V-ing.' },
      { id: 'G1_5', q: 'My father _____ Ho Chi Minh City last weekend.', opts: ['visits', 'visited', 'has visited', 'will visit'], ans: 'B', formula: 'QKĐ: có last weekend -> chia V2/ed (visited).' }
    ],
    GR03: [
      { id: 'G3_1', q: 'If he _____ hard, he will pass the Grade 10 exam.', opts: ['study', 'studies', 'studied', 'will study'], ans: 'B', formula: 'ĐK Loại 1: If + S + V(s/es), S + will + V0.' },
      { id: 'G3_2', q: 'If I _____ you, I would revise grammar every evening.', opts: ['am', 'was', 'were', 'had been'], ans: 'C', formula: 'ĐK Loại 2: If + S + were (cho mọi ngôi), S + would + V0.' },
      { id: 'G3_3', q: 'Unless you _____ early, you will miss the bus.', opts: ['leave', 'don\'t leave', 'left', 'won\'t leave'], ans: 'A', formula: 'Unless = If ... not -> Sau Unless dùng khẳng định (leave).' },
      { id: 'G3_4', q: 'What _____ you do if you found a wallet on the street?', opts: ['will', 'would', 'do', 'did'], ans: 'B', formula: 'ĐK Loại 2: mệnh đề If có V2 (found) -> mệnh đề chính dùng would + V0.' },
      { id: 'G3_5', q: 'She will join us if she _____ her homework on time.', opts: ['finish', 'finishes', 'finished', 'will finish'], ans: 'B', formula: 'ĐK Loại 1: mệnh đề If chia HTĐ (she finishes), không dùng will.' }
    ],
    GR04: [
      { id: 'G4_1', q: 'The teacher _____ taught us English last year is very kind.', opts: ['which', 'who', 'whom', 'whose'], ans: 'B', formula: 'MĐQH chỉ người làm chủ ngữ (trước động từ taught) -> dùng who.' },
      { id: 'G4_2', q: 'This is the book _____ I borrowed from the library.', opts: ['who', 'whom', 'which', 'whose'], ans: 'C', formula: 'MĐQH chỉ vật (the book) -> dùng which/that.' },
      { id: 'G4_3', q: 'Mr. Nam, _____ lives next door, is a famous doctor.', opts: ['that', 'who', 'which', 'whom'], ans: 'B', formula: 'MĐQH không xác định có dấu phẩy (,) -> KHÔNG dùng that, dùng who.' },
      { id: 'G4_4', q: 'The student _____ notebook was lost felt very worried.', opts: ['who', 'which', 'whose', 'that'], ans: 'C', formula: 'Sở hữu (whose + danh từ notebook) -> dùng whose.' },
      { id: 'G4_5', q: 'Da Lat is the city _____ my family spent our holiday.', opts: ['which', 'where', 'when', 'who'], ans: 'B', formula: 'Trạng từ quan hệ chỉ nơi chốn (in which = where) -> dùng where.' }
    ]
  };

  function extractYoutubeId_(raw) {
    var s = String(raw || '').trim();
    if (!s) return '';
    if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
    var m = s.match(/(?:v=|\/embed\/|youtu\.be\/|\/shorts\/)([A-Za-z0-9_-]{11})/i);
    return m ? m[1] : '';
  }

  function makeSessionCode_(sid, tag) {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', code = '';
    for (var i = 0; i < 3; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
    return String(sid || 'HS').slice(0, 8) + '-' + String(tag || 'GR').slice(0, 6) + '-#' + code;
  }

  function readCatalog_() {
    var raw = PropertiesService.getScriptProperties().getProperty(PROP_CATALOG);
    var saved = raw ? CoreHub.safeJsonParse(raw, null) : null;
    if (!Array.isArray(saved) || !saved.length) return DEFAULT_TOPICS.slice();
    return saved.sort(function (a, b) { return (parseInt(a.order, 10) || 99) - (parseInt(b.order, 10) || 99); });
  }

  function saveGrammarLesson(params) {
    var list = readCatalog_(), rawId = String(params.id || '').trim().toUpperCase();
    var id = rawId || ('GR' + String(list.length + 1).padStart(2, '0'));
    var ytId = extractYoutubeId_(params.youtubeUrl || params.youtubeId || '');
    var rec = {
      id: id,
      order: Math.max(1, parseInt(params.order, 10) || (list.length + 1)),
      grade: String(params.grade || 'ALL').trim().toUpperCase(),
      unit: Math.max(0, Math.min(12, parseInt(params.unit, 10) || 0)),
      title: String(params.title || '').trim().slice(0, 120) || ('Chuyên đề ' + id),
      youtubeId: ytId,
      formula: String(params.formula || '').trim().slice(0, 600),
      trap: String(params.trap || '').trim().slice(0, 400),
      unlistedOnly: !!params.unlistedOnly
    };
    var idx = list.findIndex(function (x) { return x.id === id; });
    if (idx >= 0) list[idx] = rec; else list.push(rec);
    list.sort(function (a, b) { return (parseInt(a.order, 10) || 99) - (parseInt(b.order, 10) || 99); });
    PropertiesService.getScriptProperties().setProperty(PROP_CATALOG, JSON.stringify(list));
    return { status: 'ok', lesson: rec, lessons: list, message: '✅ Đã lưu bài giảng [' + rec.title + ']' + (ytId ? (' (YouTube: ' + ytId + ')') : ' (chưa gắn link video)') + '!' };
  }

  function deleteGrammarLesson(params) {
    var id = String(params.id || '').trim().toUpperCase(), list = readCatalog_().filter(function (x) { return x.id !== id; });
    PropertiesService.getScriptProperties().setProperty(PROP_CATALOG, JSON.stringify(list));
    return { status: 'ok', lessons: list, message: '🗑️ Đã xóa chuyên đề ' + id + '!' };
  }

  function buildQuestionsForTopic_(gSS, grade, topicObj) {
    var out = [], u = parseInt(topicObj.unit, 10) || 0;
    try {
      var bSh = gSS.getSheetByName('VocabBank');
      if (bSh && bSh.getLastRow() > 1) {
        var vals = bSh.getRange(2, 1, Math.min(1800, bSh.getLastRow() - 1), 8).getValues();
        vals.forEach(function (r, idx) {
          var tp = String(r[0] || '').trim().toLowerCase(), uR = parseInt(r[1], 10) || 0;
          if (tp !== 'grammar') return;
          if (u > 0 && uR > 0 && uR !== u) return;
          var qTxt = String(r[3] || '').trim(), enAns = String(r[4] || '').trim(), ex = String(r[5] || '').trim();
          var opts = ex ? ex.split('|').map(function (x) { return x.trim(); }).filter(Boolean) : [];
          if (qTxt && opts.length >= 2) {
            out.push({ id: 'BK_' + idx, q: qTxt, opts: opts.slice(0, 4), ans: enAns.toUpperCase().slice(0, 1) || 'A', formula: String(r[6] || topicObj.formula || '').trim() });
          }
        });
      }
    } catch (e) {}
    var fb = DEFAULT_QS[topicObj.id] || DEFAULT_QS.GR03;
    while (out.length < 5) {
      var src = fb[out.length % fb.length];
      out.push({ id: topicObj.id + '_' + (out.length + 1), q: src.q, opts: src.opts.slice(), ans: src.ans, formula: src.formula || topicObj.formula || '' });
    }
    return out.slice(0, 10);
  }

  function computeDeficitSummary(gSS, grade, sid, stuRowData, inv) {
    var S = COL_MAP.STUDENTS, bb = CoreHub.safeNormalizeBlackbook(stuRowData[S.BB_JSON]);
    var pChecked = String(stuRowData[S.PENALTY_CHK] || '').split(',').map(function (x) { return x.trim().toUpperCase(); }).filter(Boolean);
    var cfg = SchemaManager.readGradeConfig(gSS), semStart = parseInt(cfg.SEMESTER_START_UNIT, 10) || 7;
    var deadlines = SchemaManager.readDeadlines(gSS) || [], nowMs = Date.now();
    var logs = [], logSh = gSS.getSheetByName('Logs'), L = COL_MAP.LOGS;
    if (logSh && logSh.getLastRow() > 1) {
      var vals = logSh.getRange(2, 1, logSh.getLastRow() - 1, 15).getValues();
      for (var i = vals.length - 1; i >= 0; i--) {
        if (String(vals[i][L.SID] || '').trim().toUpperCase() === sid) logs.push(vals[i]);
      }
    }
    var doneSet = {}, vocabErrByUnit = {};
    logs.forEach(function (r) {
      var act = String(r[L.ACT] || '').toUpperCase(), sec = String(r[L.SEC] || 'OK').toUpperCase();
      var subj = String(r[L.SUBJ] || '').toLowerCase(), unitS = String(r[L.UNIT] || '').trim();
      var anXa = String(r[L.AN_XA] || '').trim() !== '';
      if ((act === 'TEST_L1' || act === 'TEST_FARM') && (anXa || (sec !== 'SURRENDER' && sec !== 'ABORT' && sec !== 'KICKED_2DEV'))) doneSet[subj + '|' + unitS] = true;
      if (act === 'TEST_L1' && (anXa || sec === 'OK') && r[L.ERRORS]) {
        var um = unitS.match(/Unit\s*(\d+)/i);
        if (um) {
          var uN = parseInt(um[1], 10);
          if (uN >= semStart && pChecked.indexOf('U' + uN) === -1) {
            vocabErrByUnit[uN] = vocabErrByUnit[uN] || {};
            String(r[L.ERRORS]).split(';;').filter(Boolean).forEach(function (it) {
              var en = String((it.split('::')[1] || '')).replace(/[\*~]/g, '').trim().toLowerCase();
              if (en) vocabErrByUnit[uN][en] = true;
            });
          }
        }
      }
    });
    var missingTests = [];
    deadlines.forEach(function (dl) {
      var up = 'Unit ' + dl.unit + (dl.part !== '0' ? (' - P' + dl.part) : '');
      if (doneSet[dl.type + '|' + up]) return;
      var dlMs = dl.iso ? CoreHub.parseDateMs(dl.iso) : 0;
      missingTests.push({ label: up + ' (' + dl.type.toUpperCase() + ')', dueText: dl.display || dl.iso || 'Sớm nhất', overdue: !!(dlMs && dlMs < nowMs) });
    });
    var vocabDebtWords = 0, vocabDebtUnits = [];
    Object.keys(vocabErrByUnit).forEach(function (uK) {
      var cnt = Object.keys(vocabErrByUnit[uK]).length;
      if (cnt > 0) { vocabDebtWords += cnt; vocabDebtUnits.push({ unit: parseInt(uK, 10), count: cnt }); }
    });
    var grDebts = Array.isArray(inv && inv._grDebts) ? inv._grDebts : [];
    var hasAny = missingTests.length > 0 || vocabDebtWords > 0 || grDebts.length > 0 || bb.errors.length >= 5;
    return {
      hasDeficit: hasAny,
      missingTestsCount: missingTests.length,
      overdueCount: missingTests.filter(function (x) { return x.overdue; }).length,
      missingTests: missingTests.slice(0, 6),
      blackbookCount: bb.errors.length,
      vocabPenaltyWords: vocabDebtWords,
      vocabPenaltyLines: vocabDebtWords * 15,
      vocabPenaltyUnits: vocabDebtUnits,
      grammarPenaltyCount: grDebts.length,
      grammarPenaltyLines: grDebts.length * 5,
      grammarDebts: grDebts.slice(0, 12)
    };
  }

  function handleAction(grade, params) {
    var g = CoreHub.normalizeGrade(grade), cmd = String(params.cmd || params.action || '').trim();
    var sid = String(params.studentId || '').trim().toUpperCase();
    if (cmd === 'saveGrammarLesson') return saveGrammarLesson(params);
    if (cmd === 'deleteGrammarLesson') return deleteGrammarLesson(params);

    if (cmd === 'getAcademyState') {
      var gSS0 = CoreHub.getGradeSS(g), stuSh0 = gSS0.getSheetByName('Students'), f0 = sid && sid !== 'T11' ? Ledger.findStudentRow_(stuSh0, sid) : null;
      var inv0 = f0 ? CoreHub.safeJsonParse(CoreHub.safeReadVault(f0.data[COL_MAP.STUDENTS.INV_JSON]), {}) : {};
      var allL = readCatalog_(), filtered = (sid === 'T11' || g === 'SANDBOX') ? allL : allL.filter(function (x) { return x.grade === 'ALL' || x.grade === g; });
      return {
        status: 'ok', grade: g, lessons: filtered, allLessons: (sid === 'T11' ? allL : undefined),
        watched: inv0._grWatched || {}, mastery: inv0._grMastery || {},
        debts: Array.isArray(inv0._grDebts) ? inv0._grDebts : [],
        sessionCode: inv0._grPenCode || makeSessionCode_(sid || 'HS', 'GR'),
        charms: { GR_SCISSOR: parseInt(inv0.GR_SCISSOR, 10) || 0, GR_SCROLL: parseInt(inv0.GR_SCROLL, 10) || 0, GR_SEAL: parseInt(inv0.GR_SEAL, 10) || 0 },
        deficit: f0 ? computeDeficitSummary(gSS0, g, sid, f0.data, inv0) : null
      };
    }

    if (cmd === 'getGrammarTest') {
      var tid = String(params.topicId || 'GR01').trim().toUpperCase();
      var tp = readCatalog_().find(function (x) { return x.id === tid; }) || DEFAULT_TOPICS[0];
      var gSS1 = CoreHub.getGradeSS(g), qs = buildQuestionsForTopic_(gSS1, g, tp);
      return { status: 'ok', topic: tp, questions: qs };
    }

    if (cmd === 'getDeficitSummary') {
      var gSSd = CoreHub.getGradeSS(g), fD = Ledger.findStudentRow_(gSSd.getSheetByName('Students'), sid);
      if (!fD) return { status: 'error', message: 'Không tìm thấy Mã HS!' };
      var invD = CoreHub.safeJsonParse(CoreHub.safeReadVault(fD.data[COL_MAP.STUDENTS.INV_JSON]), {});
      return { status: 'ok', deficit: computeDeficitSummary(gSSd, g, sid, fD.data, invD) };
    }

    if (cmd === 'adminReviewGrammarPenalty') {
      var evId = String(params.eventId || '').trim(), dec = String(params.decision || 'approve_full').toLowerCase();
      var note = String(params.note || '').trim().slice(0, 260), passIds = Array.isArray(params.passedIds) ? params.passedIds : [];
      return CoreHub.withGradeLock(g, function () {
        var gSS = CoreHub.getGradeSS(g), evs = PvPS16.readEvents(gSS);
        var ev = evs.find(function (e) { return e.id === evId && e.type === 'PENALTY_SUBMIT'; });
        if (!ev) return { status: 'error', message: 'Không tìm thấy bài nộp trong Hộp thư!' };
        var pl = ev.payload || {}, tSid = ev.sender, stuSh = gSS.getSheetByName('Students'), f = Ledger.findStudentRow_(stuSh, tSid);
        if (!f) return { status: 'error', message: 'Không tìm thấy HS ' + tSid };
        var inv = CoreHub.safeJsonParse(CoreHub.safeReadVault(f.data[COL_MAP.STUDENTS.INV_JSON]), {}), debts = Array.isArray(inv._grDebts) ? inv._grDebts : [];
        var cleared = 0, rewGold = 0;
        if (dec === 'approve_full' || dec === 'approve_partial') {
          var targetIds = dec === 'approve_full' ? (pl.debtIds || debts.map(function (x) { return x.id; })) : passIds;
          var rmSet = {}; targetIds.forEach(function (k) { rmSet[String(k)] = true; });
          var kept = [];
          debts.forEach(function (d) { if (rmSet[String(d.id)]) cleared++; else kept.push(d); });
          inv._grDebts = kept;
          if (cleared > 0) {
            rewGold = cleared * 250;
            Ledger.commitInternal_(gSS, { txId: 'GRPEN_ADM_' + evId + '_' + Date.now(), studentId: tSid, category: 'BONUS', description: 'Thầy duyệt viết phạt Ngữ Pháp ×5 (' + cleared + ' câu)', deltaGold: rewGold });
            if (typeof V4RebootS16 !== 'undefined') V4RebootS16.awardPetExp(inv, cleared * 25, Date.now());
            CoreHub.safeWriteVault(stuSh, f.row, COL_MAP.STUDENTS.INV_JSON + 1, JSON.stringify(inv), tSid + '_INV');
          }
          pl.adminNote = note || ('Thầy đã duyệt ' + cleared + ' câu viết phạt Ngữ Pháp (+' + rewGold + 'V)!');
          PvPS16.updateEvent(gSS, ev.rowNum, 'REVIEWED_APPROVED', null, pl);
        } else {
          pl.adminNote = note || 'Thầy yêu cầu chép lại rõ ràng & đủ ×5 dòng kèm mã phiên!';
          PvPS16.updateEvent(gSS, ev.rowNum, 'REVIEWED_REJECTED', null, pl);
        }
        PvPS16.appendEvent(gSS, 'MAIL_INBOX', 'T11', tSid, 'CONG_KHAI', 'UNREAD', Date.now() + 30 * 86400000, { msg: 'KẾT QUẢ DUYỆT VIẾT PHẠT NGỮ PHÁP', reply: pl.adminNote });
        return { status: 'ok', cleared: cleared, goldDelta: rewGold, message: '✅ Đã xử lý bài nộp (' + dec + ', xóa ' + cleared + ' câu nợ, +' + rewGold + 'V)!' };
      }, 12000);
    }

    return CoreHub.withGradeLock(g, function () {
      var gSS = CoreHub.getGradeSS(g), stuSh = gSS.getSheetByName('Students'), f = Ledger.findStudentRow_(stuSh, sid);
      if (!f) return { status: 'error', message: 'Không tìm thấy Mã HS!' };
      var S = COL_MAP.STUDENTS, inv = CoreHub.safeJsonParse(CoreHub.safeReadVault(f.data[S.INV_JSON]), {}), nowMs = Date.now();
      var sName = String(f.data[S.NAME] || sid);

      if (cmd === 'recordVideoWatch') {
        var tidW = String(params.topicId || '').trim().toUpperCase();
        var wSec = Math.max(0, parseInt(params.watchedSec, 10) || 0), durS = Math.max(1, parseInt(params.durationSec, 10) || 1);
        var pct = Math.min(100, Math.round((wSec * 100) / durS));
        inv._grWatched = inv._grWatched || {};
        var prev = inv._grWatched[tidW] || { pct: 0, done: false };
        var newlyDone = !prev.done && pct >= 75;
        inv._grWatched[tidW] = { pct: Math.max(prev.pct || 0, pct), done: prev.done || newlyDone, at: CoreHub.formatDateVN(new Date(), true) };
        var expAdd = newlyDone && typeof V4RebootS16 !== 'undefined' ? V4RebootS16.awardPetExp(inv, 30, nowMs) : 0;
        CoreHub.safeWriteVault(stuSh, f.row, S.INV_JSON + 1, JSON.stringify(inv), sid + '_INV');
        return { status: 'ok', watched: inv._grWatched, expGained: expAdd, message: newlyDone ? ('🎬 Đã hoàn thành bài giảng ' + tidW + ' (+' + expAdd + ' ✨ Linh Khí)!') : 'Đã lưu tiến độ xem video.' };
      }

      if (cmd === 'submitGrammarTest') {
        var tidT = String(params.topicId || 'GR01').trim().toUpperCase();
        var tpObj = readCatalog_().find(function (x) { return x.id === tidT; }) || DEFAULT_TOPICS[0];
        var ansArr = Array.isArray(params.answers) ? params.answers : [];
        var scUsed = Math.max(0, Math.min(2, parseInt(params.scissorUsed, 10) || 0));
        var srUsed = Math.max(0, Math.min(2, parseInt(params.scrollUsed, 10) || 0));
        var useSeal = !!params.useSeal;
        if (scUsed + srUsed > 3) return { status: 'error', message: '🔒 Tối đa chỉ dùng tổng cộng 3 lượt bùa ([THỦY]+[MỘC]) cho mỗi bài Test Ngữ Pháp!' };
        if (scUsed > (parseInt(inv.GR_SCISSOR, 10) || 0)) return { status: 'error', message: 'Balo không đủ [THỦY] Kéo 50/50!' };
        if (srUsed > (parseInt(inv.GR_SCROLL, 10) || 0)) return { status: 'error', message: 'Balo không đủ [MỘC] Bí Kíp Công Thức!' };
        if (useSeal && (parseInt(inv.GR_SEAL, 10) || 0) < 1) return { status: 'error', message: 'Balo không có [KIM] Kim Ấn Ngữ Pháp!' };
        if (scUsed) { inv.GR_SCISSOR -= scUsed; if (inv.GR_SCISSOR <= 0) delete inv.GR_SCISSOR; }
        if (srUsed) { inv.GR_SCROLL -= srUsed; if (inv.GR_SCROLL <= 0) delete inv.GR_SCROLL; }
        if (useSeal) { inv.GR_SEAL--; if (inv.GR_SEAL <= 0) delete inv.GR_SEAL; }

        var qs = buildQuestionsForTopic_(gSS, g, tpObj), tot = Math.max(1, qs.length), okCnt = 0, wrongCnt = 0, newDebts = [], scissorSet = {};
        (Array.isArray(params.scissorQIds) ? params.scissorQIds : []).forEach(function (k) { scissorSet[String(k)] = true; });
        var weightedOk = 0;
        qs.forEach(function (q, i) {
          var pick = String((ansArr[i] && ansArr[i].pick) || ansArr[i] || '').trim().toUpperCase();
          if (pick === q.ans) { okCnt++; weightedOk += scissorSet[q.id] ? 0.5 : 1; }
          else {
            wrongCnt++;
            var corrTxt = q.opts[Math.max(0, 'ABCD'.indexOf(q.ans))] || q.ans;
            var mantra = '[' + tpObj.id + '] ' + (q.formula || tpObj.formula) + ' => ' + q.q.replace(/_{2,}/g, corrTxt);
            newDebts.push({ id: q.id + '_' + Date.now() + '_' + i, topicId: tpObj.id, topicTitle: tpObj.title, unit: tpObj.unit || 0, q: q.q, picked: pick || '(Trống)', correct: q.ans + '. ' + corrTxt, mantra: mantra });
          }
        });
        var score = Math.round((okCnt * 100) / tot) / 10;
        var dKey = CoreHub.todayKeyCompact(), tDayK = tidT + '_' + dKey;
        inv._grDay = inv._grDay || { d: dKey, gold: 0, tries: {} };
        if (inv._grDay.d !== dKey) inv._grDay = { d: dKey, gold: 0, tries: {} };
        var prevTries = parseInt(inv._grDay.tries[tDayK], 10) || 0;
        inv._grDay.tries[tDayK] = prevTries + 1;
        var firstToday = prevTries === 0;
        var winPer = firstToday ? 300 : 60, losePer = firstToday ? 100 : 20;
        var bonusPerf = firstToday ? (okCnt === tot ? 1000 : (score >= 8 ? 800 : 0)) : 0;
        var rawDelta = okCnt * winPer - wrongCnt * losePer + bonusPerf;
        var sealHit = false;
        if (useSeal && score >= 8 && scUsed === 0 && rawDelta > 0) { rawDelta = rawDelta * 2; inv._cDaily = (parseInt(inv._cDaily, 10) || 0) + 1; sealHit = true; }
        if (rawDelta > 0) {
          var room = Math.max(0, 6000 - (parseInt(inv._grDay.gold, 10) || 0));
          rawDelta = Math.min(rawDelta, room);
          inv._grDay.gold = (parseInt(inv._grDay.gold, 10) || 0) + rawDelta;
        }
        var balNow = Math.round(parseFloat(f.data[S.GOLD]) || 0);
        if (rawDelta !== 0) {
          var rL = Ledger.commitInternal_(gSS, { txId: 'GRTEST_' + sid + '_' + tidT + '_' + nowMs, studentId: sid, category: rawDelta > 0 ? 'STUDY' : 'PENALTY', description: 'Test Ngữ Pháp ' + tidT + ' (' + okCnt + '/' + tot + ' · ' + score + 'đ)' + (sealHit ? ' [x2 Kim Ấn]' : ''), deltaGold: rawDelta, floorGold: 0 });
          balNow = rL.balance;
        }
        inv._grMastery = inv._grMastery || {};
        inv._grMastery[tidT] = Math.round((weightedOk * 100) / tot);
        inv._grDebts = (Array.isArray(inv._grDebts) ? inv._grDebts : []).concat(newDebts).slice(-40);
        inv._grPenCode = makeSessionCode_(sid, tidT);
        var expG = typeof V4RebootS16 !== 'undefined' ? V4RebootS16.awardPetExp(inv, Math.max(15, okCnt * 5), nowMs) : 0;
        CoreHub.safeWriteVault(stuSh, f.row, S.INV_JSON + 1, JSON.stringify(inv), sid + '_INV');
        return {
          status: 'ok', topicId: tidT, score: score, correct: okCnt, wrong: wrongCnt, total: tot,
          goldDelta: rawDelta, balance: balNow, sealHit: sealHit, expGained: expG,
          newDebts: newDebts, allDebts: inv._grDebts, sessionCode: inv._grPenCode, inventory: inv,
          deficit: computeDeficitSummary(gSS, g, sid, f.data, inv),
          message: '📝 Hoàn thành Test ' + tidT + ': ' + score + '/10đ (' + (rawDelta >= 0 ? '+' : '') + rawDelta + 'V)' + (newDebts.length ? (' · Có ' + newDebts.length + ' câu sai cần chép phạt ×5!') : ' · Sạch 0 lỗi!')
        };
      }

      if (cmd === 'submitGrammarPenaltyImages') {
        var imgs = Array.isArray(params.images) ? params.images.slice(0, 3) : [];
        if (!imgs.length) return { status: 'error', message: 'Hãy chụp hoặc chọn 1–3 ảnh bài chép phạt Ngữ Pháp ×5!' };
        var debtsNow = Array.isArray(inv._grDebts) ? inv._grDebts : [];
        if (!debtsNow.length) return { status: 'error', message: 'Bạn không còn câu Ngữ Pháp nào nợ viết phạt!' };
        var codeReq = String(inv._grPenCode || makeSessionCode_(sid, 'GR'));
        var mantraLines = debtsNow.slice(0, 10).map(function (d, i) { return (i + 1) + '. [ID:' + d.id + '] Viết đủ 5 lần: "' + d.mantra + '"'; }).join('\n');
        var promptG = 'BẠN LÀ GIÁO VIÊN CHẤM ẢNH VIẾT PHẠT NGỮ PHÁP (×5 LẦN / CÂU) CHO HỌC SINH ' + sName + ' (' + sid + ').\n' +
          'MÃ PHIÊN BẮT BUỘC GÓC TRÊN TRANG GIẤY: "' + codeReq + '".\n' +
          'DANH SÁCH CÂU PHẠT (MỖI CÂU ĐÁNH SỐ 1..5):\n' + mantraLines + '\n' +
          'YÊU CẦU ĐỐI CHỨNG NGHIÊM NGẶT: (1) Kiểm tra ảnh là chữ viết tay thật trên vở, đọc mã phiên góc giấy; (2) Với mỗi câu, đếm số dòng viết đúng nghĩa & đọc nguyên văn dòng 1, dòng 3 và dòng 5 vào sample_lines_transcribed; (3) Hỗ trợ chấm cuốn chiếu: câu nào đủ >=5 dòng (hoặc 4-5 dòng rõ nét) đánh PASS/PASS_NOTE, câu chưa viết/thiếu đánh SHORT/MISSING.\n' +
          'CHỈ TRẢ JSON: {"isHandwritten":true,"sessionCodeRead":"...","legibilityScore":8,"summary":"...","items":[{"id":"...","foundCount":5,"status":"PASS","sample_lines_transcribed":["..."],"note":"..."}]}';
        var apiKey = (typeof PenaltyAiS16 !== 'undefined' && PenaltyAiS16.getApiKey) ? PenaltyAiS16.getApiKey() : '';
        if (!apiKey) return { status: 'error', message: 'Chưa cấu hình AI Vision Key trong AI Key Hub!' };
        var aiRes = PenaltyAiS16.callGeminiVision(apiKey, promptG, imgs, '');
        if (!aiRes.ok) return { status: 'error', message: 'AI Vision tạm bận: ' + aiRes.message };
        var aiData = aiRes.data || {}, aiItems = Array.isArray(aiData.items) ? aiData.items : [];
        var isHand = aiData.isHandwritten !== false, passedSet = {};
        if (isHand) {
          aiItems.forEach(function (it) { if (it && (it.status === 'PASS' || it.status === 'PASS_NOTE')) passedSet[String(it.id || '')] = true; });
        }
        var keptD = [], clearedList = [];
        debtsNow.forEach(function (d) { if (passedSet[String(d.id)]) clearedList.push(d); else keptD.push(d); });
        var rewG = clearedList.length * 250, bal2 = Math.round(parseFloat(f.data[S.GOLD]) || 0);
        if (rewG > 0) {
          var rGr = Ledger.commitInternal_(gSS, { txId: 'GRPEN_AI_' + sid + '_' + nowMs, studentId: sid, category: 'BONUS', description: 'AI duyệt viết phạt Ngữ Pháp ×5 (' + clearedList.length + ' câu)', deltaGold: rewG });
          bal2 = rGr.balance;
          if (typeof V4RebootS16 !== 'undefined') V4RebootS16.awardPetExp(inv, clearedList.length * 25, nowMs);
        }
        inv._grDebts = keptD;
        inv._grPenCode = makeSessionCode_(sid, 'GR');
        CoreHub.safeWriteVault(stuSh, f.row, S.INV_JSON + 1, JSON.stringify(inv), sid + '_INV');
        var evIdG = PvPS16.appendEvent(gSS, 'PENALTY_SUBMIT', sid, 'T11', 'CONG_KHAI', keptD.length ? 'UNREAD_ADMIN' : 'REVIEWED_APPROVED', nowMs + 45 * 86400000, {
          kind: 'GRAMMAR_X5', unit: (debtsNow[0] && debtsNow[0].unit) || 7, studentName: sName, reqCount: 5,
          sessionCode: codeReq, sessionCodeRead: String(aiData.sessionCodeRead || ''), model: aiRes.model || '',
          passed: keptD.length === 0 && clearedList.length > 0, autoTicked: clearedList.length > 0, isHandwritten: isHand,
          legibilityScore: parseInt(aiData.legibilityScore, 10) || 7, summary: String(aiData.summary || ''),
          debtIds: debtsNow.map(function (x) { return x.id; }),
          requiredDetails: debtsNow.slice(0, 12), items: aiItems, photos: [], adminNote: ''
        });
        return {
          status: 'ok', eventId: evIdG, clearedCount: clearedList.length, remainingCount: keptD.length,
          goldDelta: rewG, balance: bal2, summary: String(aiData.summary || ''), items: aiItems,
          remainingDebts: keptD, nextSessionCode: inv._grPenCode, inventory: inv,
          deficit: computeDeficitSummary(gSS, g, sid, f.data, inv),
          message: clearedList.length ? ('🎉 AI đã duyệt cuốn chiếu ' + clearedList.length + ' câu Ngữ Pháp ×5 (+' + rewG + 'V)! Còn nợ ' + keptD.length + ' câu.') : ('⚠️ AI chưa duyệt được câu nào — hãy kiểm tra mã phiên ' + codeReq + ' & đủ 5 dòng rõ nét, hoặc chờ Thầy duyệt tay 2s!')
        };
      }
      return { status: 'error', message: 'Lệnh grammarAction không hỗ trợ: ' + cmd };
    }, 12000);
  }

  return {
    DEFAULT_TOPICS: DEFAULT_TOPICS, handleAction: handleAction, computeDeficitSummary: computeDeficitSummary,
    getCatalog: readCatalog_, extractYoutubeId_: extractYoutubeId_, makeSessionCode_: makeSessionCode_
  };
})();
