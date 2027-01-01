// =========================================================================
// FILE: 09B_Student_Penalty_Submit.gs
// DU AN: TRA BAI CHUA LANH S16 (1 Nao Bo Trung Tam - 4 Kho Du Lieu + Sandbox)
// BUILD ID: BLD-20261214-S16-V8.3 | HOC SINH TU NOP ANH VIET PHAT + AI CHAM
// MO TA: 1. Lay danh sach Unit & tu sai L1 can chep phat cua rieng HS.
//        2. HS tu up 1-6 anh -> Luu Drive (05_ANH_VIET_PHAT) -> Chong trung
//           anh SHA-256 -> Goi Gemini Vision cham tay -> Tu Tick neu Dat 100%
//           -> Tu dong gui thong bao vao Hom Thu HS + Hop Bai Nop cua Admin.
//        3. Admin Hau Kiem 1-Click: Xem anh goc + bang cham AI -> Xac nhan /
//           Duyet & Tick / Huy Tick & Bat viet lai (gui thang vao Hom Thu HS).
// =========================================================================

var StudentPenaltyS16 = (function () {
  var PHOTO_ROOT_NAME = '05_ANH_VIET_PHAT';

  function savePhotosToDrive_(grade, unit, sid, imagesArr) {
    var rootDir = CoreHub.getRootFolder();
    var pRoot = CoreHub.getOrCreateFolder(rootDir, PHOTO_ROOT_NAME);
    var gDir = CoreHub.getOrCreateFolder(pRoot, 'Khoi_' + grade);
    var uDir = CoreHub.getOrCreateFolder(gDir, 'U' + unit);
    var stamp = Utilities.formatDate(CoreHub.nowVN(), S16_META.tz, 'yyyyMMdd_HHmmss');
    var saved = [];
    imagesArr.forEach(function (img, idx) {
      var b64 = String(img.data || '').replace(/^data:[^;]+;base64,/, '').trim();
      if (!b64) return;
      var bytes = Utilities.base64Decode(b64);
      var blob = Utilities.newBlob(bytes, img.mimeType || 'image/jpeg', sid + '_U' + unit + '_' + stamp + '_p' + (idx + 1) + '.jpg');
      var file = uDir.createFile(blob);
      // Private images: teachers use their authorized Google account to open Drive.
      var fid = file.getId();
      saved.push({
        id: fid,
        url: 'https://drive.google.com/file/d/' + fid + '/view',
        thumb: 'https://drive.google.com/thumbnail?id=' + fid + '&sz=w600'
      });
    });
    return saved;
  }

  function getStudentTasks(grade, rawSid) {
    var g = CoreHub.normalizeGrade(grade), sid = String(rawSid || '').trim().toUpperCase();
    var gSS = CoreHub.getGradeSS(g), cfg = SchemaManager.readGradeConfig(gSS);
    var rules = SchemaManager.readGlobalRules(false);
    var stuSh = gSS.getSheetByName('Students'), logSh = gSS.getSheetByName('Logs'), S = COL_MAP.STUDENTS, L = COL_MAP.LOGS;
    var found = Ledger.findStudentRow_(stuSh, sid);
    if (!found) return { status: 'error', message: 'Không tìm thấy Mã HS: ' + sid };

    var semStart = parseInt(cfg.SEMESTER_START_UNIT, 10) || 7;
    var maxU = Math.max(parseInt(cfg.MAX_UNIT, 10) || semStart, semStart);
    var pChecked = String(found.data[S.PENALTY_CHK] || '').split(',').map(function (x) { return x.trim().toUpperCase(); }).filter(Boolean);

    var errByUnit = {}, seenByUnit = {};
    if (logSh && logSh.getLastRow() > 1) {
      var lVals = logSh.getDataRange().getValues();
      for (var i = 1; i < lVals.length; i++) {
        var r = lVals[i];
        if (String(r[L.SID] || '').trim().toUpperCase() !== sid) continue;
        if (String(r[L.ACT_TYPE] || '') !== 'TEST_L1') continue;
        var ax = (r[L.AN_XA] === true || String(r[L.AN_XA]).toUpperCase() === 'TRUE');
        var sc9b = CoreHub.secCode(r[L.SEC_STATUS]); if (!ax && (sc9b === 'SURRENDER' || sc9b === 'ABORT' || sc9b === 'KICKED_2DEV')) continue;
        var um = String(r[L.UNIT_PART] || '').match(/Unit\s*(\d+)/i);
        if (!um || !r[L.ERRORS]) continue;
        var uN = parseInt(um[1], 10), subj = String(r[L.SUBJECT] || '').toUpperCase();
        errByUnit[uN] = errByUnit[uN] || []; seenByUnit[uN] = seenByUnit[uN] || {};
        String(r[L.ERRORS]).split(';;').map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (it) {
          var p = it.split('::'), vn = (p[0] || '').replace(/[\*~]/g, '').trim(), en = (p[1] || '').replace(/[\*~]/g, '').trim();
          if (!vn || !en) return;
          var k = subj + '||' + vn.toLowerCase();
          if (!seenByUnit[uN][k]) { seenByUnit[uN][k] = true; errByUnit[uN].push({ subj: subj, vn: vn, en: en, typed: (p[4] || '(Trống)').trim() }); }
        });
      }
    }

    // Lich su nop anh phat cua HS + dem so luot nop hom nay (chong spam API)
    var evs = PvPS16.readEvents(gSS), today = CoreHub.todayVN(), usedToday = 0, history = [], latestByUnit = {};
    for (var j = evs.length - 1; j >= 0; j--) {
      var ev = evs[j];
      if (ev.type !== 'PENALTY_SUBMIT' || ev.sender !== sid) continue;
      var evDay = ev.timeMs ? Utilities.formatDate(new Date(ev.timeMs), S16_META.tz, 'yyyy-MM-dd') : '';
      if (evDay === today) usedToday++;
      var pl = ev.payload || {}, uKey = parseInt(pl.unit, 10) || 1;
      var item = {
        eventId: ev.id, time: ev.timeStr, unit: uKey, state: ev.state,
        passed: !!pl.passed, autoTicked: !!pl.autoTicked, duplicateSuspect: !!pl.duplicateSuspect,
        summary: pl.summary || '', photoCount: (pl.photos || []).length,
        adminNote: pl.adminNote || ''
      };
      if (history.length < 15) history.push(item);
      if (!latestByUnit[uKey]) latestByUnit[uKey] = item;
    }

    var unitSet = {};
    for (var u0 = semStart; u0 <= maxU; u0++) unitSet[u0] = true;
    Object.keys(errByUnit).forEach(function (k) { var n = parseInt(k, 10); if (n >= 1 && n <= 12) unitSet[n] = true; });
    var sortedUnits = Object.keys(unitSet).map(function (k) { return parseInt(k, 10); }).sort(function (a, b) { return a - b; });
    var units = sortedUnits.map(function (u) {
      var errs = errByUnit[u] || [], ticked = pChecked.indexOf('U' + u) > -1;
      return {
        unit: u, errCount: errs.length, errors: errs, ticked: ticked,
        status: ticked ? 'DONE' : (errs.length > 0 ? 'OWED' : 'CLEAN'),
        lastSubmit: latestByUnit[u] || null
      };
    });
    var reqCount = Math.max(1, parseInt(rules.PENALTY_REQ_COUNT, 10) || 5);
    var maxDay = Math.max(1, parseInt(rules.PENALTY_SUBMIT_MAX_DAY, 10) || 3);
    var enabled = Number(rules.PENALTY_AI_SELF_ON) !== 0 && PenaltyAiS16.hasGeminiKey();

    return {
      status: 'ok', grade: g, studentId: sid, studentName: String(found.data[S.NAME] || sid),
      enabled: enabled, hasGeminiKey: PenaltyAiS16.hasGeminiKey(),
      reqCount: reqCount, maxPerDay: maxDay, usedToday: usedToday,
      penaltyChecked: String(found.data[S.PENALTY_CHK] || ''),
      units: units, history: history
    };
  }

  function submitStudentImages(grade, params) {
    var g = CoreHub.normalizeGrade(grade), sid = String(params.studentId || '').trim().toUpperCase();
    var unit = Math.max(1, Math.min(12, parseInt(params.unit, 10) || 7));
    var imgs = Array.isArray(params.images) ? params.images.slice(0, 6) : [];
    if (!sid) return { status: 'error', message: 'Thiếu Mã Học Sinh!' };
    if (!imgs.length) return { status: 'error', message: 'Hãy chụp hoặc chọn ít nhất 1 ảnh bài viết phạt!' };

    var rules = SchemaManager.readGlobalRules(false);
    if (Number(rules.PENALTY_AI_SELF_ON) === 0) return { status: 'error', message: 'Thầy đang tạm đóng cổng tự nộp ảnh viết phạt!' };
    var apiKey = PenaltyAiS16.getApiKey();
    if (!apiKey) return { status: 'error', message: 'Hệ thống AI chấm ảnh chưa được Thầy kích hoạt Gemini Key!' };

    var tasks = getStudentTasks(g, sid);
    if (tasks.status !== 'ok') return tasks;
    var isInspStu = /^(T1|T2|T11)$/i.test(sid);
    var dryCompare = isInspStu && (params.dryCompare === true || params.dryCompare === '1');
    if (!dryCompare && tasks.usedToday >= tasks.maxPerDay) {
      return { status: 'error', message: 'Hôm nay bạn đã nộp đủ tối đa ' + tasks.maxPerDay + ' lượt chấm AI! Hãy kiểm tra kỹ bài trước khi nộp vào ngày mai.' };
    }
    var uObj = tasks.units.find(function (x) { return x.unit === unit; });
    if (!uObj) return { status: 'error', message: 'Unit ' + unit + ' chưa nằm trong phạm vi nộp phạt!' };
    if (uObj.ticked) return { status: 'error', message: 'Unit ' + unit + ' đã được Tick HOÀN THÀNH rồi, không cần nộp lại!' };
    if (!uObj.errors.length) return { status: 'error', message: 'Unit ' + unit + ' không có từ sai L1 nào cần viết phạt!' };

    var gSS = CoreHub.getGradeSS(g), reqCount = tasks.reqCount;
    // 1. Kiem tra ma bam anh (SHA-256) chong 2 HS nop chung 1 anh cua nhau
    var firstB64 = String(imgs[0].data || '').replace(/^data:[^;]+;base64,/, '').trim();
    var imgHash = CoreHub.sha256Hex(imgs.map(function (im) { return CoreHub.sha256Hex(String(im.data || '').replace(/^data:[^;]+;base64,/, '').trim()); }).sort().join('|'));
    var dupOther = '', evs = PvPS16.readEvents(gSS), cut30 = Date.now() - 30 * 86400000;
    for (var i = 0; i < evs.length; i++) {
      if (evs[i].type === 'PENALTY_SUBMIT' && evs[i].timeMs >= cut30 && evs[i].sender !== sid && evs[i].payload && evs[i].payload.imgHash === imgHash) {
        dupOther = evs[i].sender; break;
      }
    }

    // 2. Luu anh vao Drive (05_ANH_VIET_PHAT/Khoi_X/U_Y) — bo qua khi T1/T2 dang so sanh dryCompare!
    var savedPhotos = dryCompare ? [] : savePhotosToDrive_(g, unit, sid, imgs);

    // 3. Goi Gemini Vision AI bang bo Prompt & Quy tac 3 tang chong bat oan + chong viet nhang cuoi
    var wordLines = uObj.errors.map(function (w, idx) { return (idx + 1) + '. [' + w.subj + '] "' + w.en + '" (' + w.vn + ')'; }).join('\n');
    var strictness = parseInt(rules.PENALTY_STRICTNESS, 10) === 2 ? 2 : 1;
    var prompt = PenaltyAiS16.buildGradingPrompt({ studentName: tasks.studentName, sid: sid, unit: unit, reqCount: reqCount, imgCount: imgs.length, wordCount: uObj.errors.length, wordLines: wordLines, strictness: strictness });

    var aiRes = PenaltyAiS16.callGeminiVision(apiKey, prompt, imgs, isInspStu ? String(params.overrideModel || '').trim() : '');
    if (!aiRes.ok) return { status: 'error', message: 'AI Vision tạm bận: ' + aiRes.message };

    var rep = PenaltyAiS16.evaluateVerdict(aiRes.data, tasks.studentName, unit, reqCount, strictness, dupOther ? 'OTHER_SUBMISSION' : '');
    rep.zaloReply = 'Kết quả AI chỉ để tham khảo. Thầy cần xem ảnh và xác nhận trước khi gửi kết luận cho phụ huynh.';
    var isHand = rep.isHandwritten !== false, dupSuspect = !!dupOther, finalPass = rep.overallPass === true, tier = rep.verdictTier || 'FAIL_CONTENT';

    var autoTicked = false, newPenChecked = tasks.penaltyChecked, vocabRewardGold = 0;
    if (finalPass && isHand && !dupSuspect && !dryCompare) {
      CoreHub.withGradeLock(g, function () {
        var fA = Ledger.findStudentRow_(gSS.getSheetByName('Students'), sid);
        if (!fA) return;
        var pArrA = String(fA.data[COL_MAP.STUDENTS.PENALTY_CHK] || '').split(',').map(function (x) { return x.trim().toUpperCase(); }).filter(Boolean);
        if (pArrA.indexOf('U' + unit) === -1) {
          pArrA.push('U' + unit); newPenChecked = pArrA.join(',');
          gSS.getSheetByName('Students').getRange(fA.row, COL_MAP.STUDENTS.PENALTY_CHK + 1).setValue(newPenChecked);
          vocabRewardGold = Math.min(15, uObj.errors.length) * 350;
          if (vocabRewardGold > 0) Ledger.commitInternal_(gSS, { txId: 'VPEN_AI_' + sid + '_U' + unit + '_' + Date.now(), studentId: sid, category: 'BONUS', description: 'AI duyệt viết phạt Từ Vựng ×15 Unit ' + unit + ' (' + uObj.errors.length + ' từ)', deltaGold: vocabRewardGold });
          var invA = CoreHub.safeJsonParse(CoreHub.safeReadVault(fA.data[COL_MAP.STUDENTS.INV_JSON]), {});
          if (typeof V4RebootS16 !== 'undefined') { V4RebootS16.awardPetExp(invA, uObj.errors.length * 20, Date.now()); CoreHub.safeWriteVault(gSS.getSheetByName('Students'), fA.row, COL_MAP.STUDENTS.INV_JSON + 1, JSON.stringify(invA), sid + '_INV'); }
          autoTicked = true;
        }
      }, 10000);
    }

    // 4. Ghi log bai nop cho Admin & gui thong bao hop tinh hop ly vao Hom Thu HS
    var failItems = (rep.items || []).filter(function (it) { return it.status !== 'PASS' && it.status !== 'PASS_NOTE'; });
    var mailBody = '';
    if (finalPass) {
      mailBody = autoTicked ? ('🎉 AI ĐÃ DUYỆT VIẾT PHẠT UNIT ' + unit + ' (' + uObj.errors.length + ' từ ×' + reqCount + ') — Tự xóa nợ & thưởng +' + vocabRewardGold.toLocaleString('vi-VN') + 'V!') : ('AI đánh giá bài Unit ' + unit + ' đạt chuẩn. Đã chuyển thầy hậu kiểm!');
    } else if (dupSuspect) {
      mailBody = 'Ảnh có dấu hiệu trùng bài khác. Thầy sẽ kiểm tra; đây chưa phải kết luận vi phạm.';
    } else if (!isHand) {
      mailBody = 'BÀI NỘP UNIT ' + unit + ' CHƯA HỢP LỆ: Ảnh tải lên không phải chữ viết tay trên vở. Con vui lòng chép tay ra vở rồi nộp lại nhé!';
    } else if (tier === 'FAIL_SCRIBBLE') {
      mailBody = 'NHẮC NHỞ NÉT CHỮ (Unit ' + unit + '): Chữ viết của con còn quá ẩu / khó đọc (' + rep.legibilityScore + '/10). Con chịu khó chép lại nắn nót, rõ chữ hơn rồi nộp lại nhé!';
    } else if (tier === 'PENDING_TEACHER') {
      mailBody = 'ĐÃ NHẬN BÀI VIẾT PHẠT UNIT ' + unit + ': Con đã viết đủ số lượng, do ảnh hơi mờ nên hệ thống đã chuyển Thầy Tiến liếc nhanh và duyệt Tick giúp con nhé!';
    } else {
      var missText = failItems.slice(0, 8).map(function (it) { return '- ' + it.en + ' (' + (it.validCount || 0) + '/' + reqCount + ' lần đúng — ' + (it.note || it.status) + ')'; }).join('\n');
      mailBody = 'BÀI VIẾT PHẠT UNIT ' + unit + ' CẦN BỔ SUNG RIÊNG CÁC TỪ SAU (các từ đạt rồi KHÔNG cần chép lại):\n' + missText;
    }

    if (dryCompare) {
      return { status: 'ok', dryCompare: true, eventId: '', unit: unit, passed: finalPass, autoTicked: false, isHandwritten: isHand, duplicateSuspect: dupSuspect, duplicateOf: '', penaltyChecked: newPenChecked, photos: [], model: aiRes.model, verdictTier: tier, legibilityScore: rep.legibilityScore || 7, report: rep, mailSent: '' };
    }
    var evId = '';
    CoreHub.withGradeLock(g, function () {
      var nowMs = Date.now();
      evId = PvPS16.appendEvent(gSS, 'PENALTY_SUBMIT', sid, 'T11', 'CONG_KHAI', 'UNREAD_ADMIN', nowMs + 45 * 86400000, {
        unit: unit, studentName: tasks.studentName, reqCount: reqCount, model: aiRes.model,
        passed: finalPass, autoTicked: autoTicked, isHandwritten: isHand,
        duplicateSuspect: dupSuspect, duplicateOf: dupOther, imgHash: imgHash,
        confidence: rep.confidence || 'MEDIUM', legibilityScore: rep.legibilityScore || 7, isScribbled: !!rep.isScribbled, verdictTier: tier, summary: rep.summary || '',
        kind: 'VOCAB_X15', sessionCode: String(params.sessionCode || ''), requiredDetails: uObj.errors.slice(0, 20), items: rep.items || [], zaloReply: rep.zaloReply || '', photos: savedPhotos, adminNote: ''
      });
      PvPS16.appendEvent(gSS, 'MAIL_INBOX', 'T11', sid, 'CONG_KHAI', 'UNREAD', nowMs + 30 * 86400000, {
        msg: 'KẾT QUẢ CHẤM VIẾT PHẠT UNIT ' + unit, reply: mailBody
      });
    }, 12000);

    return {
      status: 'ok', eventId: evId, unit: unit, passed: finalPass, autoTicked: autoTicked,
      isHandwritten: isHand, duplicateSuspect: dupSuspect, duplicateOf: '',
      penaltyChecked: newPenChecked, photos: savedPhotos, model: isInspStu ? aiRes.model : '',
      verdictTier: tier, legibilityScore: rep.legibilityScore || 7, goldDelta: vocabRewardGold, report: rep, mailSent: mailBody
    };
  }

  function getAdminInbox(grade, unitFilter) {
    var g = CoreHub.normalizeGrade(grade), gSS = CoreHub.getGradeSS(g);
    var uFilt = parseInt(unitFilter, 10) || 0, evs = PvPS16.readEvents(gSS);
    var list = [], unread = 0, passedCnt = 0, failCnt = 0;
    for (var i = evs.length - 1; i >= 0; i--) {
      var e = evs[i]; if (e.type !== 'PENALTY_SUBMIT') continue;
      var pl = e.payload || {}, uN = parseInt(pl.unit, 10) || 0;
      if (uFilt > 0 && uN !== uFilt) continue;
      if (e.state === 'UNREAD_ADMIN') unread++;
      if (pl.passed) passedCnt++; else failCnt++;
      if (list.length < 60) {
        list.push({
          eventId: e.id, time: e.timeStr, studentId: e.sender, studentName: pl.studentName || e.sender,
          unit: uN, state: e.state, model: pl.model || '', passed: !!pl.passed, autoTicked: !!pl.autoTicked,
          isHandwritten: pl.isHandwritten !== false, duplicateSuspect: !!pl.duplicateSuspect, duplicateOf: pl.duplicateOf || '',
          confidence: pl.confidence || 'MEDIUM', legibilityScore: pl.legibilityScore || 7, isScribbled: !!pl.isScribbled, verdictTier: pl.verdictTier || '', summary: pl.summary || '', reqCount: pl.reqCount || 5,
          kind: pl.kind || 'VOCAB_X15', sessionCode: pl.sessionCode || '', sessionCodeRead: pl.sessionCodeRead || '', requiredDetails: pl.requiredDetails || [], items: pl.items || [], zaloReply: pl.zaloReply || '', photos: pl.photos || [], adminNote: pl.adminNote || ''
        });
      }
    }
    return { status: 'ok', grade: g, unreadCount: unread, passedCount: passedCnt, failCount: failCnt, submissions: list };
  }

  function adminReviewSubmission(grade, params) {
    var g = CoreHub.normalizeGrade(grade), evId = String(params.eventId || '').trim();
    var decision = String(params.decision || 'confirm').toLowerCase(), note = String(params.note || '').trim();
    var gSS = CoreHub.getGradeSS(g), evs = PvPS16.readEvents(gSS);
    var targetEv = evs.find(function (e) { return e.id === evId && e.type === 'PENALTY_SUBMIT'; });
    if (!targetEv) return { status: 'error', message: 'Không tìm thấy bài nộp phạt: ' + evId };

    var pl = targetEv.payload || {}, sid = targetEv.sender, unit = parseInt(pl.unit, 10) || 7;
    var newState = 'REVIEWED_OK', mailTxt = '', msg = 'Đã xác nhận hậu kiểm bài nộp!';

    if (decision === 'approve') {
      PenaltyAiS16.togglePenaltyTick(g, sid, unit, true);
      pl.autoTicked = true; pl.passed = true; pl.adminNote = note || 'Thầy Tiến đã kiểm tra ảnh và duyệt hoàn thành!';
      newState = 'REVIEWED_APPROVED';
      mailTxt = 'THẦY TIẾN ĐÃ DUYỆT BÀI VIẾT PHẠT UNIT ' + unit + ': ' + pl.adminNote + ' Cổng Phụ Huynh đã cập nhật HOÀN THÀNH!';
      msg = 'Đã DUYỆT & TICK hoàn thành Unit ' + unit + ' cho ' + (pl.studentName || sid) + ' và gửi thư báo HS!';
    } else if (decision === 'reject') {
      PenaltyAiS16.togglePenaltyTick(g, sid, unit, false);
      pl.autoTicked = false; pl.passed = false; pl.adminNote = note || 'Ảnh chưa đạt yêu cầu, con chép lại cẩn thận và nộp lại!';
      newState = 'REVIEWED_REJECTED';
      mailTxt = 'THẦY TIẾN YÊU CẦU VIẾT LẠI PHẠT UNIT ' + unit + ': ' + pl.adminNote + ' (Đã tạm gỡ dấu Tick hoàn thành trên Cổng Phụ Huynh).';
      msg = 'Đã GỠ TICK & gửi yêu cầu viết lại vào Hòm Thư của ' + (pl.studentName || sid) + '!';
    } else {
      pl.adminNote = note || 'Thầy đã xem ảnh xác nhận.';
    }

    CoreHub.withGradeLock(g, function () {
      PvPS16.updateEvent(gSS, targetEv.rowNum, newState, null, pl);
      if (mailTxt) {
        PvPS16.appendEvent(gSS, 'MAIL_INBOX', 'T11', sid, 'CONG_KHAI', 'UNREAD', Date.now() + 30 * 86400000, {
          msg: 'PHẢN HỒI BÀI VIẾT PHẠT UNIT ' + unit, reply: mailTxt
        });
      }
    }, 10000);

    return { status: 'ok', eventId: evId, newState: newState, message: msg };
  }

  function handleStudentAction(grade, params) {
    var cmd = String(params.cmd || params.action || '');
    if (cmd === 'getTasks') return getStudentTasks(grade, params.studentId);
    if (cmd === 'submitImages') return submitStudentImages(grade, params);
    return { status: 'error', message: 'Không hỗ trợ studentPenaltyAction: ' + cmd };
  }


  // 4. HUT LOI SAI L1 THAT TU FILE HK1 CU SANG DE TEST AI VOI HOC SINH THAT
  function importOldL1Errors(grade, params) {
    var g = CoreHub.normalizeGrade(grade), rawUrl = String(params.oldSheetUrl || '').trim();
    if (!rawUrl) return { status: 'error', message: 'Vui lòng dán Link hoặc ID file Sheet HK1 cũ!' };
    var srcSS = rawUrl.indexOf('http') === 0 ? SpreadsheetApp.openByUrl(rawUrl) : SpreadsheetApp.openById(rawUrl);
    var srcLog = srcSS.getSheetByName('Logs');
    if (!srcLog || srcLog.getLastRow() < 2) return { status: 'error', message: 'Tab Logs của file cũ đang trống!' };

    var gSS = CoreHub.getGradeSS(g), dstLog = gSS.getSheetByName('Logs');
    var stuMap = PvPS16.getStudentMap(gSS);
    var rawIds = String(params.studentIds || 'ALL5').trim().toUpperCase();
    var pickAll5 = (rawIds === 'ALL5' || rawIds === 'ALL' || !rawIds);
    var idSet = {};
    if (!pickAll5) rawIds.split(/[\s,;]+/).filter(Boolean).forEach(function (x) { idSet[x] = true; });
    var mapU = parseInt(params.mapToUnit, 10) || 0;

    var vals = srcLog.getDataRange().getValues(), h = vals[0].map(function (x) { return String(x || '').trim().toLowerCase(); });
    var fc = function (arr, fb) { for (var i = 0; i < h.length; i++) for (var j = 0; j < arr.length; j++) if (h[i].indexOf(arr[j]) > -1) return i; return fb; };
    var iSid = fc(['mã hs', 'student_id', 'id'], 1), iAct = fc(['hoạt động', 'activity'], 3), iUnit = fc(['unit'], 4);
    var iAtt = fc(['lần thi', 'attempt'], 5), iSc = fc(['điểm', 'score'], 6), iErr = fc(['danh sách lỗi', 'errors'], 13);

    var pickedStus = {}, outRows = [], tNow = CoreHub.nowVN();
    for (var r = vals.length - 1; r > 0; r--) {
      var sid = String(vals[r][iSid] || '').trim().toUpperCase();
      if (!sid || !stuMap[sid]) continue;
      if (!pickAll5 && !idSet[sid]) continue;
      if (pickAll5 && !pickedStus[sid] && Object.keys(pickedStus).length >= 5) continue;
      var actStr = String(vals[r][iAct] || '').toLowerCase(), att = parseInt(vals[r][iAtt], 10) || 1;
      var errRaw = String(vals[r][iErr] || '').trim();
      if (!errRaw || att !== 1 || (actStr.indexOf('ôn') > -1 && actStr.indexOf('thi') === -1)) continue;

      var subj = actStr.indexOf('word') > -1 ? 'wordform' : (actStr.indexOf('giới') > -1 || actStr.indexOf('prep') > -1 ? 'prep' : 'vocab');
      var uRaw = String(vals[r][iUnit] || 'Unit 1 - P1');
      var uOut = mapU > 0 ? ('Unit ' + mapU + (uRaw.indexOf('P2') > -1 ? ' - P2' : ' - P1')) : uRaw;
      var cleanErrs = errRaw.split(/\n|;;|,(?=\s*[^,]+::)/).map(function (x) { return x.replace(/^[•\-\s]+/, '').trim(); }).filter(function (x) { return x.indexOf('::') > -1; }).join(';;');
      if (!cleanErrs) continue;

      pickedStus[sid] = (pickedStus[sid] || 0) + 1;
      outRows.push([tNow, 'IMP_TEST_' + sid + '_' + r, "'" + sid, stuMap[sid].name, 'TEST_L1', subj, uOut, 1, parseFloat(vals[r][iSc]) || 6, 5, 5, 10, 60, 2, 'OK', cleanErrs, false]);
      if (outRows.length >= 25) break;
    }
    if (!outRows.length) return { status: 'error', message: 'Không tìm thấy dòng lỗi L1 khớp với danh sách HS hiện tại trong file cũ!' };
    var sr = dstLog.getLastRow() + 1;
    dstLog.getRange(sr, 1, outRows.length, 17).setValues(outRows);
    return { status: 'ok', count: outRows.length, students: Object.keys(pickedStus), message: 'Đã hút ' + outRows.length + ' bài lỗi L1 thật của ' + Object.keys(pickedStus).length + ' HS (' + Object.keys(pickedStus).join(', ') + ') sang Khối ' + g + '!' };
  }

  // 5. NAP NHANH BO TU PHAT MAU CHO 1 HS (DE TEST UP ANH VO THAT NGAY TRONG 10 GIAY)
  function seedDemoPenalty(grade, params) {
    var g = CoreHub.normalizeGrade(grade), sid = String(params.studentId || '').trim().toUpperCase();
    var unit = Math.max(1, Math.min(12, parseInt(params.unit, 10) || 7));
    var gSS = CoreHub.getGradeSS(g), stuSh = gSS.getSheetByName('Students'), logSh = gSS.getSheetByName('Logs');
    var f = Ledger.findStudentRow_(stuSh, sid);
    if (!f) return { status: 'error', message: 'Không tìm thấy Mã HS [' + sid + '] trong Khối ' + g + '!' };
    var rawW = String(params.wordsText || '').trim();
    var entries = rawW.split(/[\n,;]+/).map(function (x) { return x.trim(); }).filter(Boolean).map(function (line) {
      var p = line.split(/=>|::|\|/);
      var en = (p[0] || '').trim(), vn = (p[1] || en).trim();
      return vn + '::' + en + '::::vocab::(test)';
    });
    if (!entries.length) return { status: 'error', message: 'Hãy nhập ít nhất 1 từ tiếng Anh để nạp test!' };
    var rIdx = logSh.getLastRow() + 1;
    logSh.getRange(rIdx, 1, 1, 17).setValues([[
      CoreHub.nowVN(), 'DEMO_PEN_' + sid + '_' + Date.now(), "'" + sid, f.data[COL_MAP.STUDENTS.NAME],
      'TEST_L1', 'vocab', 'Unit ' + unit + ' - P1', 1, 5, 5, entries.length, 5 + entries.length, 45, 2, 'OK', entries.join(';;'), false
    ]]);
    PenaltyAiS16.togglePenaltyTick(g, sid, unit, false);
    return { status: 'ok', count: entries.length, message: 'Đã nạp ' + entries.length + ' từ phạt mẫu vào Unit ' + unit + ' cho ' + f.data[COL_MAP.STUDENTS.NAME] + ' (' + sid + ')! Giờ bạn có thể đăng nhập HS này (hoặc bấm AI Chấm Ảnh) để test ngay!' };
  }

  function clearDemoPenalty(grade) {
    var g = CoreHub.normalizeGrade(grade), gSS = CoreHub.getGradeSS(g), logSh = gSS.getSheetByName('Logs'), L = COL_MAP.LOGS;
    var removed = 0;
    if (logSh && logSh.getLastRow() > 1) {
      var vals = logSh.getDataRange().getValues(), keep = [vals[0]];
      for (var i = 1; i < vals.length; i++) {
        var tx = String(vals[i][L.TX_ID] || '');
        if (tx.indexOf('IMP_TEST_') === 0 || tx.indexOf('DEMO_PEN_') === 0) removed++;
        else keep.push(vals[i]);
      }
      if (removed > 0) { logSh.clearContents(); logSh.getRange(1, 1, keep.length, vals[0].length).setValues(keep); }
    }
    return { status: 'ok', removed: removed, message: 'Đã dọn sạch ' + removed + ' dòng dữ liệu lỗi test (IMP_TEST / DEMO_PEN) khỏi Khối ' + g + '!' };
  }

  return {
    getStudentTasks: getStudentTasks, submitStudentImages: submitStudentImages,
    getAdminInbox: getAdminInbox, adminReviewSubmission: adminReviewSubmission,
    importOldL1Errors: importOldL1Errors, seedDemoPenalty: seedDemoPenalty, clearDemoPenalty: clearDemoPenalty,
    handleStudentAction: handleStudentAction
  };
})();
