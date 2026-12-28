// =========================================================================
// FILE: js_preview_mode.js | DU AN: TRA BAI CHUA LANH S16 (V16.13.1-PREVIEW)
// MO TA: Che Do Khoi Dong (PREVIEW): HS that chi hoc Flashcard, luu ❤️ Hop
//        Ky Uc, gui 🐞 Bao Loi hien thi & tham quan doc tinh nang (an 100%
//        con so Vang/gia/so luong). Cap tai khoan T1 & T2 vuot khoa full!
// =========================================================================

function isTestBypassIdFE(id) {
  var s = String(id || '').trim().toUpperCase();
  return s === 'T11' || s === 'T1' || s === 'T2';
}

function isStudentPreviewMode() {
  return String(AppState.fleetStatus || '').toUpperCase() === 'PREVIEW' && !isTestBypassIdFE(AppState.studentId);
}

function showPreviewLockedNotice(featName) {
  var lb = featName ? ('[' + featName + ']') : 'Tính năng này';
  AppUI.toast('📚 Chế Độ Khởi Động: ' + lb + ' sẽ mở khóa ngày Khai Trương! Hiện tại bạn hãy học Flashcard, lưu ❤️ Ký Ức & tham quan làm quen nhé!', 4200);
}

function renderPreviewHeroHtml() {
  var isPrevFleet = String(AppState.fleetStatus || '').toUpperCase() === 'PREVIEW';
  if (!isPrevFleet) return '';
  if (isTestBypassIdFE(AppState.studentId)) {
    return '<div class="neo-card" style="background:#3b0764;color:#fef08a;border-color:#111;padding:9px 12px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '<div style="font-size:13px;font-weight:900;">🧪 CHẾ ĐỘ TEST ĐẶC QUYỀN [' + escapeHtml(AppState.studentId) + ']: Bạn đang mở FULL 100% tính năng • Học sinh thật đang ở [KHỞI ĐỘNG — CHỈ FLASHCARD] &amp; không thấy tài khoản này!</div></div>';
  }
  var doneC = parseInt(AppState.previewDoneCount, 10) || 0;
  return '<div class="neo-card" style="background:linear-gradient(135deg,#eff6ff 0%,#fef9c3 100%);border:3.5px solid #2563eb;box-shadow:5px 5px 0 #111;margin-bottom:12px;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
      '<span class="pill" style="background:#2563eb;color:#fff;">🚀 CHẾ ĐỘ KHỞI ĐỘNG APP MỚI</span>' +
      '<span class="pill" style="background:#16a34a;color:#fff;">🌟 Tiên Phong Khai Mở: Đã ôn ' + doneC + ' bài Flashcard</span>' +
    '</div>' +
    '<div style="font-size:13.5px;font-weight:800;color:#1e293b;line-height:1.5;margin-bottom:10px;">Thầy Tiến đang mở trước <b>Tàng Kinh Các (Flashcard)</b>, <b>❤️ Hộp Ký Ức</b> và <b>🐞 Báo Lỗi Hiển Thị</b> để cả lớp học từ mới &amp; tham quan làm quen giao diện. Toàn bộ Vàng, Chợ Đen, Rương &amp; Phòng Thi đang niêm phong an toàn chờ ngày Khai Trương!</div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
      '<button class="btn btn-blue" style="flex:2;min-width:190px;padding:12px;font-size:15px;" data-act="goPreviewFc">📚 VÀO HỌC FLASHCARD NGAY</button>' +
      '<button class="btn btn-yellow" style="flex:1;min-width:130px;padding:12px;" data-act="openMarket">👀 THAM QUAN CHỢ ĐEN</button>' +
    '</div></div>';
}

function renderPreviewLockedBlackbookModal() {
  var html = '<div class="neo-card" style="background:#fef2f2;border-color:#dc2626;color:#991b1b;font-size:14px;font-weight:800;line-height:1.6;">' +
    '⚖️ <b>GIỚI THIỆU HÌNH BỘ (SỔ ĐEN) — SẮP KHAI MỞ:</b><br>' +
    '• Khi App Khai Trương chính thức, các từ gõ sai ở Thi Lần 1 sẽ lưu tại đây.<br>' +
    '• Trong Phòng Phục Thù: gõ ĐÚNG được xóa từ vĩnh viễn &amp; nhận thưởng; gõ SAI sẽ <b>bị phạt trừ Vàng</b> nên phải ôn thật kỹ thẻ trước khi thi (hoặc mua <b>🛡️ Hộ Thể Kim Chung</b> để đỡ đòn)!<br>' +
    '• Hiện tại Sổ Đen đang niêm phong an toàn — bạn hãy tranh thủ học thuộc sạch từ mới ở <b>Flashcard</b> trước nhé!</div>';
  AppUI.openModal('⚖️ THAM QUAN: HÌNH BỘ (SẮP KHAI MỞ)', html, '#111', '#facc15', '<button class="btn btn-blue" style="width:100%;" data-act="goPreviewFc">📚 QUAY VỀ HỌC FLASHCARD</button>');
}

function renderPreviewLockedBaloModal() {
  var html = '<div class="neo-card" style="background:#faf5ff;border-color:#7c3aed;color:#581c87;font-size:14px;font-weight:800;line-height:1.6;">' +
    (typeof s16ArtImg === 'function' ? s16ArtImg('ic_balo', 'sub-ic-sm', 'Balo', '') + ' ' : '') + '<b>GIỚI THIỆU BALO HÀNH TRANG — SẮP KHAI MỞ:</b><br>' +
    '• Nơi cất giữ toàn bộ Pháp Bảo, Bùa Ngũ Hành, Gương Tiền Tri, Linh Đan Tụ Khí và Chìa Khóa Rương sau ngày Khai Trương.<br>' +
    '• Hiện tại kho vật phẩm đang đóng băng — bạn có thể ghé <b>Chợ Đen</b> bấm nút <b>[XEM]</b> để đọc trước công năng từng món nhé!</div>';
  AppUI.openModal('THAM QUAN: BALO HÀNH TRANG', html, '#7c3aed', '#fff', '<button class="btn btn-yellow" style="width:100%;" data-act="openMarket">👀 THAM QUAN CHỢ ĐEN</button>', 'ic_balo');
}

function previewPriceBadgeHtml() {
  return '<span class="pill" style="background:#f1f5f9;color:#475569;border-color:#94a3b8;">🔒 Công bố ngày Khai Trương</span>';
}

function scrubPreviewGold_(raw) {
  var s = String(raw || '');
  if (!isStudentPreviewMode()) return s;
  s = s.replace(/\(\s*(?:chỉ\s*|cọc\s*|trị giá\s*|giá\s*|thêm tới\s*|tới\s*)?[+\-~]?\d[\d.,]*\s*(?:k|K)?\s*(?:[–\-→]\s*[+\-~]?\d[\d.,]*\s*(?:k|K)?)?\s*(?:Vàng|VÀNG|vàng|V)(?:\/[a-zA-ZÀ-ỹ0-9]+)?\s*\)/g, '');
  s = s.replace(/(?:chỉ\s*(?:còn\s*)?|tới\s*|từ\s*|thêm\s*|rút\s*|mất\s*|nhận\s*|bỏ\s*|trị giá\s*|giá\s*|lên\s*|cọc\s*)?[+\-~]?\d[\d.,]*\s*(?:k|K)?\s*(?:[–\-→]\s*[+\-~]?\d[\d.,]*\s*(?:k|K)?)?\s*(?:Vàng|VÀNG|vàng|V\b)(?:\/[a-zA-ZÀ-ỹ0-9]+)?/g, 'Vàng thưởng');
  s = s.replace(/\(\s*\)/g, '').replace(/\s+([.,!?;:])/g, '$1').replace(/\s{2,}/g, ' ').trim();
  return s;
}

function renderPreviewEducateCardHtml() {
  var item = function (borderC, titleC, titleTxt, bodyHtml) {
    return '<details class="note-acc-item" style="border-left:7px solid ' + borderC + ';">' +
      '<summary class="note-acc-sum" style="color:' + titleC + ';">' +
        '<span>' + titleTxt + '</span>' +
        '<span class="pill" style="background:' + borderC + ';color:#fff;font-size:10.5px;flex-shrink:0;">▼ XEM THÊM</span>' +
      '</summary>' +
      '<div style="margin-top:8px;padding-top:7px;border-top:1.5px dashed #cbd5e1;font-size:13px;font-weight:700;color:#1e293b;line-height:1.6;">' + bodyHtml + '</div></details>';
  };
  return '<div class="neo-card" style="background:linear-gradient(160deg,#eff6ff 0%,#fefce8 100%);border:3.5px solid #2563eb;box-shadow:5px 5px 0 #111;">' +
    '<div style="font-weight:900;font-size:15.5px;color:#1d4ed8;margin-bottom:4px;">📜 GHI CHÚ TỪ THÁI PHÓ — KHÁM PHÁ 5 NÂNG CẤP SIÊU HOT CỦA APP S16</div>' +
    '<div style="font-size:12.5px;font-weight:800;color:#475569;margin-bottom:9px;">Xếp từ <b>HẤP DẪN NHẤT → THIẾT THỰC NHẤT</b> — bấm <b>[▼ XEM THÊM]</b> ở từng mục để nắm trước toàn bộ bí kíp săn quà &amp; lên Top ngày Khai Trương!</div>' +

    item('#d97706', '#9a3412', '1. 🎁 RƯƠNG BÁU 3 TẦNG · CHÌA KHÓA · VIP LẤP LÁNH &amp; 3 BỘ COMBO KIM CƯƠNG',
      '• <b>3 Loại Rương · 1 Chìa Khóa:</b> 🟢 <b>Rương Chuyên Cần</b> (mở miễn phí mỗi ngày khi chăm học) · 🟡 <b>Rương Nhiệm Vụ</b> (mở bằng 🗝️ Chìa Khóa Hoàng Gia, VIP càng cao % đồ Hiếm càng lớn, <b>VIP 3 xóa sạch 0% ô cơ bản!</b>) · 👑 <b>Rương Hoàng Gia VIP</b> (Phú Hào VIP 2 &amp; Đế Vương VIP 3 — 0 cần Chìa, nổ 2–3 siêu phẩm!).<br>' +
      '• <b>3 Gói VIP đẳng cấp:</b> Giảm thẳng <b>-15% / -25% / -35%</b> toàn Chợ Đen, giảm phí Đột Kích, tặng Gương Tiền Tri, mở khóa đồ Chí Tôn &amp; khung Sảnh phát sáng.<br>' +
      '• <b>3 Bộ Combo Kim Cương:</b> 🔥 <i>Bộ Săn Điểm 10</i> (Thi L1) · ⚖️ <i>Bộ Khắc Tinh Sổ Đen</i> (Hình Bộ) · ⚔️ <i>Bộ Bất Bại Võ Lâm</i> (PvP) — dùng lẻ đã mạnh, ráp đủ bộ bật Siêu Hiệu Ứng!<br>' +
      '• <b>Giờ Vàng Flash Sale (17h30 &amp; 19h30):</b> Mỗi khung giờ giảm sốc 3 món (-35% → -45%) · <b>🎁 Mua đồ tặng bạn thân</b> · <b>💰 Bán lại đồ dư Balo</b>.') +

    item('#7c3aed', '#581c87', '2. 🏺 TỤ BẢO BỒN · ĐỘT KÍCH PHÁ KHO · VÕ LÂM PvP &amp; SỰ KIỆN TẾT',
      '• <b>🏺 Tụ Bảo Bồn Hoàng Gia:</b> Ngân khố chung của cả khối tự phình to mỗi ngày — giải đúng 100% từ vựng Đột Kích phá khóa để rinh giải lớn &amp; ghi tên vào <b>🏆 Top 3 Đại Hiệp Phá Kho</b> (xem dòng tiền tại <i>📜 Sổ Kê Khai Lộc Khố</i>).<br>' +
      '• <b>🎫 Kim Bảng Thiên Cơ (00–99):</b> Chốt cặp số may mắn (cuống vé vàng hiển thị ngay), cuối tuần Thầy Tiến quay số chia Quỹ thưởng.<br>' +
      '• <b>⚔️ Võ Lâm Công–Thủ:</b> Khiên thủ (<i>Bùa Bình An, Chiến Giáp Đế Vương 14N, Phản Chấn 7N, Kim — Cang Phản Phệ</i>) · Bùa công &amp; soi (<i>Phá Giáp Hỏa Tiễn, Kim — Châm Trích Lộc, Thủy — Kính soi mặt, Mật Thám 2 chiều, Song Tu, Cứu Viện, Lôi Đài 1v1, Mưa Lì Xì, Loa Phường 3 tầng chớp nháy</i>).<br>' +
      '• <b>Bảng 2 Cột Trực Tiếp</b> (Bản Tin Hóng Hớt + SOS Live &amp; Mật Án) · <b>🧧 Sự Kiện Tết</b> (Hái Lộc mỗi ngày, Pháo Hoa, Bao Lì Xì).') +

    item('#ea580c', '#c2410c', '3. 🔥 PHÒNG THI L1 · DÀN BÙA SĂN ĐIỂM 10 &amp; BÀN PHÍM ẢO PRO',
      '• <b>Ôn HK1 (Unit 1–6, nền trắng)</b> hoàn toàn tự do · <b>Thi L1 HK2 (Unit 7+, nền đỏ)</b> có thưởng nộp sớm <b>Early Bird</b> &amp; hiệu ứng <b>🔥 Cháy Combo Streak</b>.<br>' +
      '• <b>Dàn Bùa Phòng Thi đỉnh cao:</b> <i>🔮 Gương Tiền Tri</i> (soi nháp 100% đề trước khi thi) · <i>❄️ Bùa Ngưng Đọng</i> (giữ nguyên thứ tự câu vừa soi) · <i>🍵 Linh Đan Tụ Khí</i> (25p Linh Vệ Sĩ 100% cộng dương &amp; x2 Combo) · <i>🏅 Kim — Bài Trạng Nguyên</i> · <i>🔥 Hỏa — Phụng Liên Trảm</i> · <i>⏳ Thổ — Sơn Định Thời (+45s)</i>.<br>' +
      '• <b>Bàn phím ảo Pro (0ms Mobile &amp; PC):</b> Chạm chèn con trỏ sửa tại bất kỳ vị trí nào bằng <b>◀ ▶ ⌫ LÙI DEL ⌦</b> · <b>🛡️ Cẩm Y Vệ</b> chống rời tab/Alt+Tab.') +

    item('#dc2626', '#991b1b', '4. ⚖️ HÌNH BỘ PHỤC THÙ NGHIÊM KHẮC &amp; 👻 SỔ TAY THÙ VẶT THÁI PHÓ',
      '• <b>Luật Hình Bộ mới:</b> Tồn &ge; 5 từ sai mới bắt đầu tính Thuế hàng ngày. Khi vào Phòng Phục Thù: gõ ĐÚNG được xóa vĩnh viễn + nhận thưởng; <b>gõ SAI bị phạt trừ Vàng</b> nên phải ôn thật kỹ thẻ trước khi thi!<br>' +
      '• <b>Dàn Bùa Cứu Sổ Đen:</b> <i>🛡️ Hộ Thể Kim Chung</i> (đỡ 3 đòn sai) · <i>🔍 Kính Lúp</i> · <i>👁️ Thiên Nhãn</i> · <i>❄️ Hoãn Thuế 72h</i> · <i>📜 Thánh Chỉ Ân Xá</i> · <i>👑 Sắc Lệnh Đại Xá</i>.<br>' +
      '• <b>👻 Sổ Tay Thù Vặt:</b> Dùng Thánh Chỉ / Đại Xá cắt thuế ngay nhưng sau <b>2–5 lần đăng nhập</b> Thái Phó sẽ bất ngờ khảo bài lại (chỉ được xin khất 1 lần; gõ sai văng ngược lại Hình Bộ!).') +

    item('#16a34a', '#166534', '5. 📚 TÀNG KINH CÁC FLASHCARD · ❤️ KÝ ỨC &amp; 6 NÚT TIỆN ÍCH MOBILE (ĐANG MỞ)',
      '• <b>Tàng Kinh Các (Flashcard mới):</b> Mặt trước Tiếng Anh rõ nét, Word Form tách nghĩa chuẩn từng dòng, Giới từ ghép thẳng vào câu, nghe loa <b>🇬🇧 UK / 🇺🇸 US</b>, thả tim <b>❤️</b> lưu vào <b>Hộp Ký Ức</b> ôn riêng.<br>' +
      '• <b>Thanh 6 nút trên đầu (tối ưu điện thoại):</b> <b>🎓 PH</b> (Cổng Phụ Huynh, Học Bạ IELTS &amp; chụp ảnh vở Viết Phạt cho <b>AI tự chấm</b>) · <b>🎒 BALO</b> · <b>✉️ THƯ</b> · <b>🐞 LỖI</b> (đang mở — báo lỗi có mục <i>Lỗi khác</i> tự nhập!) · <b>🌿 LITE</b> (siêu nhẹ cho máy yếu) · <b>🚪 THOÁT</b>.') +

    '<div style="background:#fef9c3;border:2px dashed #d97706;border-radius:9px;padding:8px 10px;text-align:center;margin-top:8px;">' +
      '<button class="btn btn-yellow" style="width:100%;font-size:13.5px;" data-act="openBaoBai">📖 MỞ CẨM NANG HƯỚNG DẪN THAO TÁC FULL A–Z</button>' +
    '</div></div>';
}
