// =========================================================================
// FILE: js_v4_sanctuary_stage.js | S16 v3.65
// MO TA: Thanh Dien Tien Hiep 3D — Nhan vat khong nen dap tu tren troi xuong
//        (Quang tru + Song xung kich), bam linh vat doi ngay giua sanh,
//        bam vao nhan vat hien thanh 5 Lv tien hoa ngay phia tren (0 POPUP!).
// =========================================================================

var V4SancStageState = { selId: 0, previewLv: 0, showEvoBar: false, descentKey: 1, busy: false };

function renderWbHallSanctuaryStage_(p, pv) {
  var inv = (p && p.inventory) || {}, gold = (p && p.gold) || 0;
  var ps = (pv && pv.petState) || (typeof getPetStateFE_ === 'function' ? getPetStateFE_() : { activeId: 1, activeLv: 1, owned: { '1': 1 }, ownedCount: 1, points: 0, gate: { canBuy: true, price: 2000 } });
  var selId = V4SancStageState.selId || parseInt(ps.activeId, 10) || 1;
  V4SancStageState.selId = selId;
  var ownedLv = parseInt((ps.owned || {})[String(selId)], 10) || 0;
  var showLv = V4SancStageState.previewLv || ownedLv || 1;
  if (showLv < 1 || showLv > 5) showLv = 1;
  var isEquipped = ownedLv > 0 && parseInt(ps.activeId, 10) === selId;
  var meta = (typeof PETS_S16 !== 'undefined' && PETS_S16[selId - 1]) || { id: selId, name: 'Tôn Ngộ Không', icon: '🐒' };
  var lvNames = ['', 'Lv1 Sơ Sinh', 'Lv2 Học Việc', 'Lv3 Chiến Tướng', 'Lv4 Đại Tông Sư', 'Lv5 Chí Tôn'];
  var upCosts = (typeof PET_UP_COSTS_FE_ !== 'undefined') ? PET_UP_COSTS_FE_ : { 2: 3000, 3: 9000, 4: 22000, 5: 46000 };
  var afk = ps.afkState || { exp: parseInt(inv._petExp, 10) || 0, expCap: 200, expPct: 0, effRate: 20, upgradeDiscPct: 0 };

  // Full-body RGBA character WITHOUT any circle/box background!
  var charCode = 'v3_pet_' + String(selId).padStart(2, '0') + '_lv' + showLv;
  var charImg = typeof s16ArtImg === 'function'
    ? s16ArtImg(charCode, 'wb-xianxia-char' + (showLv >= 5 ? ' is-lv5' : ''), meta.name + ' Lv' + showLv, meta.icon)
    : ('<span style="font-size:96px;">' + meta.icon + '</span>');

  // Inline 5-Level Evolution Bar floating RIGHT ABOVE character's head (revealed on tap!)
  var evoBarHtml = '';
  if (V4SancStageState.showEvoBar) {
    var lvBtns = [1, 2, 3, 4, 5].map(function (lv) {
      var reached = ownedLv >= lv, act = showLv === lv;
      var avIc = typeof s16ArtImg === 'function' ? s16ArtImg('v3_ava_' + String(selId).padStart(2, '0') + '_lv' + lv, 'wb-evo-ic', 'Lv' + lv, meta.icon) : meta.icon;
      return '<button type="button" class="wb-evo-pill' + (act ? ' active' : '') + (reached ? ' reached' : '') + (lv === 5 ? ' is-max' : '') + '" data-act="wbSancPickLv" data-lv="' + lv + '">' +
        avIc + '<span>Lv' + lv + (reached ? '✓' : '') + '</span></button>';
    }).join('');
    var actionLine = '';
    if (ownedLv === 0) {
      var g = ps.gate || { canBuy: true, price: 2000, reason: '' };
      actionLine = g.canBuy
        ? '<button type="button" class="btn v4-btn-thin ' + (gold < g.price ? 'btn-disabled' : 'btn-green') + '" data-act="wbSancPetAct" data-cmd="buyPet" data-id="' + selId + '">🐉 Rước Về (' + fmtGold(g.price) + 'V)</button>'
        : '<span class="pill" style="background:#7f1d1d;color:#fef08a;">🔒 ' + escapeHtml(g.reason || 'Nuôi hộ vệ cũ lên Lv2 trước!') + '</span>';
    } else {
      var nextLv = ownedLv + 1, rawC = upCosts[nextLv] || 46000;
      var effC = Math.max(0, Math.round(rawC * (100 - (afk.upgradeDiscPct || 0)) / 100));
      actionLine = (ownedLv < 5
          ? '<button type="button" class="btn v4-btn-thin ' + (gold < effC ? 'btn-disabled' : 'btn-red') + '" data-act="wbSancPetAct" data-cmd="upgradePet" data-id="' + selId + '">⚡ Độ Kiếp Lv' + nextLv + ' (' + fmtGold(effC) + 'V)</button>'
          : '<span class="pill" style="background:#16a34a;color:#fff;">👑 CHÍ TÔN LV5 MAX</span>') +
        (isEquipped
          ? ' <span class="pill" style="background:#1e3a8a;color:#fef08a;">⭐ Đang Đại Diện</span>'
          : ' <button type="button" class="btn v4-btn-thin btn-blue" data-act="wbSancPetAct" data-cmd="equipPet" data-id="' + selId + '">⭐ Đặt Đại Diện</button>');
    }
    evoBarHtml = '<div class="wb-evo-float-bar">' +
      '<div class="wb-evo-strip">' + lvBtns + '</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;align-items:center;margin-top:6px;">' + actionLine +
        '<button type="button" class="btn v4-btn-ico" style="background:rgba(255,255,255,0.14);color:#fef08a;" data-act="wbSancToggleEvo">✕ Thu gọn</button></div>' +
    '</div>';
  } else {
    evoBarHtml = '<div class="wb-float-hud" style="padding:6px 12px;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:13px;font-weight:900;">' +
        '<span style="color:#fef08a;">⚡ ' + escapeHtml(meta.name.toUpperCase()) + ' · ' + escapeHtml(lvNames[showLv]) + '</span>' +
        '<span style="color:#fde68a;font-size:11.5px;">✨ Linh Khí: <b>' + fmtGold(afk.exp) + '/' + fmtGold(afk.expCap) + '</b> · 🐉 ' + (ps.ownedCount || 1) + '/24</span></div>' +
      '<div style="font-size:11px;color:#93c5fd;margin-top:2px;">👆 Bấm trực tiếp vào nhân vật giữa Thánh Điện để hiện <b>5 Cấp Tiến Hóa</b> &amp; Độ Kiếp!</div>' +
    '</div>';
  }

  // 24-Guardian horizontal scrollable roster at bottom of Sanctuary (NO POPUP!)
  var rosterHtml = (typeof PETS_S16 !== 'undefined' ? PETS_S16 : []).map(function (pt) {
    var lv = parseInt((ps.owned || {})[String(pt.id)], 10) || 0, isSel = pt.id === selId, isEq = lv > 0 && parseInt(ps.activeId, 10) === pt.id;
    var av = typeof s16ArtImg === 'function' ? s16ArtImg('v3_ava_' + String(pt.id).padStart(2, '0') + '_lv' + (lv || 1), 'wb-ros-img', pt.name, pt.icon) : pt.icon;
    return '<button type="button" class="wb-ros-chip' + (isSel ? ' sel' : '') + (lv > 0 ? ' owned' : ' locked') + '" data-act="wbSancPickPet" data-id="' + pt.id + '">' +
      (isEq ? '<span class="wb-ros-star">⭐</span>' : '') + av +
      '<span class="wb-ros-nm">' + escapeHtml(pt.name) + '</span>' +
      '<span class="wb-ros-lv">' + (lv ? ('Lv' + lv) : '🔒') + '</span></button>';
  }).join('');

  return evoBarHtml +
    '<div class="wb-xianxia-stage" data-act="wbSancToggleEvo" data-key="' + V4SancStageState.descentKey + '" title="Chạm vào nhân vật để mở 5 cấp tiến hóa">' +
      '<div class="wb-heaven-beam"></div>' +
      '<div class="wb-shockwave"></div>' +
      '<div class="wb-xianxia-petals"></div>' +
      '<div class="wb-xianxia-landing"><div class="wb-xianxia-float">' + charImg + '</div></div>' +
      '<div class="wb-char-nameplate">' + escapeHtml(meta.name) + ' · ' + escapeHtml(lvNames[showLv]) + '</div>' +
    '</div>' +
    '<div class="wb-sanc-bottom">' +
      '<div class="wb-sanc-roster v4-hscroll">' + rosterHtml + '</div>' +
      '<div class="wb-pop-row" style="margin-top:7px;">' +
        '<button type="button" class="btn wb-pop-btn" data-act="v4ClaimAfkJar">🏺 THU HŨ AFK (' + fmtGold(afk.effRate || 20) + 'V/h)</button>' +
        '<button type="button" class="btn wb-pop-btn" data-act="wbSancToggleEvo">⚡ 5 LV TIẾN HÓA</button>' +
        '<button type="button" class="btn wb-pop-btn" data-act="wbOpenPetCombosPop">🏆 7 BỘ COMBO</button>' +
        ((parseInt(inv.ITM2, 10) || 0) > 0 ? '<button type="button" class="btn wb-pop-btn" data-act="useBaloAnyItem" data-id="ITM2">🍡 ĂN LINH ĐAN (x' + inv.ITM2 + ')</button>' : '<button type="button" class="btn wb-pop-btn" data-act="wbSwitchHall" data-hall="market">🍡 MUA LINH ĐAN</button>') +
      '</div></div>';
}

async function handleV4SanctuaryStageClick(act, el) {
  if (act === 'wbSancPickPet') {
    var pid = parseInt(el.getAttribute('data-id'), 10) || 1;
    var ps = (AppState.pvpState && AppState.pvpState.petState) || (typeof getPetStateFE_ === 'function' ? getPetStateFE_() : { owned: {} });
    V4SancStageState.selId = pid;
    V4SancStageState.previewLv = parseInt((ps.owned || {})[String(pid)], 10) || 1;
    V4SancStageState.descentKey++;
    if (typeof wbPatchHallInPlace_ === 'function') wbPatchHallInPlace_();
    return true;
  }
  if (act === 'wbSancToggleEvo') {
    V4SancStageState.showEvoBar = !V4SancStageState.showEvoBar;
    if (typeof wbPatchHallInPlace_ === 'function') wbPatchHallInPlace_();
    return true;
  }
  if (act === 'wbSancPickLv') {
    V4SancStageState.previewLv = Math.max(1, Math.min(5, parseInt(el.getAttribute('data-lv'), 10) || 1));
    V4SancStageState.showEvoBar = true;
    V4SancStageState.descentKey++;
    if (typeof wbPatchHallInPlace_ === 'function') wbPatchHallInPlace_();
    return true;
  }
  if (act === 'wbSancPetAct') {
    if (AppState.impersonating && AppState.impReadOnly) { AppUI.toast('Đang khóa CHỈ ĐỌC!'); return true; }
    if (V4SancStageState.busy) return true;
    var cmd = el.getAttribute('data-cmd') || '', pidA = parseInt(el.getAttribute('data-id'), 10) || 1;
    V4SancStageState.busy = true;
    try {
      var res = await ApiClient.post({ mode: 'petAction', action: cmd, studentId: AppState.studentId, petId: pidA }, 25000);
      if (res && res.status === 'ok') {
        syncGoldAndInvFromRes(res);
        AppState.pvpState = AppState.pvpState || {};
        if (res.petState) {
          AppState.pvpState.petState = res.petState;
          V4SancStageState.previewLv = parseInt((res.petState.owned || {})[String(pidA)], 10) || V4SancStageState.previewLv;
        }
        V4SancStageState.descentKey++;
        if (cmd === 'upgradePet' && typeof spawnGoldCoinRain === 'function') spawnGoldCoinRain(14);
        AppUI.toast(res.message || 'Thành công!');
        if (typeof wbPatchHallInPlace_ === 'function') wbPatchHallInPlace_();
      } else AppUI.toast((res && res.message) || 'Chưa thực hiện được!');
    } finally { V4SancStageState.busy = false; }
    return true;
  }
  return false;
}
