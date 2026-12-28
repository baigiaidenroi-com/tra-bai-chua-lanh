// FILE: 04_Rules_Catalog.gs | S16 V10.0-P1 (Global_Rules 8 Ngan Khoa Hoc)
// MO TA: Phan nhom toan bo gia vat pham, VIP 1-3, Dac quyen, Boss Tu Bao Bon,
//        Su kien Tet & Ngan 0 (CHUA CHOT — CAN DUYET) noi bat tren Admin Tab 3.
var RulesS16 = (function () {
  var GROUPS = [
    {
      id: 'G0_HK2_PENDING', title: '0. CHƯA CHỐT — CẦN THẦY DUYỆT (HK2 & QUY ĐỔI)', icon: 'fa-triangle-exclamation', color: '#dc2626', pending: true,
      items: [
        ['HK2_WELCOME_POS_GOLD', '[CHƯA CHỐT] Lì Xì Khai Xuân HS Dương Vàng', 'num', 4000, 0, 50000, 500, 'Vàng'],
        ['HK2_AMNESTY_STG1_GOLD', '[CHƯA CHỐT] Hoàn Lương Âm Vàng — Chặng 1 (FC U7)', 'num', 1500, 0, 20000, 500, 'Vàng'],
        ['HK2_AMNESTY_STG2_GOLD', '[CHƯA CHỐT] Hoàn Lương Âm Vàng — Chặng 2 (Thi L1 U7)', 'num', 2500, 0, 20000, 500, 'Vàng'],
        ['HK2_AMNESTY_STG3_GOLD', '[CHƯA CHỐT] Hoàn Lương Âm Vàng — Chặng 3 (3 ngày)', 'num', 2000, 0, 20000, 500, 'Vàng'],
        ['EXCHANGE_GOLD_PER_1K_VND', '[CHƯA CHỐT] Tỷ giá dự kiến (số Vàng = 1.000 VNĐ)', 'num', 5000, 1000, 20000, 500, 'V/1kđ'],
        ['BUG_BOUNTY_GOLD', '[CHƯA CHỐT] Thưởng nóng Thợ Săn Lỗi 1 Chạm', 'num', 5000, 0, 30000, 500, 'Vàng']
      ]
    },
    {
      id: 'G1_STUDY', title: '1. Kinh Tế Học Tập & Thi Cử', icon: 'fa-coins', color: '#16a34a',
      items: [
        ['BASE_GOLD_CORRECT', 'Vàng / 1 câu đúng (Base L1)', 'num', 200, 10, 2000, 10, 'Vàng'],
        ['DAILY_ATTENDANCE', 'Thưởng Điểm danh ngày', 'num', 500, 0, 3000, 50, 'Vàng'],
        ['FLASHCARD_REWARD', 'Thưởng Lật Thẻ lần đầu (Unit HK2)', 'num', 1000, 0, 5000, 100, 'Vàng'],
        ['EARLY_BIRD_GOLD', 'Thưởng Early Bird (Nộp sớm)', 'num', 1500, 0, 5000, 100, 'Vàng'],
        ['EARLY_BIRD_HOURS', 'Số giờ nộp sớm đạt Early Bird', 'num', 24, 1, 168, 1, 'Giờ'],
        ['EARLY_BIRD_MIN_SCORE', 'Điểm sàn đạt Early Bird', 'num', 8, 5, 10, 0.5, 'Điểm'],
        ['MULTI_ATTEMPT_1', 'Hệ số Vàng Lần 1', 'num', 1.0, 0.1, 2, 0.1, 'x'],
        ['MULTI_ATTEMPT_2', 'Hệ số Vàng Lần 2', 'num', 0.3, 0, 1, 0.05, 'x'],
        ['MULTI_ATTEMPT_3', 'Hệ số Vàng Lần 3', 'num', 0.1, 0, 1, 0.05, 'x'],
        ['MAX_DAILY_FARM', 'Trần Farm L2-L3 / ngày', 'num', 1000, 0, 5000, 100, 'Vàng'],
        ['COMBO_MOC_3', 'Thưởng mốc Combo 3', 'num', 20, 0, 500, 10, 'Vàng'],
        ['COMBO_MOC_5', 'Thưởng mốc Combo 5', 'num', 50, 0, 500, 10, 'Vàng'],
        ['COMBO_MOC_8', 'Thưởng mốc Combo 8', 'num', 50, 0, 500, 10, 'Vàng'],
        ['COMBO_MOC_9', 'Thưởng mốc Combo 9', 'num', 100, 0, 1000, 10, 'Vàng'],
        ['COMBO_MOC_10', 'Thưởng mốc Combo 10', 'num', 300, 0, 2000, 50, 'Vàng']
      ]
    },
    {
      id: 'G2_DISCIPLINE', title: '2. Kỷ Luật Phòng Thi & Chống Phạt Oan', icon: 'fa-shield-halved', color: '#b91c1c',
      items: [
        ['TU_HUYET_GATE_ON', 'Bật Bình Phong Tử Huyệt 5 giây trước khi vào Sảnh (0=Vào thẳng)', 'bool', 0, 0, 1, 1, 'Bật/Tắt'],
        ['TAB_AWAY_MIN_SEC', 'Ngưỡng rời màn hình an toàn (chống tắt màn hình oan)', 'num', 4.5, 2, 15, 0.5, 'Giây'],
        ['PENALTY_SPAM_SPEED', 'Ngưỡng Spam tốc độ Test', 'num', 1.5, 0.5, 5, 0.1, 's/câu'],
        ['FC_MIN_SEC_PER_CARD', 'Ngưỡng Spam Flashcard', 'num', 2.5, 0.5, 10, 0.5, 's/thẻ'],
        ['FC_SPAM_PENALTY', 'Phạt Spam Flashcard lần 3', 'num', -1000, -5000, 0, 100, 'Vàng'],
        ['PENALTY_LEAVE_TAB_1', 'Tỷ lệ trừ Vàng rời Tab L1-2', 'num', 0.5, 0, 1, 0.1, 'Tỷ lệ'],
        ['PENALTY_LEAVE_TAB_3', 'Phạt rời Tab lần 3 (Hủy bài)', 'num', -300, -3000, 0, 50, 'Vàng'],
        ['NEWBIE_LOCK_ON', 'Bật khóa Tân Thủ đầu Unit', 'bool', 1, 0, 1, 1, 'ON/OFF'],
        ['NEWBIE_LOCK_DAYS', 'Số ngày chỉ học Flashcard đầu Unit', 'num', 5, 0, 14, 1, 'Ngày'],
        ['CURFEW_HOUR', 'Giờ nhắc đi ngủ buổi tối', 'num', 22, 19, 24, 1, 'Giờ'],
        ['LOCK_MARKET_ON_OVERDUE', 'Khóa PvP & Rương khi nợ quá hạn Deadline', 'bool', 1, 0, 1, 1, 'ON/OFF']
      ]
    },
    {
      id: 'G3_BLACKBOOK', title: '3. Hình Bộ, Thuế, Đại Xá & AI Vision', icon: 'fa-scale-balanced', color: '#7c3aed',
      items: [
        ['BLACKBOOK_REWARD_FIX', 'Thưởng sửa đúng 1 từ Hình Bộ', 'num', 150, 0, 1000, 25, 'Vàng'],
        ['BLACKBOOK_PENALTY_WRONG', 'Phạt gõ sai 1 từ Hình Bộ', 'num', -300, -1000, 0, 50, 'Vàng'],
        ['TAX_MIN_WORDS', 'Số từ tồn bắt đầu thu Thuế', 'num', 5, 3, 50, 1, 'Từ'],
        ['TAX_PER_WORD_DAY', 'Tiền Thuế / 1 từ / 1 ngày', 'num', 50, 0, 300, 10, 'Vàng'],
        ['TAX_MAX_DAYS', 'Số ngày truy thu tối đa', 'num', 7, 1, 14, 1, 'Ngày'],
        ['TAX_FLOOR_GOLD', 'Phanh sàn chặn âm ví (ngưng thu thuế)', 'num', 0, -2000, 1000, 100, 'Vàng'],
        ['HEAL_NO_LOSS_ON', 'Bật Chữa Lành 0 mất máu khi ví âm', 'bool', 1, 0, 1, 1, 'ON/OFF'],
        ['HEAL_NO_LOSS_BELOW', 'Ngưỡng ví bật Chữa Lành 0 mất máu', 'num', 0, -2000, 1000, 100, 'Vàng'],
        ['AMNESTY_ON', 'Bật Nhiệm vụ Ân Xá Hoàn Lương', 'bool', 1, 0, 1, 1, 'ON/OFF'],
        ['AMNESTY_TRIGGER_GOLD', 'Mức âm ví đủ điều kiện Ân Xá', 'num', -500, -5000, -100, 100, 'Vàng'],
        ['AMNESTY_BONUS_GOLD', 'Vốn khởi nghiệp tặng thêm sau xóa nợ', 'num', 500, 0, 5000, 100, 'Vàng'],
        ['AMNESTY_COOLDOWN_DAYS', 'Chu kỳ khóa lại Ân Xá Hoàn Lương', 'num', 30, 7, 180, 1, 'Ngày'],
        ['PHAO_TRIGGER_GOLD', 'Ngưỡng ví hỏi Phao Cứu Sinh', 'num', 300, 0, 1500, 50, 'Vàng'],
        ['REVENGE_DAILY_LIMIT', 'Số lượt Phục Thù miễn phí / ngày', 'num', 1, 1, 5, 1, 'Lượt'],
        ['SP_DAIXA_COST', 'Giá Sắc Lệnh Đại Xá (quét 100% Sổ Đen sang Sổ Thù Vặt)', 'num', 25000, 5000, 100000, 1000, 'Vàng'],
        ['PENALTY_AI_SELF_ON', 'Bật HS tự nộp ảnh viết phạt (AI chấm)', 'bool', 1, 0, 1, 1, 'ON/OFF'],
        ['PENALTY_REQ_COUNT', 'Số dòng/lần bắt buộc chép mỗi từ phạt', 'num', 5, 1, 20, 1, 'Lần'],
        ['PENALTY_SUBMIT_MAX_DAY', 'Giới hạn lượt HS tự nộp ảnh phạt / ngày', 'num', 3, 1, 10, 1, 'Lượt'],
        ['PENALTY_STRICTNESS', 'Độ gắt AI chấm viết tay (1=Hợp lý, 2=Nghiêm khắc)', 'num', 1, 1, 2, 1, 'Mức']
      ]
    },
    {
      id: 'G4_BASIC_ITEMS', title: '4. Linh Dược, Vật Phẩm Cơ Bản & Upsale Nóng', icon: 'fa-flask', color: '#2563eb',
      items: [
        ['ITM1_ON', 'Mở bán Gương Tiền Tri', 'bool', 1, 0, 1, 1, 'ON/OFF'],
        ['ITM1_COST', 'Giá Gương Tiền Tri Soi Đề', 'num', 2000, 100, 20000, 100, 'Vàng'],
        ['ITM1_MAX_DAY', 'Max Gương Tiền Tri / ngày', 'num', 3, 1, 20, 1, 'Cái'],
        ['ITM4_COST', 'Giá Bùa Ngưng Đọng (Upsale giữ thứ tự đề)', 'num', 4000, 500, 25000, 500, 'Vàng'],
        ['ITM2_ON', 'Mở bán Linh Đan Tụ Khí (Tăng Lực Hỏa Tốc)', 'bool', 1, 0, 1, 1, 'ON/OFF'],
        ['ITM2_COST', 'Giá Linh Đan Tụ Khí (Hiệu lực theo phút)', 'num', 4500, 500, 30000, 500, 'Vàng'],
        ['ELIXIR_MINS', 'Thời lượng hiệu lực Linh Đan Tụ Khí', 'num', 25, 10, 60, 5, 'Phút'],
        ['ITM2_FARM_BONUS', 'Trần thưởng cộng thêm tối đa / bài (Linh Đan)', 'num', 2500, 500, 10000, 100, 'Vàng'],
        ['ITM3_ON', 'Mở bán Hộ Thể Kim Chung', 'bool', 1, 0, 1, 1, 'ON/OFF'],
        ['ITM3_COST', 'Giá Hộ Thể Kim Chung (3 đòn Hình Bộ)', 'num', 1000, 100, 10000, 100, 'Vàng'],
        ['ITM3_HITS', 'Số đòn đỡ của Kim Chung', 'num', 3, 1, 10, 1, 'Đòn'],
        ['ITM5_ON', 'Mở bán Thánh Chỉ Ân Xá (3 từ)', 'bool', 1, 0, 1, 1, 'ON/OFF'],
        ['ITM5_COST', 'Giá Thánh Chỉ Ân Xá', 'num', 5000, 500, 30000, 500, 'Vàng'],
        ['ITM5_WORDS', 'Số từ tạm xóa của Thánh Chỉ', 'num', 3, 1, 10, 1, 'Từ'],
        ['LOUPE_COST', 'Giá Kính Lúp Học Giả (Gợi ý không giới hạn)', 'num', 800, 100, 5000, 100, 'Vàng'],
        ['STREAK_FIX_COST', 'Giá Bùa Vá Chuỗi Ngày', 'num', 1500, 200, 10000, 100, 'Vàng'],
        ['UPSALE_COMBO_COST', 'Giá Upsale nóng: Cấp Cứu Chuỗi Combo trong thi', 'num', 3200, 500, 20000, 100, 'Vàng'],
        ['UPSALE_TIME_COST', 'Giá Upsale nóng: Định Thời Cấp Tốc (+45s)', 'num', 2500, 500, 15000, 100, 'Vàng'],
        ['UPSALE_SHIELD_COST', 'Giá Upsale nóng: Kim Chung Khẩn Cấp (3 đòn)', 'num', 1600, 300, 10000, 100, 'Vàng'],
        ['GHOST_REWARD', 'Thưởng trả bài Sổ Thù Vặt đúng', 'num', 100, 0, 1000, 50, 'Vàng']
      ]
    },
    {
      id: 'G5_NGU_HANH', title: '5. PvP Công–Thủ, Bùa Bình An 3 Gói & Mật Thám', icon: 'fa-yin-yang', color: '#b45309',
      items: [
        ['PVP_MASTER_ON', 'Bật toàn bộ Bùa Ngũ Hành & PvP', 'bool', 1, 0, 1, 1, 'ON/OFF'],
        ['PVP_PROTECT_MIN_GOLD', 'Sàn ví Bảo Hộ (cấm hút dưới mức này)', 'num', 10000, 500, 50000, 500, 'Vàng'],
        ['PVP_MAX_HITS_PROTECT', 'Số đòn trúng/ngày kích hoạt Kim Thân Hộ Pháp 12h', 'num', 2, 1, 5, 1, 'Đòn'],
        ['PVP_SHIELD_AUTO_HOURS', 'Giờ Miễn Chiến tự động sau chạm ngưỡng đòn', 'num', 12, 6, 72, 6, 'Giờ'],
        ['PVP_PAIR_LOCK_HOURS', 'Giờ Khóa Cặp (chống 2 bạn bơm nhau)', 'num', 72, 12, 168, 12, 'Giờ'],
        ['PVP_MAX_CAST_DAY', 'Trần ném bùa PvP / người / ngày', 'num', 5, 1, 15, 1, 'Lượt'],
        ['PVP_TAX_BURN_PCT', 'Thuế Triều Đình đốt Vàng (%)', 'num', 20, 5, 50, 5, '%'],
        ['PVP_HOCUS_PROTECT_SCORE', 'Điểm L1 đạt Kim Thân Học Bá chặn hút', 'num', 9.5, 8, 10, 0.5, 'Điểm'],
        ['PEACE_1D_COST', '[HỘ MỆNH] Bùa Bình An 24h (2 lớp giáp)', 'num', 3500, 500, 20000, 500, 'Vàng'],
        ['PEACE_3D_COST', '[HỘ MỆNH] Bùa Bình An 3 Ngày (3 lớp giáp)', 'num', 8500, 1000, 40000, 500, 'Vàng'],
        ['PEACE_7D_COST', '[HỘ MỆNH] Bùa Bình An 7 Ngày (4 lớp giáp)', 'num', 16000, 2000, 60000, 1000, 'Vàng'],
        ['SP_BREAK_COST', '[CÔNG VIP] Phá Giáp Hỏa Tiễn (60% xuyên Bình An)', 'num', 5500, 1000, 30000, 500, 'Vàng'],
        ['SP_SPY_CHECK_COST', '[MẬT THÁM] Kiểm tra nạn nhân đã soi mặt mình chưa', 'num', 1200, 200, 10000, 200, 'Vàng'],
        ['SP_WIPE_TRACE_COST', '[MẬT THÁM] Xóa dấu vết mật án 24h', 'num', 3000, 500, 20000, 500, 'Vàng'],
        ['SP_REFLECT7D_COST', '[PHÚ HÀO] Phản Chấn Kim Cang 7 Ngày (không giới hạn)', 'num', 18000, 3000, 80000, 1000, 'Vàng'],
        ['SP_KIM1_ON', '[KIM] Bật Kim Châm Trích Lộc', 'bool', 1, 0, 1, 1, 'ON/OFF'],
        ['SP_KIM1_COST', '[KIM] Giá Kim Châm Trích Lộc', 'num', 2500, 200, 15000, 100, 'Vàng'],
        ['SP_KIM1_PCT', '[KIM] Tỷ lệ % ví đối thủ bị trích', 'num', 4, 2, 15, 1, '%'],
        ['SP_KIM1_MIN', '[KIM] Mức trích tối thiểu', 'num', 1500, 100, 5000, 100, 'Vàng'],
        ['SP_KIM1_MAX', '[KIM] Trần trích tối đa', 'num', 4500, 500, 15000, 500, 'Vàng'],
        ['SP_KIM2_ON', '[KIM] Bật Kim Cang Phản Phệ (1 lần)', 'bool', 1, 0, 1, 1, 'ON/OFF'],
        ['SP_KIM2_COST', '[KIM] Giá Kim Cang Phản Phệ', 'num', 1800, 200, 10000, 100, 'Vàng'],
        ['SP_KIM2_REFLECT', '[KIM] Vàng hút ngược kẻ đánh lén', 'num', 2000, 200, 8000, 100, 'Vàng'],
        ['SP_KIM3_ON', '[KIM] Bật Kim Bài Trạng Nguyên (Cam kết L1)', 'bool', 1, 0, 1, 1, 'ON/OFF'],
        ['SP_KIM3_COST', '[KIM] Giá Kim Bài Trạng Nguyên', 'num', 1500, 200, 10000, 100, 'Vàng'],
        ['SP_KIM3_MIN_SCORE', '[KIM] Điểm L1 đạt chuẩn Trạng Nguyên', 'num', 9.5, 8, 10, 0.5, 'Điểm'],
        ['SP_KIM3_MAX_BONUS', '[KIM] Trần thưởng x2 Combo Trạng Nguyên', 'num', 2200, 500, 6000, 100, 'Vàng'],
        ['SP_MOC1_ON', '[MỘC] Bật Mộc Liên Song Tu', 'bool', 1, 0, 1, 1, 'ON/OFF'],
        ['SP_MOC1_COST', '[MỘC] Giá Mộc Liên Song Tu', 'num', 1500, 200, 10000, 100, 'Vàng'],
        ['SP_MOC1_HOURS', '[MỘC] Thời hạn khế ước Song Tu', 'num', 48, 24, 168, 12, 'Giờ'],
        ['SP_MOC1_BONUS', '[MỘC] Hoàn thưởng mỗi bạn khi cả 2 đạt', 'num', 500, 0, 2000, 100, 'Vàng'],
        ['SP_MOC2_ON', '[MỘC] Bật Mộc Diệp Cứu Viện', 'bool', 1, 0, 1, 1, 'ON/OFF'],
        ['SP_MOC2_COST', '[MỘC] Giá Mộc Diệp Cứu Viện', 'num', 1000, 100, 5000, 100, 'Vàng'],
        ['SP_MOC2_REFUND', '[MỘC] Hoàn thưởng khi bạn diệt >=3 từ', 'num', 500, 0, 2000, 100, 'Vàng'],
        ['SP_MOC3_ON', '[MỘC] Bật Mộc Linh Khai Ngục (ẩn nếu =0)', 'bool', 0, 0, 1, 1, 'ON/OFF'],
        ['SP_MOC3_COST', '[MỘC] Giá Mộc Linh Khai Ngục', 'num', 1200, 200, 5000, 100, 'Vàng'],
        ['SP_THUY1_ON', '[THỦY] Bật Thủy Kính Chiếu Yêu (Soi mặt)', 'bool', 1, 0, 1, 1, 'ON/OFF'],
        ['SP_THUY1_COST', '[THỦY] Giá Thủy Kính Chiếu Yêu', 'num', 1500, 200, 10000, 100, 'Vàng'],
        ['SP_THUY1_HOURS', '[THỦY] Tầm quét mật án gần nhất', 'num', 72, 24, 168, 12, 'Giờ'],
        ['SP_THUY2_ON', '[THỦY] Bật Thủy Nguyệt Thiên Nhãn', 'bool', 1, 0, 1, 1, 'ON/OFF'],
        ['SP_THUY2_COST', '[THỦY] Giá Thủy Nguyệt Thiên Nhãn', 'num', 1200, 200, 8000, 100, 'Vàng'],
        ['SP_THUY2_USES', '[THỦY] Số lượt soi khung chữ / 1 bùa', 'num', 3, 1, 10, 1, 'Lượt'],
        ['SP_THUY3_ON', '[THỦY] Bật Thủy Băng Hoãn Thuế', 'bool', 1, 0, 1, 1, 'ON/OFF'],
        ['SP_THUY3_COST', '[THỦY] Giá Thủy Băng Hoãn Thuế', 'num', 1500, 200, 8000, 100, 'Vàng'],
        ['SP_THUY3_HOURS', '[THỦY] Số giờ đóng băng Thuế Hình Bộ', 'num', 72, 24, 168, 24, 'Giờ'],
        ['SP_HOA1_ON', '[HỎA] Bật Hỏa Tiễn Chiến Thư (Lôi Đài 1v1)', 'bool', 1, 0, 1, 1, 'ON/OFF'],
        ['SP_HOA1_COST', '[HỎA] Tiền cọc người gửi Chiến Thư (50-50)', 'num', 2000, 300, 15000, 100, 'Vàng'],
        ['SP_HOA1_JOIN', '[HỎA] Tiền cọc đối thủ nhận kèo (50-50)', 'num', 2000, 300, 15000, 100, 'Vàng'],
        ['SP_HOA1_PRIZE', '[HỎA] Giải thưởng người thắng 1v1', 'num', 3400, 500, 25000, 100, 'Vàng'],
        ['SP_HOA1_WORDS', '[HỎA] Số từ thi đồng đề 1v1', 'num', 5, 3, 10, 1, 'Từ'],
        ['SP_HOA2_ON', '[HỎA] Bật Hỏa Phụng Liên Trảm (Giữ Combo)', 'bool', 1, 0, 1, 1, 'ON/OFF'],
        ['SP_HOA2_COST', '[HỎA] Giá Hỏa Phụng Liên Trảm', 'num', 2000, 200, 10000, 100, 'Vàng'],
        ['SP_HOA3_ON', '[HỎA] Bật Loa Phường Hoàng Kim', 'bool', 1, 0, 1, 1, 'ON/OFF'],
        ['SP_HOA3_COST', '[HỎA] Giá Loa Phường Hoàng Kim', 'num', 5000, 500, 25000, 500, 'Vàng'],
        ['SP_HOA3_HOURS', '[HỎA] Thời gian ghim Loa Phường', 'num', 48, 6, 72, 6, 'Giờ'],
        ['SP_THO1_ON', '[THỔ] Bật Thổ Độn Miễn Chiến (cũ)', 'bool', 1, 0, 1, 1, 'ON/OFF'],
        ['SP_THO1_COST', '[THỔ] Giá Thổ Độn Miễn Chiến', 'num', 3500, 500, 15000, 500, 'Vàng'],
        ['SP_THO1_HOURS', '[THỔ] Thời hạn Khiên Miễn Chiến', 'num', 48, 12, 120, 12, 'Giờ'],
        ['SP_THO2_ON', '[THỔ] Bật Biến Hình Pet (ẩn nếu =0)', 'bool', 0, 0, 1, 1, 'ON/OFF'],
        ['SP_THO2_COST', '[THỔ] Giá Biến Hình Pet', 'num', 1000, 100, 5000, 100, 'Vàng'],
        ['SP_THO2_HOURS', '[THỔ] Thời hạn Biến Hình Pet', 'num', 24, 6, 72, 6, 'Giờ'],
        ['SP_THO3_ON', '[THỔ] Bật Thổ Sơn Định Thời (+45s)', 'bool', 1, 0, 1, 1, 'ON/OFF'],
        ['SP_THO3_COST', '[THỔ] Giá Thổ Sơn Định Thời', 'num', 1500, 200, 10000, 100, 'Vàng'],
        ['SP_THO3_ADD_SEC', '[THỔ] Số giây cộng thêm mỗi lần dùng', 'num', 45, 15, 120, 5, 'Giây']
      ]
    },
    {
      id: 'G6_VIP_PERKS', title: '6. Gói VIP Đế Vương (1-2-3), Flash Sale & 6 Đặc Quyền', icon: 'fa-crown', color: '#db2777',
      items: [
        ['VIP1_COST', '[VIP 1] Phí Ấn Tín Đồng (30 ngày)', 'num', 12000, 1000, 100000, 1000, 'Vàng'],
        ['VIP1_DISC_PCT', '[VIP 1] % Giảm giá toàn Chợ Đen', 'num', 15, 5, 50, 5, '%'],
        ['VIP2_COST', '[VIP 2] Phí Kim Bài Bạc (30 ngày)', 'num', 28000, 5000, 150000, 1000, 'Vàng'],
        ['VIP2_DISC_PCT', '[VIP 2] % Giảm giá toàn Chợ Đen', 'num', 25, 10, 60, 5, '%'],
        ['VIP3_COST', '[VIP 3] Phí Hoàng Kim Đế Vương (90 ngày)', 'num', 65000, 10000, 300000, 5000, 'Vàng'],
        ['VIP3_DISC_PCT', '[VIP 3] % Giảm giá toàn Chợ Đen', 'num', 35, 15, 70, 5, '%'],
        ['FLASH_SALE_ON', 'Bật Giờ Vàng Flash Sale (17h30-19h & 19h30-21h)', 'bool', 1, 0, 1, 1, 'ON/OFF'],
        ['FLASH_SALE_DISC_PCT', '% Giảm giá món đầu tiên trong Giờ Vàng', 'num', 30, 10, 60, 5, '%'],
        ['AUCTION_MIN_BID', '[ĐẶC QUYỀN 2] Giá khởi điểm Đấu Giá Kín cuối tháng', 'num', 20000, 5000, 200000, 5000, 'Vàng'],
        ['PERK_NICKNAME_COST', '[ĐẶC QUYỀN 3] Đổi Biệt Danh Hoàng Cung 30 ngày', 'num', 18000, 2000, 100000, 1000, 'Vàng'],
        ['PERK_SEAT_COST', '[ĐẶC QUYỀN 4] Chọn Chỗ Ngồi Theo Ý Muốn 1 Tuần', 'num', 35000, 5000, 150000, 5000, 'Vàng'],
        ['PERK_PENALTY_HALF_COST', '[ĐẶC QUYỀN 5] Giảm 50% dòng viết phạt (1 lần)', 'num', 50000, 10000, 250000, 5000, 'Vàng'],
        ['PERK_RESCUE_ALLY_COST', '[ĐẶC QUYỀN 6] Cứu Bồ Đồng Đội (Giảm 50% phạt cho bạn)', 'num', 60000, 10000, 250000, 5000, 'Vàng']
      ]
    },
    {
      id: 'G7_BOSS_TET', title: '7. Boss Tụ Bảo Bồn, Kim Bảng Thiên Cơ, Tết & Phong Thần', icon: 'fa-gift', color: '#0284c7',
      items: [
        ['TET_EVENT_ON', 'BẬT / TẮT Không Khí & Sự Kiện Đón Tết (1-Click)', 'bool', 1, 0, 1, 1, 'ON/OFF'],
        ['TET_FIREWORK_COST', '[TẾT] Pháo Hoa Khai Xuân (Ticker Đỏ-Vàng 24h)', 'num', 4000, 500, 20000, 500, 'Vàng'],
        ['TET_LIXI_COST', '[TẾT] Bao Lì Xì Gửi Tặng Bạn', 'num', 3000, 500, 20000, 500, 'Vàng'],
        ['TET_PEACE_COST', '[TẾT] Bùa Bình An Đầu Năm (72h + Thiên Nhãn)', 'num', 5000, 1000, 30000, 500, 'Vàng'],
        ['BOSS_RAID_STD_COST', '[BOSS] Phí Đột Kích Tụ Bảo Bồn (Gói Thường - 3 từ)', 'num', 3000, 500, 20000, 500, 'Vàng'],
        ['BOSS_RAID_VIP_COST', '[BOSS] Phí Đột Kích Tụ Bảo Bồn (Gói Cao Cấp - 4 từ)', 'num', 6000, 1000, 40000, 500, 'Vàng'],
        ['BOSS_LOCK_MAX_HP', '[BOSS] Số lớp khóa Cổng Ngân Khố trước khi Suy Yếu', 'num', 5, 2, 20, 1, 'Lớp'],
        ['RAIN_ON', 'Bật Mưa Lì Xì Kiến Thức (Đại Gia Khao Lớp)', 'bool', 1, 0, 1, 1, 'ON/OFF'],
        ['RAIN_COST', 'Chi phí Phú Hào tung Mưa Lì Xì', 'num', 10000, 1000, 50000, 1000, 'Vàng'],
        ['RAIN_POOL', 'Tổng Vàng chia trong các phong bao', 'num', 7500, 500, 40000, 500, 'Vàng'],
        ['RAIN_PACKS', 'Số phong bao mỗi cơn mưa', 'num', 10, 3, 25, 1, 'Bao'],
        ['SOS_ON', 'Bật Bảng Tín Hiệu Cầu Cứu (SOS)', 'bool', 1, 0, 1, 1, 'ON/OFF'],
        ['SOS_MIN_BB', 'Số từ Hình Bộ tối thiểu để gọi SOS', 'num', 5, 2, 20, 1, 'Từ'],
        ['SOS_COOLDOWN_DAYS', 'Chu kỳ phát SOS trở lại', 'num', 7, 1, 30, 1, 'Ngày'],
        ['CHEST_ON', 'Bật Hệ Thống 3 Rương · 1 Chìa Khóa', 'bool', 1, 0, 1, 1, 'ON/OFF'],
        ['KEY_ROYAL_COST', '[RƯƠNG] Giá 1 Chìa Khóa Hoàng Gia (mở Rương Nhiệm Vụ)', 'num', 2000, 500, 10000, 100, 'Vàng'],
        ['CHEST_DAILY_CAP', '[RƯƠNG] Trần chứa tối đa Rương Chuyên Cần miễn phí', 'num', 5, 2, 15, 1, 'Rương'],
        ['CHEST_QUEST_CAP', '[RƯƠNG] Trần chứa tối đa Rương Nhiệm Vụ khóa xích', 'num', 3, 1, 10, 1, 'Rương'],
        ['CHEST_QUEST_BUY_COST', '[RƯƠNG] Giá mua Rương Nhiệm Vụ cất Balo ở Chợ Đen', 'num', 1500, 500, 10000, 100, 'Vàng'],
        ['CHEST_QUEST_CASH', '[RƯƠNG] Vàng thu hồi khi bán lại Rương Nhiệm Vụ không dùng Chìa', 'num', 200, 50, 2000, 50, 'Vàng'],
        ['CHEST_VIP2_COST', '[RƯƠNG VIP] Giá Rương Phú Hào (VIP 2+, 0 cần Chìa)', 'num', 6500, 1000, 30000, 500, 'Vàng'],
        ['CHEST_VIP2_MAX_DAY', '[RƯƠNG VIP] Tối đa Rương Phú Hào / ngày', 'num', 2, 1, 5, 1, 'Rương'],
        ['CHEST_VIP3_COST', '[RƯƠNG VIP] Giá Siêu Rương Đế Vương (VIP 3, 0 cần Chìa)', 'num', 15000, 3000, 60000, 1000, 'Vàng'],
        ['CHEST_VIP3_MAX_DAY', '[RƯƠNG VIP] Tối đa Siêu Rương Đế Vương / ngày', 'num', 1, 1, 5, 1, 'Rương'],
        ['LOTTO_ON', 'Bật Kim Bảng Thiên Cơ Cuối Tuần (00-99)', 'bool', 1, 0, 1, 1, 'ON/OFF'],
        ['LOTTO_COST', 'Giá 1 Phiếu Ứng Thí Thiên Cơ', 'num', 1500, 100, 10000, 100, 'Vàng'],
        ['LOTTO_MAX_WEEK', 'Max Phiếu Thiên Cơ / HS / tuần', 'num', 3, 1, 10, 1, 'Phiếu'],
        ['LOTTO_POOL_PCT', '% tiền Phiếu chảy vào Quỹ Tụ Bảo Bồn', 'num', 60, 40, 90, 5, '%'],
        ['BXH_TOP1', 'Thưởng Phong Thần Top 1 (chống ăn đúp 4 bảng)', 'num', 3000, 500, 15000, 500, 'Vàng'],
        ['BXH_TOP23', 'Thưởng Phong Thần Top 2-3', 'num', 1500, 200, 10000, 200, 'Vàng'],
        ['BXH_TOP45', 'Thưởng Phong Thần Top 4-5', 'num', 800, 100, 5000, 100, 'Vàng']
      ]
    }
  ];
  function toItemObj_(arr) { return { k: arr[0], n: arr[1], t: arr[2], d: arr[3], min: arr[4], max: arr[5], st: arr[6], u: arr[7] }; }
  function getFlatMeta_() {
    var map = {};
    GROUPS.forEach(function (g) { g.items.forEach(function (a) { var it = toItemObj_(a); map[it.k] = { group: g.id, item: it }; }); });
    return map;
  }
  function getDefaults() {
    var out = {};
    GROUPS.forEach(function (g) { g.items.forEach(function (a) { out[a[0]] = a[3]; }); });
    return out;
  }
  function clamp_(it, raw) {
    var v = (it.t === 'bool') ? ((raw === true || raw === 1 || String(raw).toUpperCase() === 'TRUE' || String(raw).toUpperCase() === 'BẬT') ? 1 : 0) : parseFloat(raw);
    if (isNaN(v)) return it.d;
    return Math.max(it.min, Math.min(it.max, v));
  }
  function calcLotteryEV(rules) {
    var r = rules || getDefaults(), keyC = Math.max(1, parseFloat(r.KEY_ROYAL_COST) || 2000);
    var cashOutEv = 0.1125 * 1000 + 0.01 * 6000;
    var cashOutVip3 = 0.04 * 6000;
    var pct = Math.round((cashOutEv / keyC) * 1000) / 10;
    var pctVip3 = Math.round((cashOutVip3 / keyC) * 1000) / 10;
    return { cost: keyC, expectedPayout: Math.round(cashOutEv), evPct: pct, evVip3Pct: pctVip3, houseEdgePct: Math.round((100 - pct) * 10) / 10, safe: Math.max(pct, pctVip3) <= 95 };
  }
  function writeGlobalRules_(mSS, rulesMap) {
    return CoreHub.withGradeLock('SANDBOX', function () {
      var ss = mSS || CoreHub.getMasterSS();
      var sh = ss.getSheetByName('Global_Rules') || ss.insertSheet('Global_Rules');
      var rows = [['Rule_ID', 'Group_ID', 'Ten_Thong_So', 'Loai', 'Gia_Tri', 'Don_Vi', 'Mac_Dinh']];
      GROUPS.forEach(function (g) {
        g.items.forEach(function (a) {
          var val = rulesMap[a[0]] !== undefined ? rulesMap[a[0]] : a[3];
          rows.push([a[0], g.id, a[1], a[2], val, a[7], a[3]]);
        });
      });
      var prevLast = sh.getLastRow();
      sh.getRange(1, 1, rows.length, 7).setValues(rows).setFontColor('#000000');
      if (prevLast > rows.length) sh.getRange(rows.length + 1, 1, prevLast - rows.length, 7).clearContent();
      sh.getRange(1, 1, 1, 7).setFontWeight('bold').setBackground('#1e3a8a').setFontColor('#ffffff');
      sh.setFrozenRows(1);
      SpreadsheetApp.flush();
      try { CacheService.getScriptCache().put('S16_GLOBAL_RULES_V1', JSON.stringify(rulesMap), 600); } catch (e) {}
      return { count: rows.length - 1, version: 'V_' + Date.now() };
    }, 12000);
  }
  function seedDefaultRules(mSS) { return writeGlobalRules_(mSS, getDefaults()); }
  function saveRules(patchObj) {
    var cur = SchemaManager.readGlobalRules(true), meta = getFlatMeta_();
    Object.keys(patchObj || {}).forEach(function (k) { if (meta[k]) cur[k] = clamp_(meta[k].item, patchObj[k]); });
    var wr = writeGlobalRules_(CoreHub.getMasterSS(), cur);
    return { status: 'ok', version: wr.version, count: wr.count, rules: cur, ev: calcLotteryEV(cur), message: 'Đã lưu ' + wr.count + ' thông số động — áp dụng tức thì cho cả 4 khối!' };
  }
  function resetRules() {
    var defs = getDefaults(), wr = writeGlobalRules_(CoreHub.getMasterSS(), defs);
    return { status: 'ok', version: wr.version, count: wr.count, rules: defs, ev: calcLotteryEV(defs), message: 'Đã khôi phục ' + wr.count + ' thông số về chuẩn chống lạm phát HK2!' };
  }
  function getAdminPayload() {
    var rules = SchemaManager.readGlobalRules(true);
    var uiGroups = GROUPS.map(function (g) { return { id: g.id, title: g.title, icon: g.icon, color: g.color, pending: !!g.pending, items: g.items.map(toItemObj_) }; });
    return { status: 'ok', count: Object.keys(rules).length, groups: uiGroups, rules: rules, ev: calcLotteryEV(rules) };
  }
  return { getDefaults: getDefaults, seedDefaultRules: seedDefaultRules, calcLotteryEV: calcLotteryEV, saveRules: saveRules, resetRules: resetRules, getAdminPayload: getAdminPayload };
})();
