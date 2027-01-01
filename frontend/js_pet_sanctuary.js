// =========================================================================
// FILE: js_pet_sanctuary.js | S16 v3.00 (BIG UPDATE: THANH DIEN 24 LINH VE SI 3D)
// MO TA: Giao dien Thanh Dien 2 Tab (24 Linh Thu 3D Lv1->Lv5 + 7 Bo Combo & 4 Moc),
//        Preview Tien Hoa 5 Cap, Khoa Cong 4 Bac & Tu Kinh Vinh Quang tren BXH.
// =========================================================================

var PetSanctuaryState = { tab: 'roster', selId: 1, previewLv: 1, busy: false };

var PET_COMBOS_FE_ = [
  { id: 'C1', name: 'Tây Du Thỉnh Kinh',    members: [1, 2, 3, 4],         m1: '1 Rương NV',                m2: '1 Rương Phú Hào + 1 Chìa', m3: '3 Siêu Rương + 2 Chìa + Khung Đấu Chiến' },
  { id: 'C2', name: 'Hào Khí Việt Nam',     members: [5, 6, 7, 8],         m1: '1 Rương NV',                m2: '1 Rương Phú Hào',          m3: '2 Siêu Rương + 1 Đại Gia + Danh hiệu' },
  { id: 'C3', name: 'Thần Tiên Phong Thần', members: [9, 10, 11, 12],      m1: '1 Rương NV',                m2: '1 Rương Phú Hào',          m3: '2 Siêu Rương + 1 Đại Gia + Danh hiệu' },
  { id: 'C4', name: 'Vũ Trụ Siêu Anh Hùng', members: [13, 14, 15, 16, 17], m1: '1 Rương NV + 1 Chuyên Cần', m2: '1 Rương Phú Hào + 1 Chìa', m3: '3 Siêu Rương + 1 Đại Gia + Khung Đa Vũ Trụ' },
  { id: 'C5', name: 'Biệt Đội Phép Màu',    members: [18, 19, 20],         m1: '1 Rương NV',                m2: '1 Rương Phú Hào',          m3: '2 Siêu Rương + Khung Ánh Sao' },
  { id: 'C6', name: 'Âm Dương Nhị Sứ',      members: [21, 22],             m1: '1 Rương Chuyên Cần',        m2: '1 Rương NV + 1 Chìa',      m3: '1 Siêu Rương + 1 Phú Hào + Danh hiệu' },
  { id: 'C7', name: 'Nhị Đại Chiến Thần',   members: [23, 24],             m1: '1 Rương Chuyên Cần',        m2: '1 Rương NV + 1 Chìa',      m3: '1 Siêu Rương + 1 Phú Hào + Danh hiệu' }
];
var PET_UP_COSTS_FE_ = { 2: 3000, 3: 9000, 4: 22000, 5: 46000 };
var PET_LV_NAMES_FE_ = ['', 'Lv1 Sơ Sinh', 'Lv2 Học Việc', 'Lv3 Chiến Tướng', 'Lv4 Đại Tông Sư', 'Lv5 Chí Tôn MAX'];

function petImgCode_(pid, lv) {
  return 'v3_pet_' + String(Math.max(1, Math.min(24, parseInt(pid, 10) || 1))).padStart(2, '0') + '_lv' + Math.max(1, Math.min(5, parseInt(lv, 10) || 1));
}
function petAvaCode_(pid, lv) {
  return 'v3_ava_' + String(Math.max(1, Math.min(24, parseInt(pid, 10) || 1))).padStart(2, '0') + '_lv' + Math.max(1, Math.min(5, parseInt(lv, 10) || 1));
}

function getPetStateFE_() {
  var pv = AppState.pvpState || {}, st = pv.petState;
  if (st && st.owned) return st;
  var inv = (AppState.profile && AppState.profile.inventory) || {}, ps = (inv && inv._pets) || null;
  var owned = (ps && ps.o && Object.keys(ps.o).length) ? ps.o : { '1': 1 };
  var actId = (ps && ps.m && owned[String(ps.m)]) ? parseInt(ps.m, 10) : parseInt(Object.keys(owned)[0], 10) || 1;
  var pts = 0; Object.keys(owned).forEach(function (k) { pts += Math.max(0, (parseInt(owned[k], 10) || 1) - 1); });
  return {
    activeId: actId, activeLv: parseInt(owned[String(actId)], 10) || 1,
    owned: owned, ownedCount: Object.keys(owned).length, points: pts, maxPoints: 96,
    wkBuy: (ps && ps.wb) || 0, badges: (ps && ps.b) || [], claimedCombos: (ps && ps.cb) ? Object.keys(ps.cb).length : 0,
    gate: { canBuy: false, price: 2000, maxSlots: 4, reason: 'Đang đồng bộ điều kiện Khóa Cổng Tiến Hóa...' },
    combos: [], milestones: []
  };
}

function buildPetInspectorHtml_(st, gold) {
  var pid = PetSanctuaryState.selId || st.activeId || 1;
  var meta = (typeof PETS_S16 !== 'undefined' && PETS_S16[pid - 1]) || { id: pid, name: 'Hộ Vệ #' + pid, icon: '🐉' };
  var curLv = parseInt((st.owned || {})[String(pid)], 10) || 0;
  var pLv = Math.max(1, Math.min(5, PetSanctuaryState.previewLv || curLv || 1));
  var cmb = PET_COMBOS_FE_.find(function (c) { return c.members.indexOf(pid) > -1; });
  var isEquipped = curLv > 0 && st.activeId === pid;

  var stagesHtml = [1, 2, 3, 4, 5].map(function (lv) {
    var reached = curLv >= lv, sel = pLv === lv;
    return '<button type="button" class="pet-stg-btn pet-stg-lv' + lv + (reached ? ' owned' : '') + (sel ? ' sel' : '') + '" data-act="petPrevLv" data-lv="' + lv + '">' +
      '<div class="pet-stg-orb' + (lv === 5 ? ' is-max' : '') + '">' + s16ArtImg(petAvaCode_(pid, lv), 'pet-stg-thumb', meta.name + ' Lv' + lv, meta.icon) + '</div>' +
      '<span class="pet-stg-lbl">Lv' + lv + (reached ? ' ✓' : '') + '</span></button>';
  }).join('');

  var actBtns = '';
  if (curLv === 0) {
    var g = st.gate || { canBuy: false, price: 2000, reason: '' };
    actBtns = g.canBuy
      ? ('<button type="button" class="btn ' + (gold < g.price ? 'btn-disabled' : 'btn-green') + '" style="width:100%;" data-act="petBuy" data-id="' + pid + '">🐉 RƯỚC VỀ THÁNH ĐIỆN (' + fmtGold(g.price) + 'V · LV1)</button>')
      : ('<div class="pet-lock-note">🔒 ' + escapeHtml(g.reason || 'Hãy nuôi Hộ Vệ Lv1 lên Lv2 trước!') + '</div>' +
        (g.blockPetId ? ('<button type="button" class="btn btn-sm btn-yellow" style="width:100%;margin-top:6px;" data-act="petSelect" data-id="' + g.blockPetId + '">👉 ĐI TỚI HỘ VỆ CẦN NUÔI</button>') : ''));
  } else {
    var upBtn = curLv < 5
      ? ('<button type="button" class="btn ' + (gold < PET_UP_COSTS_FE_[curLv + 1] ? 'btn-disabled' : 'btn-red') + '" style="flex:1;" data-act="petUpgrade" data-id="' + pid + '">⚡ TIẾN HÓA LV' + (curLv + 1) + ' (' + fmtGold(PET_UP_COSTS_FE_[curLv + 1]) + 'V)</button>')
      : '<span class="pill" style="background:#16a34a;color:#fff;padding:7px 12px;">👑 ĐÃ ĐẠT CHÍ TÔN LV5 MAX!</span>';
    var eqBtn = isEquipped
      ? '<span class="pill" style="background:#1e3a8a;color:#fef08a;padding:7px 10px;">⭐ ĐANG ĐẠI DIỆN</span>'
      : ('<button type="button" class="btn btn-sm btn-blue" data-act="petEquip" data-id="' + pid + '">⭐ ĐẶT ĐẠI DIỆN</button>');
    actBtns = '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' + upBtn + eqBtn + '</div>';
  }

  return '<div class="pet-insp-card">' +
    '<div class="pet-insp-hero">' +
      '<div class="pet-hero-col"><button type="button" class="pet-hero-stage' + (pLv >= 5 ? ' lv5-aura' : '') + '" data-act="openPetZoom" data-id="' + pid + '" data-lv="' + pLv + '" title="Bấm phóng to toàn thân 3D">' + s16ArtImg(petImgCode_(pid, pLv), 'pet-hero-img', meta.name, meta.icon) + '<span class="pet-zoom-hint">🔍 Phóng to</span></button><div class="pet-hero-lv-pill' + (pLv >= 5 ? ' is-max' : '') + '">' + PET_LV_NAMES_FE_[pLv] + '</div></div>' +
      '<div style="flex:1;min-width:170px;">' +
        '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;"><b style="font-family:var(--font-cond);font-size:23px;color:var(--ds-ink);">' + escapeHtml(meta.name) + '</b>' +
        (curLv > 0 ? ('<span class="pill" style="background:#dc2626;color:#fef08a;">Đang có: Lv' + curLv + '/5</span>') : '<span class="pill" style="background:#e2e8f0;color:#475569;">Chưa sở hữu</span>') + '</div>' +
        (cmb ? ('<div style="font-size:12.5px;font-weight:800;color:#1e40af;margin:3px 0 6px 0;">✨ Bộ Duyên Phận: <b>' + escapeHtml(cmb.name) + '</b> (' + cmb.members.length + ' Hộ Vệ)</div>') : '') +
        '<div class="pet-stg-strip">' + stagesHtml + '</div>' +
      '</div></div>' +
    '<div style="margin-top:8px;">' + actBtns + '</div></div>';
}

function buildPetCombosTabHtml_(st) {
  var cMap = {}; (st.combos || []).forEach(function (c) { cMap[c.id] = c; });
  var mList = (st.milestones && st.milestones.length) ? st.milestones : [
    { id: 'M10', pts: 10, label: '1 Rương Nhiệm Vụ', done: false, ready: st.points >= 10 },
    { id: 'M25', pts: 25, label: '1 Rương Phú Hào', done: false, ready: st.points >= 25 },
    { id: 'M50', pts: 50, label: '1 Siêu Rương + Danh hiệu Đại Sư', done: false, ready: st.points >= 50 },
    { id: 'M80', pts: 80, label: '2 Siêu Rương + 1 Đại Gia + Khung Hoàng Kim', done: false, ready: st.points >= 80 }
  ];
  var msBar = '<div class="neo-card" style="background:#FFFBEB;border-color:#D97706;padding:10px;margin-bottom:10px;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:7px;"><b style="font-size:14px;color:#9A3412;">👑 4 MỐC TỔNG ĐIỂM TIẾN HÓA (' + st.points + '/96 ĐIỂM)</b><span style="font-size:12px;font-weight:700;color:#78350F;">Lv1=0đ · Lv2=1đ · Lv3=2đ · Lv4=3đ · Lv5=4đ</span></div>' +
    '<div class="pet-ms-grid">' + mList.map(function (m) {
      var btn = m.done ? '<span class="pill" style="background:#16a34a;color:#fff;">✓ ĐÃ NHẬN</span>'
        : (m.ready ? ('<button type="button" class="btn btn-sm btn-red" data-act="petClaimMs" data-id="' + m.id + '">🎁 NHẬN NGAY</button>') : '<span class="pill" style="background:#e2e8f0;color:#475569;">Chưa đạt</span>');
      return '<div class="pet-ms-box' + (m.done ? ' done' : (m.ready ? ' ready' : '')) + '"><b>Mốc ' + m.pts + ' điểm</b><div style="font-size:11.5px;color:#334155;font-weight:700;margin:3px 0 5px 0;">' + escapeHtml(m.label) + '</div>' + btn + '</div>';
    }).join('') + '</div></div>';

  var combosHtml = PET_COMBOS_FE_.map(function (c) {
    var cs = cMap[c.id] || { c2: 0, c3: 0, c5: 0, t1Done: false, t2Done: false, t3Done: false, t1Ready: false, t2Ready: false, t3Ready: false };
    var mems = c.members.map(function (mid) {
      var lv = parseInt((st.owned || {})[String(mid)], 10) || 0;
      var mt = (typeof PETS_S16 !== 'undefined' && PETS_S16[mid - 1]) || { name: '#' + mid, icon: '🐉' };
      return '<button type="button" class="pet-cm-chip' + (lv > 0 ? ' has' : '') + '" data-act="petSelect" data-id="' + mid + '" title="' + escapeHtml(mt.name) + '">' +
        s16ArtImg(petAvaCode_(mid, lv || 1), 'pet-cm-ic', mt.name, mt.icon) +
        '<span>' + escapeHtml(mt.name.split(' ').slice(-2).join(' ')) + '</span><b>' + (lv ? ('Lv' + lv) : '🔒') + '</b></button>';
    }).join('');
    var tierBtn = function (tNum, lbl, cnt, done, ready) {
      if (done) return '<span class="pill" style="background:#dcfce7;color:#166534;">✓ Mốc ' + tNum + ': Đã nhận</span>';
      if (ready) return '<button type="button" class="btn btn-sm btn-red" data-act="petClaimCombo" data-cid="' + c.id + '" data-tier="' + tNum + '">🎁 NHẬN MỐC ' + tNum + ' (' + lbl + ')</button>';
      return '<span class="pet-cm-prog">Mốc ' + tNum + ' (Lv' + (tNum === 1 ? 2 : (tNum === 2 ? 3 : 5)) + ' · ' + cnt + '/' + c.members.length + '): ' + lbl + '</span>';
    };
    return '<div class="neo-card pet-cm-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;"><b style="font-size:15px;color:#1e3a8a;">✦ ' + escapeHtml(c.name) + ' (' + c.members.length + ' Hộ Vệ)</b></div>' +
      '<div class="pet-cm-mems">' + mems + '</div>' +
      '<div class="pet-cm-tiers">' +
        tierBtn(1, c.m1, cs.c2, cs.t1Done, cs.t1Ready) +
        tierBtn(2, c.m2, cs.c3, cs.t2Done, cs.t2Ready) +
        tierBtn(3, c.m3, cs.c5, cs.t3Done, cs.t3Ready) +
      '</div></div>';
  }).join('');
  return msBar + combosHtml;
}

function renderPetSanctuaryModal_() {
  var st = getPetStateFE_(), gold = (AppState.profile && AppState.profile.gold) || 0;
  var readyCnt = (st.combos || []).reduce(function (a, c) { return a + (c.t1Ready ? 1 : 0) + (c.t2Ready ? 1 : 0) + (c.t3Ready ? 1 : 0); }, 0) +
    (st.milestones || []).filter(function (m) { return m.ready; }).length;
  var topBar = '<div class="pet-top-bar">' +
    '<span>🐉 Đã sở hữu: <b style="color:#b91c1c;">' + st.ownedCount + '/24</b></span>' +
    '<span>✨ Điểm Tiến Hóa: <b style="color:#1e40af;">' + st.points + '/96</b></span>' +
    '<span>💰 Ví: <b style="color:#15803d;">' + fmtGold(gold) + 'V</b></span>' +
    '<span class="pill" style="background:#fef9c3;color:#92400e;">Rước tuần này: ' + st.wkBuy + '/3</span></div>';
  var tabs = '<div class="grid-2" style="margin-bottom:10px;">' +
    '<button type="button" class="btn btn-sm ' + (PetSanctuaryState.tab === 'roster' ? 'btn-red' : '') + '" style="' + (PetSanctuaryState.tab === 'roster' ? '' : 'background:#fff;') + '" data-act="petTab" data-tab="roster">🐉 KHO 24 LINH VỆ SĨ (LV1→LV5)</button>' +
    '<button type="button" class="btn btn-sm ' + (PetSanctuaryState.tab === 'combos' ? 'btn-purple' : '') + '" style="' + (PetSanctuaryState.tab === 'combos' ? '' : 'background:#fff;') + '" data-act="petTab" data-tab="combos">👑 7 BỘ COMBO &amp; 4 MỐC' + (readyCnt ? (' (' + readyCnt + '🎁)') : '') + '</button></div>';

  var content = '';
  if (PetSanctuaryState.tab === 'combos') {
    content = buildPetCombosTabHtml_(st);
  } else {
    var insp = buildPetInspectorHtml_(st, gold);
    var grid = '<div class="pet-sanc-grid">' + (typeof PETS_S16 !== 'undefined' ? PETS_S16 : []).map(function (p) {
      var lv = parseInt((st.owned || {})[String(p.id)], 10) || 0, sel = PetSanctuaryState.selId === p.id, eq = st.activeId === p.id;
      return '<button type="button" class="pet-sanc-cell' + (lv > 0 ? ' owned' : ' locked') + (sel ? ' sel' : '') + (lv >= 5 ? ' maxlv' : '') + '" data-act="petSelect" data-id="' + p.id + '">' +
        (eq ? '<span class="pet-eq-star">⭐</span>' : '') +
        '<span class="pet-sanc-lv">' + (lv ? ('Lv' + lv) : '🔒') + '</span>' +
        '<div class="pet-orb-frame' + (lv >= 5 ? ' is-max' : '') + '">' + s16ArtImg(petAvaCode_(p.id, lv || 1), 'pet-sanc-ic', p.name, p.icon) + '</div>' +
        '<span class="pet-sanc-nm">' + escapeHtml(p.name) + '</span></button>';
    }).join('') + '</div>';
    content = '<div id="s16PetInspWrap" class="pet-insp-sticky">' + insp + '</div>' + grid;
  }
  AppUI.openModal('🏛️ THÁNH ĐIỆN 24 LINH VỆ SĨ 3D', topBar + (typeof renderV4PetAfkBarHtml_ === 'function' ? renderV4PetAfkBarHtml_(st) : '') + tabs + content, '#7F1D1D', '#FEF08A', '<button class="btn btn-sm btn-yellow" data-act="closeModal">ĐÓNG THÁNH ĐIỆN</button>');
}

async function openPetSanctuaryModal() {
  if (typeof isStudentPreviewMode === 'function' && isStudentPreviewMode()) { showPreviewLockedNotice('Thánh Điện Linh Vệ Sĩ 3D'); return; }
  var st = getPetStateFE_();
  PetSanctuaryState.selId = st.activeId || 1;
  PetSanctuaryState.previewLv = st.activeLv || 1;
  renderPetSanctuaryModal_();
  try {
    var r = await ApiClient.get('petAction', { action: 'getState', studentId: AppState.studentId, petId: st.activeId || 1 }, 18000);
    if (r && r.status === 'ok') {
      syncGoldAndInvFromRes(r);
      AppState.pvpState = AppState.pvpState || {};
      if (r.petState) AppState.pvpState.petState = r.petState;
      renderPetSanctuaryModal_();
    }
  } catch (e) {}
}

async function openPetShowcaseModal_(targetSid) {
  if (!targetSid) return;
  AppUI.openModal('🏆 TỦ KÍNH VINH QUANG', '<div style="text-align:center;padding:24px;font-weight:800;">⏳ Đang mở Tủ Kính Linh Vệ Sĩ...</div>', '#1e3a8a', '#fef08a', '');
  try {
    var r = await ApiClient.get('petAction', { action: 'getShowcase', studentId: AppState.studentId, targetId: targetSid }, 15000);
    if (!r || r.status !== 'ok') { AppUI.toast((r && r.message) || 'Không tải được Tủ Kính!'); AppUI.closeModal(); return; }
    var cards = (r.topPets || []).map(function (tp) {
      return '<div class="pet-sc-item' + (tp.lv >= 5 ? ' lv5-aura' : '') + '">' + s16ArtImg(petImgCode_(tp.id, tp.lv), 'pet-sc-big', tp.name, '🐉') +
        '<b style="font-size:14px;">' + escapeHtml(tp.name) + '</b><span class="pill" style="background:#dc2626;color:#fef08a;">Lv' + tp.lv + '/5</span></div>';
    }).join('');
    var badges = (r.badges || []).length ? ('<div style="margin-top:8px;display:flex;gap:5px;flex-wrap:wrap;justify-content:center;">' + r.badges.map(function (b) { return '<span class="pill" style="background:#fef08a;color:#9a3412;">✨ ' + escapeHtml(b) + '</span>'; }).join('') + '</div>') : '';
    var body = '<div style="text-align:center;margin-bottom:10px;"><b style="font-size:17px;color:var(--ds-ink);">' + escapeHtml(r.studentName) + '</b>' +
      '<div style="font-size:13px;font-weight:800;color:#475569;margin-top:3px;">🐉 Sưu tầm: <b>' + r.ownedCount + '/24</b> · ✨ Điểm Tiến Hóa: <b>' + r.points + '/96</b> · 🏆 Mốc Combo: <b>' + r.claimedCombos + '</b></div></div>' +
      '<div class="pet-sc-grid3">' + cards + '</div>' + badges;
    AppUI.openModal('🏆 TỦ KÍNH VINH QUANG — ' + r.studentName, body, '#1e3a8a', '#fef08a', '<button class="btn btn-sm btn-yellow" data-act="openPetSanctuary">🏛️ VÀO THÁNH ĐIỆN CỦA BẠN</button>');
  } catch (e) { AppUI.toast('Mạng chậm, thử lại sau nhé!'); AppUI.closeModal(); }
}

async function handlePetSanctuaryClick(act, el) {
  if (act === 'openPetZoom') { openPetZoomModal_(el.getAttribute('data-id'), el.getAttribute('data-lv')); return true; }
  if (act === 'openPetSanctuary') { await openPetSanctuaryModal(); return true; }
  if (act === 'openPetShowcase') { await openPetShowcaseModal_(el.getAttribute('data-sid')); return true; }
  if (act === 'petTab') { PetSanctuaryState.tab = el.getAttribute('data-tab') || 'roster'; renderPetSanctuaryModal_(); return true; }
  if (act === 'petSelect') {
    var id = parseInt(el.getAttribute('data-id'), 10) || 1, st = getPetStateFE_(), gNow = (AppState.profile && AppState.profile.gold) || 0;
    PetSanctuaryState.tab = 'roster'; PetSanctuaryState.selId = id;
    PetSanctuaryState.previewLv = parseInt((st.owned || {})[String(id)], 10) || 1;
    var wrap = document.getElementById('s16PetInspWrap');
    if (wrap) { wrap.innerHTML = buildPetInspectorHtml_(st, gNow); document.querySelectorAll('.pet-sanc-cell').forEach(function (c) { c.classList.toggle('sel', parseInt(c.getAttribute('data-id'), 10) === id); }); return true; }
    renderPetSanctuaryModal_(); return true;
  }
  if (act === 'petPrevLv') {
    PetSanctuaryState.previewLv = parseInt(el.getAttribute('data-lv'), 10) || 1;
    var wrap2 = document.getElementById('s16PetInspWrap');
    if (wrap2) { wrap2.innerHTML = buildPetInspectorHtml_(getPetStateFE_(), (AppState.profile && AppState.profile.gold) || 0); return true; }
    renderPetSanctuaryModal_(); return true;
  }
  if (act === 'petEquip' || act === 'petBuy' || act === 'petUpgrade' || act === 'petClaimCombo' || act === 'petClaimMs') {
    if (AppState.impersonating && AppState.impReadOnly) { AppUI.toast('Đang khóa CHỈ ĐỌC!'); return true; }
    if (PetSanctuaryState.busy) return true;
    var pay = { mode: 'petAction', studentId: AppState.studentId };
    if (act === 'petEquip') { pay.action = 'equipPet'; pay.petId = parseInt(el.getAttribute('data-id'), 10); }
    else if (act === 'petBuy') { pay.action = 'buyPet'; pay.petId = parseInt(el.getAttribute('data-id'), 10); }
    else if (act === 'petUpgrade') { pay.action = 'upgradePet'; pay.petId = parseInt(el.getAttribute('data-id'), 10); }
    else if (act === 'petClaimCombo') { pay.action = 'claimCombo'; pay.comboId = el.getAttribute('data-cid'); pay.tier = parseInt(el.getAttribute('data-tier'), 10); }
    else if (act === 'petClaimMs') { pay.action = 'claimMilestone'; pay.milestoneId = el.getAttribute('data-id'); }
    PetSanctuaryState.busy = true; el.disabled = true;
    try {
      var res = await ApiClient.post(pay, 25000);
      if (res && res.status === 'ok') {
        syncGoldAndInvFromRes(res);
        AppState.pvpState = AppState.pvpState || {};
        if (res.petState) {
          AppState.pvpState.petState = res.petState;
          PetSanctuaryState.previewLv = parseInt((res.petState.owned || {})[String(PetSanctuaryState.selId)], 10) || PetSanctuaryState.previewLv;
        }
        if (res.chestState) AppState.pvpState.chestState = res.chestState;
        if (typeof pushLocalPersonalLog_ === 'function') pushLocalPersonalLog_('🐉 THÁNH ĐIỆN', res.message || 'Cập nhật Linh Vệ Sĩ!', 'WIN');
        if ((act === 'petUpgrade' || act === 'petClaimCombo' || act === 'petClaimMs') && typeof spawnGoldCoinRain === 'function') spawnGoldCoinRain(12);
        AppUI.toast(res.message || 'Thành công!');
        renderCurrentScreen(); renderPetSanctuaryModal_();
      } else AppUI.toast((res && res.message) || 'Chưa thực hiện được!');
    } finally { PetSanctuaryState.busy = false; if (el) el.disabled = false; }
    return true;
  }
  return false;
}

function openPetZoomModal_(pidIn, lvIn) {
  var pid = Math.max(1, Math.min(24, parseInt(pidIn, 10) || 1));
  var lv = Math.max(1, Math.min(5, parseInt(lvIn, 10) || 1));
  var meta = (typeof PETS_S16 !== 'undefined' && PETS_S16[pid - 1]) || { id: pid, name: 'Hộ Vệ #' + pid, icon: '🐉' };
  var cmb = PET_COMBOS_FE_.find(function (c) { return c.members.indexOf(pid) > -1; });
  var lvTabs = [1, 2, 3, 4, 5].map(function (k) {
    return '<button type="button" class="pet-zoom-tab' + (k === lv ? ' active' : '') + (k === 5 ? ' is-max' : '') + '" data-act="openPetZoom" data-id="' + pid + '" data-lv="' + k + '">Lv' + k + '</button>';
  }).join('');
  var body = '<div class="pet-zoom-wrap">' +
    '<div class="pet-zoom-stage' + (lv === 5 ? ' is-max' : '') + '">' +
      s16ArtImg(petImgCode_(pid, lv), 'pet-zoom-full-img', meta.name + ' Lv' + lv, meta.icon) +
      '<span class="pet-zoom-badge' + (lv === 5 ? ' is-max' : '') + '">' + PET_LV_NAMES_FE_[lv] + '</span>' +
    '</div>' +
    '<div class="pet-zoom-tabs">' + lvTabs + '</div>' +
    (cmb ? ('<div style="text-align:center;font-size:12.5px;font-weight:800;color:#1e40af;margin-top:4px;">✨ Bộ Duyên Phận: <b>' + escapeHtml(cmb.name) + '</b> (' + cmb.members.length + ' Hộ Vệ)</div>') : '') +
  '</div>';
  var foot = (AppState.screen === 'dashboard')
    ? '<button class="btn btn-sm btn-yellow" data-act="openPetSanctuary">🏛️ VỀ THÁNH ĐIỆN</button><button class="btn btn-sm btn-dark" data-act="closeModal">ĐÓNG</button>'
    : '<button class="btn btn-sm btn-red" style="width:100%;" data-act="closeModal">ĐÓNG XEM TOÀN THÂN</button>';
  AppUI.openModal('✨ ' + meta.name.toUpperCase() + ' — TOÀN THÂN 3D', body, lv === 5 ? '#991B1B' : '#1E3A8A', '#FEF08A', foot);
}

function renderLoginPetShowcaseAndGridHtml_() {
  var list = (typeof PETS_S16 !== 'undefined' && Array.isArray(PETS_S16)) ? PETS_S16 : [];
  if (!list.length) return '';
  var selIdx = list.findIndex(function (x) { return x.name === AppState.petName; });
  var showPet = list[selIdx >= 0 ? selIdx : 0], showPid = (showPet && showPet.id) || 1;
  var lvLong = ['', 'Lv1 · Sơ Sinh', 'Lv2 · Học Việc', 'Lv3 · Chiến Tướng', 'Lv4 · Tông Sư', 'Lv5 · Chí Tôn'];
  var evoHtml = '<div class="login-evo-showcase">' +
    '<div class="login-evo-head"><div><span class="login-evo-kicker">✨ BẤM HỘ VỆ ĐỂ CHỌN · BẤM CẤP ĐỘ PHÓNG TO TOÀN THÂN</span><b class="login-evo-name">' + escapeHtml(showPet.name) + '</b></div>' +
      '<button type="button" class="btn btn-sm btn-red" style="padding:4px 9px !important;font-size:11.5px !important;" data-act="openPetZoom" data-id="' + showPid + '" data-lv="5">🔍 XEM TOÀN THÂN LV5</button></div>' +
    '<div class="login-evo-5">' + [1, 2, 3, 4, 5].map(function (lv) {
      return '<button type="button" class="login-evo-card lv-slot-' + lv + (lv === 5 ? ' is-max' : '') + '" data-act="openPetZoom" data-id="' + showPid + '" data-lv="' + lv + '" title="Bấm xem toàn thân ' + escapeHtml(showPet.name) + ' Lv' + lv + '">' +
        '<div class="login-evo-orb' + (lv === 5 ? ' is-max' : '') + '">' + s16ArtImg(petAvaCode_(showPid, lv), 'login-evo-img', showPet.name + ' Lv' + lv, showPet.icon) + '</div>' +
        '<div class="login-evo-lv"><span class="lv-pc">' + lvLong[lv] + '</span><span class="lv-mob">Lv' + lv + '</span></div></button>';
    }).join('') + '</div></div>';
  var gridHtml = '<div class="pet-grid">' + list.map(function (p, idx) {
    var isSel = (selIdx >= 0 ? idx === selIdx : idx === 0);
    var pid = p.id || (idx + 1);
    return '<button type="button" class="pet-btn pet-card-full' + (isSel ? ' selected' : '') + '" data-act="pickPet" data-idx="' + idx + '" title="' + escapeHtml(p.name) + '">' +
      '<div class="pet-orb-frame">' + s16ArtImg(petAvaCode_(pid, 1), 'pet-art-img', p.name, p.icon) + '</div>' +
      '<span class="pet-card-nm">' + escapeHtml(p.name) + '</span></button>';
  }).join('') + '</div>';
  return evoHtml + gridHtml;
}
