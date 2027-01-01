// =========================================================================
// FILE: 03F_V4_Reboot_Engine.gs | S16 v3.57 (GD1 REBOOT ENGINE)
// MO TA: 1. Hoan 100% Vang goc 7 Bua L1 bi go bo (Zero-L1-Charm).
//        2. 5 Bua Ngu Hanh moi + Sieu Bua Tong 15.000V (COMBO_SCHOLAR).
//        3. Linh Khi Tu Luyen (EXP Ve Si, -30% Vang len cap, 4 Tuyet Ky, Ruong Lv5)
//           + Hu Tu Bao AFK (20-130V/h, +5%/Combo, tran 24h, ngu dong khi no phat/48h).
//        4. Bang Viec Can Chot & Cong tac The Gioi B (S16_V4_ADMIN_BOARD_V1).
// =========================================================================

var V4RebootS16 = (function () {
  var PROP_BOARD = 'S16_V4_ADMIN_BOARD_V1';
  var LEGACY_L1_PRICES = { ITM1: 2400, ITM4: 4000, SP_KIM3: 2000, SP_HOA2: 2400, SP_THO3: 2000, COMBO_TEN: 6800 };
  var AFK_RATES = [20, 40, 65, 95, 130];
  var EXP_CAPS = [200, 450, 800, 1200, 1000];
  var WORLD_B_MODES = {
    FULL_OPEN: { mode: 'FULL_OPEN', limitMins: 0, label: 'Mở Full (Tham quan)', studentTip: '✨ Đang mở tham quan Thế Giới B · Sắp tới chỉ mở khi thi L1 trung thực & giới hạn thời gian mỗi ngày.' },
    LIMIT_30M: { mode: 'LIMIT_30M', limitMins: 30, label: 'Giới hạn 30p/ngày', studentTip: '⏳ Thế Giới B mở tối đa 30 phút/ngày sau khi hoàn thành bài học nghiêm túc.' },
    LIMIT_20M: { mode: 'LIMIT_20M', limitMins: 20, label: 'Giới hạn 20p/ngày', studentTip: '⏳ Thế Giới B mở tối đa 20 phút/ngày sau khi hoàn thành bài học nghiêm túc.' },
    LIMIT_15M: { mode: 'LIMIT_15M', limitMins: 15, label: 'Giới hạn 15p/ngày', studentTip: '⏳ Thế Giới B mở tối đa 15 phút/ngày — hết giờ Cổng Trời tự đóng về Bàn Học!' },
    WEEKEND_ONLY: { mode: 'WEEKEND_ONLY', limitMins: 30, label: 'Chỉ mở Cuối Tuần', studentTip: '📅 Trong tuần tập trung 100% Bàn Học · Cổng Hoàng Cung mở vào Thứ 7 & Chủ Nhật.' },
    EXAM_OFF: { mode: 'EXAM_OFF', limitMins: 0, label: 'Tắt Mùa Thi (100% Học)', studentTip: '📵 Đang bật Chế Độ Mùa Thi — tạm đóng Thế Giới B để tập trung tối đa cho kỳ thi!' }
  };
  var DEFAULT_PENDING = [
    { id: 'TRUST_3TIER', priority: 'HIGH', title: 'Chốt Công Thức Độ Tin Cậy & 3 Tầng Mở Khóa Nhân Văn', note: 'Quy tắc cố định cần quay lại tinh chỉnh ngưỡng % rời màn hình & nhánh cứu HS yếu sau khi xong giai đoạn Mở Full tham quan.' },
    { id: 'WORLD_B_TIGHTEN', priority: 'HIGH', title: 'Siết giới hạn phút/ngày Thế Giới B (30p → 20p → 15p)', note: 'Hiện đang để Mở Full (Tham quan). Đổi trực tiếp 1 chạm tại Công Tắc Thế Giới B ngay bên trên.' },
    { id: 'YT_GRAMMAR_LIST', priority: 'MED', title: 'GĐ 2: Nhập danh sách link Video YouTube Ngữ Pháp theo Khối/Unit', note: 'Chuẩn bị link các chuyên đề Ngữ Pháp trên kênh YouTube của thầy để gắn vào Phòng 2 Học Viện Video.' },
    { id: 'TS10_DRIP_FEED', priority: 'MED', title: 'GĐ 4: Chuyển kho đề TS10 sang cấp phát nhỏ giọt kín từ Google Drive', note: 'Khóa kín 100% file JSON đề thi khỏi public Vercel & bật chấm Server-Side.' }
  ];

  function getV4NewCharmsCatalog(rules) {
    var r = rules || {};
    return {
      GR_SCISSOR: { n: '[THỦY] Kéo Cắt Nhiễu 50/50', c: parseInt(r.GR_SCISSOR_COST, 10) || 1600, maxDay: 4 },
      GR_SCROLL: { n: '[MỘC] Bí Kíp Công Thức', c: parseInt(r.GR_SCROLL_COST, 10) || 1200, maxDay: 4 },
      GR_SEAL: { n: '[KIM] Kim Ấn Chinh Phục Ngữ Pháp', c: parseInt(r.GR_SEAL_COST, 10) || 2500, maxDay: 2 },
      FC_MAGNET: { n: '[HỎA] La Bàn Dò Từ Yếu', c: parseInt(r.FC_MAGNET_COST, 10) || 2000, maxDay: 1 },
      FC_ECHO: { n: '[THỔ] Bùa Âm Vang Phản Xạ', c: parseInt(r.FC_ECHO_COST, 10) || 1800, maxDay: 3 },
      COMBO_SCHOLAR: { n: '[NGŨ HÀNH] Cẩm Nang Học Bá 7N', c: parseInt(r.COMBO_SCHOLAR_COST, 10) || 15000, maxDay: 1 }
    };
  }

  function isRetiredL1Item(itemId) {
    var k = String(itemId || '').trim().toUpperCase();
    return !!LEGACY_L1_PRICES[k] || k === 'UPSALE_COMBO' || k === 'UPSALE_TIME';
  }

  function refundLegacyL1CharmsInLock(gSS, stuSh, rowNum, sid, inv) {
    if (!inv || typeof inv !== 'object') return { refundedGold: 0, items: [] };
    var totalG = 0, list = [];
    Object.keys(LEGACY_L1_PRICES).forEach(function (k) {
      var q = parseInt(inv[k], 10) || 0;
      if (q > 0) {
        totalG += q * LEGACY_L1_PRICES[k];
        list.push(q + 'x ' + k);
        delete inv[k];
      }
    });
    if (inv._spiedUntil) delete inv._spiedUntil;
    if (totalG <= 0) return { refundedGold: 0, items: [] };
    var txId = 'REFUND_L1_' + sid + '_' + Date.now();
    var rLed = Ledger.commitInternal_(gSS, {
      txId: txId, studentId: sid, category: 'ADMIN',
      description: 'Hoàn 100% Vàng bùa L1 cũ (' + list.join(', ') + ')', deltaGold: totalG
    });
    CoreHub.safeWriteVault(stuSh, rowNum, COL_MAP.STUDENTS.INV_JSON + 1, JSON.stringify(inv), sid + '_INV');
    return { refundedGold: totalG, balance: rLed.balance, items: list, message: '♻️ Đã hoàn 100% nguyên giá +' + totalG.toLocaleString('vi-VN') + 'V cho bùa L1 cũ (' + list.join(', ') + ')!' };
  }

  function refundLegacyL1ForStudent(grade, sid) {
    var g = CoreHub.normalizeGrade(grade), id = String(sid || '').trim().toUpperCase();
    if (!id || id === 'T11') return { refundedGold: 0, items: [] };
    return CoreHub.withGradeLock(g, function () {
      var gSS = CoreHub.getGradeSS(g), stuSh = gSS.getSheetByName('Students'), f = Ledger.findStudentRow_(stuSh, id);
      if (!f) return { refundedGold: 0, items: [] };
      var inv = CoreHub.safeJsonParse(CoreHub.safeReadVault(f.data[COL_MAP.STUDENTS.INV_JSON]), {});
      return refundLegacyL1CharmsInLock(gSS, stuSh, f.row, id, inv);
    }, 8000);
  }

  function refundAllLegacyL1InGrade(grade) {
    var g = CoreHub.normalizeGrade(grade);
    return CoreHub.withGradeLock(g, function () {
      var gSS = CoreHub.getGradeSS(g), stuSh = gSS.getSheetByName('Students'), S = COL_MAP.STUDENTS;
      var lr = stuSh ? stuSh.getLastRow() : 0, cnt = 0, sumG = 0;
      if (lr > 1) {
        var vals = stuSh.getRange(2, 1, lr - 1, 13).getValues();
        for (var i = 0; i < vals.length; i++) {
          var sid = String(vals[i][S.ID] || '').trim().toUpperCase();
          if (!sid || sid === 'T11') continue;
          var inv = CoreHub.safeJsonParse(CoreHub.safeReadVault(vals[i][S.INV_JSON]), {});
          var res = refundLegacyL1CharmsInLock(gSS, stuSh, i + 2, sid, inv);
          if (res.refundedGold > 0) { cnt++; sumG += res.refundedGold; }
        }
      }
      try { CacheService.getScriptCache().removeAll(['S16_INIT_' + g, 'S16_COCKPIT_V1']); } catch (e) {}
      return { status: 'ok', count: cnt, totalGold: sumG, message: cnt ? ('♻️ Đã thu hồi bùa L1 cũ & hoàn ' + sumG.toLocaleString('vi-VN') + 'V cho ' + cnt + ' học sinh Khối ' + g + '!') : ('✅ Khối ' + g + ' đã sạch 100% bùa L1 cũ!') };
    }, 15000);
  }

  function awardPetExp(inv, rawDelta, nowMs) {
    if (!inv || typeof inv !== 'object') return 0;
    var t = nowMs || Date.now(), d = Math.max(0, Math.round(parseFloat(rawDelta) || 0));
    if (!inv._afk) inv._afk = { lastClaimMs: t, lastStudyMs: t };
    inv._afk.lastStudyMs = t;
    if (d <= 0) return 0;
    if ((parseInt(inv._scholarUntil, 10) || 0) > t) d = Math.round(d * 1.35);
    inv._petExp = Math.min(99999, (parseInt(inv._petExp, 10) || 0) + d);
    return d;
  }

  function computeAfkAndExpState(inv, hasPenaltyDebt, nowMs) {
    var iv = inv || {}, t = nowMs || Date.now();
    var lv = Math.max(1, Math.min(5, parseInt((iv._guard && iv._guard.lv) || 1, 10) || 1));
    var exp = Math.max(0, parseInt(iv._petExp, 10) || 0), cap = EXP_CAPS[lv - 1] || 1000;
    var expPct = Math.min(100, Math.round((exp * 100) / Math.max(1, cap)));
    var upgradeDiscPct = lv < 5 ? Math.min(30, Math.round((Math.min(exp, cap) * 30) / Math.max(1, cap))) : 0;
    var combosClaimed = (iv._pets && iv._pets.cb) ? Object.keys(iv._pets.cb).length : 0;
    var comboBonusPct = Math.min(35, combosClaimed * 5);
    var scholarActive = (parseInt(iv._scholarUntil, 10) || 0) > t;
    var highExpBonusPct = expPct >= 80 ? 15 : 0;
    var totalMultPct = 100 + comboBonusPct + (scholarActive ? 25 : 0) + highExpBonusPct;
    var baseRate = AFK_RATES[lv - 1] || 20;
    var effRate = Math.round((baseRate * totalMultPct) / 100);
    var afk = iv._afk || { lastClaimMs: t, lastStudyMs: t };
    var lastClaim = parseInt(afk.lastClaimMs, 10) || t, lastStudy = parseInt(afk.lastStudyMs, 10) || t;
    var inactive48h = (t - lastStudy) > 48 * 3600000;
    var sleeping = !!hasPenaltyDebt || inactive48h;
    var sleepReason = hasPenaltyDebt
      ? '😴 Vệ Sĩ Đắp Chăn Dỗi Chủ — nộp xong viết phạt để đánh thức Hũ Tụ Bảo!'
      : (inactive48h ? '😴 Vệ Sĩ Đắp Chăn Dỗi Chủ — hơn 48h chưa học bài nào, ôn 1 bài để đánh thức!' : '');
    var elapsedH = sleeping ? 0 : Math.min(24, Math.max(0, (t - lastClaim) / 3600000));
    var claimableGold = Math.floor(elapsedH * effRate);
    var maxJarGold = Math.round(24 * effRate);
    var wkKey = Utilities.formatDate(CoreHub.nowVN(), S16_META.tz, "yyyy'W'ww");
    var lv5WkUsed = (iv._lv5OvWk === wkKey) ? (parseInt(iv._lv5OvCnt, 10) || 0) : 0;
    var lv5OverflowReady = (lv >= 5 && exp >= 1000 && lv5WkUsed < 2);
    var skills = [
      { lv: 2, active: lv >= 2, name: '⚔️ Hào Quang Công Boss (+10% sát thương Boss)' },
      { lv: 3, active: lv >= 3, name: '🔍 Mắt Thần Gợi Ý (1 Kính Lúp/ngày ở Sổ Đen & L2+)' },
      { lv: 4, active: lv >= 4, name: '🛡️ Thân Pháp Hộ Chủ (+10% né đòn PvP)' },
      { lv: 5, active: lv >= 5, name: '👑 Khung Hoàng Kim + 1.000 Linh Khí dư -> 1 Rương Chuyên Cần (max 2/tuần)' }
    ];
    return {
      lv: lv, exp: exp, expCap: cap, expPct: expPct, upgradeDiscPct: upgradeDiscPct,
      baseRate: baseRate, effRate: effRate, comboBonusPct: comboBonusPct, scholarBonusPct: scholarActive ? 25 : 0, highExpBonusPct: highExpBonusPct,
      elapsedHours: Math.round(elapsedH * 10) / 10, maxHours: 24, claimableGold: claimableGold, maxJarGold: maxJarGold,
      sleeping: sleeping, sleepReason: sleepReason, scholarActive: scholarActive, scholarUntil: parseInt(iv._scholarUntil, 10) || 0,
      fcEchoActive: (parseInt(iv._fcEchoUntil, 10) || 0) > t, lv5OverflowReady: lv5OverflowReady, lv5WkUsed: lv5WkUsed, skills: skills
    };
  }

  function claimAfkJar(gSS, stuSh, rowNum, sid, inv, hasPenaltyDebt) {
    var nowMs = Date.now(), st = computeAfkAndExpState(inv, hasPenaltyDebt, nowMs);
    if (st.sleeping) return { status: 'error', message: st.sleepReason, afkState: st };
    if (st.claimableGold < 10) return { status: 'error', message: '🏺 Hũ Tụ Bảo Thần Tài mới tích được ' + st.claimableGold + 'V (cần tối thiểu 10V để thu hoạch)!', afkState: st };
    var rG = Ledger.commitInternal_(gSS, {
      txId: 'AFK_' + sid + '_' + nowMs, studentId: sid, category: 'BONUS',
      description: '🏺 Thu hoạch Hũ Tụ Bảo Thần Tài (' + st.elapsedHours + 'h · ' + st.effRate + 'V/h)', deltaGold: st.claimableGold
    });
    if (!inv._afk) inv._afk = { lastClaimMs: nowMs, lastStudyMs: nowMs };
    inv._afk.lastClaimMs = nowMs;
    CoreHub.safeWriteVault(stuSh, rowNum, COL_MAP.STUDENTS.INV_JSON + 1, JSON.stringify(inv), sid + '_INV');
    return { status: 'ok', balance: rG.balance, goldDelta: rG.delta, inventory: inv, afkState: computeAfkAndExpState(inv, hasPenaltyDebt, nowMs), message: '🏺 Thu hoạch Hũ Tụ Bảo thành công +' + st.claimableGold.toLocaleString('vi-VN') + 'V!' };
  }

  function claimLv5OverflowChest(gSS, stuSh, rowNum, sid, inv) {
    var nowMs = Date.now(), st = computeAfkAndExpState(inv, false, nowMs);
    if (st.lv < 5) return { status: 'error', message: 'Cần Linh Vệ Sĩ đạt Lv.5 Chí Tôn để đổi Rương Linh Khí dư!' };
    if (st.lv5WkUsed >= 2) return { status: 'error', message: 'Tuần này bạn đã đổi tối đa 2/2 Rương Linh Khí dư rồi!' };
    if (st.exp < 1000) return { status: 'error', message: 'Cần đủ 1.000 Linh Khí dư (hiện có ' + st.exp + '/1.000)!' };
    var wkKey = Utilities.formatDate(CoreHub.nowVN(), S16_META.tz, "yyyy'W'ww");
    inv._petExp = Math.max(0, st.exp - 1000);
    inv._lv5OvWk = wkKey; inv._lv5OvCnt = st.lv5WkUsed + 1;
    inv._cDaily = (parseInt(inv._cDaily, 10) || 0) + 1;
    CoreHub.safeWriteVault(stuSh, rowNum, COL_MAP.STUDENTS.INV_JSON + 1, JSON.stringify(inv), sid + '_INV');
    return { status: 'ok', inventory: inv, afkState: computeAfkAndExpState(inv, false, nowMs), message: '🎁 Đã luyện hóa 1.000 Linh Khí dư thành +1 Rương Chuyên Cần (cất trong Balo Ngăn 2)!' };
  }

  function useV4Charm(gSS, stuSh, rowNum, sid, inv, itemId) {
    var id = String(itemId || '').trim().toUpperCase(), nowMs = Date.now();
    if ((parseInt(inv[id], 10) || 0) < 1) return { status: 'error', message: 'Balo không còn vật phẩm [' + id + ']!' };
    var msg = '';
    if (id === 'ITM2') {
      inv.ITM2--; if (inv.ITM2 <= 0) delete inv.ITM2;
      var gained = awardPetExp(inv, 150, nowMs);
      msg = '🍡 Đã cho Linh Vệ Sĩ dùng Linh Đan Vệ Sĩ (+' + gained + ' ✨ Linh Khí Tu Luyện)!';
    } else if (id === 'FC_ECHO') {
      inv.FC_ECHO--; if (inv.FC_ECHO <= 0) delete inv.FC_ECHO;
      inv._fcEchoUntil = nowMs + 30 * 60000;
      msg = '🎧 Đã bật [THỔ] Bùa Âm Vang Phản Xạ (30 phút đọc kép +40% Linh Khí Vệ Sĩ)!';
    } else if (id === 'COMBO_SCHOLAR') {
      inv.COMBO_SCHOLAR--; if (inv.COMBO_SCHOLAR <= 0) delete inv.COMBO_SCHOLAR;
      inv._scholarUntil = Math.max(parseInt(inv._scholarUntil, 10) || 0, nowMs) + 7 * 86400000;
      msg = '🎓 Đã kích hoạt [NGŨ HÀNH] Cẩm Nang Học Bá Toàn Năng (7 ngày: +25% Hũ Tụ Bảo AFK, +35% Linh Khí, mở full Mẹo Bẫy)!';
    } else {
      return { status: 'error', message: 'Bùa [' + id + '] dùng trực tiếp trong phòng Ôn Tập / Test Ngữ Pháp!' };
    }
    CoreHub.safeWriteVault(stuSh, rowNum, COL_MAP.STUDENTS.INV_JSON + 1, JSON.stringify(inv), sid + '_INV');
    return { status: 'ok', inventory: inv, afkState: computeAfkAndExpState(inv, false, nowMs), message: msg };
  }

  function readBoardRaw_() {
    var raw = PropertiesService.getScriptProperties().getProperty(PROP_BOARD);
    var saved = raw ? CoreHub.safeJsonParse(raw, {}) : {};
    var modeKey = String(saved.worldBMode || 'FULL_OPEN').toUpperCase();
    if (!WORLD_B_MODES[modeKey]) modeKey = 'FULL_OPEN';
    var resolved = saved.resolvedMap || {};
    var activePending = DEFAULT_PENDING.filter(function (it) { return !resolved[it.id]; });
    return {
      worldBPolicy: WORLD_B_MODES[modeKey],
      worldBModes: Object.keys(WORLD_B_MODES).map(function (k) { return WORLD_B_MODES[k]; }),
      pendingItems: activePending,
      resolvedCount: Object.keys(resolved).filter(function (k) { return !!resolved[k]; }).length,
      updatedAt: saved.updatedAt || ''
    };
  }

  function setWorldBPolicy(modeRaw) {
    var m = String(modeRaw || 'FULL_OPEN').trim().toUpperCase();
    if (!WORLD_B_MODES[m]) return { status: 'error', message: 'Chế độ Thế Giới B không hợp lệ: ' + m };
    var p = PropertiesService.getScriptProperties(), raw = p.getProperty(PROP_BOARD), cur = raw ? CoreHub.safeJsonParse(raw, {}) : {};
    cur.worldBMode = m; cur.updatedAt = CoreHub.formatDateVN(new Date(), true);
    p.setProperty(PROP_BOARD, JSON.stringify(cur));
    S16Security.allowedGrades().forEach(function (g) { try { CacheService.getScriptCache().remove('S16_INIT_' + g); } catch (e) {} });
    try { CacheService.getScriptCache().remove('S16_COCKPIT_V1'); } catch (e) {}
    return { status: 'ok', v4Board: readBoardRaw_(), message: '🎛️ Đã chuyển Thế Giới B sang chế độ: ' + WORLD_B_MODES[m].label + '!' };
  }

  function resolvePendingItem(itemId, done) {
    var id = String(itemId || '').trim().toUpperCase();
    if (!id) return { status: 'error', message: 'Thiếu mã mục việc cần chốt!' };
    var p = PropertiesService.getScriptProperties(), raw = p.getProperty(PROP_BOARD), cur = raw ? CoreHub.safeJsonParse(raw, {}) : {};
    cur.resolvedMap = cur.resolvedMap || {};
    if (done === false) delete cur.resolvedMap[id];
    else cur.resolvedMap[id] = CoreHub.formatDateVN(new Date(), true);
    cur.updatedAt = CoreHub.formatDateVN(new Date(), true);
    p.setProperty(PROP_BOARD, JSON.stringify(cur));
    try { CacheService.getScriptCache().remove('S16_COCKPIT_V1'); } catch (e) {}
    return { status: 'ok', v4Board: readBoardRaw_(), message: done === false ? 'Đã mở lại mục nhắc!' : '✅ Đã chốt xong & tự ẩn khỏi Bảng Việc Chờ!' };
  }


  var PROP_TEST3P = 'S16_CLASS_TEST3P_V1';
  function getClassTest3pMap(grade) {
    try {
      var raw = PropertiesService.getScriptProperties().getProperty(PROP_TEST3P);
      var db = raw ? CoreHub.safeJsonParse(raw, {}) : {};
      return db[CoreHub.normalizeGrade(grade)] || {};
    } catch (e) { return {}; }
  }
  function saveClassTest3p(grade, rawSid, rawScore, note) {
    var g = CoreHub.normalizeGrade(grade), sid = String(rawSid || '').trim().toUpperCase();
    var sc = Math.max(0, Math.min(10, Math.round((parseFloat(rawScore) || 0) * 10) / 10));
    if (!sid || sid === 'T11') return { status: 'error', message: 'Hãy nhập Mã Học Sinh hợp lệ!' };
    var p = PropertiesService.getScriptProperties(), raw = p.getProperty(PROP_TEST3P), db = raw ? CoreHub.safeJsonParse(raw, {}) : {};
    db[g] = db[g] || {};
    db[g][sid] = { score: sc, note: String(note || '').trim().slice(0, 120), at: CoreHub.formatDateVN(new Date(), true) };
    p.setProperty(PROP_TEST3P, JSON.stringify(db));
    try { CacheService.getScriptCache().remove('S16_COCKPIT_V1'); } catch (e) {}
    return { status: 'ok', grade: g, studentId: sid, entry: db[g][sid], classTest3pMap: db[g], message: '✅ Đã lưu điểm Kiểm tra 3 phút tại lớp của ' + sid + ': ' + sc + '/10đ!' };
  }
  function claimTrapTipReward(gSS, stuSh, rowNum, sid, inv) {
    var nowMs = Date.now(), wk = Utilities.formatDate(CoreHub.nowVN(), S16_META.tz, "yyyy'W'ww");
    if (inv._trapRewWk === wk) return { status: 'ok', alreadyClaimed: true, inventory: inv, message: 'Tuần này bạn đã nhận thưởng 15 Mẹo Bẫy rồi!' };
    inv._trapRewWk = wk;
    inv._fcNoteUntil = Math.max(parseInt(inv._fcNoteUntil, 10) || 0, nowMs) + 86400000;
    var expAdd = awardPetExp(inv, 25, nowMs);
    CoreHub.safeWriteVault(stuSh, rowNum, COL_MAP.STUDENTS.INV_JSON + 1, JSON.stringify(inv), sid + '_INV');
    return { status: 'ok', inventory: inv, expGained: expAdd, message: '🎉 Hoàn thành 15 thẻ Mẹo & Bẫy (5s/thẻ)! Tặng ngay [THỦY] Bùa Mẹo Bẫy (24h) + ' + expAdd + ' ✨ Linh Khí!' };
  }

  return {
    LEGACY_L1_PRICES: LEGACY_L1_PRICES, getClassTest3pMap: getClassTest3pMap, saveClassTest3p: saveClassTest3p, claimTrapTipReward: claimTrapTipReward, getV4NewCharmsCatalog: getV4NewCharmsCatalog, isRetiredL1Item: isRetiredL1Item,
    refundLegacyL1CharmsInLock: refundLegacyL1CharmsInLock, refundLegacyL1ForStudent: refundLegacyL1ForStudent, refundAllLegacyL1InGrade: refundAllLegacyL1InGrade,
    awardPetExp: awardPetExp, computeAfkAndExpState: computeAfkAndExpState, claimAfkJar: claimAfkJar, claimLv5OverflowChest: claimLv5OverflowChest,
    useV4Charm: useV4Charm, getAdminBoardState: readBoardRaw_, getWorldBPolicy: function () { return readBoardRaw_().worldBPolicy; },
    setWorldBPolicy: setWorldBPolicy, resolvePendingItem: resolvePendingItem
  };
})();
