// =========================================================================
// FILE: js_market_pvp.js | DU AN: TRA BAI CHUA LANH S16 (BLD-20261214-S16-V8.3)
// MO TA: Hinh Bo (So Den + Quick Flashcard + 0 mat mau), Balo Hanh Trang,
//        Cho Den 4 Tab (Dan Duoc, 15 Bua Ngu Hanh 5 he + So Muc Tieu khong dau,
//        Vo Lam Dai Hoi Loi Dai 1v1 / Mua Li Xi / Mat An / SOS, Ruong & Thien Co).
// =========================================================================

var BASIC_ITEMS_S16 = [
  { id: 'ITM1', comboTag: '🔥 Bộ Săn Điểm 10', name: 'Gương Tiền Tri Soi Đề', costKey: 'ITM1_COST', onKey: 'ITM1_ON', desc: 'Mở chế độ Thám Thính soi nháp đề Lần 1 (0 Vàng).' },
  { id: 'ITM2', name: 'Linh Đan Tụ Khí (25 Phút)', costKey: 'ITM2_COST', onKey: 'ITM2_ON', desc: '25 phút Tập Trung Tuyệt Đối: Linh Vệ Sĩ chỉ dương +5%→+15% & x2 Combo bài L1 >=9.0đ!' },
  { id: 'ITM3', comboTag: '⚖️ Bộ Khắc Tinh', name: 'Hộ Thể Kim Chung', costKey: 'ITM3_COST', onKey: 'ITM3_ON', desc: 'Đỡ 3 đòn phạt đầu tiên khi gõ sai trong Phòng Phục Thù.' },
  { id: 'ITM5', name: 'Thánh Chỉ Ân Xá', costKey: 'ITM5_COST', onKey: 'ITM5_ON', desc: 'Xóa tạm 3 từ Sổ Đen (chuyển sang Sổ Tay Thù Vặt khảo lại).' }
];

var SPELLS_15_S16 = [
  { id: 'SP_KIM1', el: 'KIM', c: '#eab308', mode: 'TARGET', name: 'Kim Châm Trích Lộc', costKey: 'SP_KIM1_COST', onKey: 'SP_KIM1_ON', desc: 'Ẩn danh trích 4% ví Phú Hào (>=10kV, đốt 20% thuế) & bào -1 Lớp Giáp Bình An.' },
  { id: 'SP_KIM2', comboTag: '⚔️ Bộ Bất Bại', el: 'KIM', c: '#eab308', mode: 'BALO', name: 'Kim Cang Phản Phệ', costKey: 'SP_KIM2_COST', onKey: 'SP_KIM2_ON', desc: 'Bẫy Balo: Chặn đòn lén, lột mặt nạ & hút ngược 500V.' },
  { id: 'SP_KIM3', comboTag: '🔥 Bộ Săn Điểm 10', el: 'KIM', c: '#eab308', mode: 'BALO', name: 'Kim Bài Trạng Nguyên', costKey: 'SP_KIM3_COST', onKey: 'SP_KIM3_ON', desc: 'Lập Cam Kết L1 >=9.5đ & 0 rời tab => x2 toàn bộ thưởng Combo.' },
  { id: 'SP_MOC1', el: 'MOC', c: '#22c55e', mode: 'TARGET', name: 'Mộc Liên Song Tu', costKey: 'SP_MOC1_COST', onKey: 'SP_MOC1_ON', desc: 'Kết đôi 48h: Cả 2 cùng xong mục tiêu nhận +200V + 1 Rương miễn phí.' },
  { id: 'SP_MOC2', el: 'MOC', c: '#22c55e', mode: 'TARGET', name: 'Mộc Diệp Cứu Viện', costKey: 'SP_MOC2_COST', onKey: 'SP_MOC2_ON', desc: 'Tặng Gói Buff 0 mất máu + Hoãn thuế + 1 Thiên Nhãn cho bạn kẹt Sổ Đen.' },
  { id: 'SP_MOC3', el: 'MOC', c: '#22c55e', mode: 'BALO', name: 'Mộc Linh Khai Ngục', costKey: 'SP_MOC3_COST', onKey: 'SP_MOC3_ON', desc: 'Tự mở khóa Phòng Phục Thù Hình Bộ lần thứ 2 trong ngày.' },
  { id: 'SP_THUY1', el: 'THUY', c: '#0ea5e9', mode: 'SELF', name: 'Thủy Kính Chiếu Yêu', costKey: 'SP_THUY1_COST', onKey: 'SP_THUY1_ON', desc: 'Phá ẩn danh toàn bộ mật án 72h qua -> lộ đích danh thủ phạm.' },
  { id: 'SP_THUY2', comboTag: '⚖️ Bộ Khắc Tinh', el: 'THUY', c: '#0ea5e9', mode: 'BALO', name: 'Thủy Nguyệt Thiên Nhãn', costKey: 'SP_THUY2_COST', onKey: 'SP_THUY2_ON', desc: '3 lượt soi khung chữ + loa trong Phục Thù & Tự Luyện (cấm L1).' },
  { id: 'SP_THUY3', el: 'THUY', c: '#0ea5e9', mode: 'SELF', name: 'Thủy Băng Hoãn Thuế', costKey: 'SP_THUY3_COST', onKey: 'SP_THUY3_ON', desc: 'Đóng băng Thuế Nuôi Tù Hình Bộ suốt 72 giờ.' },
  { id: 'SP_HOA1', el: 'HOA', c: '#f97316', mode: 'DUEL', name: 'Hỏa Tiễn Chiến Thư', costKey: 'SP_HOA1_COST', onKey: 'SP_HOA1_ON', desc: 'Kèo cân bằng 50-50! Đấu 5 từ đồng đề Unit HK2 (chọn ẩn danh). Thắng nhận 3.400V!' },
  { id: 'SP_HOA2', comboTag: '🔥 Bộ Săn Điểm 10', el: 'HOA', c: '#f97316', mode: 'BALO', name: 'Hỏa Phụng Liên Trảm', costKey: 'SP_HOA2_COST', onKey: 'SP_HOA2_ON', desc: 'Bảo hiểm Combo L1: Lỡ sai 1 câu vẫn giữ nguyên chuỗi Combo.' },
  { id: 'SP_HOA3', el: 'HOA', c: '#f97316', mode: 'SHOUT', name: 'Hỏa Long Chiếu Thư', costKey: 'SP_HOA3_COST', onKey: 'SP_HOA3_ON', desc: 'Loa Phường Hoàng Kim: ghim lời chúc nổi bật toàn lớp 48h!' },
  { id: 'SP_THO1', el: 'THO', c: '#a8a29e', mode: 'SELF', name: 'Thổ Độn Miễn Chiến', costKey: 'SP_THO1_COST', onKey: 'SP_THO1_ON', desc: 'Bật Khiên Bế Quan 48h miễn nhiễm Trích Lộc & Biến Hình.' },
  { id: 'SP_THO2', el: 'THO', c: '#a8a29e', mode: 'TARGET', name: 'Thổ Địa Biến Hình', costKey: 'SP_THO2_COST', onKey: 'SP_THO2_ON', desc: 'Ẩn danh đổi Linh Vệ Sĩ của 1 bạn thành hình siêu lầy 24h.' },
  { id: 'SP_THO3', el: 'THO', c: '#a8a29e', mode: 'BALO', name: 'Thổ Sơn Định Thời', costKey: 'SP_THO3_COST', onKey: 'SP_THO3_ON', desc: 'Cộng thêm +45 giây trong phòng thi (hợp lệ cả ở L1).' }
];

function getRuleNum(key, fb) { var v = AppState.rules && AppState.rules[key]; return v !== undefined ? (parseFloat(v) || 0) : fb; }

function syncGoldAndInvFromRes(res) {
  if (!res || !AppState.profile) return;
  if (res.balance !== undefined) AppState.profile.gold = res.balance;
  if (res.inventory) AppState.profile.inventory = res.inventory;
  if (res.blackbook) AppState.profile.blackbook = res.blackbook;
  if (res.farmState) AppState.profile.farmState = res.farmState;
}

async function refreshPvpFromServer(silent) {
  if (!AppState.studentId || AppState.studentId === 'T11') return;
  if (AppState._pvpPromise) { await AppState._pvpPromise; return; }
  try {
    var r = await ApiClient.get('getPvpState', { studentId: AppState.studentId });
    if (r && r.status === 'ok') { AppState.pvpState = r; if (AppState.profile && typeof r.myGold === 'number') AppState.profile.gold = r.myGold; if (AppState.profile && r.myInv) AppState.profile.inventory = r.myInv; if (!silent) AppUI.toast('Đã cập nhật dữ liệu mới nhất!'); }
  } catch (e) {}
}

// 1. HINH BO (SO DEN + QUICK FLASHCARD + CHE DO CHUA LANH 0 MAT MAU)
function todayVnIsoFE_() {
  var d = new Date(Date.now() + 7 * 3600000);
  return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
}
function openBlackbookModal() {
  if (typeof isStudentPreviewMode === 'function' && isStudentPreviewMode()) { renderPreviewLockedBlackbookModal(); return; }
  var p0 = AppState.profile || {}, bb = (p0.blackbook && p0.blackbook.errors) || [], inv = p0.inventory || {};
  var rl = AppState.rules || {}, gold = p0.gold || 0, taxMin = getRuleNum('TAX_MIN_WORDS', 5), taxPer = getRuleNum('TAX_PER_WORD_DAY', 50);
  var reviewed = bb.filter(function (w) { return !!AppState.quickReviewed[w.split('::')[0].replace(/[\*~]/g, '').replace(/\s+/g, ' ').trim().toLowerCase()]; }).length;
  var hasRescue = !!(AppState.pvpState && AppState.pvpState.activeBuffs && AppState.pvpState.activeBuffs.rescueBuff);
  var healFree = (Number(rl.HEAL_NO_LOSS_ON) !== 0 && gold <= (parseFloat(rl.HEAL_NO_LOSS_BELOW) || 0)) || hasRescue;
  var usedRevToday = (String(p0.lastRevenge || '').trim() === todayVnIsoFE_()) && !(parseInt(inv._unlockRevenge, 10) > 0);

  var taxAlert = '';
  if (bb.length >= taxMin) {
    taxAlert = '<div style="padding:8px 10px;border-radius:8px;border:2px solid #dc2626;background:#fef2f2;color:#991b1b;font-size:12px;font-weight:900;margin-bottom:8px;">⚠️ ĐANG BỊ TÍNH THUẾ HÌNH BỘ: ' + bb.length + ' từ × ' + taxPer + 'V = -' + fmtGold(bb.length * taxPer) + 'V/ngày (ngưỡng ≥ ' + taxMin + ' từ)! Diệt xuống dưới ' + taxMin + ' từ để ngưng thuế ngay!</div>';
  } else if (bb.length >= Math.max(1, taxMin - 2)) {
    taxAlert = '<div style="padding:7px 10px;border-radius:8px;border:2px dashed #d97706;background:#fffbeb;color:#92400e;font-size:11.5px;font-weight:800;margin-bottom:8px;">🟡 Sắp chạm ngưỡng Thuế: chỉ còn ' + (taxMin - bb.length) + ' từ nữa là đủ ' + taxMin + ' từ bị thu -' + fmtGold(taxMin * taxPer) + 'V/ngày — tranh thủ diệt sớm nhé!</div>';
  }
  var penVal = Math.abs(getRuleNum('BLACKBOOK_PENALTY_WRONG', 300));
  var banner = bb.length ? '<div style="padding:9px;border-radius:8px;border:2px solid ' + (healFree ? '#16a34a;background:#dcfce7;color:#166534;' : '#dc2626;background:#fef2f2;color:#991b1b;') + 'font-size:12.5px;font-weight:800;margin-bottom:10px;line-height:1.5;">' +
    (healFree ? ('🛡️ ĐANG ĐƯỢC BẢO HỘ 0 MẤT MÁU (' + (hasRescue ? 'Mộc — Diệp Cứu Viện từ bạn thân' : 'Phanh sàn bảo vệ ví ≤ 0V') + '): Gõ đúng nhận +' + getRuleNum('BLACKBOOK_REWARD_FIX', 150) + 'V &amp; xóa vĩnh viễn, gõ sai 0V!')
      : ('⚠️ <b>LUẬT PHÒNG PHỤC THÙ:</b> Gõ ĐÚNG xóa vĩnh viễn (+' + getRuleNum('BLACKBOOK_REWARD_FIX', 150) + 'V/từ) · Gõ SAI <b style="color:#dc2626;">BỊ PHẠT -' + fmtGold(penVal) + 'V/từ!</b><br>💡 Hãy chạm ôn kỹ ' + reviewed + '/' + bb.length + ' thẻ bên dưới cho thật thuộc (hoặc mang sẵn <b>🛡️ Hộ Thể Kim Chung</b> để đỡ 3 đòn sai) trước khi bấm vào thi!')) + '</div>' : '';
  var limBanner = (bb.length && usedRevToday) ? '<div style="padding:8px 10px;border-radius:8px;border:2px solid #0284c7;background:#e0f2fe;color:#0369a1;font-size:12px;font-weight:800;margin-bottom:10px;">⏳ Bạn đã dùng lượt Phục Thù miễn phí hôm nay! Quay lại ngày mai' + ((inv.SP_MOC3 || 0) > 0 ? ' hoặc bấm mở thêm bằng Mộc Linh Khai Ngục trong Balo.' : ' (hoặc mua Bùa Hoãn Thuế / Đại Xá ở Chợ Đen).') + '</div>' : '';

  var listHtml = bb.length ? bb.map(function (w, idx) {
    var p = String(w).split('::'), vn = (p[0] || '').replace(/~/g, ''), en = (p[1] || '').replace(/~/g, ''), tp = p[3] || 'vocab';
    var okRev = !!AppState.quickReviewed[vn.replace(/\*/g, '').replace(/\s+/g, ' ').trim().toLowerCase()];
    return '<div data-act="openQfc" data-idx="' + idx + '" style="background:#0f172a;color:#fff;border:2.5px solid ' + (okRev ? '#22c55e' : '#ef4444') + ';border-radius:9px;padding:10px 12px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;cursor:pointer;">' +
      '<div><div style="font-weight:900;color:' + (okRev ? '#86efac' : '#fca5a5') + ';">' + (okRev ? '[Đã ôn] ' : '') + escapeHtml(vn) + '</div><div style="font-size:12px;color:#94a3b8;">' + escapeHtml(en) + '</div></div>' +
      '<span class="pill" style="background:' + (okRev ? '#16a34a' : '#ef4444') + ';color:#fff;">' + escapeHtml(tp.toUpperCase()) + '</span></div>';
  }).join('') : '<div style="text-align:center;padding:24px;color:#16a34a;font-weight:900;">🎉 Sổ Đen sạch sẽ! Bạn không nợ từ nào!</div>';

  var foot = !bb.length ? '' : (usedRevToday
    ? ((inv.SP_MOC3 || 0) > 0 ? '<button class="btn btn-green" style="width:100%;" data-act="useBaloSpell" data-id="SP_MOC3">🔓 DÙNG MỘC LINH KHAI NGỤC MỞ LƯỢT 2 (x' + inv.SP_MOC3 + ')</button>' : '<button class="btn btn-disabled" style="width:100%;" disabled>ĐÃ DÙNG LƯỢT PHỤC THÙ HÔM NAY (QUAY LẠI NGÀY MAI)</button>')
    : '<button class="btn btn-red" style="width:100%;" data-act="startRevenge">⚔️ VÀO PHÒNG PHỤC THÙ NGUYÊN TỬ (1 LẦN/NGÀY)</button>');
  var superRevChk = (bb.length && !usedRevToday && (inv.COMBO_REV || 0) > 0) ? '<label style="display:flex;gap:8px;align-items:center;margin-bottom:9px;padding:8px 10px;background:linear-gradient(135deg,#dcfce7,#fef08a);border:2.5px solid #16a34a;border-radius:9px;font-size:12.5px;font-weight:900;color:#14532d;cursor:pointer;"><input type="checkbox" id="chkSuperRev" checked style="width:18px;height:18px;"> ⚖️ MANG PHÁP ĐỈNH THANH TẨY SỔ ĐEN (SIÊU GHÉP 3 • x' + inv.COMBO_REV + '): Đỡ 5 đòn sai + 5 lượt soi + +300V/từ &amp; +1 lượt Phục Thù!</label>' : '';
  var revCbBox = superRevChk + ((bb.length && !usedRevToday && typeof renderComboNudgeHtml === 'function') ? renderComboNudgeHtml('blackbook') : '');
  var miniB = (bb.length && typeof renderMiniBaloStripHtml_ === 'function') ? renderMiniBaloStripHtml_('blackbook') : '';
  AppUI.openModal('⚖️ HÌNH BỘ — SỔ ĐEN (' + bb.length + ' TỪ)', taxAlert + limBanner + banner + miniB + revCbBox + listHtml, '#111', '#ef4444', foot);
}

function openQuickCardAt(idx) {
  var bb = (AppState.profile && AppState.profile.blackbook && AppState.profile.blackbook.errors) || [];
  var w = bb[idx]; if (!w) return;
  var p = String(w).split('::'), vn = (p[0] || '').replace(/~/g, ''), en = (p[1] || '').replace(/~/g, ''), m = p[2] || '';
  AppState.quickReviewed[vn.replace(/\*/g, '').replace(/\s+/g, ' ').trim().toLowerCase()] = true;
  var html = '<div style="text-align:center;padding:10px;">' +
    '<div style="font-size:24px;font-weight:900;color:var(--blue);text-transform:uppercase;">' + escapeHtml(vn) + '</div>' +
    (m ? '<div style="font-size:13px;color:var(--muted);font-weight:700;margin-top:4px;">[' + escapeHtml(m) + ']</div>' : '') +
    '<div style="margin:14px 0;padding:14px;background:#0f172a;color:#facc15;border-radius:10px;font-size:20px;font-weight:900;">' + escapeHtml(en).replace(/\|/g, '<br>') + '</div>' +
    '<div style="display:flex;gap:8px;justify-content:center;">' +
      '<button class="btn btn-sm btn-yellow" data-act="speakText" data-txt="' + escapeHtml(en) + '" data-acc="UK">NGHE UK</button>' +
      '<button class="btn btn-sm btn-yellow" data-act="speakText" data-txt="' + escapeHtml(en) + '" data-acc="US">NGHE US</button>' +
    '</div></div>';
  AppUI.openModal('ÔN NHANH SỔ ĐEN', html, '#0f172a', '#facc15', '<button class="btn btn-blue" style="width:100%;" data-act="openBB">QUAY LẠI HÌNH BỘ</button>');
}

async function launchRevengeFromBB() {
  var p0 = AppState.profile || {}, bb = (p0.blackbook && p0.blackbook.errors) || [], inv0 = p0.inventory || {};
  if (!bb.length) { AppUI.toast('Sổ Đen đang sạch!'); return; }
  if (String(p0.lastRevenge || '').trim() === todayVnIsoFE_() && !(parseInt(inv0._unlockRevenge, 10) > 0)) { AppUI.toast('Hôm nay bạn đã Phục Thù rồi! Quay lại ngày mai nhé.'); return; }
  var rl = AppState.rules || {}, gold = (AppState.profile && AppState.profile.gold) || 0, inv = (AppState.profile && AppState.profile.inventory) || {};
  var hasRescue = !!(AppState.pvpState && AppState.pvpState.activeBuffs && AppState.pvpState.activeBuffs.rescueBuff);
  var healNoLoss = (Number(rl.HEAL_NO_LOSS_ON) !== 0 && gold <= (parseFloat(rl.HEAL_NO_LOSS_BELOW) || 0)) || hasRescue;
  var useSuperComboRev = !!(document.getElementById('chkSuperRev') && document.getElementById('chkSuperRev').checked);
  var equipComboRev = !useSuperComboRev && !!(document.getElementById('chkRevCombo') && document.getElementById('chkRevCombo').checked);
  var usePhao = false, useKC = false;
  if (!healNoLoss && gold < getRuleNum('PHAO_TRIGGER_GOLD', 300)) {
    usePhao = await AppUI.confirm('PHAO CỨU SINH', 'Ví đang dưới ngưỡng an toàn. Dùng Phao Cứu Sinh (giảm một nửa thưởng & phạt)?', 'DÙNG PHAO', 'KHÔNG');
  }
  if (!healNoLoss && !useSuperComboRev && (inv.ITM3 || 0) > 0) {
    useKC = await AppUI.confirm('HỘ THỂ KIM CHUNG', 'Bạn có x' + inv.ITM3 + ' Hộ Thể Kim Chung trong Balo. Mang vào đỡ 3 đòn sai đầu tiên?', 'MANG VÀO', 'ĐỂ DÀNH');
  }
  var qs = bb.map(function (w) { var p = String(w).split('::'); return { vn: p[0] || '', en: p[1] || '', meaning: p[2] || '', type: p[3] || 'vocab' }; }).filter(function (x) { return x.vn && x.en; });
  AppUI.closeModal();
  startExamEngine({ mode: 'revenge', subj: 'revenge', unitPart: 'Sổ Đen', qs: qs, healNoLoss: healNoLoss, usePhao: usePhao, useKimChung: useKC || useSuperComboRev, equipComboRev: equipComboRev, useSuperComboRev: useSuperComboRev });
}

// 2. BALO HANH TRANG 2 NGAN GRID HOANG CUNG (js_balo_vltk.js)
function openBaloModal(optTab) {
  if (typeof openBaloVltkModal === 'function') { openBaloVltkModal(optTab); return; }
}

// 3. CHO DEN 5 GIAN HANG CHUYEN BAN DO (MAU XEN KE NOI BAT — LABEL KICH THICH — CHI HIEN NOTE KHI CO LIMIT)
function openMarketModal(tabName) {
  var pvG = AppState.pvpState || {};
  if ((pvG.ghostCount || 0) > 0 && (pvG.ghostDeferred || pvG.ghostMustTake)) { AppUI.toast('🔒 Chợ Đen & Kho Rương đang tạm khóa cho tới khi bạn trả bài xong Sổ Tay Thù Vặt!', 4500); if (typeof openGhostQuestModal === 'function') openGhostQuestModal(); return; }
  if (tabName === 'community') { openVoLamHubModal(); return; }
  if (tabName) AppState.marketTab = tabName;
  if (AppState.marketTab === 'community') AppState.marketTab = 'basic';
  renderMarketBody();
  refreshPvpFromServer(true).then(function () { if (document.getElementById('s16ModalOv').classList.contains('show') && AppState.inMarketModal) renderMarketBody(); });
}

function openVoLamHubModal() {
  AppState.inMarketModal = false;
  var pv = AppState.pvpState || {};
  AppUI.openModal('⚔️ VÕ LÂM GIAO CHIẾN — MẬT ÁN & SOS', buildCommunityHtml(pv), '#1e1b4b', '#facc15', '<button class="btn btn-sm btn-yellow" data-act="openMarket">🏪 SANG CHỢ ĐEN MUA BÙA</button>');
  refreshPvpFromServer(true).then(function () {
    if (document.getElementById('s16ModalOv').classList.contains('show') && !AppState.inMarketModal) {
      AppUI.openModal('⚔️ VÕ LÂM GIAO CHIẾN — MẬT ÁN & SOS', buildCommunityHtml(AppState.pvpState || {}), '#1e1b4b', '#facc15', '<button class="btn btn-sm btn-yellow" data-act="openMarket">🏪 SANG CHỢ ĐEN MUA BÙA</button>');
    }
  });
}

function renderMarketCard_(o) {
  var isPrev = typeof isStudentPreviewMode === 'function' && isStudentPreviewMode();
  var prObj = (!isPrev && typeof getEffectivePriceFE === 'function') ? getEffectivePriceFE(o.cost, true, true, o.id) : { finalPrice: o.cost, usedFlash: false, discPct: 0 };
  var pHtml = isPrev ? previewPriceBadgeHtml() : ((typeof fmtPriceTagFE === 'function') ? fmtPriceTagFE(o.cost, true, true, o.id) : ('<b style="color:#b45309;">' + fmtGold(o.cost) + 'V</b>'));
  var myVipT = (!isPrev && typeof getClientVipInfo === 'function') ? getClientVipInfo().tier : 0, lockVip = !isPrev && (o.minVip || 0) > myVipT;
  var dailyMax = (!isPrev && (o.id === 'ITM1' || o.id === 'ITM2')) ? (o.id === 'ITM1' ? getRuleNum('ITM1_MAX_DAY', 3) : 3) : 0;
  var boughtD = (dailyMax && typeof getDailyBoughtCntFE === 'function') ? getDailyBoughtCntFE(o.id) : 0;
  var soldOutD = dailyMax > 0 && boughtD >= dailyMax, poor = isPrev || o.gold < prObj.finalPrice || soldOutD || lockVip;
  var hotLbl = prObj.usedFlash ? ('🔥 CHÁY HÀNG • -' + prObj.discPct + '%') : (isPrev && typeof scrubPreviewGold_ === 'function' ? scrubPreviewGold_(o.hot || '') : o.hot);
  var hotH = hotLbl ? ('<span class="pill hot-badge-wow" style="background:' + (prObj.usedFlash ? '#dc2626' : (o.hotBg || '#dc2626')) + ';color:' + (prObj.usedFlash ? '#fef08a' : (o.hotFg || '#fff')) + ';margin-right:4px;">' + escapeHtml(hotLbl) + '</span>') : '';
  var limTxt = isPrev ? '' : (dailyMax ? (soldOutD ? ('⛔ HẾT LƯỢT HÔM NAY (' + boughtD + '/' + dailyMax + ')') : ('⚠️ CÒN ' + (dailyMax - boughtD) + '/' + dailyMax + ' HÔM NAY')) : o.limit);
  var limH = limTxt ? ('<span class="pill" style="background:' + (soldOutD ? '#991b1b;color:#fff;' : '#111;color:#facc15;') + 'margin-right:4px;">' + escapeHtml(limTxt) + '</span>') : '';
  var cbH = o.comboTag ? ('<span class="pill" style="background:#fef08a;color:#9a3412;">' + escapeHtml(o.comboTag) + '</span>') : '';
  var qtyH = (!isPrev && o.owned > 0) ? ('<span class="pill" style="background:#dcfce7;color:#166534;">Đang có x' + o.owned + '</span>') : '';
  var topBadges = (hotH || limH || cbH || qtyH) ? ('<div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px;">' + hotH + limH + cbH + qtyH + '</div>') : '';
  var actHtml = isPrev ? ('<button class="btn btn-sm btn-disabled" data-act="previewLockTip" data-feat="' + escapeHtml(o.name) + '">🔒 SẮP KHAI MỞ</button>')
    : ('<button class="btn btn-sm ' + (poor ? 'btn-disabled' : (o.btnCls || 'btn-purple')) + '" ' + (lockVip ? 'disabled' : o.actAttr) + '>' + (lockVip ? ('🔒 CẦN VIP ' + o.minVip) : (o.btnLabel || '🛒 MUA')) + '</button>');
  return '<div class="neo-card' + (prObj.usedFlash ? ' flash-hot-card' : '') + '" style="margin:0;background:' + (o.bg || '#fff') + ';border-color:' + (o.border || '#111') + ';border-left:7px solid ' + (o.accent || '#111') + ';display:flex;flex-direction:column;justify-content:space-between;padding:12px;">' +
    '<div>' + topBadges + '<div class="mkt-title-row">' + (typeof s16ItemIconHtml === 'function' ? s16ItemIconHtml(o.id, 'mkt-ic-img') : '') + '<b style="font-size:15px;color:#111;line-height:1.3;">' + escapeHtml(o.name) + '</b></div>' +
    '<div style="font-size:13px;color:#334155;font-weight:700;margin:5px 0 0 0;line-height:1.45;">' + escapeHtml(typeof scrubPreviewGold_ === 'function' ? scrubPreviewGold_(o.desc) : o.desc) + '</div></div>' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:10px;padding-top:8px;border-top:2px dashed rgba(0,0,0,0.14);flex-wrap:wrap;">' +
      '<span style="font-size:15px;">' + pHtml + '</span>' +
      '<div style="display:flex;gap:4px;"><button class="btn btn-sm btn-yellow" data-act="openRoiCalc" data-k="' + o.id + '" title="Tính lời/lỗ 30 ngày">🧮 LỜI</button><button class="btn btn-sm" style="background:#fff;color:#111;" data-act="openItemDemo" data-k="' + o.id + '">XEM</button>' + actHtml + '</div></div></div>';
}

function renderMarketBody() {
  AppState.inMarketModal = true;
  var gold = (AppState.profile && AppState.profile.gold) || 0, inv = (AppState.profile && AppState.profile.inventory) || {}, tab = AppState.marketTab || 'basic';
  if (tab === 'community') tab = 'basic';
  var tabs = [
    { k: 'basic', n: '1. Học Tập' }, { k: 'spells', n: '2. Công–Thủ' },
    { k: 'vip', n: '3. Gói VIP' }, { k: 'perks', n: '4. Đặc Quyền' },
    { k: 'lottery', n: '5. Rương & Quỹ' }
  ];
  var bar = '<div class="mkt-tabs-5">' + tabs.map(function (t) {
    return '<button class="btn btn-sm ' + (tab === t.k ? 'btn-yellow' : 'btn-dark') + '" style="padding:8px 4px;font-size:12px;white-space:nowrap;" data-act="swMarketTab" data-tab="' + t.k + '">' + t.n + '</button>';
  }).join('') + '</div>';

  var isPvM = typeof isStudentPreviewMode === 'function' && isStudentPreviewMode(), pv = AppState.pvpState || {};
  var body = (isPvM ? '<div class="neo-card" style="background:#eff6ff;border-color:#2563eb;font-size:13px;font-weight:800;color:#1e3a8a;">👀 <b>CHẾ ĐỘ THAM QUAN:</b> Bạn có thể bấm nút <b>[XEM]</b> trên mọi vật phẩm để đọc trước công năng &amp; chiến thuật. Giá Vàng &amp; nút mua sẽ mở khóa vào ngày Khai Trương!</div>' : '<div style="margin-bottom:8px;display:flex;justify-content:flex-end;"><button class="btn btn-sm btn-green" data-act="openGiftModal">' + (typeof s16ArtImg === 'function' ? s16ArtImg('ic_gift_box', 'sub-ic-sm', 'Quà', '🎁') : '🎁') + ' MUA ĐỒ TẶNG BẠN THÂN (+10% GÓI QUÀ)</button></div>') + (isPvM ? '' : (typeof renderFlashSaleBarHtml === 'function' ? renderFlashSaleBarHtml() : ''));
  if (pv.examLocked) body += '<div class="neo-card" style="background:#fef2f2;border-color:#dc2626;font-size:13px;font-weight:900;color:#b91c1c;">ĐANG BẬT KHÓA TUẦN THI: Tạm khóa Bùa Công–Thủ &amp; Rương Kỳ Ngộ!</div>';
  if (pv.hasOverdue) body += '<div class="neo-card" style="background:#fef3c7;border-color:#d97706;font-size:13px;font-weight:900;color:#92400e;">Bạn đang có bài quá hạn Deadline! Hoàn thành bài thiếu để mở khóa Công–Thủ &amp; Rương.</div>';

  if (tab === 'basic') {
    var mkBuy = function (id, ck, fb) { return 'data-act="buyShopToBalo" data-id="' + id + '" data-ck="' + ck + '" data-fb="' + fb + '"'; };
    var examItems = [
      { id: 'ITM1', hot: '🔥 SIÊU HOT', hotBg: '#dc2626', limit: '⚠️ TỐI ĐA 3 CÁI/NGÀY', bg: '#fff1f2', accent: '#e11d48', name: 'Gương Tiền Tri Soi Đề', cost: getRuleNum('ITM1_COST', 2000), desc: 'Xem trước 100% câu hỏi đề L1 (0 Vàng) trước khi thi thật — dễ đạt 10/10 lãi ròng +3.020V!', actAttr: mkBuy('ITM1', 'ITM1_COST', 2000), btnCls: 'btn-red', owned: inv.ITM1 || 0 },
      { id: 'ITM2', hot: '💎 SIÊU LỜI', hotBg: '#16a34a', limit: '⚠️ TỐI ĐA 3 CÁI/NGÀY', bg: '#f0fdf4', accent: '#16a34a', name: 'Linh Đan Tụ Khí (25 Phút)', cost: getRuleNum('ITM2_COST', 4500), desc: 'Linh Vệ Sĩ chỉ cộng +5%→+15% & x2 Combo mọi bài L1 >= 9.0đ (ăn thêm tới +7.500V)!', actAttr: mkBuy('ITM2', 'ITM2_COST', 4500), btnCls: 'btn-green', owned: inv.ITM2 || 0 },
      { id: 'SP_KIM3', hot: '⚡ ĐÁNG MUA NHẤT', hotBg: '#d97706', bg: '#fefce8', accent: '#eab308', name: 'Kim — Bài Trạng Nguyên', cost: getRuleNum('SP_KIM3_COST', 1500), desc: 'Thi L1 >= 9.5đ & 0 rời Tab → x2 thưởng Combo (nhận thêm tới +2.200V)!', actAttr: mkBuy('SP_KIM3', 'SP_KIM3_COST', 1500), btnCls: 'btn-yellow', owned: inv.SP_KIM3 || 0 },
      { id: 'SP_HOA2', hot: '🔥 BÁN CHẠY', hotBg: '#ea580c', bg: '#fff7ed', accent: '#f97316', name: 'Hỏa — Phụng Liên Trảm', cost: getRuleNum('SP_HOA2_COST', 2000), desc: 'Lỡ gõ sai 1 câu vẫn giữ nguyên chuỗi Combo — rẻ hơn 37% so với mua gấp trong thi!', actAttr: mkBuy('SP_HOA2', 'SP_HOA2_COST', 2000), btnCls: 'btn-red', owned: inv.SP_HOA2 || 0 },
      { id: 'SP_THO3', bg: '#eff6ff', accent: '#2563eb', name: 'Thổ — Sơn Định Thời (+45s)', cost: getRuleNum('SP_THO3_COST', 1500), desc: 'Bơm thêm +45 giây cho câu Word Form dài ngay trong phòng thi (rẻ hơn 40% mua gấp).', actAttr: mkBuy('SP_THO3', 'SP_THO3_COST', 1500), btnCls: 'btn-blue', owned: inv.SP_THO3 || 0 },
      { id: 'LOUPE', bg: '#ecfeff', accent: '#0891b2', name: 'Kính Lúp Học Giả', cost: getRuleNum('LOUPE_COST', 800), desc: 'Mở gợi ý 2 chữ cái đầu + đọc loa trong Tự Luyện & Hình Bộ.', actAttr: mkBuy('LOUPE', 'LOUPE_COST', 800), btnCls: 'btn-blue', owned: inv.LOUPE || 0 }
    ];
    var healItems = [
      { id: 'ITM3', bg: '#faf5ff', accent: '#7c3aed', name: 'Hộ Thể Kim Chung', cost: getRuleNum('ITM3_COST', 1000), desc: 'Đỡ 3 đòn phạt -300V khi gõ sai trong Phòng Phục Thù (rẻ hơn 37% mua gấp).', actAttr: mkBuy('ITM3', 'ITM3_COST', 1000), btnCls: 'btn-purple', owned: inv.ITM3 || 0 },
      { id: 'SP_THUY2', bg: '#eff6ff', accent: '#2563eb', name: 'Thủy — Nguyệt Thiên Nhãn', cost: getRuleNum('SP_THUY2_COST', 1200), desc: 'Soi khung chữ đầu–cuối 3 lượt trong Phục Thù & Tự Luyện (chỉ 400V/lượt).', actAttr: mkBuy('SP_THUY2', 'SP_THUY2_COST', 1200), btnCls: 'btn-blue', owned: inv.SP_THUY2 || 0 },
      { id: 'SP_THUY3', hot: '💎 CỨU THUẾ', hotBg: '#0284c7', bg: '#e0f2fe', accent: '#0284c7', name: 'Thủy — Băng Hoãn Thuế 72h', cost: getRuleNum('SP_THUY3_COST', 1500), desc: 'Đóng băng 100% Thuế Hình Bộ suốt 3 ngày để kịp ôn bài trả nợ (mua cất Balo).', actAttr: mkBuy('SP_THUY3', 'SP_THUY3_COST', 1500), btnCls: 'btn-blue', owned: inv.SP_THUY3 || 0 },
      { id: 'ITM5', bg: '#fff7ed', accent: '#ea580c', name: 'Thánh Chỉ Ân Xá (3 Từ)', cost: getRuleNum('ITM5_COST', 5000), desc: 'Rút ngay 3 từ khỏi Sổ Đen sang Sổ Thù Vặt để hạ xuống dưới ngưỡng Thuế 5 từ.', actAttr: mkBuy('ITM5', 'ITM5_COST', 5000), btnCls: 'btn-purple', owned: inv.ITM5 || 0 },
      { id: 'SP_DAIXA', minVip: 1, hot: '🔒 YÊU CẦU VIP 1+', hotBg: '#b91c1c', bg: '#fef2f2', accent: '#dc2626', name: 'Sắc Lệnh Đại Xá Hình Bộ', cost: getRuleNum('SP_DAIXA_COST', 25000), desc: 'Quét sạch 100% từ tồn Sổ Đen trong 1 giây — cất vào Balo, mở Balo bấm Sử Dụng khi cần!', actAttr: mkBuy('SP_DAIXA', 'SP_DAIXA_COST', 25000), btnCls: 'btn-red', owned: inv.SP_DAIXA || 0 },
      { id: 'STREAK', bg: '#f0fdf4', accent: '#16a34a', name: 'Bùa Vá Chuỗi Ngày', cost: getRuleNum('STREAK_FIX_COST', 1500), desc: 'Nối lại chuỗi ngày chuyên cần khi lỡ 1 hôm quên vào lớp.', actAttr: mkBuy('STREAK', 'STREAK_FIX_COST', 1500), btnCls: 'btn-green', owned: inv.STREAK || 0 }
    ];
    body += '<div style="font-weight:900;font-size:13.5px;color:#1e3a8a;margin:4px 0 7px 0;">📚 A. HỖ TRỢ THI L1 &amp; BỨT PHÁ ĐIỂM SỐ (MUA CẤT BALO):</div><div class="grid-2">' + examItems.map(function (x) { x.gold = gold; return renderMarketCard_(x); }).join('') + '</div>' +
      '<div style="font-weight:900;font-size:13.5px;color:#b91c1c;margin:14px 0 7px 0;">⚖️ B. CỨU SỔ ĐEN HÌNH BỘ &amp; CHỐNG THUẾ (MUA CẤT BALO):</div><div class="grid-2">' + healItems.map(function (x) { x.gold = gold; return renderMarketCard_(x); }).join('') + '</div>';
  } else if (tab === 'spells') {
    var mkBuyP = function (id, ck, fb) { return 'data-act="buyShopToBalo" data-id="' + id + '" data-ck="' + ck + '" data-fb="' + fb + '"'; };
    var filt = AppState.spellFilter || 'ALL';
    var fBtns = [{ k: 'ALL', n: 'Tất Cả' }, { k: 'DEF', n: '🛡️ Phòng Thủ' }, { k: 'ATK', n: '⚔️ Tấn Công' }, { k: 'SPY', n: '🕵️ Soi & Bẫy' }, { k: 'SOC', n: '🤝 Đồng Đội' }];
    body += '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:8px;">' + fBtns.map(function (f) {
      return '<button class="btn btn-sm ' + (filt === f.k ? 'btn-yellow' : '') + '" data-act="filtSpell" data-el="' + f.k + '">' + f.n + '</button>';
    }).join('') + '</div><div style="font-size:12px;font-weight:800;color:#581c87;margin-bottom:8px;">🎒 Mọi bùa mua ở đây đều cất gọn vào <b>Balo Ngăn 1</b> — vào Balo bấm <b>⚡ SỬ DỤNG</b> bất cứ lúc nào!</div>';
    var pvpCards = [
      { grp: 'DEF', id: 'PEACE_1D', bg: '#eff6ff', accent: '#2563eb', name: 'Bùa Bình An 24 Giờ (2 Giáp)', cost: getRuleNum('PEACE_1D_COST', 3500), desc: '2 Lớp Giáp chặn 70% đòn đánh lén + Đóng băng Thuế 24h.', actAttr: mkBuyP('PEACE_1D', 'PEACE_1D_COST', 3500), btnCls: 'btn-blue', owned: inv.PEACE_1D || 0 },
      { grp: 'DEF', id: 'PEACE_3D', comboTag: '⚔️ Bộ Bất Bại', hot: '💎 TIẾT KIỆM 19%', hotBg: '#16a34a', bg: '#f0fdf4', accent: '#16a34a', name: 'Bùa Bình An 3 Ngày (3 Giáp)', cost: getRuleNum('PEACE_3D_COST', 8500), desc: '3 Lớp Giáp chặn 75% đòn + Đóng băng Thuế 72h (chỉ ~2.833V/ngày!).', actAttr: mkBuyP('PEACE_3D', 'PEACE_3D_COST', 8500), btnCls: 'btn-green', owned: inv.PEACE_3D || 0 },
      { grp: 'DEF', id: 'PEACE_7D', comboTag: '⚔️ Bộ Bất Bại', minVip: 1, hot: '🔒 YÊU CẦU VIP 1+ • -35%', hotBg: '#7c3aed', bg: '#faf5ff', accent: '#7c3aed', name: 'Bùa Bình An 7 Ngày (4 Giáp)', cost: getRuleNum('PEACE_7D_COST', 16000), desc: '4 Lớp Giáp kiên cố (chặn 80%) + Miễn Thuế trọn tuần (tiết kiệm 8.500V)!', actAttr: mkBuyP('PEACE_7D', 'PEACE_7D_COST', 16000), btnCls: 'btn-purple', owned: inv.PEACE_7D || 0 },
      { grp: 'DEF', id: 'PEACE_14D', minVip: 3, hot: '👑 CHÍ TÔN VIP 3', limit: '🔒 ĐỘC QUYỀN VIP 3', bg: 'linear-gradient(155deg,#fef08a,#fed7aa)', accent: '#b45309', name: 'Chiến Giáp Đế Vương 14 Ngày (6 Giáp)', cost: 35000, desc: '6 Lớp Giáp (85% chặn) + Miễn Thuế 14 ngày + Phản Chấn hút ngược +2.000V/lần!', actAttr: mkBuyP('PEACE_14D', 'PEACE_14D_COST', 35000), btnCls: 'btn-red', owned: inv.PEACE_14D || 0 },
      { grp: 'DEF', id: 'SP_REFLECT7D', comboTag: '⚔️ Bộ Bất Bại', hot: '👑 PHÚ HÀO PHẢI CÓ', hotBg: '#b45309', bg: '#fefce8', accent: '#eab308', name: 'Phản Chấn Kim Cang 7 Ngày', cost: getRuleNum('SP_REFLECT7D_COST', 18000), desc: 'Phản đòn KHÔNG GIỚI HẠN 7 ngày, hút ngược +2.000V/lần & lật mặt thủ phạm!', actAttr: mkBuyP('SP_REFLECT7D', 'SP_REFLECT7D_COST', 18000), btnCls: 'btn-red', owned: inv.SP_REFLECT7D || 0 },
      { grp: 'ATK', id: 'SP_KIM1', hot: '🔥 LÃI +1.100V/PHÁT', hotBg: '#dc2626', limit: '⚠️ TỐI ĐA 5 LƯỢT/NGÀY', bg: '#fff1f2', accent: '#e11d48', name: 'Kim — Châm Trích Lộc (Ẩn Danh)', cost: getRuleNum('SP_KIM1_COST', 2500), desc: 'Ẩn danh rút 4% ví Phú Hào (>=10kV) & bào -1 Giáp Bình An!', actAttr: mkBuyP('SP_KIM1', 'SP_KIM1_COST', 2500), btnCls: 'btn-red', owned: inv.SP_KIM1 || 0 },
      { grp: 'ATK', id: 'SP_BREAK', hot: '⚡ PHÁ KHIÊN VIP', hotBg: '#991b1b', bg: '#fef2f2', accent: '#dc2626', name: 'Phá Giáp Hỏa Tiễn (60% Xuyên)', cost: getRuleNum('SP_BREAK_COST', 5500), desc: '60% xuyên thẳng Bùa Bình An Phú Hào & luôn bào rụng -2 Lớp Giáp!', actAttr: mkBuyP('SP_BREAK', 'SP_BREAK_COST', 5500), btnCls: 'btn-red', owned: inv.SP_BREAK || 0 },
      { grp: 'ATK', id: 'SP_HOA1', bg: '#fff7ed', accent: '#ea580c', name: 'Hỏa — Tiễn Chiến Thư (1v1)', cost: getRuleNum('SP_HOA1_COST', 2000), desc: 'Kèo đồng đề 50-50 đấu 5 từ HK2 (chọn ẩn danh). Thắng nhận ngay +3.400V!', actAttr: mkBuyP('SP_HOA1', 'SP_HOA1_COST', 2000), btnCls: 'btn-red', owned: inv.SP_HOA1 || 0 },
      { grp: 'ATK', id: 'SP_THO2', bg: '#f5f5f4', accent: '#78716c', name: 'Thổ — Địa Biến Hình (24h)', cost: getRuleNum('SP_THO2_COST', 1500), desc: 'Ẩn danh hóa phép Linh Vệ Sĩ của 1 bạn thành hình siêu lầy suốt 24h!', actAttr: mkBuyP('SP_THO2', 'SP_THO2_COST', 1500), btnCls: 'btn-dark', owned: inv.SP_THO2 || 0 },
      { grp: 'SPY', id: 'SP_KIM2', comboTag: '⚔️ Bộ Bất Bại', hot: '💥 BẪY NGƯỢC +2.000V', hotBg: '#d97706', bg: '#fff7ed', accent: '#f97316', name: 'Kim — Cang Phản Phệ (Gài Balo)', cost: getRuleNum('SP_KIM2_COST', 1800), desc: 'Gài kín trong Balo: tự chặn đòn, lật mặt & hút ngược +2.000V về ví!', actAttr: mkBuyP('SP_KIM2', 'SP_KIM2_COST', 1800), btnCls: 'btn-yellow', owned: inv.SP_KIM2 || 0 },
      { grp: 'SPY', id: 'SP_THUY1', bg: '#ecfeff', accent: '#0891b2', name: 'Thủy — Kính Chiếu Yêu', cost: getRuleNum('SP_THUY1_COST', 1500), desc: 'Quét sạch mật án 72 giờ qua, hiện đích danh toàn bộ kẻ giấu mặt!', actAttr: mkBuyP('SP_THUY1', 'SP_THUY1_COST', 1500), btnCls: 'btn-blue', owned: inv.SP_THUY1 || 0 },
      { grp: 'SPY', id: 'SP_SPY_CHECK', bg: '#f1f5f9', accent: '#334155', name: 'Lệnh Mật Thám 2 Chiều', cost: getRuleNum('SP_SPY_CHECK_COST', 1200), desc: 'Kiểm tra nạn nhân đã soi mặt bạn chưa (có tùy chọn Xóa Dấu Vết 24h).', actAttr: mkBuyP('SP_SPY_CHECK', 'SP_SPY_CHECK_COST', 1200), btnCls: 'btn-dark', owned: inv.SP_SPY_CHECK || 0 },
      { grp: 'SOC', id: 'SP_MOC1', hot: '💎 TẶNG RƯƠNG FREE', hotBg: '#16a34a', bg: '#f0fdf4', accent: '#22c55e', name: 'Mộc — Liên Song Tu 48h', cost: getRuleNum('SP_MOC1_COST', 1500), desc: 'Kết đôi cùng bạn thân: cả 2 đạt >= 8.5đ đều nhận +500V + 1 Rương miễn phí!', actAttr: mkBuyP('SP_MOC1', 'SP_MOC1_COST', 1500), btnCls: 'btn-green', owned: inv.SP_MOC1 || 0 },
      { grp: 'SOC', id: 'SP_MOC2', bg: '#ecfdf5', accent: '#059669', name: 'Mộc — Diệp Cứu Viện', cost: getRuleNum('SP_MOC2_COST', 1000), desc: 'Tặng bạn kẹt Sổ Đen Chữa Lành 0 mất máu + 1 Thiên Nhãn (hoàn +500V tri ân).', actAttr: mkBuyP('SP_MOC2', 'SP_MOC2_COST', 1000), btnCls: 'btn-green', owned: inv.SP_MOC2 || 0 },
      { grp: 'SOC', id: 'SP_HOA3', bg: '#fff7ed', accent: '#ea580c', name: 'Hỏa — Long Chiếu Thư (Loa 48h)', cost: getRuleNum('SP_HOA3_COST', 5000), desc: 'Ghim lời nhắn nổi bật chạy khắp đỉnh Sảnh Chính toàn khối suốt 48 giờ!', actAttr: mkBuyP('SP_HOA3', 'SP_HOA3_COST', 5000), btnCls: 'btn-yellow', owned: inv.SP_HOA3 || 0 }
    ];
    body += '<div class="grid-2">' + pvpCards.filter(function (c) { return filt === 'ALL' || c.grp === filt; }).map(function (x) { x.gold = gold; return renderMarketCard_(x); }).join('') + '</div>';
  } else if (tab === 'vip') {
    body += (typeof buildVipTabHtml === 'function' ? buildVipTabHtml(gold) : '');
  } else if (tab === 'perks') {
    body += (typeof buildPerksTabHtml === 'function' ? buildPerksTabHtml(gold) : '');
  } else {
    body += buildLotteryHtml(pv);
  }
  AppUI.openModal(isPvM ? '🏪 THAM QUAN CHỢ ĐEN S16 (KHỞI ĐỘNG)' : ('🏪 CHỢ ĐEN S16 • VÍ: ' + fmtGold(gold) + ' VÀNG'), bar + body, '#2e1065', '#facc15', '');
}

function buildCommunityHtml(pv) {
  var duels = pv.pendingDuels || [], rains = pv.activeRains || [], inbox = pv.mysteryInbox || [], sos = pv.sosList || [];
  var hasHidden = inbox.some(function (m) { return !m.revealed; });
  return '<div class="neo-card" style="background:#fff1f2;"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><b>⚔️ LÔI ĐÀI ĐỒNG ĐỀ 1V1</b><button class="btn btn-sm btn-red" data-act="castSpell" data-id="SP_HOA1">GỬI CHIẾN THƯ</button></div>' +
    (duels.length ? duels.map(function (d) {
      return '<div style="padding:8px;border:2px solid #ef4444;border-radius:8px;margin-bottom:6px;background:#fff;display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;"><div style="font-size:13.5px;"><b>' + escapeHtml(d.senderName) + '</b> thách đấu ' + d.wordCount + ' từ (Cọc ' + d.joinCost + 'V | Thắng +' + d.prize + 'V)</div><div><button class="btn btn-sm btn-yellow" data-act="accDuel" data-ev="' + escapeHtml(d.eventId) + '" data-cost="' + d.joinCost + '">NHẬN</button> <button class="btn btn-sm" data-act="decDuel" data-ev="' + escapeHtml(d.eventId) + '">TỪ CHỐI</button></div></div>';
    }).join('') : '<div style="font-size:13px;color:var(--muted);">Chưa có Chiến Thư nào.</div>') + '</div>' +
    '<div class="neo-card" style="background:#fefce8;"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><b style="display:inline-flex;align-items:center;gap:6px;">' + (typeof s16ArtImg === 'function' ? s16ArtImg('ev_rain', 'ev-card-ic', 'Mưa Lì Xì', '🧧') : '🧧') + 'MƯA LÌ XÌ KIẾN THỨC</b><button class="btn btn-sm btn-yellow" data-act="launchRain">KHAO LỚP (' + fmtGold(getRuleNum('RAIN_COST', 10000)) + 'V)</button></div>' +
    (rains.length ? rains.map(function (r) {
      return '<div style="padding:8px;border:2px solid #eab308;border-radius:8px;margin-bottom:6px;background:#fff;display:flex;justify-content:space-between;align-items:center;"><div style="font-size:13.5px;"><b>' + escapeHtml(r.senderName) + '</b> — Còn ' + r.remaining + '/' + r.total + ' bao</div>' + (r.alreadyClaimed ? '<span style="font-size:12px;color:var(--muted);">Đã tham gia</span>' : '<button class="btn btn-sm btn-red" data-act="openRain" data-ev="' + escapeHtml(r.eventId) + '">NHẶT BAO</button>') + '</div>';
    }).join('') : '<div style="font-size:13px;color:var(--muted);">Chưa có cơn Mưa Lì Xì nào.</div>') + '</div>' +
    '<div class="neo-card" style="background:#eff6ff;"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:6px;flex-wrap:wrap;"><b>🕵️ HỘP MẬT ÁN ẨN DANH (72H)</b>' + (hasHidden ? '<button class="btn btn-sm btn-blue" data-act="castSpell" data-id="SP_THUY1">🪞 SOI MẶT (' + fmtGold(getRuleNum('SP_THUY1_COST', 1500)) + 'V)</button>' : '') + '</div>' +
    (inbox.length ? inbox.map(function (m) {
      return '<div style="padding:7px;border:2px solid #93c5fd;border-radius:8px;margin-bottom:6px;background:#fff;font-size:13px;"><b>' + escapeHtml(m.senderName) + '</b> (' + escapeHtml(m.time) + '): ' + escapeHtml(m.summary) + '</div>';
    }).join('') : '<div style="font-size:13px;color:var(--muted);">72h qua chưa bị ai yểm bùa!</div>') + '</div>' +
    '<div class="neo-card" style="background:#f0fdf4;"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><b style="display:inline-flex;align-items:center;gap:6px;">' + (typeof s16ArtImg === 'function' ? s16ArtImg('ev_sos', 'ev-card-ic', 'Tín Hiệu SOS', '🆘') : '🆘') + 'BẢNG TÍN HIỆU SOS HÌNH BỘ</b><button class="btn btn-sm btn-green" data-act="postSos">PHÁT SOS</button></div>' +
    (sos.length ? sos.map(function (s) {
      return '<div style="padding:7px;border:2px solid #16a34a;border-radius:8px;margin-bottom:6px;background:#fff;display:flex;justify-content:space-between;align-items:center;"><span style="font-size:13.5px;"><b>' + escapeHtml(s.name) + '</b> kẹt ' + s.bbCount + ' từ Hình Bộ</span>' + (s.studentId !== AppState.studentId ? '<button class="btn btn-sm btn-green" data-act="rescueFriend" data-id="' + escapeHtml(s.studentId) + '" data-name="' + escapeHtml(s.name) + '">CỨU VIỆN</button>' : '') + '</div>';
    }).join('') : '<div style="font-size:13px;color:var(--muted);">Chưa có tín hiệu SOS nào.</div>') + '</div>';
}

function buildLotteryHtml(pv) { return (typeof buildNewChestAndLottoHtml === 'function') ? buildNewChestAndLottoHtml(pv) : ''; }

// 4. SO MUC TIEU TIM NHANH KHONG DAU & LOI DAI / MUA LI XI
function openTargetPickerModal(spellId) {
  var sp = SPELLS_15_S16.find(function (x) { return x.id === spellId; }); if (!sp) return;
  AppState.pendingSpellId = spellId;
  var anonBox = (spellId === 'SP_HOA1' || spellId === 'SP_MOC2') ? '<label style="display:flex;gap:8px;align-items:center;margin-bottom:8px;font-size:12px;font-weight:800;cursor:pointer;"><input type="checkbox" id="s16DuelAnon" ' + (spellId === 'SP_HOA1' ? 'checked' : '') + '> 🕵️ ' + (spellId === 'SP_MOC2' ? 'Ẩn thông tin (Nhật Ký hiện "1 bạn X ẩn danh → 1 bạn Y bí ẩn")' : 'Gửi Chiến Thư dưới dạng Ẩn Danh (Kẻ Giấu Mặt)') + '</label>' : '';
  var html = '<div style="font-size:12px;font-weight:700;margin-bottom:8px;">' + escapeHtml(sp.desc) + (AppState.usingFromBalo ? ' <span class="pill" style="background:#dcfce7;color:#166534;">🎒 Dùng từ Balo (0V)</span>' : '') + '</div>' + anonBox +
    '<input id="s16TargetSearch" class="inp" style="margin-bottom:10px;font-size:13px;" placeholder="Gõ tên bạn (không dấu cũng được) để tìm nhanh...">' +
    '<div id="s16TargetListBox"></div>';
  AppUI.openModal('CHỌN BẠN: ' + sp.name, html, '#0f172a', '#facc15', '');
  renderTargetPickerList('');
  var inp = document.getElementById('s16TargetSearch');
  if (inp) inp.oninput = function () { renderTargetPickerList(inp.value); };
}

function renderTargetPickerList(qRaw) {
  var box = document.getElementById('s16TargetListBox'); if (!box) return;
  var q = stripVN(qRaw).trim(), spId = AppState.pendingSpellId, list = (AppState.pvpState && AppState.pvpState.targets) || [];
  var protMin = fmtGold(getRuleNum('PVP_PROTECT_MIN_GOLD', 10000));
  var mapped = list.filter(function (t) { return !q || stripVN(t.name).indexOf(q) > -1; }).map(function (t) {
    var blocked = false, note = t.note;
    if (spId === 'SP_MOC2') { blocked = !t.needHelp; note = t.needHelp ? ('🆘 Cần Cứu Viện (' + t.bbCount + ' từ Sổ Đen)') : 'Sổ Đen < 3 từ (chưa cần cứu)'; }
    else if (spId === 'SP_MOC1') { blocked = (t.status === 'PAIR_LOCKED'); }
    else {
      if (t.status === 'SHIELDED' || t.status === 'PAIR_LOCKED') blocked = true;
      else if (spId === 'SP_KIM1' && t.protectedGold) { blocked = true; note = '🛡️ Ví Bảo Hộ (< ' + protMin + 'V — Miễn bị Trích Lộc)'; }
    }
    return { t: t, blocked: blocked, note: note };
  });
  mapped.sort(function (a, b) { return (a.blocked ? 1 : 0) - (b.blocked ? 1 : 0); });
  box.innerHTML = mapped.map(function (x) {
    var t = x.t;
    return '<div style="border:2px solid #111;border-radius:8px;padding:8px 10px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;' + (x.blocked ? 'opacity:0.55;background:#f8fafc;' : 'background:#fff;') + '">' +
      '<div><b>' + escapeHtml(t.name) + '</b><div style="font-size:11px;color:var(--muted);font-weight:800;">' + escapeHtml(x.note) + '</div></div>' +
      '<button class="btn btn-sm ' + (x.blocked ? 'btn-disabled' : 'btn-red') + '" ' + (x.blocked ? 'disabled' : 'data-act="execTargetSpell" data-id="' + escapeHtml(t.id) + '" data-name="' + escapeHtml(t.name) + '"') + '>CHỌN</button></div>';
  }).join('') || '<div style="text-align:center;color:var(--muted);padding:14px;">Không tìm thấy bạn phù hợp!</div>';
}

function openDuelPlayModal(role, eventId, words) {
  AppState.duel = { role: role, eventId: eventId, words: words, idx: 0, answers: [], startMs: Date.now() };
  renderDuelStep();
}
function renderDuelStep() {
  var d = AppState.duel; if (!d || d.idx >= d.words.length) { finishDuelPlay(); return; }
  var w = d.words[d.idx];
  var html = '<div style="text-align:center;"><span class="pill" style="background:#111;color:#fff;">Câu ' + (d.idx + 1) + '/' + d.words.length + '</span>' +
    '<div style="font-size:22px;font-weight:900;color:var(--red);margin:12px 0;">' + escapeHtml(w.vn) + '</div>' +
    (w.meaning ? '<div style="font-size:12px;color:var(--muted);margin-bottom:10px;">[' + escapeHtml(w.meaning) + ']</div>' : '') +
    '<input id="s16DuelAns" class="inp" placeholder="Gõ đáp án Tiếng Anh..." autocomplete="off"></div>';
  AppUI.openModal('LÔI ĐÀI ĐỒNG ĐỀ 1V1', html, '#dc2626', '#fff', '<button class="btn btn-red" style="width:100%;" data-act="nextDuelQ">HẠ BÚT</button>');
  var inp = document.getElementById('s16DuelAns'); if (inp) inp.focus();
}
async function finishDuelPlay() {
  var d = AppState.duel; if (!d) return;
  AppState.duel = null; AppUI.closeModal();
  var dur = Math.max(1, Math.round((Date.now() - d.startMs) / 1000));
  var act = d.role === 'CHALLENGER' ? 'submitDuelChallenger' : 'submitDuelVictim';
  var res = await ApiClient.post({ mode: 'communityAction', action: act, studentId: AppState.studentId, eventId: d.eventId, answers: d.answers, durationSec: dur });
  if (res && res.status === 'ok') { syncGoldAndInvFromRes(res); await AppUI.alert('KẾT QUẢ LÔI ĐÀI 1V1', res.message, 'ĐÃ RÕ'); refreshPvpFromServer(true); renderCurrentScreen(); }
  else AppUI.toast((res && res.message) || 'Lỗi Lôi Đài!');
}
