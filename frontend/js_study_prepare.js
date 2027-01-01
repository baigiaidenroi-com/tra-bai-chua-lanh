function getQuestionsForUnit(subj, unit, part) {
  var list = (AppState.bank && AppState.bank[subj + '_U' + unit]) || []; if (!list.length) return [];
  var explicit = list.filter(function (x) { return Number(x.part) === Number(part); });
  if (part > 0 && explicit.length) return explicit.slice();
  if (part === 1 || part === 2) { var mid = Math.ceil(list.length / 2); return part === 1 ? list.slice(0, mid) : list.slice(mid); }
  return list.slice();
}
async function openPreTestOrFlashcard(unit, part) {
  if (AppState._bankPromise) { AppUI.toast('Đang nạp kho từ vựng...'); await AppState._bankPromise; }
  var subj = AppState.arenaSubj || 'vocab', mode = AppState.arenaMode || 'learn';
  if (typeof isStudentPreviewMode === 'function' && isStudentPreviewMode() && mode !== 'learn') { showPreviewLockedNotice('Phòng Thi Tính Điểm'); return; }
  var qs = getQuestionsForUnit(subj, unit, part);
  if (!qs.length) { AppUI.toast('Unit ' + unit + ' (' + subj.toUpperCase() + ') chưa có câu hỏi! Hãy vào Admin Tab 5 bấm Nạp Full Data Demo.'); return; }
  var unitPart = 'Unit ' + unit + (part > 0 ? (' - P' + part) : '');
  if (mode === 'learn' && subj !== 'grammar') { await s16StartFlashcard(subj, unitPart); return; }
  var isRevOnly = unit < (AppState.semesterStartUnit || 7);
  if (isRevOnly) {
    AppUI.openModal('ÔN TẬP KIẾN THỨC HK1 — ' + unitPart, '<div class="neo-card" style="background:#f0fdf4;border-color:#16a34a;color:#166534;font-size:13px;font-weight:800;">📚 CHẾ ĐỘ ÔN TẬP TỰ DO (0 VÀNG):<br>• Làm bài thoải mái để ôn từ cũ (0 cần PIN, 0 phạt vào Sổ Đen HK2).<br>• Chỉ các bài từ <b>Unit ' + (AppState.semesterStartUnit || 7) + '</b> trở đi mới tính Vàng &amp; Early Bird HK2!</div>', '#0f766e', '#fff', '<button class="btn btn-green" style="width:100%;" data-act="startFarmNow" data-u="' + unit + '" data-p="' + part + '" data-rev="1">VÀO ÔN TẬP NGAY (0V)</button>');
    return;
  }
  var past = AppState.recentLogs.filter(function (lg) { return (lg.act === 'TEST_L1' || lg.act === 'TEST_FARM') && lg.subj === subj && lg.unit === unitPart; });
  var hasL1 = past.some(function (lg) { return lg.act === 'TEST_L1'; });
  if (!hasL1) {
    AppState.lastL1Unit = { u: unit, p: part };
    var pledgeBox = '<div class="neo-card" style="background:#fffbeb;border:2px solid #d97706;color:#78350f;font-size:13.5px;font-weight:700;line-height:1.5;margin-bottom:10px;">' +
      '🛡️ <b>KIỂM TRA THỰC LỰC LẦN 1 (NGHIÊM TÚC 100%)</b><br>' +
      '1 lượt duy nhất · 0 trợ giúp. Bạn có thể qua mặt màn hình, nhưng không thể qua mặt đề thi trên trường. Hãy làm bằng chính sức mình.</div>';
    var html = pledgeBox + '<input id="s16PinInp" type="password" class="inp" placeholder="Nhập Mã PIN Thi Lần 1 (nếu lớp có yêu cầu)..." autocomplete="off">';
    AppUI.openModal('SẢNH KIỂM TRA L1 — ' + unitPart, html, '#1e3a8a', '#fff', '<button class="btn btn-red" style="width:100%;" data-act="confirmPinL1" data-u="' + unit + '" data-p="' + part + '">✍️ BẮT ĐẦU LÀM BÀI TRUNG THỰC</button>');
  } else {
    var nextAtt = past.length + 1, rateTxt = nextAtt === 2 ? '30% Vàng' : (nextAtt === 3 ? '10% Vàng' : '0 Vàng (Tự luyện)');
    AppUI.openModal('ÔN TẬP L2+ / TỰ LUYỆN — ' + unitPart, '<div style="font-size:14px;font-weight:800;">Lần ' + nextAtt + ' (' + rateTxt + ' — giữ nguyên điểm L1 gốc, mở tự do để ôn lại kiến thức)</div>', '#facc15', '#111', '<button class="btn btn-yellow" style="width:100%;" data-act="startFarmNow" data-u="' + unit + '" data-p="' + part + '">VÀO ÔN TẬP NGAY</button>');
  }
}
