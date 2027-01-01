// =========================================================================
// FILE: 03E_Pet_Sanctuary.gs | S16 v3.00 (BIG UPDATE: 24 LINH VE SI 3D LV1->LV5)
// MO TA: Khoa Cong Tien Hoa 4 Bac (0 con Lv1, toi da 3 con/tuan), 7 Bo Combo
//        (0V tien mat, Ruong khong ban nhanh + My pham), 4 Moc Diem Tien Hoa,
//        Tu Kinh Vinh Quang BXH, Hoa Binh Khoi 6 & 22 Lop Khoa Kinh Te.
// =========================================================================

var PetSanctuaryS16 = (function () {
  var CATALOG = [
    { id: 1,  name: 'Tôn Ngộ Không',        title: 'Tề Thiên Đại Thánh',        combo: 'C1' },
    { id: 2,  name: 'Đường Tam Tạng',       title: 'Chí Tôn Liên Hoa',          combo: 'C1' },
    { id: 3,  name: 'Trư Bát Giới',         title: 'Thiên Bồng Nguyên Soái',    combo: 'C1' },
    { id: 4,  name: 'Sa Tăng',              title: 'Cửu Hà Thủy Tướng',         combo: 'C1' },
    { id: 5,  name: 'Phù Đổng Thiên Vương', title: 'Thánh Gióng Thiết Mã',      combo: 'C2' },
    { id: 6,  name: 'Sơn Tinh',             title: 'Tản Viên Sơn Thánh',        combo: 'C2' },
    { id: 7,  name: 'Thủy Tinh',            title: 'Hải Thần Bão Tố',           combo: 'C2' },
    { id: 8,  name: 'Sọ Dừa',               title: 'Trạng Nguyên Ngọc Sáo',     combo: 'C2' },
    { id: 9,  name: 'Na Tra',               title: 'Tam Đầu Lục Tý Hỏa Thần',   combo: 'C3' },
    { id: 10, name: 'Long Vương',           title: 'Đông Hải Long Đế',          combo: 'C3' },
    { id: 11, name: 'Hằng Nga',             title: 'Nguyệt Cung Nữ Đế',         combo: 'C3' },
    { id: 12, name: 'Cửu Vĩ Hồ',            title: 'Cửu Vĩ Thần Hồ',            combo: 'C3' },
    { id: 13, name: 'Superman',             title: 'Thái Dương Thiên Đế',       combo: 'C4' },
    { id: 14, name: 'Batman',               title: 'Hắc Bức Ám Đế',             combo: 'C4' },
    { id: 15, name: 'Người Nhện',           title: 'Thiên La Tri Chu Thánh',    combo: 'C4' },
    { id: 16, name: 'Người Sói',            title: 'Nguyệt Lang Chiến Thần',    combo: 'C4' },
    { id: 17, name: 'Thanos',               title: 'Vô Cực Cổ Đế',              combo: 'C4' },
    { id: 18, name: 'Hello Kitty',          title: 'Bạch Miêu Phượng Hoàng',    combo: 'C5' },
    { id: 19, name: 'Pikachu',              title: 'Cửu Thiên Lôi Đế Thú',      combo: 'C5' },
    { id: 20, name: 'Ông Già Noel',         title: 'Bắc Cực Hồng Bào Đế',       combo: 'C5' },
    { id: 21, name: 'Hắc Vô Thường',        title: 'Hắc Ám Câu Hồn Đế',         combo: 'C6' },
    { id: 22, name: 'Bạch Vô Thường',       title: 'Bạch Ngọc Thái Ất Sứ',      combo: 'C6' },
    { id: 23, name: 'Songoku',              title: 'Siêu Thánh Võ Đế',          combo: 'C7' },
    { id: 24, name: 'Vương Tiễn',           title: 'Thần Tiễn Đại Nguyên Soái', combo: 'C7' }
  ];
  var UP_COSTS = { 2: 3000, 3: 9000, 4: 22000, 5: 46000 };
  var SLOT_COSTS = [0, 2000, 2500, 3000, 4000, 4000, 4000, 4000, 6000, 6000, 6000, 6000, 6000, 6000, 6000, 6000, 8000, 8000, 8000, 8000, 8000, 8000, 8000, 8000];
  var COMBOS = [
    { id: 'C1', name: 'Tây Du Thỉnh Kinh',    members: [1, 2, 3, 4],       t1: { q: 1 },        t2: { v2: 1, k: 1 }, t3: { v3: 3, k: 2, badge: 'Khung Đấu Chiến Thắng Phật' } },
    { id: 'C2', name: 'Hào Khí Việt Nam',     members: [5, 6, 7, 8],       t1: { q: 1 },        t2: { v2: 1 },       t3: { v3: 2, dg: 1, badge: 'Danh hiệu Hào Khí Đại Việt' } },
    { id: 'C3', name: 'Thần Tiên Phong Thần', members: [9, 10, 11, 12],    t1: { q: 1 },        t2: { v2: 1 },       t3: { v3: 2, dg: 1, badge: 'Danh hiệu Thần Tiên Phong Thần' } },
    { id: 'C4', name: 'Vũ Trụ Siêu Anh Hùng', members: [13, 14, 15, 16, 17], t1: { q: 1, d: 1 }, t2: { v2: 1, k: 1 }, t3: { v3: 3, dg: 1, badge: 'Khung Đa Vũ Trụ' } },
    { id: 'C5', name: 'Biệt Đội Phép Màu',    members: [18, 19, 20],       t1: { q: 1 },        t2: { v2: 1 },       t3: { v3: 2, badge: 'Khung Ánh Sao' } },
    { id: 'C6', name: 'Âm Dương Nhị Sứ',      members: [21, 22],           t1: { d: 1 },        t2: { q: 1, k: 1 },  t3: { v3: 1, v2: 1, badge: 'Danh hiệu Âm Dương Sứ' } },
    { id: 'C7', name: 'Nhị Đại Chiến Thần',   members: [23, 24],           t1: { d: 1 },        t2: { q: 1, k: 1 },  t3: { v3: 1, v2: 1, badge: 'Danh hiệu Vô Song Chiến Thần' } }
  ];
  var MILESTONES = [
    { id: 'M10', pts: 10, rew: { q: 1 }, label: '1 Rương Nhiệm Vụ' },
    { id: 'M25', pts: 25, rew: { v2: 1 }, label: '1 Rương Phú Hào' },
    { id: 'M50', pts: 50, rew: { v3: 1, badge: 'Đại Sư Hộ Vệ' }, label: '1 Siêu Rương Đế Vương + Danh hiệu' },
    { id: 'M80', pts: 80, rew: { v3: 2, dg: 1, badge: 'Khung Hoàng Kim Vĩnh Viễn' }, label: '2 Siêu Rương + 1 Rương Đại Gia + Khung Hoàng Kim' }
  ];

  function weekKeyVN_() { return Utilities.formatDate(CoreHub.nowVN(), S16_META.tz, "yyyy-'W'ww"); }
  function findPet_(pid) { var n = parseInt(pid, 10) || 1; for (var i = 0; i < CATALOG.length; i++) if (CATALOG[i].id === n) return CATALOG[i]; return null; }

  function ensureStore_(inv, preferId) {
    var o = inv || {}, ps = (o._pets && typeof o._pets === 'object') ? o._pets : null;
    if (!ps) {
      var initId = findPet_(preferId) ? (parseInt(preferId, 10) || 1) : 1;
      var legacyLv = (o._guard && parseInt(o._guard.lv, 10) > 1) ? Math.min(5, parseInt(o._guard.lv, 10)) : 1;
      ps = { m: initId, o: {}, cb: {}, ms: {}, b: [], wk: weekKeyVN_(), wb: 0 };
      ps.o[String(initId)] = legacyLv;
      o._pets = ps;
    }
    if (!ps.o || typeof ps.o !== 'object') ps.o = {};
    if (!Object.keys(ps.o).length) { var defId = findPet_(preferId) ? parseInt(preferId, 10) : 1; ps.o[String(defId)] = 1; ps.m = defId; }
    if (!ps.m || !ps.o[String(ps.m)]) ps.m = parseInt(Object.keys(ps.o)[0], 10) || 1;
    if (!ps.cb || typeof ps.cb !== 'object') ps.cb = {};
    if (!ps.ms || typeof ps.ms !== 'object') ps.ms = {};
    if (!Array.isArray(ps.b)) ps.b = [];
    var wk = weekKeyVN_();
    if (ps.wk !== wk) { ps.wk = wk; ps.wb = 0; }
    return ps;
  }

  function countStudyAwaken_(gSS, sid, inv) {
    var l1Good = 0, semU = parseInt(SchemaManager.readGradeConfig(gSS).SEMESTER_START_UNIT, 10) || 7;
    var logSh = gSS.getSheetByName('Logs'), lr = logSh ? logSh.getLastRow() : 0;
    if (logSh && lr > 1) {
      var vals = logSh.getRange(2, 3, lr - 1, 15).getValues();
      for (var i = 0; i < vals.length; i++) {
        if (String(vals[i][0] || '').trim().toUpperCase() !== sid) continue;
        if (String(vals[i][2] || '') !== 'TEST_L1') continue;
        var sc = parseFloat(vals[i][5]) || 0, ax = (vals[i][14] === true || String(vals[i][14]).toUpperCase() === 'TRUE');
        if (sc < 8.5 || (!ax && CoreHub.secCode(vals[i][12]) !== 'OK')) continue;
        var um = String(vals[i][4] || '').match(/Unit\s*(\d+)/i);
        if (!um || parseInt(um[1], 10) >= semU) l1Good++;
      }
    }
    var ts = (inv && inv._ts10 && inv._ts10.seen) ? Object.keys(inv._ts10.seen).length : 0;
    return { l1Good: l1Good, ts10Seen: ts };
  }

  function evalGate_(ps) {
    var ids = Object.keys(ps.o), cnt = ids.length;
    if (cnt >= 24) return { canBuy: false, price: 0, maxSlots: 24, reason: 'Bạn đã sưu tầm trọn bộ 24/24 Linh Vệ Sĩ!' };
    var lv1Id = 0, c3 = 0, c4 = 0, c5 = 0;
    ids.forEach(function (k) {
      var lv = parseInt(ps.o[k], 10) || 1;
      if (lv <= 1 && !lv1Id) lv1Id = parseInt(k, 10);
      if (lv >= 3) c3++; if (lv >= 4) c4++; if (lv >= 5) c5++;
    });
    var price = SLOT_COSTS[cnt] !== undefined ? SLOT_COSTS[cnt] : 8000;
    var maxSlots = 4 + Math.min(4, c3) + Math.min(8, c4 * 2) + Math.min(8, c5 * 2);
    if (lv1Id) {
      var p1 = findPet_(lv1Id);
      return { canBuy: false, price: price, maxSlots: maxSlots, blockKind: 'LV1', blockPetId: lv1Id, reason: 'Hãy nuôi [' + (p1 ? p1.name : ('#' + lv1Id)) + '] từ Lv1 lên Lv2 (3.000V) rồi mới rước thêm bạn mới!' };
    }
    if ((parseInt(ps.wb, 10) || 0) >= 3) return { canBuy: false, price: price, maxSlots: maxSlots, blockKind: 'WEEK', reason: 'Tuần này bạn đã rước tối đa 3 Linh Vệ Sĩ mới — hẹn Thứ 2 tuần sau nhé!' };
    if (cnt >= 4 && cnt < 8 && c3 < (cnt - 3)) return { canBuy: false, price: price, maxSlots: maxSlots, blockKind: 'GATE2', reason: 'Cổng Hộ Vệ: Cần ít nhất ' + (cnt - 3) + ' Linh Vệ Sĩ đạt Lv3 để mở ô thứ #' + (cnt + 1) + ' (hiện có ' + c3 + ')!' };
    if (cnt >= 8 && cnt < 16) {
      var need4 = Math.ceil((cnt - 7) / 2);
      if (c4 < need4) return { canBuy: false, price: price, maxSlots: maxSlots, blockKind: 'GATE3', reason: 'Cổng Tông Sư: Cần ít nhất ' + need4 + ' Linh Vệ Sĩ đạt Lv4 để mở ô #' + (cnt + 1) + ' (hiện có ' + c4 + ')!' };
    }
    if (cnt >= 16) {
      var need5 = Math.ceil((cnt - 15) / 2);
      if (c5 < need5) return { canBuy: false, price: price, maxSlots: maxSlots, blockKind: 'GATE4', reason: 'Cổng Chí Tôn: Cần ít nhất ' + need5 + ' Linh Vệ Sĩ đạt Lv5 MAX để mở ô #' + (cnt + 1) + ' (hiện có ' + c5 + ')!' };
    }
    return { canBuy: true, price: price, maxSlots: maxSlots, reason: '' };
  }

  function calcPoints_(ps) {
    var pts = 0;
    Object.keys(ps.o || {}).forEach(function (k) { pts += Math.max(0, (parseInt(ps.o[k], 10) || 1) - 1); });
    return pts;
  }

  function grantNonCashRew_(inv, rew) {
    var parts = [];
    if (rew.d) { inv._cDaily = (parseInt(inv._cDaily, 10) || 0) + rew.d; parts.push('🟢 +' + rew.d + ' Rương Chuyên Cần'); }
    if (rew.q) { inv._cQuest = (parseInt(inv._cQuest, 10) || 0) + rew.q; parts.push('🟡 +' + rew.q + ' Rương Nhiệm Vụ'); }
    if (rew.v2) { inv._cVip2 = (parseInt(inv._cVip2, 10) || 0) + rew.v2; parts.push('💎 +' + rew.v2 + ' Rương Phú Hào'); }
    if (rew.v3) { inv._cVip3 = (parseInt(inv._cVip3, 10) || 0) + rew.v3; parts.push('👑 +' + rew.v3 + ' Siêu Rương Đế Vương'); }
    if (rew.dg) { inv._cTycoon = (parseInt(inv._cTycoon, 10) || 0) + rew.dg; parts.push('👑 +' + rew.dg + ' Rương Đại Gia'); }
    if (rew.k) { inv._keys = (parseInt(inv._keys, 10) || 0) + rew.k; parts.push('🗝️ +' + rew.k + ' Chìa Khóa'); }
    if (rew.badge) {
      var ps = ensureStore_(inv, 1);
      if (ps.b.indexOf(rew.badge) === -1) ps.b.push(rew.badge);
      parts.push('✨ ' + rew.badge);
    }
    return parts.join(' · ');
  }

  function getPetState(gSS, sid, inv, rules) {
    var ps = ensureStore_(inv, 1), pts = calcPoints_(ps), gate = evalGate_(ps);
    var comboStatus = COMBOS.map(function (c) {
      var lvMin = 99, ownN = 0, c2 = 0, c3 = 0, c5 = 0;
      c.members.forEach(function (mid) {
        var lv = parseInt(ps.o[String(mid)], 10) || 0;
        if (lv > 0) ownN++; if (lv < lvMin) lvMin = lv;
        if (lv >= 2) c2++; if (lv >= 3) c3++; if (lv >= 5) c5++;
      });
      return {
        id: c.id, name: c.name, members: c.members, ownN: ownN, lvMin: lvMin === 99 ? 0 : lvMin,
        c2: c2, c3: c3, c5: c5,
        t1Done: !!ps.cb[c.id + '_1'], t2Done: !!ps.cb[c.id + '_2'], t3Done: !!ps.cb[c.id + '_3'],
        t1Ready: !ps.cb[c.id + '_1'] && c2 === c.members.length,
        t2Ready: !ps.cb[c.id + '_2'] && c3 === c.members.length,
        t3Ready: !ps.cb[c.id + '_3'] && c5 === c.members.length
      };
    });
    var msStatus = MILESTONES.map(function (m) {
      return { id: m.id, pts: m.pts, label: m.label, done: !!ps.ms[m.id], ready: !ps.ms[m.id] && pts >= m.pts };
    });
    var claimedCnt = Object.keys(ps.cb || {}).length;
    return {
      activeId: ps.m, activeLv: parseInt(ps.o[String(ps.m)], 10) || 1,
      owned: ps.o, ownedCount: Object.keys(ps.o).length, points: pts, maxPoints: 96,
      wkBuy: parseInt(ps.wb, 10) || 0, badges: ps.b || [], claimedCombos: claimedCnt,
      gate: gate, combos: comboStatus, milestones: msStatus,
      afkState: (typeof V4RebootS16 !== 'undefined') ? V4RebootS16.computeAfkAndExpState(inv, false, Date.now()) : null
    };
  }

  function getStudentBadge(inv) {
    if (!inv || !inv._pets || !inv._pets.o) return { id: 1, lv: 1, pts: 0, combos: 0 };
    var ps = inv._pets, mid = parseInt(ps.m, 10) || parseInt(Object.keys(ps.o)[0], 10) || 1;
    return { id: mid, lv: parseInt(ps.o[String(mid)], 10) || 1, pts: calcPoints_(ps), combos: Object.keys(ps.cb || {}).length };
  }

  function handleAction(grade, params) {
    var act = String(params.action || params.cmd || '').trim(), sid = String(params.studentId || '').trim().toUpperCase();
    var g = CoreHub.normalizeGrade(grade);
    if (act === 'getShowcase') {
      var tSid = String(params.targetId || sid).trim().toUpperCase();
      var gSS0 = CoreHub.getGradeSS(g), stuSh0 = gSS0.getSheetByName('Students'), f0 = Ledger.findStudentRow_(stuSh0, tSid);
      if (!f0) return { status: 'error', message: 'Không tìm thấy học sinh!' };
      var inv0 = CoreHub.safeJsonParse(CoreHub.safeReadVault(f0.data[COL_MAP.STUDENTS.INV_JSON]), {});
      var ps0 = ensureStore_(inv0, 1);
      var topPets = Object.keys(ps0.o).map(function (k) {
        var pid = parseInt(k, 10) || 1, meta = findPet_(pid) || { name: 'Hộ Vệ #' + pid, title: '' };
        return { id: pid, lv: parseInt(ps0.o[k], 10) || 1, name: meta.name, title: meta.title };
      }).sort(function (a, b) { return (b.lv - a.lv) || (a.id - b.id); }).slice(0, 3);
      return { status: 'ok', studentId: tSid, studentName: String(f0.data[COL_MAP.STUDENTS.NAME] || tSid), activeId: ps0.m, ownedCount: Object.keys(ps0.o).length, points: calcPoints_(ps0), claimedCombos: Object.keys(ps0.cb || {}).length, badges: ps0.b || [], topPets: topPets };
    }
    return CoreHub.withGradeLock(g, function () {
      var gSS = CoreHub.getGradeSS(g), stuSh = gSS.getSheetByName('Students'), f = Ledger.findStudentRow_(stuSh, sid);
      if (!f) return { status: 'error', message: 'Không tìm thấy Mã HS!' };
      var S = COL_MAP.STUDENTS, bal = Math.round(parseFloat(f.data[S.GOLD]) || 0);
      var inv = CoreHub.safeJsonParse(CoreHub.safeReadVault(f.data[S.INV_JSON]), {});
      var rules = SchemaManager.readGlobalRules(false), nowMs = Date.now();
      var ps = ensureStore_(inv, params.petId);

      if (act === 'getState') return { status: 'ok', balance: bal, inventory: inv, petState: getPetState(gSS, sid, inv, rules) };
      if (act === 'claimAfkJar' && typeof V4RebootS16 !== 'undefined') {
        var rAfk = V4RebootS16.claimAfkJar(gSS, stuSh, f.row, sid, inv, false);
        rAfk.petState = getPetState(gSS, sid, inv, rules); return rAfk;
      }
      if (act === 'claimLv5Chest' && typeof V4RebootS16 !== 'undefined') {
        var rOv = V4RebootS16.claimLv5OverflowChest(gSS, stuSh, f.row, sid, inv);
        rOv.petState = getPetState(gSS, sid, inv, rules); return rOv;
      }

      if (act === 'equipPet') {
        var eId = parseInt(params.petId, 10) || 0, eMeta = findPet_(eId);
        if (!eMeta) return { status: 'error', message: 'Linh Vệ Sĩ không hợp lệ!' };
        if (!ps.o[String(eId)]) return { status: 'error', message: 'Bạn chưa sở hữu ' + eMeta.name + '!' };
        ps.m = eId; inv._pets = ps;
        CoreHub.safeWriteVault(stuSh, f.row, S.INV_JSON + 1, JSON.stringify(inv), sid + '_INV');
        return { status: 'ok', balance: bal, inventory: inv, petState: getPetState(gSS, sid, inv, rules), message: '⭐ Đã đặt ' + eMeta.name + ' (Lv' + ps.o[String(eId)] + ') làm Linh Vệ Sĩ đại diện!' };
      }

      if (act === 'buyPet') {
        var bId = parseInt(params.petId, 10) || 0, bMeta = findPet_(bId);
        if (!bMeta) return { status: 'error', message: 'Linh Vệ Sĩ không hợp lệ!' };
        if (ps.o[String(bId)]) return { status: 'error', message: 'Bạn đã sở hữu ' + bMeta.name + ' rồi!' };
        var gate = evalGate_(ps);
        if (!gate.canBuy) return { status: 'error', message: gate.reason };
        var costB = gate.price;
        if (bal < costB) return { status: 'error', message: 'Không đủ ' + costB.toLocaleString('vi-VN') + ' Vàng để rước ' + bMeta.name + '!' };
        var rB = costB > 0
          ? Ledger.commitInternal_(gSS, { txId: 'PETB_' + bId + '_' + sid + '_' + nowMs, studentId: sid, category: 'PET_SHOP', description: 'Rước Linh Vệ Sĩ ' + bMeta.name + ' (Lv1)', deltaGold: -costB })
          : { balance: bal, delta: 0 };
        ps.o[String(bId)] = 1; ps.m = bId; ps.wb = (parseInt(ps.wb, 10) || 0) + 1; inv._pets = ps;
        if (rB.delta < 0 && typeof GuardVaultS16 !== 'undefined') GuardVaultS16.trackVipSpend(inv, Math.abs(rB.delta), nowMs);
        CoreHub.safeWriteVault(stuSh, f.row, S.INV_JSON + 1, JSON.stringify(inv), sid + '_INV');
        if (typeof PvPS16 !== 'undefined') PvPS16.appendEvent(gSS, 'PERSONAL_LOG', 'SYS', sid, 'CONG_KHAI', 'DONE', nowMs + 72 * 3600000, { kind: 'WIN', tag: '🐉 RƯỚC HỘ VỆ', txt: 'Chào đón ' + bMeta.name + ' (Lv1) gia nhập Thánh Điện!' });
        return { status: 'ok', balance: rB.balance, goldDelta: rB.delta, inventory: inv, petState: getPetState(gSS, sid, inv, rules), message: '🎉 Đã rước thành công ' + bMeta.name + ' (Lv1)! Nuôi lên Lv2 để mở tiếp ô mới nhé!' };
      }

      if (act === 'upgradePet') {
        var uId = parseInt(params.petId, 10) || ps.m, uMeta = findPet_(uId);
        if (!uMeta || !ps.o[String(uId)]) return { status: 'error', message: 'Bạn chưa sở hữu Linh Vệ Sĩ này!' };
        var curLv = parseInt(ps.o[String(uId)], 10) || 1;
        if (curLv >= 5) return { status: 'error', message: uMeta.name + ' đã đạt cảnh giới tối đa Lv5 Chí Tôn!' };
        var nextLv = curLv + 1, upCost = UP_COSTS[nextLv] || 46000;
        var isSbDemo = (g === 'SANDBOX' && (sid === 'T1' || sid === 'T2'));
        if (!isSbDemo && (nextLv === 4 || nextLv === 5)) {
          var aw = countStudyAwaken_(gSS, sid, inv);
          var needL1 = nextLv === 4 ? 3 : 6, needTs = nextLv === 4 ? 30 : 60;
          var passAw = aw.l1Good >= needL1 || (g === '9' && aw.ts10Seen >= needTs);
          if (!passAw) return { status: 'error', message: 'Điều kiện Thức Tỉnh Lv' + nextLv + ': Cần đạt ' + needL1 + ' bài Thi L1 >= 8.5đ' + (g === '9' ? (' (hoặc ' + needTs + ' câu TS10)') : '') + ' — hiện có ' + aw.l1Good + '/' + needL1 + ' bài!' };
        }
        if (bal < upCost) return { status: 'error', message: 'Cần ' + upCost.toLocaleString('vi-VN') + ' Vàng để tiến hóa ' + uMeta.name + ' lên Lv' + nextLv + '!' };
        var rU = Ledger.commitInternal_(gSS, { txId: 'PETU_' + uId + '_L' + nextLv + '_' + sid + '_' + nowMs, studentId: sid, category: 'PET_SHOP', description: 'Tiến hóa ' + uMeta.name + ' Lv' + curLv + '->Lv' + nextLv, deltaGold: -upCost });
        ps.o[String(uId)] = nextLv; ps.m = uId; inv._pets = ps;
        if (typeof GuardVaultS16 !== 'undefined') GuardVaultS16.trackVipSpend(inv, Math.abs(rU.delta || 0), nowMs);
        CoreHub.safeWriteVault(stuSh, f.row, S.INV_JSON + 1, JSON.stringify(inv), sid + '_INV');
        if (typeof PvPS16 !== 'undefined') {
          PvPS16.appendEvent(gSS, 'PERSONAL_LOG', 'SYS', sid, 'CONG_KHAI', 'DONE', nowMs + 72 * 3600000, { kind: 'WIN', tag: '⚡ TIẾN HÓA LV' + nextLv, txt: uMeta.name + ' tiến hóa thành công lên Lv' + nextLv + (nextLv === 5 ? ' CHÍ TÔN MAX!' : '!') });
          if (nextLv === 5) PvPS16.appendEvent(gSS, 'HOT_NEWS', sid, 'ALL', 'CONG_KHAI', 'ACTIVE', nowMs + 48 * 3600000, { tag: '👑 CHÍ TÔN LV5', msg: String(f.data[S.NAME] || sid) + ' đã tiến hóa [' + uMeta.name + '] đạt cảnh giới Lv5 MAX (' + uMeta.title + ')!' });
        }
        return { status: 'ok', balance: rU.balance, goldDelta: rU.delta, inventory: inv, petState: getPetState(gSS, sid, inv, rules), message: '⚡ ' + uMeta.name + ' đã tiến hóa rực rỡ lên Lv' + nextLv + (nextLv === 5 ? ' CHÍ TÔN MAX!' : '!') };
      }

      if (act === 'claimCombo') {
        var cid = String(params.comboId || '').toUpperCase(), tier = parseInt(params.tier, 10) || 1;
        var cmb = COMBOS.filter(function (x) { return x.id === cid; })[0];
        if (!cmb || tier < 1 || tier > 3) return { status: 'error', message: 'Bộ Combo không hợp lệ!' };
        var ck = cid + '_' + tier;
        if (ps.cb[ck]) return { status: 'error', message: 'Bạn đã nhận thưởng Mốc ' + tier + ' bộ ' + cmb.name + ' rồi!' };
        var reqLv = tier === 1 ? 2 : (tier === 2 ? 3 : 5);
        var okAll = cmb.members.every(function (mid) { return (parseInt(ps.o[String(mid)], 10) || 0) >= reqLv; });
        if (!okAll) return { status: 'error', message: 'Cần đủ ' + cmb.members.length + '/' + cmb.members.length + ' thành viên bộ ' + cmb.name + ' đạt Lv' + reqLv + '!' };
        var rewObj = tier === 1 ? cmb.t1 : (tier === 2 ? cmb.t2 : cmb.t3);
        var descR = grantNonCashRew_(inv, rewObj);
        ps.cb[ck] = 1; inv._pets = ps;
        CoreHub.safeWriteVault(stuSh, f.row, S.INV_JSON + 1, JSON.stringify(inv), sid + '_INV');
        if (typeof PvPS16 !== 'undefined') {
          PvPS16.appendEvent(gSS, 'PET_COMBO_CLAIM', sid, sid, 'CONG_KHAI', 'DONE', nowMs + 72 * 3600000, { comboId: cid, tier: tier, reward: descR });
          PvPS16.appendEvent(gSS, 'PERSONAL_LOG', 'SYS', sid, 'CONG_KHAI', 'DONE', nowMs + 72 * 3600000, { kind: 'WIN', tag: '🏆 COMBO ' + cmb.name, txt: 'Mốc ' + tier + ' (Lv' + reqLv + '): ' + descR });
        }
        var cSt = (typeof ChestS16 !== 'undefined') ? ChestS16.getStudentChestState(inv, rules, PvPS16.readEvents(gSS), sid) : null;
        return { status: 'ok', balance: bal, inventory: inv, chestState: cSt, petState: getPetState(gSS, sid, inv, rules), message: '🏆 Nhận thưởng Bộ [' + cmb.name + ' — Mốc ' + tier + ']: ' + descR + '!' };
      }

      if (act === 'claimMilestone') {
        var mid = String(params.milestoneId || '').toUpperCase();
        var ms = MILESTONES.filter(function (x) { return x.id === mid; })[0];
        if (!ms) return { status: 'error', message: 'Mốc thưởng không hợp lệ!' };
        if (ps.ms[mid]) return { status: 'error', message: 'Bạn đã nhận mốc ' + ms.pts + ' điểm rồi!' };
        var ptsNow = calcPoints_(ps);
        if (ptsNow < ms.pts) return { status: 'error', message: 'Cần ' + ms.pts + ' Điểm Tiến Hóa (hiện có ' + ptsNow + ')!' };
        var descM = grantNonCashRew_(inv, ms.rew);
        ps.ms[mid] = 1; inv._pets = ps;
        CoreHub.safeWriteVault(stuSh, f.row, S.INV_JSON + 1, JSON.stringify(inv), sid + '_INV');
        if (typeof PvPS16 !== 'undefined') PvPS16.appendEvent(gSS, 'PERSONAL_LOG', 'SYS', sid, 'CONG_KHAI', 'DONE', nowMs + 72 * 3600000, { kind: 'WIN', tag: '👑 MỐC ' + ms.pts + ' ĐIỂM', txt: 'Quà tổng tiến hóa: ' + descM });
        var cStM = (typeof ChestS16 !== 'undefined') ? ChestS16.getStudentChestState(inv, rules, PvPS16.readEvents(gSS), sid) : null;
        return { status: 'ok', balance: bal, inventory: inv, chestState: cStM, petState: getPetState(gSS, sid, inv, rules), message: '👑 Nhận quà Mốc ' + ms.pts + ' Điểm Tiến Hóa: ' + descM + '!' };
      }
      return { status: 'error', message: 'Lệnh Thánh Điện không hỗ trợ: ' + act };
    }, 10000);
  }

  return { CATALOG: CATALOG, COMBOS: COMBOS, MILESTONES: MILESTONES, getPetState: getPetState, getStudentBadge: getStudentBadge, handleAction: handleAction };
})();
