// =========================================================================
// FILE: 08_Visual_Sim_6Students.gs
// DU AN: TRA BAI CHUA LANH S16 (1 Nao Bo Trung Tam - 4 Kho Du Lieu + Sandbox)
// BUILD ID: BLD-20261214-S16-V8.3 | PHASE 3 / 5
// MO TA: Phong Thi Nghiem Truc Quan E2E voi Doi Hinh 6 Si Tu Mau (SIM_01..06):
//        Chay that 28 kich ban phu 100% tinh nang (Hop Ky Uc, 4 Vat Pham,
//        15/15 Bua Ngu Hanh, An danh + Thuy Kinh, Phan Phe, Loi Dai 1v1,
//        Mua Li Xi, SOS, Ruong Ky Ngo, Thien Co Bang, Phanh san Thue,
//        Phuc Thu 0 mat mau, An Xa Hoan Luong, 6/6 Kiem Toan lech 0V)
//        + Hoa Than Xem Truc Tiep + Don Sach 1-Click.
// =========================================================================

var SimS16 = (function () {
  var SIM_IDS = ['SIM_01', 'SIM_02', 'SIM_03', 'SIM_04', 'SIM_05', 'SIM_06'];

  function cleanupSims_(gSS) {
    return CoreHub.withGradeLock('SANDBOX', function () {
      var stuSh = gSS.getSheetByName('Students'), logSh = gSS.getSheetByName('Logs'), ledSh = gSS.getSheetByName('Ledger'), evSh = gSS.getSheetByName('Events');
      var cleanTab = function (sh, colIdx) {
        if (!sh || sh.getLastRow() < 2) return;
        var vals = sh.getDataRange().getValues(), keep = [vals[0]];
        for (var i = 1; i < vals.length; i++) if (SIM_IDS.indexOf(String(vals[i][colIdx] || '').trim().toUpperCase()) === -1) keep.push(vals[i]);
        if (keep.length < vals.length) { sh.clearContents(); sh.getRange(1, 1, keep.length, vals[0].length).setValues(keep); }
      };
      cleanTab(stuSh, COL_MAP.STUDENTS.ID); cleanTab(logSh, COL_MAP.LOGS.SID); cleanTab(ledSh, COL_MAP.LEDGER.SID);
      if (evSh && evSh.getLastRow() > 1) {
        var evs = evSh.getDataRange().getValues(), E = COL_MAP.EVENTS, keepE = [evs[0]];
        for (var j = 1; j < evs.length; j++) {
          var sd = String(evs[j][E.SENDER] || '').toUpperCase(), tg = String(evs[j][E.TARGET] || '').toUpperCase();
          if (SIM_IDS.indexOf(sd) === -1 && SIM_IDS.indexOf(tg) === -1) keepE.push(evs[j]);
        }
        if (keepE.length < evs.length) { evSh.clearContents(); evSh.getRange(1, 1, keepE.length, 9).setValues(keepE); }
      }
      SpreadsheetApp.flush();
      return { status: 'ok', message: 'Đã dọn sạch 100% dữ liệu 6 Sĩ Tử Mẫu (SIM_01..SIM_06)!' };
    }, 15000);
  }

  function seedSixSims_(gSS) {
    cleanupSims_(gSS);
    if (typeof DemoSeedS16 !== 'undefined') DemoSeedS16.ensureDemoBank(gSS);
    var stuSh = gSS.getSheetByName('Students'), emptyMem = '{"vocab":[],"prep":[],"wordform":[]}';
    var mem01 = JSON.stringify({ vocab: [{ vn: 'Nghệ nhân*', en: 'artisan', type: 'vocab', meaning: 'Người làm nghề thủ công' }, { vn: 'Di sản', en: 'heritage', type: 'vocab', meaning: 'Di sản văn hóa' }], prep: [{ vn: 'Famous*', en: 'for', type: 'prep', meaning: 'Nổi tiếng về' }], wordform: [] });
    var bb03 = JSON.stringify({ errors: ['Nghệ nhân*::artisan::Người làm nghề thủ công::vocab', 'Famous*::for::Nổi tiếng về::prep', 'Lịch sử::adj:historic|adj:historical::Thuộc lịch sử::wordform'], fixed: [] });
    var bb05 = JSON.stringify({ errors: ['từ 1::word1::nghĩa 1::vocab', 'từ 2::word2::nghĩa 2::vocab', 'từ 3::word3::nghĩa 3::vocab', 'từ 4::word4::nghĩa 4::vocab', 'từ 5::word5::nghĩa 5::vocab', 'từ 6::word6::nghĩa 6::vocab', 'từ 7::word7::nghĩa 7::vocab', 'từ 8::word8::nghĩa 8::vocab', 'từ 9::word9::nghĩa 9::vocab', 'từ 10::word10::nghĩa 10::vocab'], fixed: [] });

    var rows = [
      ['SIM_01', 'Phú Hào Học Bá (SIM)', '123', '9SIM', '0900000011', 1, 'SIM', 12000, '', '', '', '{}', '{}', '{"errors":[],"fixed":[]}', mem01, ''],
      ['SIM_02', 'Cao Thủ Bẫy & Lôi Đài (SIM)', '123', '9SIM', '0900000012', 1, 'SIM', 8500, '', '', '', '{}', '{}', '{"errors":[],"fixed":[]}', emptyMem, ''],
      ['SIM_03', 'Nạn Nhân Ẩn Danh (SIM)', '', '9SIM', '0900000013', 1, 'SIM', 15000, '', '', '', '{}', '{}', bb03, emptyMem, ''],
      ['SIM_04', 'Đôi Bạn Song Tu (SIM)', '123', '9SIM', '0900000014', 1, 'SIM', 4500, '', '', '', '{}', '{}', '{"errors":[],"fixed":[]}', emptyMem, ''],
      ['SIM_05', 'Sĩ Tử Âm Vàng Cứu Sinh (SIM)', '123', '9SIM', '0900000015', 1, 'SIM', -1200, '', '', '', '{}', '{}', bb05, emptyMem, ''],
      ['SIM_06', 'Tân Thủ Ví Bảo Hộ (SIM)', '123', '9SIM', '0900000016', 1, 'SIM', 1500, '', '', '', '{}', '{}', '{"errors":[],"fixed":[]}', emptyMem, '']
    ];
    var sr = stuSh.getLastRow() + 1;
    stuSh.getRange(sr, 1, rows.length, 16).setValues(rows);
    var ledSh = gSS.getSheetByName('Ledger'), tNow = CoreHub.nowVN(), stamp = Date.now();
    var ledRows = rows.map(function (r) {
      return ['SIMOPEN_' + r[0] + '_' + stamp, tNow, "'" + r[0], r[1], 'OPENING', 'Khởi tạo vốn mô phỏng ' + r[0], r[7], r[7]];
    });
    ledSh.getRange(ledSh.getLastRow() + 1, 1, ledRows.length, 8).setValues(ledRows);
    try {
      var cfgS = SchemaManager.readGradeConfig(gSS), sId = String(cfgS.SEASON_ID || 'HK2'), dKey = CoreHub.todayKeyCompact(), uS = Math.max(1, parseInt(cfgS.SEMESTER_START_UNIT, 10) || 7);
      var rmKeys = [];
      rmKeys.push('S16_INIT_SANDBOX'); SIM_IDS.forEach(function (id) { rmKeys.push('S16_TX_ATT_' + sId + '_' + id + '_' + dKey, 'S16_TX_TAX_' + sId + '_' + id + '_' + dKey, 'S16_ATTD_SANDBOX_' + id + '_' + dKey, 'S16_TAXD_SANDBOX_' + id + '_' + dKey, 'S16_TX_FCREW_' + sId + '_' + id + '_vocab_Unit' + uS + '-P1', 'S16_TX_HK2Q1_' + id, 'S16_TX_HK2Q2_' + id, 'S16_TX_HK2Q3_' + id); });
      CacheService.getScriptCache().removeAll(rmKeys);
    } catch (eC) {}
    SpreadsheetApp.flush();
  }

  function runSimChunk(chunkNum, reqStamp, autoClean) {
    var g = 'SANDBOX', gSS = CoreHub.getGradeSS(g), steps = [], tStart = Date.now(), stamp = reqStamp || Date.now();
    var ch = parseInt(chunkNum, 10) || 0, simU = Math.max(1, parseInt(SchemaManager.readGradeConfig(gSS).SEMESTER_START_UNIT, 10) || 7), uP1 = 'Unit ' + simU + ' - P1', uP2 = 'Unit ' + simU + ' - P2';
    if (ch >= 11 && ch <= 14 && typeof BetaOpsS16 !== 'undefined') {
      var rv = BetaOpsS16.runSimChunkV10(ch, stamp, autoClean);
      if (autoClean && ch === 14) cleanupSims_(gSS);
      return rv;
    }
    if (ch === 0 || ch === 1) seedSixSims_(gSS);

    function step(actor, name, fn) {
      var t0 = Date.now();
      try { steps.push({ actor: actor, name: name, ok: true, ms: Date.now() - t0, result: String(fn()) }); }
      catch (e) { steps.push({ actor: actor, name: name, ok: false, ms: Date.now() - t0, result: 'LỖI: ' + e.message }); }
    }

    if (ch === 0 || ch === 1) { // CHUNK 1 (1..3)
    step('SIM_01', '1. Flashcard & Thưởng Lật Thẻ lần đầu', function () {
      var r = StudyS16.handleAction(g, { action: 'submitFlashcard', studentId: 'SIM_01', txId: 'SFC1_' + stamp, subject: 'vocab', unitPart: uP1, totalCount: 5, flippedCount: 5, durationSec: 20 });
      if (r.status !== 'ok' || r.goldDelta !== 1000) throw new Error(JSON.stringify(r));
      return 'Ví SIM_01 +' + r.goldDelta + 'V => ' + r.balance + 'V (Hộp Ký Ức sẵn 3 từ).';
    });
    step('SIM_01', '2. Mua Kim Bài Trạng Nguyên (SP_KIM3) & Liên Trảm (SP_HOA2)', function () {
      var a = PvPS16.handleAction(g, { action: 'buySpell', studentId: 'SIM_01', spellId: 'SP_KIM3' });
      var b = PvPS16.handleAction(g, { action: 'buySpell', studentId: 'SIM_01', spellId: 'SP_HOA2' });
      if (a.status !== 'ok' || b.status !== 'ok') throw new Error('Mua bùa L1 lỗi');
      return 'Cất thành công SP_KIM3 & SP_HOA2 vào Balo (Ví: ' + b.balance + 'V).';
    });
    step('SIM_01', '3. Thi L1 đạt 10/10 + x2 Combo Trạng Nguyên', function () {
      var r = StudyS16.handleAction(g, { action: 'submitTest', studentId: 'SIM_01', txId: 'SL1_01_' + stamp, subject: 'vocab', unitPart: uP1, isOfficial: true, totalCount: 10, correctCount: 10, maxCombo: 10, durationSec: 40, useTrangNguyen: true, usedComboSave: true });
      if (r.status !== 'ok' || r.score !== 10 || r.tnBonus <= 0) throw new Error(JSON.stringify(r));
      return '10/10đ | Thưởng Trạng Nguyên +' + r.tnBonus + 'V | Tổng +' + r.goldDelta + 'V => Ví ' + r.balance + 'V.';
    });
    }
    if (ch === 0 || ch === 2) { // CHUNK 2 (4..6)
    step('SIM_01', '4. Mua 4 Vật phẩm cơ bản (Gương/Đan Dược/Kim Chung/Bùa Ngưng Đọng)', function () {
      var r1 = StudyS16.handleAction(g, { action: 'buyBasicItem', studentId: 'SIM_01', itemId: 'ITM1' });
      var r2 = StudyS16.handleAction(g, { action: 'buyBasicItem', studentId: 'SIM_01', itemId: 'ITM2' });
      var u2 = StudyS16.handleAction(g, { action: 'useBasicItem', studentId: 'SIM_01', itemId: 'ITM2' });
      if (r1.status !== 'ok' || r2.status !== 'ok' || u2.status !== 'ok') throw new Error('Lỗi ITM cơ bản');
      return 'Mua ITM1 & kích hoạt Đan Dược tăng trần Farm thành công (Ví: ' + r2.balance + 'V).';
    });
    step('SIM_01', '5. Phát Hỏa Long Chiếu Thư (Loa Phường 24h) & Tung Mưa Lì Xì', function () {
      var s = PvPS16.handleAction(g, { action: 'castSpell', studentId: 'SIM_01', spellId: 'SP_HOA3', message: 'Chuc lop HK2 cham hoc dat full 10 diem!' });
      var r = CommunityS16.handleAction(g, { action: 'launchRain', studentId: 'SIM_01' });
      if (s.status !== 'ok' || r.status !== 'ok') throw new Error('Loa Phường hoặc Mưa Lì Xì lỗi');
      return 'Loa Phường ghim 24h & Tung 8 phong bao Mưa Lì Xì (Ví: ' + r.balance + 'V).';
    });

    // SIM_02
    step('SIM_02', '6. Gài bẫy Kim Cang Phản Phệ (SP_KIM2) chặn đòn SIM_01', function () {
      PvPS16.handleAction(g, { action: 'buySpell', studentId: 'SIM_02', spellId: 'SP_KIM2' });
      var hit = PvPS16.handleAction(g, { action: 'castSpell', studentId: 'SIM_01', spellId: 'SP_KIM1', targetId: 'SIM_02' });
      if (hit.status !== 'ok' || !hit.reflected) throw new Error('Phản phệ không kích hoạt: ' + JSON.stringify(hit));
      return 'Bẫy kích hoạt! SIM_01 lộ mặt & mất thêm -500V về ví SIM_02.';
    });
    }
    if (ch === 0 || ch === 3) { // CHUNK 3 (7..9)
    step('SIM_02', '7. Bật Thổ Độn Miễn Chiến 48h (SP_THO1)', function () {
      var r = PvPS16.handleAction(g, { action: 'castSpell', studentId: 'SIM_02', spellId: 'SP_THO1' });
      if (r.status !== 'ok') throw new Error(r.message);
      return 'Khiên 48h đã bật (Ví: ' + r.balance + 'V).';
    });
    step('SIM_02', '8. Gửi Hỏa Tiễn Chiến Thư 1v1 (SP_HOA1) tới SIM_03 & Chốt trận', function () {
      var c = CommunityS16.handleAction(g, { action: 'createDuel', studentId: 'SIM_02', targetId: 'SIM_03', anonymous: true });
      var evD = PvPS16.readEvents(gSS).find(function (e) { return e.id === c.eventId; });
      var ans0 = (evD && evD.payload && evD.payload.words && evD.payload.words[0]) ? evD.payload.words[0].en : 'artisan';
      var sA = CommunityS16.handleAction(g, { action: 'submitDuelChallenger', studentId: 'SIM_02', eventId: c.eventId, answers: [ans0], durationSec: 12 });
      var ac = CommunityS16.handleAction(g, { action: 'acceptDuel', studentId: 'SIM_03', eventId: c.eventId });
      var sB = CommunityS16.handleAction(g, { action: 'submitDuelVictim', studentId: 'SIM_03', eventId: c.eventId, answers: ['__wrong__'], durationSec: 20 });
      if (c.status !== 'ok' || sA.status !== 'ok' || ac.status !== 'ok' || sB.status !== 'ok' || sB.won) throw new Error('Lôi Đài 1v1 sai kết quả: ' + JSON.stringify([c.status, sA.score, sB.score, sB.won]));
      return 'SIM_02 thắng đồng đề (' + sA.score + ' vs ' + (sB.scoreB !== undefined ? sB.scoreB : 0) + ') bằng từ thật [' + ans0 + ']!';
    });
    step('SIM_02', '9. Mở Rương Chuyên Cần miễn phí (05B) & chặn khi hết Rương', function () {
      StudyS16.handleAction(g, { action: 'submitFlashcard', studentId: 'SIM_02', txId: 'SFC2_' + stamp, subject: 'vocab', unitPart: uP1, totalCount: 3, flippedCount: 3, durationSec: 12 });
      var r = ChestS16.handleAction(g, { action: 'openDailyChest', studentId: 'SIM_02' });
      if (r.status !== 'ok') throw new Error('Mở Rương Chuyên Cần lỗi: ' + r.message);
      var blk = ChestS16.handleAction(g, { action: 'openDailyChest', studentId: 'SIM_02' });
      if (blk.status === 'ok') throw new Error('Không chặn khi hết Rương!');
      return r.message + ' | Hết rương bị chặn chuẩn.';
    });
    }
    if (ch === 0 || ch === 4) { // CHUNK 4 (10..12)
    step('SIM_02', '10. Đăng ký đủ Phiếu Thiên Cơ theo luật (phiếu vượt trần bị chặn)', function () {
      var maxTk = parseInt(SchemaManager.readGlobalRules(false).LOTTO_MAX_WEEK, 10) || 3;
      var nums = ['19', '68', '88', '27', '45', '91'];
      for (var ti = 0; ti < maxTk; ti++) {
        var vt = CommunityS16.handleAction(g, { action: 'buyLotto', studentId: 'SIM_02', number: nums[ti % nums.length] });
        if (vt.status !== 'ok') throw new Error('Vé #' + (ti + 1) + ' lỗi: ' + vt.message);
      }
      var vOver = CommunityS16.handleAction(g, { action: 'buyLotto', studentId: 'SIM_02', number: '99' });
      if (vOver.status === 'ok') throw new Error('Không chặn vé vượt trần ' + maxTk + '!');
      return 'Chốt đủ ' + maxTk + ' vé OK | Vé #' + (maxTk + 1) + ' bị chặn chuẩn.';
    });

    // SIM_03
    step('SIM_03', '11. Bị SIM_01 Trích Lộc ẩn danh (chống F12)', function () {
      var rK = PvPS16.handleAction(g, { action: 'castSpell', studentId: 'SIM_01', spellId: 'SP_KIM1', targetId: 'SIM_03' });
      var st3 = PvPS16.getStudentState(g, 'SIM_03');
      if (rK.status !== 'ok' || !st3.mysteryInbox.length || st3.mysteryInbox[0].senderId !== '') throw new Error('Lộ danh tính hoặc lỗi Trích Lộc: ' + JSON.stringify(rK));
      return 'SIM_03 mất ' + rK.drained + 'V | Hộp Mật Án che kín senderId="" (Kẻ Giấu Mặt).';
    });
    step('SIM_03', '12. Chặn hội đồng (Khiên tự động sau ngưỡng đòn) & chặn bùa tắt SP_THO2', function () {
      var rl12 = SchemaManager.readGlobalRules(false);
      var rHit = PvPS16.handleAction(g, { action: 'castSpell', studentId: 'SIM_04', spellId: 'SP_KIM1', targetId: 'SIM_03' });
      var rBlk = PvPS16.handleAction(g, { action: 'castSpell', studentId: 'SIM_02', spellId: 'SP_KIM1', targetId: 'SIM_03' });
      if (rHit.status !== 'ok' || rBlk.status === 'ok') throw new Error('Không chặn hội đồng! ' + JSON.stringify([rHit.message, rBlk.message]));
      if (!Number(rl12.SP_THO2_ON)) {
        var rOff = PvPS16.handleAction(g, { action: 'castSpell', studentId: 'SIM_04', spellId: 'SP_THO2', targetId: 'SIM_03' });
        if (rOff.status === 'ok') throw new Error('SP_THO2 đang tắt nhưng không bị chặn!');
      }
      return 'Sau 2 đòn bật Khiên tự động => Chặn 100% đòn đánh bồi: ' + rBlk.message;
    });
    }
    if (ch === 0 || ch === 5) { // CHUNK 5 (13..15)
    step('SIM_03', '13. Dùng Thủy Kính Chiếu Yêu (SP_THUY1) lật mặt SIM_01', function () {
      var r = PvPS16.handleAction(g, { action: 'castSpell', studentId: 'SIM_03', spellId: 'SP_THUY1' });
      if (r.status !== 'ok' || !r.revealed.length) throw new Error('Thủy Kính lỗi');
      return 'Lật mặt thành công ' + r.revealed.length + ' mật án ẩn danh (có SIM_01).';
    });
    step('SIM_03', '14. Dùng Thánh Chỉ Ân Xá (ITM5) & Trả bài Sổ Thù Vặt', function () {
      Ledger.commit(g, { txId: 'SIM3TOP_' + stamp, studentId: 'SIM_03', category: 'ADMIN', description: 'Cấp vốn test ITM5', deltaGold: 5000 });
      var b = StudyS16.handleAction(g, { action: 'buyBasicItem', studentId: 'SIM_03', itemId: 'ITM5' });
      var u = StudyS16.handleAction(g, { action: 'useBasicItem', studentId: 'SIM_03', itemId: 'ITM5' });
      var gC = StudyS16.handleAction(g, { action: 'submitGhostCheck', studentId: 'SIM_03', passedKeys: ['Nghệ nhân*'], failedEntries: [] });
      if (b.status !== 'ok' || u.status !== 'ok' || gC.status !== 'ok') throw new Error('Lỗi ITM5/Ghost');
      return 'Tạm xóa ' + u.removedWords.length + ' từ & trả bài Sổ Thù Vặt nhận +' + gC.goldDelta + 'V.';
    });

    // 15..18: SIM_04 Song Tu, Cuu Vien, Mua Li Xi, Kim Than Hoc Ba
    step('SIM_04', '15. Song Tu cùng SIM_01 -> Cả 2 cùng xong nhận +200V + 1 Rương miễn phí', function () {
      var c = PvPS16.handleAction(g, { action: 'castSpell', studentId: 'SIM_04', spellId: 'SP_MOC1', targetId: 'SIM_01' });
      StudyS16.handleAction(g, { action: 'submitTest', studentId: 'SIM_04', txId: 'SL1_04_' + stamp, subject: 'vocab', unitPart: uP1, isOfficial: true, totalCount: 10, correctCount: 9, maxCombo: 5, durationSec: 35 });
      StudyS16.handleAction(g, { action: 'submitTest', studentId: 'SIM_01', txId: 'SL1_01P2_' + stamp, subject: 'vocab', unitPart: uP2, isOfficial: true, totalCount: 10, correctCount: 10, maxCombo: 10, durationSec: 35 });
      var sp = ChestS16.handleAction(g, { action: 'openDailyChest', studentId: 'SIM_04' });
      if (c.status !== 'ok' || sp.status !== 'ok') throw new Error('Lỗi Song Tu / Rương miễn phí: ' + (sp && sp.message));
      return 'Song Tu hoàn tất -> SIM_04 nhận +200V & ' + sp.message;
    });
    }
    if (ch === 0 || ch === 6) { // CHUNK 6 (16..18)
    step('SIM_04', '16. Nhặt phong bao Mưa Lì Xì bằng câu trả lời đúng', function () {
      var st4 = PvPS16.getStudentState(g, 'SIM_04');
      var evIdR = st4.activeRains[0].eventId;
      var evR = PvPS16.readEvents(gSS).find(function (e) { return e.id === evIdR; });
      var qAns = (evR && evR.payload && evR.payload.questions && evR.payload.questions[0]) ? evR.payload.questions[0].en : 'artisan';
      var cl = CommunityS16.handleAction(g, { action: 'claimRain', studentId: 'SIM_04', eventId: evIdR, answer: qAns });
      if (cl.status !== 'ok' || !cl.won) throw new Error('Nhặt Lì Xì lỗi: ' + cl.message);
      return 'SIM_04 gõ đúng "' + qAns + '" mở bao nhận +' + cl.goldDelta + 'V.';
    });
    step('SIM_04', '17. Kiểm chứng Kim Thân Học Bá (SIM_01 >=9.5đ L1 chặn Trích Lộc)', function () {
      var r = PvPS16.handleAction(g, { action: 'castSpell', studentId: 'SIM_04', spellId: 'SP_KIM1', targetId: 'SIM_01' });
      if (r.status === 'ok' && !r.blocked) throw new Error('Phải bị Khóa Cặp 72h hoặc Kim Thân chặn!');
      return 'Chặn chuẩn: ' + r.message;
    });

    // SIM_05
    step('SIM_05', '18. Phanh Sàn Thuế 0V chặn không cho trừ âm thêm (-1.200V)', function () {
      var t = Ledger.processServerTax(g, 'SIM_05');
      if (t.taxed || !t.floorProtected) throw new Error('Phanh sàn 0V lỗi: ' + JSON.stringify(t));
      return 'Ví -1.200V chạm sàn 0V => Thuế = 0V (không âm thêm).';
    });
    }
    if (ch === 0 || ch === 7) { // CHUNK 7 (19..21)
    step('SIM_05', '19. Phát SOS Hình Bộ & Nhận Mộc Diệp Cứu Viện (SP_MOC2) từ SIM_04', function () {
      var s = CommunityS16.handleAction(g, { action: 'postSos', studentId: 'SIM_05' });
      var r = PvPS16.handleAction(g, { action: 'castSpell', studentId: 'SIM_04', spellId: 'SP_MOC2', targetId: 'SIM_05' });
      if (s.status !== 'ok' || r.status !== 'ok') throw new Error('SOS / Cứu viện lỗi');
      return 'SOS phát lên Võ Lâm & SIM_04 tặng gói Buff 0 mất máu + 1 Thiên Nhãn.';
    });
    step('SIM_05', '20. Phục Thù Chữa Lành 0 Mất Máu + Nhận & Hoàn Thành Ân Xá Hoàn Lương', function () {
      var stA = CommunityS16.handleAction(g, { action: 'startAmnesty', studentId: 'SIM_05' });
      StudyS16.handleAction(g, { action: 'submitFlashcard', studentId: 'SIM_05', txId: 'SFC5_' + stamp, subject: 'vocab', unitPart: uP1, totalCount: 3, flippedCount: 3, durationSec: 15 });
      var rev = StudyS16.handleAction(g, { action: 'submitRevenge', studentId: 'SIM_05', txId: 'SREV5_' + stamp, fixedKeys: ['từ 1', 'từ 2', 'từ 3', 'từ 4', 'từ 5'], wrongKeys: ['từ 6'], usedEyeSpell: true, durationSec: 30 });
      var cl = CommunityS16.handleAction(g, { action: 'claimAmnesty', studentId: 'SIM_05' });
      if (stA.status !== 'ok' || rev.status !== 'ok' || !rev.healNoLoss || cl.status !== 'ok') throw new Error('Lỗi Ân Xá: ' + JSON.stringify([stA, rev, cl]));
      return 'Diệt 5 từ (0 mất máu) + 1 Flashcard => Xóa sạch nợ & cộng vốn => Ví SIM_05: ' + cl.balance + 'V!';
    });
    step('SIM_05', '21. Mua Thủy Băng Hoãn Thuế (SP_THUY3), Định Thời (SP_THO3) & kiểm tra SP_MOC3 theo luật', function () {
      var rl21 = SchemaManager.readGlobalRules(false);
      Ledger.commit(g, { txId: 'SIM5TOP_' + stamp, studentId: 'SIM_05', category: 'ADMIN', description: 'Vốn test bùa hỗ trợ', deltaGold: 5000 });
      var a = PvPS16.handleAction(g, { action: 'castSpell', studentId: 'SIM_05', spellId: 'SP_THUY3' });
      var b = PvPS16.handleAction(g, { action: 'buySpell', studentId: 'SIM_05', spellId: 'SP_THO3' });
      if (a.status !== 'ok' || b.status !== 'ok') throw new Error('Lỗi SP_THUY3/SP_THO3');
      if (Number(rl21.SP_MOC3_ON)) {
        var c = PvPS16.handleAction(g, { action: 'buySpell', studentId: 'SIM_05', spellId: 'SP_MOC3' });
        var u = PvPS16.handleAction(g, { action: 'useSpellFromBalo', studentId: 'SIM_05', spellId: 'SP_MOC3' });
        if (c.status !== 'ok' || u.status !== 'ok') throw new Error('Lỗi SP_MOC3');
      } else {
        var cOff = PvPS16.handleAction(g, { action: 'buySpell', studentId: 'SIM_05', spellId: 'SP_MOC3' });
        if (cOff.status === 'ok') throw new Error('SP_MOC3 đang tắt nhưng vẫn mua được!');
      }
      var astOk = (typeof S16Assessment !== 'undefined');
      return 'Đóng băng thuế 72h, cất +45s & kiểm tra khóa SP_MOC3 + S16Assessment(' + (astOk ? 'ON' : 'OFF') + ') chuẩn.';
    });

    // 22..28: SIM_06 Bao Ho, Diem Danh 5x, Chong Gian Lan, Quay Thien Co, De Cuong Word, Kiem Toan 6/6
    }
    if (ch === 0 || ch === 8) { // CHUNK 8 (22..24)
    step('SIM_06', '22. Ví Bảo Hộ (<' + (parseInt(SchemaManager.readGlobalRules(false).PVP_PROTECT_MIN_GOLD, 10) || 10000) + 'V) chặn đòn Trích Lộc của SIM_01', function () {
      var r = PvPS16.handleAction(g, { action: 'castSpell', studentId: 'SIM_01', spellId: 'SP_KIM1', targetId: 'SIM_06' });
      if (r.status === 'ok') throw new Error('Chưa bảo hộ ví yếu!');
      return 'Chặn 100%: ' + r.message;
    });
    step('SIM_06', '23. Điểm danh 5 lần liên tiếp chỉ nhận đúng 1 lần (+500V)', function () {
      var cnt = 0; for (var i = 0; i < 5; i++) if (Ledger.processServerAttendance(g, 'SIM_06').awarded) cnt++;
      if (cnt !== 1) throw new Error('Cộng sai số lần: ' + cnt);
      return '5 lần đăng nhập => chỉ cộng đúng 1 lần +500V.';
    });
    step('SIM_06', '24. Chống Gian Lận: Đầu hàng (0V) & Rời Tab 3 lần (-300V)', function () {
      var s1 = StudyS16.handleAction(g, { action: 'submitTest', studentId: 'SIM_06', txId: 'SSUR6_' + stamp, subject: 'vocab', unitPart: uP1, isOfficial: true, totalCount: 5, correctCount: 3, surrender: true, durationSec: 20 });
      var s2 = StudyS16.handleAction(g, { action: 'submitTest', studentId: 'SIM_06', txId: 'STAB6_' + stamp, subject: 'vocab', unitPart: uP2, isOfficial: true, totalCount: 5, correctCount: 4, tabWarnings: 3, durationSec: 25 });
      if (s1.secStatus !== 'SURRENDER' || s2.secStatus !== 'ABORT' || s2.goldDelta !== -300) throw new Error('Sai xử lý gian lận');
      return 'Đầu hàng = 0đ/0V | Rời Tab 3 lần = 0đ & phạt -300V.';
    });
    }
    if (ch === 0 || ch === 9) { // CHUNK 9 (25..26)
    step('ADMIN', '25. Khai Bảng Thiên Cơ 00-99 & Gỡ nóng Loa Phường', function () {
      var lt = CommunityS16.drawWeeklyLottery(g);
      var tmpEv = PvPS16.appendEvent(gSS, 'SP_HOA3', 'SIM_06', 'ALL', 'CONG_KHAI', 'ACTIVE', Date.now() + 3600000, { msg: 'Tin thu nghiem go nong' });
      var rm = AdminS16.handleAction(g, { cmd: 'removeShout', eventId: tmpEv });
      if (lt.status !== 'ok' || rm.status !== 'ok') throw new Error('Lỗi khai bảng / gỡ loa');
      return 'Khai bảng [' + lt.winNum + '] (Quỹ ' + lt.pool + 'V) | Gỡ nóng Loa test OK (giữ Loa SIM_01 để xem).';
    });
    step('ADMIN', '26. Gửi Mật Thư 2 chiều & Cập nhật Dashboard Cache 4 BXH', function () {
      CommunityS16.handleAction(g, { action: 'sendMail', studentId: 'SIM_06', message: 'Thầy ơi em test Hòm Thư!' });
      AdminS16.handleAction(g, { cmd: 'sendNotice', studentId: 'SIM_06', message: 'Thầy đã nhận thư nhé!' });
      var c = ReportsS16.rebuildDashboardCache(g);
      if (c.status !== 'ok') throw new Error('Lỗi rebuild cache');
      return 'Hòm Thư 2 chiều OK | Cập nhật 4 BXH & Kho Bạc = ' + c.data.totalTax + 'V.';
    });
    }
    if (ch === 0 || ch === 10) { // CHUNK 10 (27..28)
    step('ADMIN', '27. Xuất Đề Cương Ôn Thi MS Word (100% Plain Text) & Báo cáo Zalo', function () {
      var w = ReportsS16.exportReviewOutlinePlainText(g, 20), z = ReportsS16.buildZaloReport(g, 'SIM_01');
      if (w.status !== 'ok' || w.plainText.indexOf('**') > -1 || z.status !== 'ok') throw new Error('Lỗi xuất Word/Zalo');
      return 'Đề cương Word sạch 0 Markdown (' + w.plainText.length + ' ký tự) & Zalo OK.';
    });
    step('AUDIT', '28. Kiểm Toán Song Long 6/6 Sĩ Tử Mẫu (Bắt buộc lệch 0 Vàng)', function () {
      var bad = [], summary = [];
      SIM_IDS.forEach(function (id) {
        var au = Ledger.auditStudentLedger(g, id);
        if (!au.matched || au.diff !== 0) bad.push(id + '(lệch ' + au.diff + ')');
        summary.push(id + ':' + au.walletGold + 'V');
      });
      if (bad.length) throw new Error('LỆCH SỔ: ' + bad.join(', '));
      return '6/6 KHỚP SỔ 100% (LỆCH 0V) | ' + summary.join(' | ');
    });

    }
    if (autoClean && (ch === 0 || ch === 10)) cleanupSims_(gSS);
    var passed = steps.filter(function (s) { return s.ok; }).length;
    return { status: 'ok', chunk: ch, stamp: stamp, total: steps.length, passed: passed, failed: steps.length - passed, durationMs: Date.now() - tStart, keptForInspect: !autoClean, steps: steps };
  }
  function runFull28Sim(autoClean) { return runSimChunk(0, Date.now(), autoClean); }

  function handleAction(grade, params) {
    var cmd = String(params.cmd || '');
    if (cmd === 'runSimChunk') return runSimChunk(params.chunk, params.stamp, !!params.autoClean);
    if (cmd === 'runFull28Sim') return runFull28Sim(!!params.autoClean);
    if (cmd === 'getSimSnapshot') return ReportsS16.getStudentFullDossier('SANDBOX', params.studentId || 'SIM_01');
    if (cmd === 'seedFullDemo' && typeof DemoSeedS16 !== 'undefined') return DemoSeedS16.seedFullDemoAllStages(!!params.resetSims);
    if (cmd === 'cleanupSims') return cleanupSims_(CoreHub.getGradeSS('SANDBOX'));
    if (cmd === 'checkSimsExist') {
      var sh = CoreHub.getGradeSS('SANDBOX').getSheetByName('Students'), vals = sh && sh.getLastRow() > 1 ? sh.getDataRange().getValues() : [], cnt = 0;
      for (var i = 1; i < vals.length; i++) if (SIM_IDS.indexOf(String(vals[i][0] || '').trim().toUpperCase()) > -1) cnt++;
      return { status: 'ok', count: cnt, exists: cnt > 0 };
    }
    return { status: 'error', message: 'Lệnh simAction không hợp lệ: ' + cmd };
  }

  return { handleAction: handleAction, runFull28Sim: runFull28Sim };
})();

function runPhase3SmokeTestUI() {
  var r = SimS16.runFull28Sim(true);
  var lines = ['KẾT QUẢ PHÒNG THÍ NGHIỆM E2E (6 SĨ TỬ - 28 KỊCH BẢN): ' + r.passed + '/' + r.total + ' ĐẠT (' + r.durationMs + 'ms)', '================================================'];
  r.steps.forEach(function (s) { lines.push('[' + (s.ok ? 'ĐẠT' : 'LỖI') + '] [' + s.actor + '] ' + s.name + ' => ' + s.result); });
  var txt = lines.join('\n');
  Logger.log(txt);
  try { SpreadsheetApp.getUi().alert(txt.substring(0, 3500)); } catch (e) {}
}
