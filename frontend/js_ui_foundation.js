// =========================================================================
// FILE: js_ui_foundation.js | S16 v1.01 (DOT 1: RARITY REGISTRY + MODAL STACK + POPSTATE BACK + SCROLL LOCK)
// =========================================================================

var S16_RARITY_META = {
  common: { tier: 'common', rank: 1, label: 'Thường', cls: 'rar-common', badgeCls: 'rar-badge common' },
  rare: { tier: 'rare', rank: 2, label: 'Hiếm', cls: 'rar-rare', badgeCls: 'rar-badge rare' },
  epic: { tier: 'epic', rank: 3, label: 'Sử Thi', cls: 'rar-epic', badgeCls: 'rar-badge epic' },
  legend: { tier: 'legend', rank: 4, label: 'Huyền Thoại', cls: 'rar-legend', badgeCls: 'rar-badge legend' }
};

var S16_RARITY_MAP = {
  // Common (1)
  LOUPE: 'common', STREAK: 'common', SP_THO3: 'common', ITM4: 'common', KEY_ROYAL: 'common',
  CHEST_DAILY: 'common', TET_FW: 'common',
  // Rare (2)
  ITM1: 'rare', ITM3: 'rare', ITM5: 'rare', SP_KIM1: 'rare', SP_KIM2: 'rare', SP_KIM3: 'rare',
  SP_HOA1: 'rare', SP_HOA2: 'rare', SP_THUY1: 'rare', SP_THUY3: 'rare', SP_MOC1: 'rare',
  SP_MOC2: 'rare', SP_MOC3: 'rare', SP_THO2: 'rare', SP_SPY_CHECK: 'rare',
  PEACE_1D: 'rare', PEACE_3D: 'rare', CHEST_QUEST: 'rare', TET_LX: 'rare', TET_PA: 'rare',
  PERK_NICK: 'rare',
  // Epic (3)
  ITM2: 'epic', PEACE_7D: 'epic', SP_REFLECT7D: 'epic', SP_THO1: 'epic', SP_HOA3: 'epic',
  SP_DAIXA: 'epic', CHEST_VIP2: 'epic', VIP1: 'epic', VIP2: 'epic',
  PERK_SEAT: 'epic', PERK_HALF: 'epic', PERK_ALLY: 'epic',
  // Legend (4)
  COMBO_TEN: 'legend', COMBO_REV: 'legend', COMBO_PVP: 'legend', PEACE_14D: 'legend',
  CHEST_VIP3: 'legend', CHEST_TYCOON: 'legend', VIP3: 'legend'
};

function getItemRarityMeta(id) {
  var k = String(id || '').trim().toUpperCase();
  var t = S16_RARITY_MAP[k] || 'common';
  return S16_RARITY_META[t] || S16_RARITY_META.common;
}

function s16RarityBadgeHtml(id) {
  var m = getItemRarityMeta(id);
  return '<span class="' + m.badgeCls + '">' + escapeHtml(m.label) + '</span>';
}

var ModalStackMgr = (function () {
  var _stack = [];
  var _cur = null;
  var _origOpen = null;
  var _origClose = null;
  var _origAlert = null;
  var _origConfirm = null;

  function syncBodyLock() {
    var mOv = document.getElementById('s16ModalOv');
    var dOv = document.getElementById('s16DialogOv');
    var anyOpen = !!(
      (mOv && mOv.classList.contains('show')) ||
      (dOv && dOv.classList.contains('show'))
    );
    document.body.classList.toggle('modal-open', anyOpen);
  }

  function updateBackBtn() {
    var btn = document.getElementById('s16ModalBackBtn');
    if (!btn) return;
    btn.classList.remove('hidden');
    btn.textContent = _stack.length > 0 ? '← QUAY LẠI' : '← TRỞ VỀ';
  }

  function inferGroup(title) {
    var t = String(title || '').toUpperCase().replace(/[^A-Z0-9\u00C0-\u1EF9 ]+/g, ' ').trim();
    if (/TÚI ĐỒ|BALO/.test(t)) return 'BALO';
    if (/CHỢ ĐEN/.test(t)) return 'MARKET';
    if (/CÀI ĐẶT/.test(t)) return 'SETTINGS';
    if (/VÕ LÂM|GIAO LƯU ĐẤU TRÍ/.test(t)) return 'VOLAM';
    if (/HÌNH BỘ/.test(t)) return 'BB';
    if (/PHONG THẦN|THỊ PHI/.test(t)) return 'LB';
    if (/KÝ ỨC/.test(t)) return 'MEM';
    if (/HÒM THƯ/.test(t)) return 'MAIL';
    if (/CẨM NANG|BÁO BÀI/.test(t)) return 'GUIDE';
    if (/SỔ KÊ KHAI/.test(t)) return 'TREASURY';
    return t.slice(0, 24) || 'GENERIC';
  }

  function ensureHistoryGuard() {
    try {
      if (window.history && typeof window.history.pushState === 'function') {
        if (!(window.history.state && window.history.state.s16ModalLayer)) {
          window.history.pushState({ s16ModalLayer: 1 }, '');
        }
      }
    } catch (e) {}
  }

  function applyEntry(entry, restoreScroll) {
    var ov = document.getElementById('s16ModalOv');
    if (ov) { ov.classList.toggle('sheet-mob', !!entry.isSheet); ov.classList.toggle('mkt-mob-full', !!entry.fullMob); }
    _origOpen(entry.title, entry.bodyHtml, entry.headBg, entry.headColor, entry.footHtml, entry.optIcon);
    _cur = entry;
    updateBackBtn();
    syncBodyLock();
    if (restoreScroll) {
      var bd = document.getElementById('s16ModalBody');
      if (bd) bd.scrollTop = entry.scrollTop || 0;
    }
  }

  function openStacked(title, bodyHtml, headBg, headColor, footHtml, optIcon, opts) {
    var o = opts || {};
    var grp = o.group || inferGroup(title);
    var ov = document.getElementById('s16ModalOv');
    var bd = document.getElementById('s16ModalBody');
    var wasOpen = !!(ov && ov.classList.contains('show'));

    if (wasOpen && _cur) {
      if (_cur.group !== grp && o.replace !== true) {
        var existingIdx = _stack.findIndex(function (x) { return x.group === grp; });
        if (existingIdx >= 0) {
          _stack = _stack.slice(0, existingIdx);
        } else {
          _cur.scrollTop = bd ? bd.scrollTop : 0;
          _cur.bodyHtml = bd ? bd.innerHTML : _cur.bodyHtml;
          _stack.push(_cur);
          if (_stack.length > 4) _stack.shift();
        }
      }
    } else {
      _stack = [];
      ensureHistoryGuard();
    }

    applyEntry({
      group: grp, title: title, bodyHtml: bodyHtml, headBg: headBg,
      headColor: headColor, footHtml: footHtml, optIcon: optIcon,
      isSheet: !!o.isSheet, fullMob: !!o.fullMob, scrollTop: 0
    }, false);
  }

  function back() {
    if (!_stack.length) { closeAll(); return false; }
    var prev = _stack.pop();
    applyEntry(prev, true);
    return true;
  }

  function closeAll() {
    _stack = [];
    _cur = null;
    var ov = document.getElementById('s16ModalOv');
    if (ov) { ov.classList.remove('sheet-mob'); ov.classList.remove('mkt-mob-full'); }
    if (_origClose) _origClose();
    updateBackBtn();
    syncBodyLock();
  }

  function install() {
    if (typeof AppUI === 'undefined' || _origOpen) return;
    _origOpen = AppUI.openModal;
    _origClose = AppUI.closeModal;
    _origAlert = AppUI.alert;
    _origConfirm = AppUI.confirm;

    AppUI.openModal = function (t, b, bg, fg, ft, ic, opts) { openStacked(t, b, bg, fg, ft, ic, opts); };
    AppUI.openSheet = function (t, b, bg, fg, ft, ic, opts) {
      openStacked(t, b, bg, fg, ft, ic, Object.assign({}, opts || {}, { isSheet: true }));
    };
    AppUI.closeModal = function () { closeAll(); };
    AppUI.modalBack = function () { return back(); };
    AppUI.alert = function (t, m, ok) {
      setTimeout(syncBodyLock, 0);
      return _origAlert(t, m, ok).finally(syncBodyLock);
    };
    AppUI.confirm = function (t, m, ok, c) {
      setTimeout(syncBodyLock, 0);
      return _origConfirm(t, m, ok, c).finally(syncBodyLock);
    };

    // Tap dark backdrop outside .modal-box closes current modal (or pops stack)
    document.addEventListener('click', function (ev) {
      if (ev.target && ev.target.id === 's16ModalOv') {
        if (_stack.length > 0) back(); else closeAll();
      }
    });

    // Hardware Back button / iOS swipe-back pops dialog -> stack -> modal safely
    window.addEventListener('popstate', function () {
      var dOv = document.getElementById('s16DialogOv');
      if (dOv && dOv.classList.contains('show')) {
        var ca = document.getElementById('s16DlgCancel'), ok = document.getElementById('s16DlgOk');
        if (ca && !ca.classList.contains('hidden')) ca.click(); else if (ok) ok.click();
        return;
      }
      var mOv = document.getElementById('s16ModalOv');
      if (mOv && mOv.classList.contains('show')) {
        if (_stack.length > 0) { back(); ensureHistoryGuard(); }
        else closeAll();
      }
    });
  }

  return { install: install, back: back, closeAll: closeAll, syncBodyLock: syncBodyLock, depth: function () { return _stack.length; } };
})();

ModalStackMgr.install();

function handleFoundationClick(act) {
  if (act === 'modalBack') { ModalStackMgr.back(); return true; }
  return false;
}
