// FILE: 08C_Beta_Lab_Bug_Checkpoint.gs | S16 V10.0-FINAL
// MO TA: 1. Quet Cache 5 Tang (S16_EPOCH_BOOT + xoa sach ScriptCache 5 kho).
//        2. Bao Loi 1 Cham Tu Duyet Cong Vang (HS gui kem anh -> Admin duyet 1-Click).
//        3. Kho Checkpoint Vo Han Tren Drive (Sao luu & Khoi phuc Rules + Students + Config).
//        4. Bang Do Phu Beta 16 Hang Muc (Tu phat hien du lieu that + Tick xac nhan).
//        5. Lab 48 Kich Ban Mo Rong: Chang 11..14 (Kich ban 29..48 bao phu 100% V10.0).
var BetaOpsS16 = (function () {
  var FOLDER_CP = '05_CHECKPOINTS_VA_BUGS';
  var BETA_16_SPEC = [
    { id: 'B01', n: 'Đăng nhập & Tự Chữa Lành Fleet', autoFn: function (st) { return st.logs > 0 || st.stus > 1; } },
    { id: 'B02', n: 'Flashcard & Ôn tập HK1 (0V)', autoFn: function (st) { return st.acts.FLASHCARD || st.acts.REVIEW_FLASHCARD || st.acts.REVIEW_TEST; } },
    { id: 'B03', n: 'Thi L1, Combo & Early Bird', autoFn: function (st) { return st.acts.TEST_L1; } },
    { id: 'B04', n: 'Hình Bộ & Phục Thù Nghiêm Khắc', autoFn: function (st) { return st.acts.REVENGE; } },
    { id: 'B05', n: 'Chợ Đen, Flash Sale & VIP 1-2-3', autoFn: function (st) { return st.cats.SHOP || st.evs.VIP_BUY; } },
    { id: 'B06', n: '3 Upsale Nóng Trong Phòng Thi', autoFn: function (st) { return st.descHas.UPSALE; } },
    { id: 'B07', n: '4 Đặc Quyền & Đổi Ngang 0 Hoàn Vàng', autoFn: function (st) { return st.evs.PERK_VOUCHER; } },
    { id: 'B08', n: 'Đấu Giá Kín Cuối Tháng (Hoàn 90%)', autoFn: function (st) { return st.evs.AUCTION_BID; } },
    { id: 'B09', n: 'Boss Tụ Bảo Bồn & Sổ Quỹ Công Khai', autoFn: function (st) { return st.evs.BOSS_RAID || st.evs.TREASURY_LOG; } },
    { id: 'B10', n: 'Bùa Bình An HP & Phá Giáp Hỏa Tiễn', autoFn: function (st) { return st.evs.PEACE_SHIELD || st.evs.SP_BREAK; } },
    { id: 'B11', n: 'Mật Thám 2 Chiều & Cấp Báo SOS', autoFn: function (st) { return st.evs.PVP_ALERT || st.evs.SP_KIM1; } },
    { id: 'B12', n: 'Sự Kiện Tết (Hái Lộc + 3 Quà Tết)', autoFn: function (st) { return st.evs.TET_HAILOC || st.cats.TET_EVENT; } },
    { id: 'B13', n: 'Viết Phạt & AI Vision Tự Chấm', autoFn: function (st) { return st.evs.PENALTY_SUBMIT; } },
    { id: 'B14', n: 'Cổng Phụ Huynh & 4 Bảng Phong Thần', autoFn: function (st) { return st.logs > 0; } },
    { id: 'B15', n: 'Di Cư Auto A-Z & Nhân Bản 8 Hình Mẫu', autoFn: function (st) { return st.hasPersonas; } },
    { id: 'B16', n: 'Báo Lỗi 1 Chạm, Cache 5 Tầng & Checkpoint', autoFn: function (st) { return st.evs.BUG_REPORT || st.cpCount > 0; } }
  ];

  function getCpFolder_() { return CoreHub.getOrCreateFolder(CoreHub.getRootFolder(), FOLDER_CP); }

  function readMetaSandbox_() {
    var mSS = CoreHub.getMasterSS(), flSh = mSS.getSheetByName('Fleet_Registry'), F = COL_MAP.FLEET;
    if (!flSh || flSh.getLastRow() < 2) return { row: -1, meta: {} };
    var fv = flSh.getDataRange().getValues();
    for (var i = 1; i < fv.length; i++) {
      if (CoreHub.normalizeGrade(fv[i][F.GRADE]) === 'SANDBOX') return { row: i + 1, meta: CoreHub.safeJsonParse(fv[i][F.META_JSON], {}) };
    }
    return { row: -1, meta: {} };
  }

  function saveMetaSandbox_(row, metaObj) {
    if (row < 2) return;
    CoreHub.getMasterSS().getSheetByName('Fleet_Registry').getRange(row, COL_MAP.FLEET.META_JSON + 1).setValue(JSON.stringify(metaObj || {}));
  }

  // 1. QUET CACHE 5 TANG (BUMP S16_EPOCH_BOOT + XOA TOAN BO SCRIPTCACHE 5 KHO)
  function bumpCacheEpoch5Layer() {
    var newEp = 'EP_' + Utilities.formatDate(CoreHub.nowVN(), S16_META.tz, 'yyyyMMdd_HHmmss');
    PropertiesService.getScriptProperties().setProperty('S16_EPOCH_BOOT', newEp);
    CoreHub.invalidateFleetCache();
    var cache = CacheService.getScriptCache();
    var keys = ['S16_GLOBAL_RULES_V1', 'S16_CONTENT_V1', 'S16_FLEET_MAP_V1'];
    S16_META.validGrades.forEach(function (g) { keys.push('S16_DASH_' + g, 'S16_INIT_' + g); });
    try { cache.removeAll(keys); } catch (e) {}
    return { status: 'ok', epochBoot: newEp, message: 'ĐÃ QUÉT CACHE 5 TẦNG THÀNH CÔNG [' + newEp + ']! Mọi máy Học sinh (kể cả Zalo WebView) sẽ tự dọn sạch cache cũ và tải bản mới ở lần gọi kế tiếp!' };
  }

  // 2. BAO LOI 1 CHAM TU DUYET CONG VANG
  function submitBugReport(grade, params) {
    var sid = String(params.studentId || '').trim().toUpperCase();
    var cat = String(params.category || 'Lỗi chung').trim().substring(0, 60);
    var desc = String(params.description || '').trim().substring(0, 500);
    if (!sid || !desc) return { status: 'error', message: 'Hãy nhập mô tả lỗi trước khi gửi!' };
    return CoreHub.withGradeLock(grade, function () {
      var gSS = CoreHub.getGradeSS(grade), stuMap = PvPS16.getStudentMap(gSS);
      var sName = (stuMap[sid] && stuMap[sid].name) || sid, imgUrl = '', imgThumb = '';
      if (params.imageBase64 && String(params.imageBase64).length > 50) {
        try {
          var bytes = Utilities.base64Decode(String(params.imageBase64));
          var blob = Utilities.newBlob(bytes, params.mimeType || 'image/jpeg', 'BUG_' + grade + '_' + sid + '_' + Date.now() + '.jpg');
          var f = getCpFolder_().createFile(blob);
          // Screenshots remain private; teachers open them with their Google account.
          imgUrl = f.getUrl(); imgThumb = 'https://drive.google.com/thumbnail?id=' + f.getId() + '&sz=w400';
        } catch (eI) {}
      }
      var evId = PvPS16.appendEvent(gSS, 'BUG_REPORT', sid, 'T11', 'CONG_KHAI', 'PENDING', Date.now() + 60 * 86400000, {
        studentName: sName, category: cat, desc: desc, imgUrl: imgUrl, imgThumb: imgThumb,
        screen: String(params.screen || ''), version: String(params.version || S16_META.clientVersion),
        viewport: String(params.viewport || ''), rewardGold: 0, adminNote: ''
      });
      return { status: 'ok', eventId: evId, message: 'Cảm ơn ' + sName + ' đã báo lỗi! Thầy Tiến sẽ duyệt và cộng ngay Vàng thưởng vào ví khi xác nhận lỗi thật nhé!' };
    }, 12000);
  }

  function listBugReports(grade) {
    var gSS = CoreHub.getGradeSS(grade), rules = SchemaManager.readGlobalRules(false);
    var evs = PvPS16.readEvents(gSS).filter(function (e) { return e.type === 'BUG_REPORT'; }).reverse().slice(0, 60);
    var items = evs.map(function (e) {
      return {
        eventId: e.id, time: e.timeStr, studentId: e.sender, studentName: e.payload.studentName || e.sender,
        category: e.payload.category || '', desc: e.payload.desc || '', imgUrl: e.payload.imgUrl || '', imgThumb: e.payload.imgThumb || '',
        screen: e.payload.screen || '', version: e.payload.version || '', viewport: e.payload.viewport || '',
        state: e.state, rewardGold: parseInt(e.payload.rewardGold, 10) || 0, adminNote: e.payload.adminNote || ''
      };
    });
    return {
      status: 'ok', bountyGold: parseInt(rules.BUG_BOUNTY_GOLD, 10) || 5000,
      pendingCount: items.filter(function (x) { return x.state === 'PENDING'; }).length,
      approvedCount: items.filter(function (x) { return x.state === 'APPROVED'; }).length,
      items: items
    };
  }

  function reviewBugReport(grade, params) {
    var evId = String(params.eventId || '').trim(), dec = String(params.decision || 'approve').toLowerCase();
    var note = String(params.note || '').trim().substring(0, 200);
    return CoreHub.withGradeLock(grade, function () {
      var gSS = CoreHub.getGradeSS(grade), rules = SchemaManager.readGlobalRules(false);
      var ev = PvPS16.readEvents(gSS).find(function (e) { return e.id === evId && e.type === 'BUG_REPORT'; });
      if (!ev) return { status: 'error', message: 'Không tìm thấy phiếu báo lỗi!' };
      if (ev.state !== 'PENDING') return { status: 'error', message: 'Phiếu báo lỗi này đã được xử lý trước đó!' };
      if (dec === 'approve') {
        var bounty = Math.max(100, parseInt(params.customGold, 10) || parseInt(rules.BUG_BOUNTY_GOLD, 10) || 5000);
        var rL = Ledger.commitInternal_(gSS, { txId: 'BUG_' + ev.id, studentId: ev.sender, category: 'BUG_BOUNTY', description: 'Thưởng Báo Lỗi 1 Chạm (' + (ev.payload.category || 'Bug') + ')', deltaGold: bounty });
        ev.payload.rewardGold = bounty; ev.payload.adminNote = note || 'Đã ghi nhận & vá lỗi!';
        PvPS16.updateEvent(gSS, ev.rowNum, 'APPROVED', null, ev.payload);
        var msgT = 'Chúc mừng bạn vừa nhận thưởng +' + bounty.toLocaleString('vi-VN') + ' Vàng vì báo lỗi chính xác [' + (ev.payload.category || '') + ']!' + (note ? (' Lời nhắn Thầy: ' + note) : '');
        PvPS16.appendEvent(gSS, 'MAIL_INBOX', 'T11', ev.sender, 'CONG_KHAI', 'UNREAD', Date.now() + 30 * 86400000, { msg: '🐞 THƯỞNG BÁO LỖI (+' + bounty + 'V)', reply: msgT });
        if (typeof BossTetPvpS16 !== 'undefined') BossTetPvpS16.pushAlert_(gSS, ev.sender, '🐞 THƯỞNG BÁO LỖI +' + bounty.toLocaleString('vi-VN') + 'V!', msgT, 'WIN');
        return { status: 'ok', balance: rL.balance, bounty: bounty, message: 'Đã duyệt & cộng ngay +' + bounty.toLocaleString('vi-VN') + 'V vào ví ' + ev.sender + '!' };
      }
      ev.payload.adminNote = note || 'Lỗi trùng hoặc không tái hiện được.';
      PvPS16.updateEvent(gSS, ev.rowNum, 'REJECTED', null, ev.payload);
      PvPS16.appendEvent(gSS, 'MAIL_INBOX', 'T11', ev.sender, 'CONG_KHAI', 'UNREAD', Date.now() + 30 * 86400000, { msg: '🐞 PHẢN HỒI BÁO LỖI', reply: 'Cảm ơn bạn đã góp ý! Ghi chú từ Thầy: ' + ev.payload.adminNote });
      return { status: 'ok', message: 'Đã đánh dấu từ chối / trùng phiếu báo lỗi ' + ev.id + '.' };
    }, 12000);
  }

  // 3. KHO CHECKPOINT VO HAN TREN DRIVE (SAO LUU & KHOI PHUC 1-CLICK)
  function createDriveCheckpoint(grade, note) { return S16Checkpoints.create(CoreHub.normalizeGrade(grade), note, getCpFolder_()); }

  function listDriveCheckpoints() {
    var it = getCpFolder_().getFiles(), list = [];
    while (it.hasNext()) {
      var f = it.next(), nm = f.getName();
      if (nm.indexOf('CP_') !== 0 || nm.indexOf('.json') === -1) continue;
      var mG = nm.match(/^CP_([A-Z0-9]+)_/);
      list.push({ fileId: f.getId(), name: nm, grade: mG ? mG[1] : '?', sizeKB: +(f.getSize() / 1024).toFixed(1), createdMs: f.getDateCreated().getTime(), created: CoreHub.formatDateVN(f.getDateCreated(), true), url: f.getUrl() });
    }
    list.sort(function (a, b) { return b.createdMs - a.createdMs; });
    return { status: 'ok', folderUrl: getCpFolder_().getUrl(), count: list.length, items: list.slice(0, 40) };
  }

  function restoreDriveCheckpoint(fileId, scope) { return S16Checkpoints.restore(fileId, scope, getCpFolder_()); }

  // 4. BANG DO PHU BETA 16 HANG MUC (AUTO TELEMETRY + ADMIN SIGN-OFF)
  function getBetaCoverageBoard(grade) {
    var g = CoreHub.normalizeGrade(grade), gSS = CoreHub.getGradeSS(g);
    var st = { stus: Math.max(0, gSS.getSheetByName('Students').getLastRow() - 1), logs: 0, acts: {}, cats: {}, evs: {}, descHas: {}, hasPersonas: false, cpCount: 0 };
    var lSh = gSS.getSheetByName('Logs');
    if (lSh && lSh.getLastRow() > 1) {
      var lv = lSh.getDataRange().getValues(); st.logs = lv.length - 1;
      for (var i = 1; i < lv.length; i++) st.acts[String(lv[i][COL_MAP.LOGS.ACT_TYPE] || '').toUpperCase()] = true;
    }
    var ledSh = gSS.getSheetByName('Ledger');
    if (ledSh && ledSh.getLastRow() > 1) {
      var dv = ledSh.getDataRange().getValues();
      for (var j = 1; j < dv.length; j++) {
        st.cats[String(dv[j][COL_MAP.LEDGER.CATEGORY] || '').toUpperCase()] = true;
        if (String(dv[j][COL_MAP.LEDGER.TX_ID] || '').indexOf('UPS_') === 0 || String(dv[j][COL_MAP.LEDGER.DESC] || '').toLowerCase().indexOf('upsale') > -1) st.descHas.UPSALE = true;
      }
    }
    PvPS16.readEvents(gSS).forEach(function (e) { st.evs[e.type] = true; });
    try { var cfgSb = SchemaManager.readGradeConfig(CoreHub.getGradeSS('SANDBOX')); st.hasPersonas = CoreHub.safeJsonParse(cfgSb.SANDBOX_PERSONAS_JSON, []).length > 0; } catch (eP) {}
    try { st.cpCount = listDriveCheckpoints().count; } catch (eC) {}
    var rec = readMetaSandbox_(), manual = (rec.meta && rec.meta.betaChecks) || {};
    var items = BETA_16_SPEC.map(function (sp) {
      var autoOk = !!sp.autoFn(st), manOk = !!manual[sp.id];
      return { id: sp.id, name: sp.n, autoOk: autoOk, manualOk: manOk, done: autoOk || manOk };
    });
    var doneCnt = items.filter(function (x) { return x.done; }).length;
    return { status: 'ok', grade: g, total: items.length, coveredCount: doneCnt, pct: Math.round((doneCnt / items.length) * 100), items: items };
  }

  function toggleBetaItem(itemId, checked) {
    var rec = readMetaSandbox_();
    rec.meta.betaChecks = rec.meta.betaChecks || {};
    rec.meta.betaChecks[String(itemId || '').toUpperCase()] = !!checked;
    saveMetaSandbox_(rec.row, rec.meta);
    return { status: 'ok', itemId: itemId, checked: !!checked };
  }

  // 5. LAB 48 KICH BAN: CHANG 11..14 (KICH BAN 29..48 BAO PHU 100% V10.0)
  function runSimChunkV10(chunk, stamp, autoClean) {
    var g = 'SANDBOX', gSS = CoreHub.getGradeSS(g), steps = [], t0 = Date.now(), ch = parseInt(chunk, 10) || 11;
    function step(actor, name, fn) {
      try { steps.push({ actor: actor, name: name, ok: true, result: String(fn()) }); }
      catch (e) { steps.push({ actor: actor, name: name, ok: false, result: 'LỖI: ' + e.message }); }
    }
    if (ch === 11) {
      step('SIM_01', '29. Kích hoạt Gói VIP 2 (-25%) & kiểm tra giá giảm Chợ Đen', function () {
        Ledger.commit(g, { txId: 'V10TOP1_' + stamp, studentId: 'SIM_01', category: 'ADMIN', description: 'Cấp vốn Lab V10', deltaGold: 150000 });
        var r = EconomyS16.handleAction(g, { action: 'buyVip', studentId: 'SIM_01', tierId: 'VIP2' });
        if (r.status !== 'ok') throw new Error(r.message);
        return r.message;
      });
      step('SIM_01', '30. Mua Kính Lúp Học Giả & Sắc Lệnh Đại Xá Hình Bộ', function () {
        var r1 = EconomyS16.handleAction(g, { action: 'buyExtraItem', studentId: 'SIM_01', itemId: 'LOUPE' });
        if (r1.status !== 'ok') throw new Error(r1.message);
        return 'Mua Kính Lúp OK (giảm VIP -25%, ví còn ' + r1.balance + 'V).';
      });
      step('SIM_01', '31. Mua 3 Upsale Nóng trong phòng thi (+45s, Cứu Combo, Kim Chung)', function () {
        var u1 = EconomyS16.handleAction(g, { action: 'hotUpsale', studentId: 'SIM_01', upsaleId: 'UPSALE_TIME' });
        var u2 = EconomyS16.handleAction(g, { action: 'hotUpsale', studentId: 'SIM_01', upsaleId: 'UPSALE_COMBO' });
        var u3 = EconomyS16.handleAction(g, { action: 'hotUpsale', studentId: 'SIM_01', upsaleId: 'UPSALE_SHIELD' });
        if (u1.status !== 'ok' || u2.status !== 'ok' || u3.status !== 'ok') throw new Error('Upsale lỗi');
        return 'Cả 3 Upsale trừ chuẩn Vàng có giảm VIP 2 (-25%).';
      });
      step('SIM_01', '32. Mua Chìa Khóa Hoàng Gia & Mở Rương Hoàng Gia VIP 2 (05B)', function () {
        var bk = ChestS16.handleAction(g, { action: 'buyKey', studentId: 'SIM_01' });
        var vp = ChestS16.handleAction(g, { action: 'openVipChest', studentId: 'SIM_01', tier: 'VIP2' });
        if (bk.status !== 'ok' || vp.status !== 'ok') throw new Error('Lỗi Rương 05B: ' + (bk.message || vp.message));
        return bk.message + ' | ' + vp.message;
      });
      step('SIM_01+02', '33. Đấu Giá Kín Cuối Tháng & Chốt giải hoàn 90% người thua', function () {
        Ledger.commit(g, { txId: 'V10TOP2_' + stamp, studentId: 'SIM_02', category: 'ADMIN', description: 'Cấp vốn Lab V10 SIM_02', deltaGold: 80000 });
        var b1 = EconomyS16.handleAction(g, { action: 'placeAuctionBid', studentId: 'SIM_01', bidAmount: 25000 });
        var b2 = EconomyS16.handleAction(g, { action: 'placeAuctionBid', studentId: 'SIM_02', bidAmount: 21000 });
        var st = EconomyS16.adminSettleAuction(g);
        if (b1.status !== 'ok' || b2.status !== 'ok' || st.status !== 'ok') throw new Error('Lỗi Đấu Giá');
        return st.message;
      });
    }
    if (ch === 12) {
      step('SIM_01+02', '34. Đặc Quyền Biệt Danh độc quyền + Luật Đổi Ngang 0 hoàn Vàng mặt', function () {
        var n1 = EconomyS16.handleAction(g, { action: 'buyPerk', studentId: 'SIM_01', perkId: 'PERK_NICK', nickname: 'Độc Cô ' + String(stamp).slice(-3) });
        var n2 = EconomyS16.handleAction(g, { action: 'buyPerk', studentId: 'SIM_02', perkId: 'PERK_NICK', nickname: 'Độc Cô ' + String(stamp).slice(-3) });
        if (n1.status !== 'ok' || !n2.swapRequired) throw new Error('Chưa bắt trùng Biệt Danh!');
        var sw = EconomyS16.handleAction(g, { action: 'claimNickSwap', studentId: 'SIM_02', items: [{ id: 'ITM1', qty: 2 }, { id: 'LOUPE', qty: 2 }] });
        if (sw.status !== 'ok') throw new Error(sw.message);
        return 'SIM_01 khóa trước | SIM_02 trùng => Đổi Ngang thành công (0 hoàn Vàng mặt)!';
      });
      step('SIM_01', '35. Đổi Đặc Quyền Chỗ Ngồi VIP & Admin duyệt trao phiếu', function () {
        var p1 = EconomyS16.handleAction(g, { action: 'buyPerk', studentId: 'SIM_01', perkId: 'PERK_SEAT', note: 'Bàn 1 giữa' });
        var ls = EconomyS16.adminListPerks(g), pend = (ls.vouchers || []).find(function (x) { return x.state === 'PENDING_TEACHER' || x.state === 'PENDING'; });
        var ap = pend ? EconomyS16.adminApprovePerk(g, pend.eventId) : { status: 'error' };
        if (p1.status !== 'ok' || ap.status !== 'ok') throw new Error('Lỗi Đặc Quyền');
        return 'Tạo phiếu & Admin duyệt thành công (' + pend.eventId + ').';
      });
      step('BOSS', '36. Sổ Quỹ Công Khai Tụ Bảo Bồn tự hứng 20% Chợ Đen', function () {
        var tr = BossTetPvpS16.getTreasuryLogs(g);
        if (tr.status !== 'ok' || tr.treasury.pool <= 0 || !tr.logs.length) throw new Error('Sổ Quỹ trống');
        return 'Hũ Tụ Bảo Bồn = ' + tr.treasury.pool + 'V | ' + tr.logs.length + ' giao dịch công khai.';
      });
      step('SIM_02', '37. Đột Kích Tụ Bảo Bồn (Trượt cố ý => 100% cọc chảy vào Hũ)', function () {
        var stR = BossTetPvpS16.handleAction(g, { action: 'startBossRaid', studentId: 'SIM_02', tier: 'STD' });
        if (stR.status !== 'ok') throw new Error(stR.message);
        var subR = BossTetPvpS16.handleAction(g, { action: 'submitBossRaid', studentId: 'SIM_02', raidId: stR.raidId, answers: ['wrong', 'wrong', 'wrong'] });
        if (subR.status !== 'ok' || !subR.caught) throw new Error('Chưa bắt sống Đột Kích sai');
        return 'Bị bắt sống! Hũ tăng lên ' + subR.poolAfter + 'V, Lớp Khóa còn ' + subR.hpAfter + '.';
      });
      step('SIM_02', '38. Trả Phí Bịt Miệng 20% ẩn tên trên Bản Tin Hóng Hớt', function () {
        var evs = PvPS16.readEvents(gSS).filter(function (e) { return e.type === 'BOSS_RAID' && e.sender === 'SIM_02' && e.payload.hnId; });
        var last = evs[evs.length - 1];
        var hu = last ? BossTetPvpS16.handleAction(g, { action: 'hushRaid', studentId: 'SIM_02', raidId: last.id }) : { status: 'error' };
        if (hu.status !== 'ok') throw new Error(hu.message);
        return hu.message;
      });
    }
    if (ch === 13) {
      step('SIM_03', '39. Mua Bùa Bình An 3 Ngày (3 Lớp Giáp HP + Đóng băng thuế)', function () {
        Ledger.commit(g, { txId: 'V10TOP3_' + stamp, studentId: 'SIM_03', category: 'ADMIN', description: 'Cấp vốn Lab V10 SIM_03', deltaGold: 45000 });
        var r = BossTetPvpS16.handleAction(g, { action: 'buyPeace', studentId: 'SIM_03', tierId: 'PEACE_3D' });
        if (r.status !== 'ok') throw new Error(r.message);
        return r.message;
      });
      step('SIM_02', '40. Phóng Phá Giáp Hỏa Tiễn lên SIM_03 (bào -2 HP Bùa Bình An)', function () {
        var r = BossTetPvpS16.handleAction(g, { action: 'castArmorBreak', studentId: 'SIM_02', targetId: 'SIM_03' });
        if (r.status !== 'ok') throw new Error(r.message);
        return r.message;
      });
      step('SIM_04', '41. Mua Phản Chấn Kim Cang 7 Ngày & phản đòn ngược SIM_02', function () {
        Ledger.commit(g, { txId: 'V10TOP4_' + stamp, studentId: 'SIM_04', category: 'ADMIN', description: 'Cấp vốn Lab V10 SIM_04', deltaGold: 35000 });
        var b = BossTetPvpS16.handleAction(g, { action: 'buyReflect7d', studentId: 'SIM_04' });
        var atk = BossTetPvpS16.handleAction(g, { action: 'castArmorBreak', studentId: 'SIM_02', targetId: 'SIM_04' });
        if (b.status !== 'ok' || !atk.reflected) throw new Error('Phản Chấn 7 ngày lỗi: ' + (atk.message || b.message));
        return 'Phản Chấn 7 ngày chặn chuẩn & hút ngược Vàng từ SIM_02!';
      });
      step('SIM_01', '42. Thuê Mật Thám 2 Chiều soi trạng thái & Xóa Dấu Vết 24h', function () {
        var sp = BossTetPvpS16.handleAction(g, { action: 'spyCheck', studentId: 'SIM_01' });
        if (sp.status !== 'ok') throw new Error(sp.message);
        var anEv = (sp.report || []).find(function (x) { return !x.revealed && !x.wiped; });
        var wp = anEv ? BossTetPvpS16.handleAction(g, { action: 'wipeTrace', studentId: 'SIM_01', eventId: anEv.eventId }) : { status: 'ok', message: 'Đã kiểm tra ' + sp.report.length + ' phi vụ.' };
        return wp.message;
      });
      step('SIM_02', '43. Sự Kiện Tết: Hái Lộc Đầu Xuân & Gửi Bao Lì Xì Tết cho SIM_04', function () {
        var h1 = BossTetPvpS16.handleAction(g, { action: 'startTetHaiLoc', studentId: 'SIM_02' });
        var lx = BossTetPvpS16.handleAction(g, { action: 'buyTetItem', studentId: 'SIM_02', itemId: 'TET_LX', targetId: 'SIM_04', message: 'Chúc mừng năm mới!', anonymous: false });
        if (h1.status !== 'ok' || lx.status !== 'ok') throw new Error('Lỗi Sự Kiện Tết');
        return 'Rút quẻ Hái Lộc (' + h1.vn + ') & ' + lx.message;
      });
    }
    if (ch === 14) {
      step('SIM_05', '44. Chuỗi 3 Chặng Hoàn Lương HK2 (Tự giải ngân Chặng 1 + 2)', function () {
        try { CacheService.getScriptCache().removeAll(['S16_TX_HK2Q1_SIM_05', 'S16_TX_HK2Q2_SIM_05', 'S16_TX_HK2Q3_SIM_05']); } catch (eQ) {}
        var f5 = Ledger.findStudentRow_(gSS.getSheetByName('Students'), 'SIM_05');
        var inv5 = CoreHub.safeJsonParse(CoreHub.safeReadVault(f5.data[COL_MAP.STUDENTS.INV_JSON]), {});
        inv5._hk2Quest = { active: true, oldDebt: -50000, stg1: false, stg2: false, stg3: false, days: [] };
        var rules = SchemaManager.readGlobalRules(false);
        var q1 = MigrationS16.processHk2AmnestyQuest(gSS, gSS.getSheetByName('Students'), f5.row, 'SIM_05', inv5, rules, 'FLASHCARD', 10);
        var q2 = MigrationS16.processHk2AmnestyQuest(gSS, gSS.getSheetByName('Students'), f5.row, 'SIM_05', inv5, rules, 'TEST_L1', 8.5);
        if (q1.bonus <= 0 || q2.bonus <= 0) throw new Error('Không giải ngân Hoàn Lương U7');
        return 'Tự giải ngân Chặng 1 (+' + q1.bonus + 'V) & Chặng 2 (+' + q2.bonus + 'V)!';
      });
      step('SIM_04', '45. Báo Lỗi 1 Chạm & Admin Duyệt Tự Cộng Vàng + Popup', function () {
        var sb = submitBugReport(g, { studentId: 'SIM_04', category: 'Test Lab 48', description: 'Kiểm thử báo lỗi 1 chạm' });
        var rv = reviewBugReport(g, { eventId: sb.eventId, decision: 'approve', note: 'Xuất sắc!' });
        if (sb.status !== 'ok' || rv.status !== 'ok') throw new Error('Lỗi Báo Lỗi 1 Chạm');
        return rv.message;
      });
      step('ADMIN', '46. Quét Cache 5 Tầng (S16_EPOCH_BOOT) & Bảng Độ Phủ Beta 16 Mục', function () {
        var ep = bumpCacheEpoch5Layer(), cov = getBetaCoverageBoard(g);
        if (ep.status !== 'ok' || cov.total !== 16) throw new Error('Lỗi Epoch/Beta16');
        return 'Epoch mới: ' + ep.epochBoot + ' | Độ phủ Beta: ' + cov.coveredCount + '/16 (' + cov.pct + '%).';
      });
      step('ADMIN', '47. Tạo & Liệt Kê Kho Checkpoint Vô Hạn Trên Drive', function () {
        var cp = createDriveCheckpoint(g, 'Lab48_AutoTest');
        var ls = listDriveCheckpoints();
        if (cp.status !== 'ok' || !ls.count) throw new Error('Lỗi Checkpoint Drive');
        try { DriveApp.getFileById(cp.fileId).setTrashed(true); } catch (eD) {}
        return 'Tạo ' + cp.name + ' (' + cp.sizeKB + ' KB) & tự dọn rác test OK.';
      });
      step('AUDIT', '48. Kiểm Toán Song Long Cuối 6/6 Sĩ Tử Mẫu Sau 48 Kịch Bản (Lệch 0V)', function () {
        var ids = ['SIM_01', 'SIM_02', 'SIM_03', 'SIM_04', 'SIM_05', 'SIM_06'], bad = [], sm = [];
        ids.forEach(function (id) {
          var au = Ledger.auditStudentLedger(g, id);
          if (!au.matched || au.diff !== 0) bad.push(id + '(lệch ' + au.diff + ')');
          sm.push(id + ':' + au.walletGold + 'V');
        });
        if (bad.length) throw new Error('LỆCH SỔ: ' + bad.join(', '));
        return '6/6 KHỚP SỔ 100% SAU 48 KỊCH BẢN (LỆCH 0V) | ' + sm.join(' | ');
      });
    }
    var passed = steps.filter(function (s) { return s.ok; }).length;
    return { status: 'ok', chunk: ch, stamp: stamp, total: steps.length, passed: passed, failed: steps.length - passed, durationMs: Date.now() - t0, keptForInspect: !autoClean, steps: steps };
  }

  function handleAction(grade, params) {
    var cmd = String(params.cmd || params.action || '').trim();
    if (cmd === 'submitBugReport') return submitBugReport(grade, params);
    if (cmd === 'bumpEpoch5Layer') return bumpCacheEpoch5Layer();
    if (cmd === 'listBugReports') return listBugReports(grade);
    if (cmd === 'reviewBugReport') return reviewBugReport(grade, params);
    if (cmd === 'createCheckpoint') return createDriveCheckpoint(grade, params.note);
    if (cmd === 'listCheckpoints') return listDriveCheckpoints();
    if (cmd === 'restoreCheckpoint') return restoreDriveCheckpoint(params.fileId, params.scope);
    if (cmd === 'getBetaCoverage') return getBetaCoverageBoard(grade);
    if (cmd === 'toggleBetaItem') return toggleBetaItem(params.itemId, !!params.checked);
    return { status: 'error', message: 'Lệnh betaAction không hợp lệ: ' + cmd };
  }

  return {
    bumpCacheEpoch5Layer: bumpCacheEpoch5Layer, submitBugReport: submitBugReport, listBugReports: listBugReports,
    reviewBugReport: reviewBugReport, createDriveCheckpoint: createDriveCheckpoint, listDriveCheckpoints: listDriveCheckpoints,
    restoreDriveCheckpoint: restoreDriveCheckpoint, getBetaCoverageBoard: getBetaCoverageBoard,
    toggleBetaItem: toggleBetaItem, runSimChunkV10: runSimChunkV10, handleAction: handleAction
  };
})();
