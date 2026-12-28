// =========================================================================
// FILE: js_ui_hk2.js | DU AN: TRA BAI CHUA LANH S16 (V16.11.2-POLISH)
// MO TA: Banner Tet, Boss Tu Bao Bon (fix chong chu pill), Bang 2 Cot
//        (Hong Hot + SOS Live & Mat An 72h), VIP Lap Lanh, Dac Quyen &
//        Modal XEM chi tiet co nhan vat minh hoa + phan tich loi nhuan cu the.
// =========================================================================

var ITEM_DEMO_META_S16 = {
  ITM1: { n: 'Gương Tiền Tri Soi Đề', k: 'ITM1_COST', d: 2000,
    story: 'Bạn Minh (lớp 9A) sắp thi L1 Unit 7 Word Form 15 câu khó. Thay vì vào thi mù dễ sai 5 câu (mất 1.000V + dính 5 từ Sổ Đen bị thu thuế -250V/ngày), Minh bỏ 2.000V dùng Gương Tiền Tri soi trước toàn bộ 15 câu, ôn thuộc 3 phút rồi mới vào thi thật.',
    profit: '• Bỏ vốn: -2.000V (VIP 3 chỉ -1.300V).\n• Thu về khi thi thật 10/10: 3.000V (15 câu) + 520V (Combo) + 1.500V (Early Bird) = +5.020V.\n• LÃI RÒNG NGAY: +3.020V (chưa tính né được -1.750V thuế Sổ Đen trong 7 ngày!).' },
  ITM2: { n: 'Linh Đan Tụ Khí (25 Phút)', k: 'ITM2_COST', d: 4500,
    story: 'Tối thứ Bảy, bạn Lan chuẩn bị làm liền 3 phần thi L1 (Vocab P1, P2 và Prep P1). Lan uống 1 viên Linh Đan Tụ Khí (-4.500V), bật 25 phút Tập Trung Tuyệt Đối: Linh Vệ Sĩ chuyển sang 100% cộng thưởng (+5% → +15%, không bao giờ trừ) & x2 Combo cho mọi bài >= 9.0đ!',
    profit: '• Bỏ vốn: -4.500V (VIP 2 chỉ -3.375V).\n• Làm 3 bài L1 đạt >= 9.0đ trong 25 phút: mỗi bài nhận thêm tới +2.500V → Tổng cộng thêm tới +7.500V!\n• LÃI RÒNG NGAY: +3.000V → +4.125V chỉ trong 25 phút!' },
  ITM3: { n: 'Hộ Thể Kim Chung (3 Đòn)', k: 'ITM3_COST', d: 1000,
    story: 'Bạn Khoa đang có 8 từ Sổ Đen nhưng vội không ôn hết thẻ mà vào thẳng Phòng Phục Thù. Khoa mang sẵn 1 Hộ Thể Kim Chung mua trước giá 1.000V để đỡ 3 cú gõ sai đầu tiên.',
    profit: '• Mỗi cú gõ sai trong Hình Bộ bị phạt -300V (3 cú = -900V). Nếu quên mua trước mà mua khẩn cấp trong phòng thi tốn tới 1.600V!\n• Mua sẵn trong Chợ Đen: rẻ hơn 37% (tiết kiệm 600V so với mua gấp).' },
  ITM4: { n: 'Bùa Ngưng Đọng Thứ Tự Đề', k: 'ITM4_COST', d: 4000,
    story: 'Bạn Nam vừa dùng Gương Tiền Tri soi xong bài Word Form 20 câu siêu dài, sợ bấm Thi Thật máy trộn lộn thứ tự làm quên đáp án. Nam kích hoạt Bùa Ngưng Đọng giữ y nguyên thứ tự câu 1 → 20.',
    profit: '• Giữ trọn mạch Combo 10 liên tiếp (+520V) + điểm >= 9.5đ kích hoạt Kim — Bài Trạng Nguyên (+2.200V) + Early Bird (+1.500V) = ăn trọn +4.220V thưởng phụ!' },
  ITM5: { n: 'Thánh Chỉ Ân Xá (3 Từ)', k: 'ITM5_COST', d: 5000,
    story: 'Bạn Vy đang tồn đúng 7 từ Sổ Đen (bị thu thuế -350V/ngày vì >= 5 từ). Vy dùng Thánh Chỉ Ân Xá rút ngay 3 từ khó sang Sổ Thù Vặt → Sổ Đen tụt xuống còn 4 từ (dưới ngưỡng 5 từ → NGƯNG THUẾ NGAY!).',
    profit: '• Cắt đứt ngay -350V/ngày × 7 ngày = tiết kiệm -2.450V thuế.\n• Khi trả bài Sổ Thù Vặt đúng 3 từ nhận lại thêm +300V!' },
  SP_DAIXA: { n: 'Sắc Lệnh Đại Xá Hình Bộ', k: 'SP_DAIXA_COST', d: 25000, dynBB: true,
    story: 'Bạn Hùng bỏ bê Sổ Đen để tồn tới 25 từ (bị thu thuế -1.250V mỗi ngày). Hùng dùng Sắc Lệnh Đại Xá quét sạch 100% cả 25 từ về 0 trong 1 giây, cắt đứt chảy máu Vàng ngay lập tức!',
    profit: '• Nếu để yên 25 từ: 1 tuần mất -8.750V, 1 tháng bay sạch -37.500V (chưa tính phạt gõ sai -300V/từ).\n• Quét sạch 100% cắt đứt thuế ngay + trả bài Sổ Thù Vặt đúng nhận lại +100V/từ (+2.500V)!' },
  LOUPE: { n: 'Kính Lúp Học Giả', k: 'LOUPE_COST', d: 800,
    story: 'Bạn Thảo đang làm Phục Thù Sổ Đen gặp từ dài "biodiversity" bị quên mặt chữ. Thảo bấm Kính Lúp (-800V, mua không giới hạn) → máy mở 2 chữ cái đầu "bi..." + đọc chậm giọng chuẩn.',
    profit: '• Né được cú phạt gõ sai -300V, gỡ vĩnh viễn từ đó khỏi Sổ Đen nhận ngay +150V và cắt vĩnh viễn tiền thuế -50V/ngày của từ đó!' },
  STREAK: { n: 'Bùa Vá Chuỗi Ngày', k: 'STREAK_FIX_COST', d: 1500,
    story: 'Bạn An học đều đặn suốt 13 ngày liên tiếp, tối ngày thứ 14 bị sốt quên vào App. Bùa Vá Chuỗi tự nối liền mạch để chuỗi không bị reset về 0!',
    profit: '• Bảo vệ nguyên vẹn thành tích chuyên cần & chuỗi thưởng mốc tuần/tháng trị giá hàng nghìn Vàng.' },
  PEACE_1D: { n: 'Bùa Bình An 24 Giờ (2 Giáp)', k: 'PEACE_1D_COST', d: 3500,
    story: 'Bạn Phúc đang giữ 80.000V chuẩn bị gom tiền mua VIP, tối nay giờ cao điểm dễ bị nhiều bạn bắn Kim Châm (-4.500V/phát). Phúc bật Bùa Bình An 24h tạo 2 Lớp Giáp chặn 70% đòn + đóng băng Thuế 24h.',
    profit: '• Chặn chỉ cần 1 phát Kim Châm đã giữ lại 3.200V–4.500V + miễn 1 ngày Thuế Hình Bộ → LỜI NGAY từ đòn chặn đầu tiên!' },
  PEACE_3D: { n: 'Bùa Bình An 3 Ngày (3 Giáp)', k: 'PEACE_3D_COST', d: 8500,
    story: 'Bạn Mai muốn an tâm cày bài trọn 3 ngày cuối tuần mà không phải mua lẻ từng ngày. Mai chọn gói 3 Ngày (8.500V thay vì 3 × 3.500V = 10.500V).',
    profit: '• Tiết kiệm ngay 2.000V (-19% so với mua lẻ), tăng sức bền lên 3 Lớp Giáp (chặn 75%) + Hoãn Thuế 72h — chỉ ~2.833V/ngày!' },
  PEACE_14D: { n: 'Chiến Giáp Đế Vương 14 Ngày (CHÍ TÔN VIP 3)', k: 'PEACE_14D_COST', d: 35000,
    story: 'Bạn Đức đang là Đế Vương VIP 3 Top 1 toàn khối. Thay vì mua lẻ 2 tuần Bình An (32.000V) + 2 tuần Phản Chấn (36.000V) = 68.000V, Đức kích hoạt Chiến Giáp Đế Vương 14 Ngày chỉ 35.000V (giảm VIP 3 còn 22.750V)!',
    profit: '• Tổng giá trị thật: 68.000V → Giá sau VIP 3 chỉ 22.750V (TIẾT KIỆM TỚI 45.250V!).\n• Nhận trọn 6 Lớp Giáp (chặn 85%) + Miễn Thuế 14 ngày + Phản Chấn hút +2.000V/lần không giới hạn!' },
  PEACE_7D: { n: 'Bùa Bình An 7 Ngày (4 Giáp)', k: 'PEACE_7D_COST', d: 16000,
    story: 'Bạn Đức đang đứng Top 1 Phú Hào cả khối, ngày nào cũng bị săn đón. Đức đầu tư 1 lần gói 7 Ngày (16.000V thay vì 7 × 3.500V = 24.500V).',
    profit: '• Tiết kiệm tới 8.500V (-35% so với gói lẻ)! Chỉ ~2.285V/ngày mà sở hữu 4 Lớp Giáp kiên cố (chặn 80%) + Đóng băng Thuế trọn 1 tuần!' },
  SP_BREAK: { n: 'Phá Giáp Hỏa Tiễn (60% Xuyên)', k: 'SP_BREAK_COST', d: 5500,
    story: 'Bạn Long thấy Top 1 Phú Hào đang bật Bùa Bình An 3 Giáp nên bùa thường khó xuyên. Long phóng 1 quả Phá Giáp Hỏa Tiễn (tỷ lệ xuyên 60% và LUÔN bào rụng -2 Lớp Giáp kể cả khi bị đỡ!).',
    profit: '• Xuyên thủng khiên Phú Hào rút mạnh Vàng thưởng + phá nát 2 lớp giáp khiến đối thủ mất trắng nửa giá trị gói Bình An!' },
  SP_SPY_CHECK: { n: 'Mật Thám Ngầm 2 Chiều', k: 'SP_SPY_CHECK_COST', d: 1200,
    story: 'Bạn Quân vừa đánh lén rút Vàng của Top 1, lo sợ bị Top 1 dùng Thủy Kính soi ra mặt để trả thù. Quân thuê Mật Thám (1.200V) kiểm tra xem tên mình đã bị lộ chưa; nếu chưa lộ, bấm Xóa Dấu Vết ẩn mình hoàn toàn 24h!',
    profit: '• Chi 1.200V để chủ động phòng bị hoặc xóa dấu vết, tránh bị Phú Hào trả đòn Phá Giáp mất tới 4.500V–6.000V!' },
  SP_REFLECT7D: { n: 'Phản Chấn Kim Cang 7 Ngày', k: 'SP_REFLECT7D_COST', d: 18000,
    story: 'Bạn Bảo đứng Top 2 Phú Hào, mỗi tuần bị 5–6 bạn đánh lén. Bảo mua Phản Chấn 7 Ngày (18.000V): suốt 7 ngày KHÔNG GIỚI HẠN số lần phản đòn, ai đánh lén đều bị bêu tên lên Bản Tin Hóng Hớt & hút ngược +2.000V!',
    profit: '• Chặn 5 cú đánh = né mất ~15.000V + hút ngược 5 × 2.000V = +10.000V → TỔNG GIÁ TRỊ LỜI +25.000V (vượt xa tiền mua 18.000V)!' },
  SP_KIM1: { n: 'Kim — Châm Trích Lộc (Ẩn Danh)', k: 'SP_KIM1_COST', d: 2500,
    story: 'Bạn Hải thấy bạn Nam có ví 120.000V không bật khiên. Hải bỏ 2.500V phóng Kim Châm ẩn danh rút 4% (kịch trần 4.500V).',
    profit: '• Bỏ vốn: -2.500V (VIP 3 chỉ -1.625V).\n• Thu về sau 20% thuế Triều Đình: +3.600V.\n• LÃI RÒNG NGAY: +1.100V → +1.975V + ẩn danh 100% + bào -1 Giáp Bình An!' },
  SP_KIM2: { n: 'Kim — Cang Phản Phệ (Gài Balo)', k: 'SP_KIM2_COST', d: 1800,
    story: 'Bạn Trang mua sẵn 1 lá Kim — Cang Phản Phệ (1.800V) cất kín trong Balo không ai biết. Tối đó bạn Huy đánh lén Trang → bẫy tự nổ!',
    profit: '• Trang không mất 1 xu nào (giữ được ~3.500V), lật mặt thẳng tên Huy & hút ngược +2.000V về ví → LỜI RÒNG +200V tiền mặt + bảo toàn cả ví!' },
  SP_KIM3: { n: 'Kim — Bài Trạng Nguyên (Thi L1)', k: 'SP_KIM3_COST', d: 1500,
    story: 'Bạn Linh ôn rất kỹ Unit 7 và tự tin đạt 10/10. Linh mang theo Kim — Bài Trạng Nguyên (-1.500V) vào Thi L1 và đạt 10/10đ (0 rời Tab).',
    profit: '• Bỏ vốn: -1.500V (VIP 2 chỉ -1.125V).\n• Nhận thêm x2 toàn bộ thưởng Combo (tối đa +2.200V) → LÃI RÒNG NGAY +700V → +1.075V chỉ sau 1 bài thi!' },
  SP_MOC1: { n: 'Mộc — Liên Song Tu 48h', k: 'SP_MOC1_COST', d: 1500,
    story: 'Bạn An rủ bạn thân là Bình cùng lập khế ước Song Tu trong 48h để có động lực làm xong bài Unit 7.',
    profit: '• Cả 2 cùng xong bài L1 >= 8.5đ: mỗi bạn nhận ngay +500V + 1 Rương Kỳ Ngộ miễn phí (trị giá 1.500V, có cơ hội nổ Jackpot 15.000V) → Tổng quà trị giá ~4.000V!' },
  SP_MOC2: { n: 'Mộc — Diệp Cứu Viện', k: 'SP_MOC2_COST', d: 1000,
    story: 'Bạn Tú thấy bạn cùng bàn đang bị kẹt 12 từ Sổ Đen. Tú bỏ 1.000V tặng Mộc — Diệp Cứu Viện giúp bạn bật Chữa Lành 0 mất máu + tặng 1 Thiên Nhãn.',
    profit: '• Khi bạn diệt >= 3 từ, Triều Đình hoàn ngay +500V nghĩa hiệp cho Tú (thực chi chỉ 500V mà cứu bạn khỏi -600V thuế mỗi ngày)!' },
  SP_THUY1: { n: 'Thủy — Kính Chiếu Yêu (Soi Mặt)', k: 'SP_THUY1_COST', d: 1500,
    story: 'Bạn Khôi sáng mở máy thấy bị "Kẻ Giấu Mặt" bắn 2 phát mất 4.000V. Khôi dùng Thủy Kính (1.500V) quét sạch toàn bộ mật án 72 giờ qua.',
    profit: '• Phá sạch mọi màn che ẩn danh của tất cả thủ phạm trong 72h chỉ với 1 lần dùng (1.500V) để tiện phản đòn lấy lại 3.600V!' },
  SP_THUY2: { n: 'Thủy — Nguyệt Thiên Nhãn (3 Lượt)', k: 'SP_THUY2_COST', d: 1200,
    story: 'Bạn Nhi vào Phòng Phục Thù gặp 3 từ khó nhớ mặt chữ. Nhi dùng 1 lá Thiên Nhãn (1.200V = 3 lượt soi, chỉ 400V/từ).',
    profit: '• Cứu đúng 3 từ: nhận +450V thưởng sửa bài + né phạt 3 × 300V = 900V + cắt thuế vĩnh viễn → Tổng lợi ích > 1.800V!' },
  SP_THUY3: { n: 'Thủy — Băng Hoãn Thuế 72h', k: 'SP_THUY3_COST', d: 1500,
    story: 'Bạn Tùng đang tồn 15 từ Sổ Đen (mỗi ngày bị thu -750V thuế), nhưng 3 ngày tới bận thi giữa kỳ chưa kịp Phục Thù. Tùng mua Hoãn Thuế 72h (-1.500V).',
    profit: '• 3 ngày bình thường mất: 3 × 750V = -2.250V.\n• Dùng bùa mất 1.500V → TIẾT KIỆM NGAY +750V (nếu tồn 20 từ tiết kiệm tới +1.500V)!' },
  SP_HOA1: { n: 'Hỏa — Tiễn Chiến Thư (Lôi Đài 1v1)', k: 'SP_HOA1_COST', d: 2000,
    story: 'Bạn Dũng tự tin thuộc sạch từ vựng Unit 7 nên gửi Chiến Thư 1v1 (cọc 2.000V) thách đấu 5 từ đồng đề với bạn Thành.',
    profit: '• Bỏ cọc: 2.000V. Thắng trận ẵm trọn 3.400V → LÃI RÒNG NGAY +1.400V trong chưa tới 1 phút!' },
  SP_HOA2: { n: 'Hỏa — Phụng Liên Trảm (Giữ Combo)', k: 'SP_HOA2_COST', d: 2000,
    story: 'Bạn Phương đang có chuỗi Combo 8 cực đẹp trong bài Thi L1, bất ngờ gõ nhầm 1 chữ cái ở câu 9. Nhờ mang sẵn Hỏa — Phụng Liên Trảm (2.000V), chuỗi Combo KHÔNG bị reset về 0 mà nối thẳng lên 9 → 10!',
    profit: '• Giữ trọn mốc Combo 9–10 (+400V) & nếu đi kèm Kim — Bài Trạng Nguyên giữ thêm tới +2.200V; lại rẻ hơn 37% so với mua Upsale nóng 3.200V trong phòng thi!' },
  SP_HOA3: { n: 'Hỏa — Long Chiếu Thư (Loa Phường) 48h', k: 'SP_HOA3_COST', d: 5000,
    story: 'Bạn Vinh vừa đạt Top 1 Unit 7 muốn gửi lời chúc hoặc lời thách đấu cực ngầu chạy khắp đầu màn hình của cả 100 bạn trong khối suốt 2 ngày.',
    profit: '• Khẳng định thương hiệu Phú Hào toàn khối liên tục 48 giờ (chỉ ~104V/giờ lên sóng toàn trường!).' },
  SP_THO3: { n: 'Thổ — Sơn Định Thời (+45s)', k: 'SP_THO3_COST', d: 1500,
    story: 'Bạn My gặp câu Word Form có tới 4 ô nhập dài trong Thi L1, đồng hồ sắp hết. My bấm +45s từ lá Thổ — Sơn Định Thời mua sẵn giá 1.500V.',
    profit: '• Rẻ hơn 40% so với mua Upsale khẩn cấp 2.500V trong phòng thi (tiết kiệm 1.000V/lần) + kịp hoàn thành câu khó giữ trọn chuỗi Combo!' },
  VIP1: { n: 'GÓI VIP 1 — ẤN TÍN ĐỒNG (30 Ngày)', k: 'VIP1_COST', d: 12000,
    story: 'Bạn Châu mỗi tuần chi khoảng 25.000V mua Gương Tiền Tri, Bùa Bình An, Kính Lúp và Upsale. Thay vì trả nguyên giá 100.000V/tháng, Châu đầu tư 1 lần VIP 1 (12.000V).',
    profit: '• Giảm 15% mọi đơn trong 30 ngày: tiết kiệm 15.000V + Tặng ngay 1 Gương Tiền Tri (2.000V) = Tổng lợi ích 17.000V → LÃI RÒNG +5.000V + Huy hiệu Đồng lấp lánh!' },
  VIP2: { n: 'GÓI VIP 2 — KIM BÀI BẠC (30 Ngày)', k: 'VIP2_COST', d: 28000,
    story: 'Bạn Khánh chơi năng nổ, mỗi tuần tiêu ~35.000V ở Chợ Đen & Đột Kích Tụ Bảo Bồn (tổng 140.000V/tháng). Khánh kích hoạt VIP 2 (28.000V) giảm thẳng -25% toàn Chợ Đen.',
    profit: '• Tiền giảm giá 25%: tiết kiệm 35.000V + Tặng 2 Gương Tiền Tri (4.000V) + Giảm 15% phí Đột Kích (~4.500V) = Tổng lợi ích 43.500V → LÃI RÒNG +15.500V + Huy hiệu Bạc phát sáng!' },
  VIP3: { n: 'GÓI VIP 3 — HOÀNG KIM ĐẾ VƯƠNG (90 Ngày)', k: 'VIP3_COST', d: 65000,
    story: 'Bạn Đức là Phú Hào chăm chỉ suốt 3 tháng Học Kỳ 2 (tổng chi Chợ Đen ~250.000V/3 tháng). Đức chốt luôn gói VIP 3 Đế Vương (65.000V cho 90 ngày) hưởng mức giảm kịch sàn -35%!',
    profit: '• Tiền giảm giá 35%: tiết kiệm 87.500V + Tặng 2 Gương (4.000V) + 1 Rương miễn phí (1.500V) + Giảm 25% phí Đột Kích (~15.000V) = Tổng lợi ích 108.000V → LÃI RÒNG +43.000V + Khung Sảnh Hoàng Kim lấp lánh!' },
  KEY_ROYAL: { n: '🗝️ Chìa Khóa Hoàng Gia (Mở Rương Nhiệm Vụ)', k: 'KEY_ROYAL_COST', d: 2000,
    story: 'Bạn Minh vừa hoàn thành trọn môn Vocab Unit 7 nhận được 1 Rương Nhiệm Vụ khóa xích. Canh khung giờ vàng 17h30 săn Chìa giảm -40% chỉ còn 1.200V để mở Rương nổ ngay Bình An 3 Ngày (8.500V)!',
    profit: '• Bỏ vốn: 2.000V (VIP 3 chỉ 1.300V · Flash Sale chỉ 1.200V).\n• Quà bên trong Rương Nhiệm Vụ trị giá từ 2.500V đến 16.000V (VIP 3 xóa sạch 0% ô cơ bản)!' },
  AUCTION: { n: 'Đấu Giá Kín Cuối Tháng', k: 'AUCTION_MIN_BID', d: 20000,
    story: 'Cuối tháng thầy Tiến treo 1 phần quà thật duy nhất ngoài lớp. Bạn Hân đặt kín 25.000V, bạn Tú đặt kín 21.000V.',
    profit: '• Bạn Hân thắng rinh quà thật độc quyền cả khối; bạn Tú không trúng vẫn được tự động hoàn lại 90% (+18.900V) — rủi ro cực thấp!' },
  PERK_NICK: { n: 'Đổi Biệt Danh Hoàng Cung (30 Ngày)', k: 'PERK_NICKNAME_COST', d: 18000,
    story: 'Bạn Kiên đổi biệt danh độc quyền [Độc Cô Cầu Bại] nổi bật ngay cạnh tên trên tất cả 4 Bảng Phong Thần suốt 30 ngày.',
    profit: '• Độc quyền 100% (ai mua trước giữ trước; nếu bạn sau gõ trùng sẽ được Đổi Ngang sang vật phẩm Chợ Đen bằng giá, không lo mất trắng!).' },
  PERK_SEAT: { n: 'Chọn Chỗ Ngồi VIP Trên Lớp (1 Tuần)', k: 'PERK_SEAT_COST', d: 35000,
    story: 'Bạn Ngân tích đủ 35.000V đổi ngay Phiếu Chọn Chỗ Ngồi VIP gửi thẳng thầy Tiến duyệt — cả tuần được ngồi đúng bàn 1 cạnh bạn thân!',
    profit: '• Đặc quyền ĐỜI THỰC siêu hiếm (giới hạn chỉ 2 suất/tuần/lớp — hết suất phải đợi tuần sau!).' },
  PERK_HALF: { n: 'Giảm 50% Số Dòng Viết Phạt', k: 'PERK_PENALTY_HALF_COST', d: 50000,
    story: 'Bạn Hoàng lỡ sai 10 từ Unit 7 (bình thường chép 10 × 5 = 50 dòng). Hoàng đổi Phiếu Giảm 50% → chỉ cần chép 25 dòng (giới hạn 1 lần/tháng).',
    profit: '• Tiết kiệm ngay một nửa thời gian chép phạt nhưng vẫn đảm bảo chép thuộc từ; phiếu gửi thẳng lên Admin để thầy duyệt!' },
  PERK_ALLY: { n: 'Cứu Bồ Đồng Đội (Giảm 50% Phạt)', k: 'PERK_RESCUE_ALLY_COST', d: 60000,
    story: 'Bạn thân của bạn Lộc bị chép phạt nhiều quá, Lộc chơi lớn bỏ 60.000V mua Phiếu Cứu Bồ giảm ngay 50% số dòng phạt cho bạn mình.',
    profit: '• Đặc quyền Phú Hào ĐỈNH CAO danh tiếng lẫy lừng cả lớp — vừa cứu bạn thật ngoài đời vừa được vinh danh toàn khối!' },
  TET_FW: { n: 'Pháo Hoa Khai Xuân (Tết Limited)', k: 'TET_FIREWORK_COST', d: 4000,
    story: 'Đầu xuân bạn Thảo bắn 1 quả Pháo Hoa (4.000V) gửi lời chúc Tết nền Đỏ–Vàng chạy khắp toàn khối 24 giờ.',
    profit: '• Rẻ hơn Loa Phường thường 20% (4.000V vs 5.000V) mà giao diện Tết siêu nổi bật!' },
  TET_LX: { n: 'Bao Lì Xì Gửi Tặng Bạn (Tết Limited)', k: 'TET_LIXI_COST', d: 3000,
    story: 'Bạn Khoa bỏ 3.000V gửi Bao Lì Xì kèm lời chúc bất ngờ cho bạn Lan (chọn Công Khai hoặc Bí Ẩn).',
    profit: '• Bạn nhận được ngay phong bao ngẫu nhiên +1.500V → +2.500V kèm thông báo chúc mừng cực vui!' },
  TET_PA: { n: 'Bùa Bình An Đầu Năm (Tết Limited)', k: 'TET_PEACE_COST', d: 5000,
    story: 'Bạn My mua Combo Tết Limited chỉ 5.000V, nhận gộp cả Bùa Bình An 3 Ngày (8.500V) + Hoãn Thuế 72h + 1 Thiên Nhãn (1.200V)!',
    profit: '• Tổng giá trị thật: 9.700V → Giá Tết chỉ 5.000V → TIẾT KIỆM TỚI 4.700V (SIÊU HỜI NHẤT MÙA TẾT)!' }
};

function isFlashSaleWindowNow_() {
  var st = typeof getFlashSaleStateFE_ === 'function' ? getFlashSaleStateFE_() : { active: false, slot: '' };
  return { active: st.active, slot: st.slot };
}
function renderFlashSaleBarHtml() {
  if (Number(AppState.rules.FLASH_SALE_ON) === 0) return '';
  var fs = typeof getFlashSaleStateFE_ === 'function' ? getFlashSaleStateFE_() : { active: false, deals: {}, nextSlot: '17h30', nextDeals: {} };
  var fmtNames = function (dMap) {
    return Object.keys(dMap || {}).map(function (k) {
      var m = ITEM_DEMO_META_S16[k], nm = m ? m.n.split('(')[0].trim() : k;
      return '<span class="pill" style="background:#fef08a;color:#991b1b;font-weight:900;">🔥 ' + escapeHtml(nm) + ' (-' + dMap[k] + '%)</span>';
    }).join(' ');
  };
  if (fs.active) {
    return '<div class="flash-bar" style="flex-direction:column;align-items:stretch;gap:6px;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;"><span>🔥 <b>FLASH SALE GIỜ VÀNG (' + escapeHtml(fs.slot) + ') ĐANG CHÁY HÀNG!</b> (Mỗi món mua tối đa 1 lượt giá sốc)</span><span class="pill hot-badge-wow" style="background:#facc15;color:#b91c1c;">GIẢM TỚI -45%</span></div>' +
      '<div style="display:flex;gap:5px;flex-wrap:wrap;">' + fmtNames(fs.deals) + '</div></div>';
  }
  return '<div class="flash-bar" style="background:#0f172a;color:#f8fafc;flex-direction:column;align-items:stretch;gap:5px;">' +
    '<div>⏰ <b>GIỜ VÀNG FLASH SALE (17h30–19h00 &amp; 19h30–21h00):</b> Hé lộ 3 món SẮP GIẢM SỐC lúc <b style="color:#facc15;">' + escapeHtml(fs.nextSlot) + '</b>:</div>' +
    '<div style="display:flex;gap:5px;flex-wrap:wrap;">' + fmtNames(fs.nextDeals) + '</div></div>';
}
function renderTetBannerHtml() {
  if (Number(AppState.rules.TET_EVENT_ON) === 0) return '';
  if (typeof isStudentPreviewMode === 'function' && isStudentPreviewMode()) return '<div class="tet-banner"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;"><div><div style="font-size:15.5px;font-weight:900;">🧧 SỰ KIỆN ĐÓN TẾT HOÀNG CUNG — SẮP KHAI MỞ 🏮</div><div style="font-size:13px;color:#fef9c3;font-weight:700;margin-top:2px;">Hái Lộc Đầu Xuân mỗi ngày &amp; Quà Tết Limited sẽ mở khóa ngày Khai Trương!</div></div><button class="btn btn-sm btn-yellow" data-act="openMarketTab" data-tab="perks">👀 XEM QUÀ TẾT</button></div></div>';
  var doneLoc = !!(AppState.pvpState && AppState.pvpState.haiLocDoneToday);
  var locBtn = doneLoc
    ? '<button class="btn btn-sm btn-disabled" disabled>✅ ĐÃ HÁI LỘC HÔM NAY (HẸN NGÀY MAI)</button>'
    : '<button class="btn btn-sm btn-yellow" data-act="startTetHaiLoc">🌸 HÁI LỘC HÔM NAY (1 LƯỢT)</button>';
  return '<div class="tet-banner">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">' +
      '<div><div style="font-size:16px;font-weight:900;letter-spacing:0.3px;">🧧 KHAI XUÂN ĐÓN TẾT HOÀNG CUNG — LÌ XÌ TRI THỨC UNIT ' + AppState.semesterStartUnit + '+ 🏮</div>' +
      '<div style="font-size:13.5px;color:#fef9c3;font-weight:700;margin-top:3px;">Mỗi ngày 1 lượt Hái Lộc duy nhất (trả lời đúng từ Unit ' + AppState.semesterStartUnit + '+ nhận Lì Xì ngay) + 3 Quà Tết Limited!</div></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;">' + locBtn +
        '<button class="btn btn-sm" style="background:#fff;color:#b91c1c;" data-act="openMarketTab" data-tab="perks">🧧 QUÀ TẾT LIMITED</button>' +
      '</div></div></div>';
}
function getTuBaoBonSvg_(tier) {
  var lv = Math.max(1, Math.min(5, parseInt(tier, 10) || 1));
  return (typeof s16ArtImg === 'function')
    ? s16ArtImg('pot_lv' + lv, 'pot-art-img tbb-pot-lv' + lv, 'Tụ Bảo Bồn Cấp ' + lv, '🏺')
    : '<span style="font-size:64px;">🏺</span>';
}

function renderTuBaoBonHtml() {
  if (typeof isStudentPreviewMode === 'function' && isStudentPreviewMode()) return '<div class="tbb-card"><div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;"><div class="tbb-pot-stage lv5">' + getTuBaoBonSvg_(5) + '</div><div style="flex:1;min-width:190px;"><b style="font-size:15.5px;">🏺 TỤ BẢO BỒN HOÀNG GIA</b> <span class="pill" style="background:#111;color:#facc15;">🔒 SẮP KHAI MỞ</span><div style="font-size:13px;font-weight:800;color:#78350f;margin-top:4px;">Ngân khố tích tụ chung của cả khối — càng nhiều Vàng hũ càng phình khổng lồ phát sáng 5 cấp độ!</div></div></div></div>';
  var dc = AppState.dashboardCache || {}, pv = AppState.pvpState || {}, tr = pv.treasury || null;
  var pool = tr ? (tr.pool || 0) : Math.max(0, (dc.totalTax || 0) + (pv.lottoPool || 0));
  var lastKey = 's16_tbb_last_' + (AppState.grade || 'SB'), prevP = parseInt(S16Local.getItem(lastKey) || '-1', 10);
  var deltaP = (prevP >= 0 && pool !== prevP) ? (pool - prevP) : 0;
  try { S16Local.setItem(lastKey, String(pool)); } catch (e) {}
  var fxCls = deltaP > 0 ? ' tbb-up' : (deltaP < 0 ? ' tbb-down' : '');
  var deltaBadge = deltaP > 0 ? ('<span class="pill" style="background:#16a34a;color:#fff;text-shadow:none;white-space:nowrap;">▲ +' + fmtGold(deltaP) + 'V (PHÌNH TO!)</span>')
    : (deltaP < 0 ? ('<span class="pill" style="background:#dc2626;color:#fff;text-shadow:none;white-space:nowrap;">▼ ' + fmtGold(deltaP) + 'V (VỪA BỊ RÚT!)</span>') : '');
  var tier = pool >= 150000 ? 5 : (pool >= 80000 ? 4 : (pool >= 40000 ? 3 : (pool >= 15000 ? 2 : 1)));
  var tierNm = ['', 'CẤP 1/5: CHẬU ĐỒNG TRỐNG', 'CẤP 2/5: BỒN BẠC NỬA KHO', 'CẤP 3/5: LONG ĐỈNH ĐẦY ẮP', 'CẤP 4/5: ĐẠI KIM KHỐ TRÀN BỜ', 'CẤP 5/5: SIÊU BẢO KHỐ SONG LONG!'][tier];
  var nextCap = [0, 15000, 40000, 80000, 150000, 150000][tier], prevCap = [0, 0, 15000, 40000, 80000, 150000][tier];
  var growPct = tier >= 5 ? 100 : Math.min(100, Math.max(4, Math.round(((pool - prevCap) / Math.max(1, nextCap - prevCap)) * 100)));
  var growTxt = tier >= 5 ? '👑 ĐẠT KÍCH CỠ KHỔNG LỒ TỐI ĐA — VÀNG BẠC CHÂU BÁU TRÀN KHẮP SÀN!' : ('Còn ' + fmtGold(nextCap - pool) + 'V nữa tiến hóa lên Cấp ' + (tier + 1) + ' (to hơn & phát sáng rực rỡ!)');
  var wb = (tr && tr.worldBoss) ? tr.worldBoss : null;
  var maxHp = wb ? wb.maxHp : (tr ? (tr.maxHp || 5) : getRuleNum('BOSS_LOCK_MAX_HP', 5));
  var curHp = wb ? wb.hp : (tr ? (tr.hp !== undefined ? tr.hp : maxHp) : maxHp);
  var hpPct = Math.round((curHp / Math.max(1, maxHp)) * 100), collapsed = !!AppState.tbbCollapsed;
  var head = '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:' + (collapsed ? '0' : '8px') + ';">' +
    '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;"><b style="font-size:16px;">🏺 TỤ BẢO BỒN HOÀNG GIA</b><span class="pill" style="background:' + (tier >= 4 ? '#b91c1c' : '#dc2626') + ';color:#fef08a;">' + tierNm + '</span></div>' +
    '<div style="display:flex;gap:5px;"><button class="btn btn-sm" style="background:#fff;" data-act="openTreasuryLog">📜 SỔ KÊ KHAI LỘC KHỐ</button><button class="btn btn-sm btn-dark" data-act="toggleTbb">' + (collapsed ? 'MỞ RỘNG' : 'THU GỌN') + '</button></div></div>';
  if (collapsed) return '<div class="tbb-card">' + head + '<div style="font-size:14px;font-weight:900;color:#b91c1c;margin-top:4px;">Tổng Ngân Khố: ' + fmtGold(pool) + ' VÀNG</div></div>';

  return '<div id="s16TbbCard" class="tbb-card tbb-lv-' + tier + fxCls + '">' + head +
    '<div class="tbb-hero-flex">' +
      '<div class="tbb-pot-stage lv' + tier + '">' + getTuBaoBonSvg_(tier) + '<span class="tbb-lv-tag">CẤP ' + tier + '/5</span></div>' +
      '<div style="flex:1;min-width:220px;">' +
        '<div style="font-size:12px;font-weight:900;color:#92400e;">NGÂN KHỐ PHÌNH TO MỖI NGÀY (45% THUẾ + 30% CHỢ ĐEN + 60% THIÊN CƠ + +5.000V MỖI 15 BÀI)</div>' +
        '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:4px 0;">' +
          '<span class="gold-kpi-num" style="color:#dc2626;text-shadow:-2px -2px 0 #fff,2px -2px 0 #fff,-2px 2px 0 #fff,2px 2px 0 #fff,0 3px 0 #111;font-size:clamp(30px,5.2vw,42px);line-height:1.08;">' + fmtGold(pool) + ' VÀNG</span>' + deltaBadge +
        '</div>' +
        '<div class="tbb-grow-box"><div style="font-size:11px;font-weight:900;color:#9a3412;">✨ ' + growTxt + '</div><div class="tbb-grow-track"><div class="tbb-grow-fill" style="width:' + growPct + '%;"></div></div></div>' +
        '<div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:900;margin-top:6px;gap:6px;flex-wrap:wrap;"><span>' + (wb ? ('🐉 Máu Boss Thế Giới #' + wb.cycle + ': ' + fmtGold(curHp) + '/' + fmtGold(maxHp) + ' HP') : ('🔒 Lớp Khóa: ' + curHp + '/' + maxHp)) + '</span><span style="color:#b91c1c;">' + (wb ? ('Về 0 HP =&gt; Nổ chia 80% Hũ theo % công lao!' + (wb.myDmg ? (' (Bạn: ' + wb.myPct + '%)') : '')) : 'Phá về 0 =&gt; 2x!') + '</span></div>' +
        '<div class="boss-hp-track"><div class="boss-hp-fill" style="width:' + hpPct + '%;"></div></div>' +
      '</div></div>' +
    (function () {
      var wbC = (wb && wb.topContributors && wb.topContributors.length) ? '<div style="margin-top:7px;padding:6px 10px;background:#fff1f2;border:2px dashed #dc2626;border-radius:9px;font-size:12px;font-weight:800;color:#991b1b;"><b>⚔️ BẢNG CÔNG LAO BOSS #' + wb.cycle + ' (CHIA 80% HŨ):</b> ' + wb.topContributors.map(function (c, i) { return '#' + (i + 1) + ' <b>' + escapeHtml(c.name) + '</b> (' + c.pct + '%)'; }).join(' · ') + '</div>' : '';
      var ws = (tr && Array.isArray(tr.recentWinners) && tr.recentWinners.length) ? tr.recentWinners : [];
      if (!ws.length) return wbC;
      return wbC + '<div style="margin-top:8px;padding:7px 10px;background:#fefce8;border:2px dashed #b45309;border-radius:9px;font-size:12.5px;font-weight:800;color:#78350f;"><b>🏆 TOP 3 ĐẠI HIỆP PHÁ KHO MỚI NHẤT:</b> ' +
        ws.map(function (w, i) { return '<span style="margin-right:8px;">#' + (i + 1) + ' <b style="color:#b91c1c;">' + escapeHtml(w.name) + '</b> (+' + fmtGold(w.loot) + 'V)</span>'; }).join('· ') + '</div>';
    })() +
    '<div class="grid-3" style="margin-top:8px;">' +
      '<button class="btn btn-sm btn-red" data-act="startBossRaid" data-tier="STD">' + (typeof s16ArtImg === 'function' ? s16ArtImg('ev_boss_raid', 'sub-ic-sm', 'Đột Kích', '⚡') : '⚡') + ' ĐỘT KÍCH THƯỜNG (' + fmtGold(getRuleNum('BOSS_RAID_STD_COST', 3000)) + 'V)</button>' +
      '<button class="btn btn-sm btn-purple" data-act="startBossRaid" data-tier="VIP">' + (typeof s16ArtImg === 'function' ? s16ArtImg('ev_boss_raid', 'sub-ic-sm', 'Đột Kích VIP', '🔥') : '🔥') + ' ĐỘT KÍCH PHÚ HÀO (' + fmtGold(getRuleNum('BOSS_RAID_VIP_COST', 6000)) + 'V)</button>' +
      '<button class="btn btn-sm btn-blue" data-act="openMarketTab" data-tab="lottery">🎫 PHIẾU THIÊN CƠ (' + fmtGold(getRuleNum('LOTTO_COST', 1500)) + 'V)</button>' +
    '</div></div>';
}

// BANG 2 COT SONG SONG: COT 1 BAN TIN HONG HOT | COT 2 SOS LIVE & MAT AN 72H (SCROLL DOC, MOI NHAT LEN TOP)
function renderHotNewsHtml() {
  if (typeof isStudentPreviewMode === 'function' && isStudentPreviewMode()) return '<div class="hot-news-box mob-hide-prev"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;"><b style="font-size:13.5px;color:#facc15;">⚡ BẢN TIN HÓNG HỚT &amp; SOS HOÀNG CUNG</b><span class="pill" style="background:#2563eb;color:#fff;">KHỞI ĐỘNG</span></div><div style="font-size:13px;color:#e2e8f0;font-weight:700;">Mọi chiến công phá kho, bảng tin lớp học và cảnh báo SOS trực tiếp sẽ cập nhật tự động tại đây ngay khi thầy bật Khai Trương chính thức!</div></div>';
  var pv = AppState.pvpState || {}, muted = S16Local.getItem('s16_mute_sos') === '1';
  var news = [];
  (pv.hotNews || []).forEach(function (h) { news.push({ tag: h.tag || 'TIN NÓNG', txt: h.txt, time: String(h.time || '').slice(11, 16) }); });
  (pv.tickerMsgs || []).forEach(function (m) { news.push({ tag: '📣 LOA PHƯỜNG', txt: m.senderName + ': ' + m.msg, time: '' }); });
  (pv.activeRains || []).forEach(function (r) { news.push({ tag: '🧧 MƯA LÌ XÌ', txt: r.senderName + ' khao lớp (' + r.remaining + '/' + r.total + ' bao còn lại)!', time: '' }); });
  if (!news.length) {
    news.push({ tag: '🏺 TỤ BẢO BỒN', txt: 'Đạt mốc 15 bài Unit ' + AppState.semesterStartUnit + '+ đúng hạn, Triều Đình bơm thêm +5.000V vào Hũ!', time: '' });
    news.push({ tag: '👑 S16 HK2', txt: 'Ôn tập Unit 1–6 miễn phí 0V • Unit ' + AppState.semesterStartUnit + '+ tính Vàng & Early Bird!', time: '' });
  }
  var sosItems = [];
  if (!muted) (AppState.pendingAlerts || []).forEach(function (a) { sosItems.push({ kind: a.kind || 'SOS', tag: a.kind === 'WIN' ? '🎉 TIN VUI' : '🚨 SOS LIVE', txt: a.title + ' — ' + a.body, time: String(a.time || '').slice(11, 16) }); });
  (pv.personalLog || []).forEach(function (pl) { sosItems.push({ kind: pl.kind === 'GIFT' || pl.kind === 'WIN' ? 'WIN' : (pl.kind === 'ATK_OUT' ? 'HELP' : 'SOS'), tag: pl.tag, txt: pl.txt + (pl.remH ? (' (còn ' + pl.remH + 'h)') : ''), time: String(pl.time || '').slice(11, 16) }); });
  if (!sosItems.length) (pv.mysteryInbox || []).forEach(function (m) { sosItems.push({ kind: 'MYST', tag: m.revealed ? ('👁️ ' + m.senderName) : '🕵️ KẺ GIẤU MẶT', txt: m.summary, time: String(m.time || '').slice(11, 16) }); });

  var hasHidden = (pv.mysteryInbox || []).some(function (m) { return !m.revealed; });
  var hasLivePend = !muted && (AppState.pendingAlerts || []).length > 0;

  var col1 = '<div class="hot-news-box" style="margin:0;display:flex;flex-direction:column;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;"><b style="font-size:13.5px;color:#facc15;display:inline-flex;align-items:center;gap:5px;">' + (typeof s16ArtImg === 'function' ? s16ArtImg('ic_loa_phuong', 'ev-mini-ic', 'Loa Phường', '📣') : '⚡') + '🌍 NHẬT KÝ THẾ GIỚI (LIVE 72H)</b><span class="pill" style="background:#ef4444;color:#fff;">TRỰC TIẾP</span></div>' +
    '<div class="news-scroll">' + news.map(function (it) {
      return '<div class="hot-news-item"><span><b style="color:#38bdf8;">[' + escapeHtml(it.tag) + ']</b> ' + escapeHtml(it.txt) + '</span>' + (it.time ? '<small style="color:#94a3b8;white-space:nowrap;">' + escapeHtml(it.time) + '</small>' : '') + '</div>';
    }).join('') + '</div></div>';

  var col2 = '<div class="hot-news-box" style="margin:0;background:' + (hasLivePend ? '#450a0a' : '#1e1b4b') + ';border-color:' + (hasLivePend ? '#ef4444' : '#111') + ';display:flex;flex-direction:column;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:5px;flex-wrap:wrap;margin-bottom:6px;">' +
      '<b style="font-size:13.5px;color:#fca5a5;">👤 NHẬT KÝ CÁ NHÂN · SOS LIVE &amp; MẬT ÁN (72H)</b>' +
      '<div style="display:flex;gap:4px;flex-wrap:wrap;">' +
        '<button class="btn btn-sm" style="padding:3px 7px;font-size:10.5px;background:' + (muted ? '#475569;color:#fff;' : '#16a34a;color:#fff;') + '" data-act="toggleSosMute" title="Tắt sẽ không nhận cảnh báo tấn công Live">' + (muted ? '🔕 TẮT' : '🔔 BẬT') + '</button>' +
        (hasHidden ? '<button class="btn btn-sm btn-blue" style="padding:3px 7px;font-size:10.5px;" data-act="castSpell" data-id="SP_THUY1">🪞 SOI MẶT</button>' : '') +
        (hasLivePend ? '<button class="btn btn-sm btn-green" style="padding:3px 7px;font-size:10.5px;" data-act="dismissHomeSos">✓ ĐÃ XEM</button>' : '<button class="btn btn-sm btn-yellow" style="padding:3px 7px;font-size:10.5px;" data-act="openVoLamHub">⚔️ VÕ LÂM</button>') +
      '</div></div>' +
    '<div class="news-scroll">' + (sosItems.length ? sosItems.map(function (s) {
      var tc = s.kind === 'SOS' ? '#f87171' : (s.kind === 'WIN' ? '#4ade80' : (s.kind === 'HELP' ? '#facc15' : '#c084fc'));
      return '<div class="hot-news-item"><span><b style="color:' + tc + ';">[' + escapeHtml(s.tag) + ']</b> ' + escapeHtml(s.txt) + '</span>' + (s.time ? '<small style="color:#94a3b8;white-space:nowrap;">' + escapeHtml(s.time) + '</small>' : '') + '</div>';
    }).join('') : '<div style="font-size:13px;color:#cbd5e1;padding:12px 0;text-align:center;">' + (muted ? '🔕 Đang tắt cảnh báo SOS Live (bấm nút BẬT ở trên để nhận lại).' : '🛡️ Bình yên 72 giờ qua — chưa có đòn tấn công hay tin SOS nào!') + '</div>') + '</div></div>';

  return '<div class="news-sos-grid">' + col1 + col2 + '</div>';
}

function buildVipTabHtml(gold) {
  var isPvV = typeof isStudentPreviewMode === 'function' && isStudentPreviewMode();
  var tiers = [
    { id: 'VIP1', bg: 'linear-gradient(160deg,#fff7ed,#fed7aa)', tag: '🥉 VIP 1 • 30 NGÀY', hot: '⚡ KHỞI ĐẦU LỜI', name: 'ẤN TÍN ĐỒNG', costK: 'VIP1_COST', costD: 12000, discK: 'VIP1_DISC_PCT', discD: 15, perks: 'Giảm 15% toàn Chợ Đen & Upsale • Tặng ngay 1 Gương Tiền Tri • Huy hiệu Đồng lấp lánh!' },
    { id: 'VIP2', bg: 'linear-gradient(160deg,#f0f9ff,#bae6fd)', tag: '🥈 VIP 2 • 30 NGÀY', hot: '🔥 ĐÁNG MUA NHẤT', name: 'KIM BÀI BẠC', costK: 'VIP2_COST', costD: 28000, discK: 'VIP2_DISC_PCT', discD: 25, perks: 'Giảm 25% toàn Chợ Đen & Upsale • Giảm 15% Đột Kích Boss • Tặng 2 Gương • Huy hiệu Bạc tỏa sáng!' },
    { id: 'VIP3', bg: 'linear-gradient(160deg,#fefce8,#fde047)', tag: '🥇 VIP 3 • 90 NGÀY', hot: '👑 SIÊU LỜI NHẤT', name: 'HOÀNG KIM ĐẾ VƯƠNG', costK: 'VIP3_COST', costD: 65000, discK: 'VIP3_DISC_PCT', discD: 35, perks: 'Giảm kịch sàn 35% toàn Chợ Đen • Giảm 25% Đột Kích • Tặng 2 Gương + 1 Rương • Khung Sảnh Hoàng Kim lấp lánh!' }
  ];
  var curV = (typeof getClientVipInfo === 'function') ? getClientVipInfo() : { active: false };
  var curVBox = curV.active ? '<div class="neo-card" style="background:#dcfce7;border-color:#16a34a;color:#166534;font-size:14px;font-weight:900;">✅ BẠN ĐANG SỞ HỮU ' + curV.label + ' (Giảm -' + curV.discPct + '% toàn Chợ Đen • Còn ' + curV.daysLeft + ' ngày)!</div>' : '';
  return curVBox + '<div class="neo-card" style="background:#fffbeb;border-color:#d97706;font-size:13.5px;font-weight:800;color:#78350f;">👑 ĐẦU TƯ 1 LẦN — GIẢM GIÁ SÂU SUỐT HỌC KỲ! Bấm <b>[XEM]</b> trên từng gói để xem ví dụ nhân vật &amp; bảng tính số Vàng lãi ròng thực tế!</div>' +
    '<div class="grid-3">' + tiers.map(function (t) {
      var c = getRuleNum(t.costK, t.costD), d = getRuleNum(t.discK, t.discD), poor = gold < c, be = Math.round(c / Math.max(0.05, d / 100));
      return '<div class="vip-card" style="background:' + t.bg + ';">' +
        '<div><div style="display:flex;justify-content:space-between;gap:4px;flex-wrap:wrap;"><span class="pill" style="background:#111;color:#facc15;">' + t.tag + '</span><span class="pill hot-badge-wow" style="background:#dc2626;color:#fff;">' + t.hot + '</span></div>' +
        (typeof s16ItemIconHtml === 'function' ? s16ItemIconHtml(t.id, 'vip-crest-art') : '') + '<div style="font-size:17px;font-weight:900;margin:4px 0 5px 0;text-align:center;">' + t.name + '</div>' +
        '<div style="font-size:13.5px;font-weight:700;margin-bottom:8px;">' + t.perks + '</div>' +
        '<div style="font-size:12.5px;font-weight:800;color:#b91c1c;background:#fff;border:2px dashed #111;border-radius:7px;padding:6px;">' + (isPvV ? ('🔥 Giảm thẳng -' + d + '% mọi đơn Chợ Đen! (Bấm XEM để đọc đủ quyền lợi)') : ('Giảm -' + d + '% mọi đơn • Điểm hòa vốn: ' + fmtGold(be) + 'V')) + '</div></div>' +
        '<div style="margin-top:10px;"><div style="font-size:17px;font-weight:900;color:#b45309;margin-bottom:6px;">' + (isPvV ? previewPriceBadgeHtml() : (fmtGold(c) + ' VÀNG')) + '</div>' +
        '<div style="display:flex;gap:5px;"><button class="btn btn-sm" style="background:#fff;" data-act="openItemDemo" data-k="' + t.id + '">XEM</button><button class="btn btn-sm btn-yellow" data-act="openRoiCalc" data-k="' + t.id + '">🧮 LỜI</button>' +
        (function () {
          if (isPvV) return '<button class="btn btn-sm btn-disabled" style="flex:1;" data-act="previewLockTip" data-feat="' + escapeHtml(t.name) + '">🔒 SẮP KHAI MỞ</button>';
          var tNum = t.id === 'VIP3' ? 3 : (t.id === 'VIP2' ? 2 : 1);
          if (curV.active && curV.tier === tNum) return '<button class="btn btn-sm btn-green" style="flex:1;opacity:0.9;cursor:default;" disabled>✅ ĐANG SỞ HỮU</button>';
          if (curV.active && curV.tier > tNum) return '<button class="btn btn-sm btn-disabled" style="flex:1;" disabled>ĐÃ CÓ GÓI CAO HƠN</button>';
          return '<button class="btn btn-sm ' + (poor ? 'btn-disabled' : 'btn-red') + '" style="flex:1;" data-act="buyVip" data-tier="' + t.id + '">' + (curV.active ? '⬆️ NÂNG CẤP' : 'KÍCH HOẠT') + '</button>';
        })() + '</div></div></div>';
    }).join('') + '</div>';
}

function buildPerksTabHtml(gold) {
  var perks = [
    { id: 'AUCTION', tag: '👑 DUY NHẤT 1 SUẤT', limit: '⚠️ CHỈ 1 GIẢI/THÁNG', bg: '#fef3c7', name: '🔨 Đấu Giá Kín Cuối Tháng', k: 'AUCTION_MIN_BID', d: 20000, desc: 'Đặt Vàng bí mật rinh quà thật — không trúng hoàn ngay 90%!' },
    { id: 'PERK_NICK', tag: '💎 ĐỘC QUYỀN 30N', limit: '', bg: '#e0f2fe', name: '🏷️ Đổi Biệt Danh Hoàng Cung', k: 'PERK_NICKNAME_COST', d: 18000, desc: 'Ai mua trước khóa trước! Trùng tên đổi ngang sang đồ Chợ Đen.' },
    { id: 'PERK_SEAT', minVip: 1, tag: '🔒 YÊU CẦU VIP 1+', limit: '⚠️ GIỚI HẠN 2 SUẤT/TUẦN', bg: '#dcfce7', name: '💺 Chọn Chỗ Ngồi VIP 1 Tuần', k: 'PERK_SEAT_COST', d: 35000, desc: 'Tự chọn vị trí ngồi theo ý muốn suốt 1 tuần ngay trên lớp học!' },
    { id: 'PERK_HALF', minVip: 2, tag: '🔒 YÊU CẦU VIP 2+', limit: '⚠️ GIỚI HẠN 1 LẦN/THÁNG', bg: '#fee2e2', name: '📝 Giảm 50% Dòng Viết Phạt', k: 'PERK_PENALTY_HALF_COST', d: 50000, desc: 'Giảm một nửa số dòng chép phạt của 1 Unit (gửi thẳng thầy duyệt).' },
    { id: 'PERK_ALLY', minVip: 3, tag: '👑 CHÍ TÔN VIP 3', limit: '🔒 ĐỘC QUYỀN VIP 3', bg: 'linear-gradient(155deg,#fef08a,#fbcfe8)', name: '🤝 Cứu Bồ Đồng Đội (-50% Phạt)', k: 'PERK_RESCUE_ALLY_COST', d: 60000, desc: 'Đặc quyền Chí Tôn VIP 3! Giảm 50% dòng viết phạt cho bạn thân!' }
  ];
  var tetItems = Number(AppState.rules.TET_EVENT_ON) !== 0 ? [
    { id: 'TET_PA', tag: '🔥 SIÊU HỜI -48%', limit: '⚠️ CHỈ MỞ DỊP TẾT', bg: '#fef08a', name: '🛡️ Bùa Bình An Đầu Năm (Tết)', k: 'TET_PEACE_COST', d: 5000, desc: 'Combo gộp Bình An 3 Ngày (8.500V) + Hoãn Thuế 72h + 1 Thiên Nhãn!' },
    { id: 'TET_FW', tag: '🧧 TẾT LIMITED', limit: '⚠️ CHỈ MỞ DỊP TẾT', bg: '#fee2e2', name: '🧨 Pháo Hoa Khai Xuân 24h', k: 'TET_FIREWORK_COST', d: 4000, desc: 'Phát lời chúc Tết nền Đỏ-Vàng chạy toàn khối suốt 24 giờ!' },
    { id: 'TET_LX', tag: '🧧 TẾT LIMITED', limit: '⚠️ CHỈ MỞ DỊP TẾT', bg: '#ffedd5', name: '🧧 Bao Lì Xì Gửi Bạn', k: 'TET_LIXI_COST', d: 3000, desc: 'Tặng bạn thân bao Lì Xì +1.500V→+2.500V kèm lời chúc bất ngờ!' }
  ] : [];
  return '<div class="grid-2">' + tetItems.concat(perks).map(function (it) {
    var c = getRuleNum(it.k, it.d), isVipOk = false;
    var eff = (typeof getEffectivePriceFE === 'function') ? getEffectivePriceFE(c, isVipOk, isVipOk).finalPrice : c;
    var isPvP = typeof isStudentPreviewMode === 'function' && isStudentPreviewMode(), myVT = (!isPvP && typeof getClientVipInfo === 'function') ? getClientVipInfo().tier : 0, lockVip = !isPvP && (it.minVip || 0) > myVT;
    var poor = isPvP || gold < eff || lockVip, priceHtml = isPvP ? previewPriceBadgeHtml() : ((typeof fmtPriceTagFE === 'function') ? fmtPriceTagFE(c, isVipOk, isVipOk, it.id) : ('<b style="color:#b45309;">' + fmtGold(c) + ' V</b>'));
    var actAttr = isPvP ? ('data-act="previewLockTip" data-feat="' + escapeHtml(it.name) + '"') : (lockVip ? 'disabled' : (it.id === 'AUCTION' ? 'data-act="openAuctionBid"' : (it.id.indexOf('PERK_') === 0 ? ('data-act="buyPerk" data-pk="' + it.id + '"') : ('data-act="buyTetItem" data-id="' + it.id + '"'))));
    return '<div class="neo-card" style="margin:0;background:' + it.bg + ';color:#111;display:flex;flex-direction:column;justify-content:space-between;">' +
      '<div><div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:5px;"><span class="pill" style="background:#111;color:#facc15;">' + it.tag + '</span>' + (it.limit ? '<span class="pill" style="background:#dc2626;color:#fff;">' + it.limit + '</span>' : '') + '</div>' +
      '<div class="mkt-title-row">' + (typeof s16ItemIconHtml === 'function' ? s16ItemIconHtml(it.id, 'mkt-ic-img') : '') + '<b style="font-size:15px;line-height:1.3;">' + escapeHtml(it.name.replace(/^[^\w\u00C0-\u1EF9]+\s*/, '')) + '</b></div><div style="font-size:13px;margin:5px 0;color:#334155;font-weight:700;">' + escapeHtml(typeof scrubPreviewGold_ === 'function' ? scrubPreviewGold_(it.desc) : it.desc) + '</div></div>' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:5px;margin-top:8px;padding-top:7px;border-top:2px dashed rgba(0,0,0,0.15);flex-wrap:wrap;"><span>' + priceHtml + '</span><div style="display:flex;gap:5px;"><button class="btn btn-sm" style="background:#fff;" data-act="openItemDemo" data-k="' + it.id + '">XEM</button><button class="btn btn-sm btn-yellow" data-act="openRoiCalc" data-k="' + it.id + '">🧮</button><button class="btn btn-sm ' + (poor ? 'btn-disabled' : 'btn-purple') + '" ' + actAttr + '>' + (isPvP ? '🔒 SẮP KHAI MỞ' : (lockVip ? ('🔒 CẦN VIP ' + it.minVip) : 'ĐỔI NGAY')) + '</button></div></div></div>';
  }).join('') + '</div>';
}

function openItemDemoModal(itemKey) {
  if (typeof openRichItemDemoModal === 'function') { openRichItemDemoModal(itemKey); return; }
  AppState.inMarketModal = false;
  var m = ITEM_DEMO_META_S16[itemKey];
  if (!m) { AppUI.toast('Đang cập nhật mô tả chi tiết cho vật phẩm này!'); return; }
  var price = getRuleNum(m.k, m.d);
  var v1 = Math.round(price * (100 - getRuleNum('VIP1_DISC_PCT', 15)) / 100);
  var v2 = Math.round(price * (100 - getRuleNum('VIP2_DISC_PCT', 25)) / 100);
  var v3 = Math.round(price * (100 - getRuleNum('VIP3_DISC_PCT', 35)) / 100);
  var extra = '';
  if (m.dynBB) {
    var bbCnt = (AppState.profile && AppState.profile.blackbook && AppState.profile.blackbook.errors) ? AppState.profile.blackbook.errors.length : 12;
    var perDay = Math.max(1, bbCnt) * getRuleNum('TAX_PER_WORD_DAY', 50);
    extra = '<div class="neo-card" style="background:#fef2f2;border-color:#dc2626;color:#991b1b;font-size:13.5px;font-weight:800;margin-top:8px;">⚠️ TÍNH TOÁN THIỆT HẠI THỰC TẾ CỦA RIÊNG BẠN (' + bbCnt + ' từ Sổ Đen):<br>• Mỗi ngày mất: <b>-' + fmtGold(perDay) + ' Vàng</b> • Sau 7 ngày mất: <b>-' + fmtGold(perDay * 7) + ' Vàng</b> • Sau 30 ngày bay sạch: <b>-' + fmtGold(perDay * 30) + ' Vàng</b>!</div>';
  }
  var vipNote = (itemKey.indexOf('VIP') === 0 || itemKey.indexOf('PERK_') === 0 || itemKey === 'AUCTION') ? ''
    : '<div class="neo-card" style="background:#eff6ff;border-color:#2563eb;font-size:13.5px;margin-top:8px;"><b>👑 BẢNG GIÁ KHI CÓ VIP (TIẾT KIỆM THÊM):</b><br>• Giá thường: <b>' + fmtGold(price) + 'V</b> | VIP 1 (-15%): <b>' + fmtGold(v1) + 'V</b><br>• VIP 2 (-25%): <b>' + fmtGold(v2) + 'V</b> | VIP 3 (-35%): <b style="color:#dc2626;">' + fmtGold(v3) + 'V</b> (tiết kiệm ngay ' + fmtGold(price - v3) + 'V/lần mua!)</div>';
  var canSell = ['ITM1','ITM2','ITM3','ITM4','ITM5','LOUPE','STREAK','SP_KIM2','SP_KIM3','SP_MOC3','SP_THUY2','SP_HOA2','SP_THO3'].indexOf(itemKey) > -1;
  var sellP = (typeof calcSellBackPriceFE === 'function') ? calcSellBackPriceFE(price) : Math.floor(price * 0.32);
  var sellBox = canSell ? '<div style="font-size:13px;font-weight:800;color:#92400e;margin-top:6px;">💰 Dư không dùng hết? Bán lại ngay trong Balo thu về <b>+' + fmtGold(sellP) + ' Vàng</b> (~28% giá gốc, chống mua giảm giá bán lại kiếm lời).</div>' : '';
  var isPvD = typeof isStudentPreviewMode === 'function' && isStudentPreviewMode();
  var html = isPvD
    ? ('<div style="margin-bottom:8px;">' + previewPriceBadgeHtml() + '</div><div class="neo-card" style="background:#fffbeb;border-color:#d97706;color:#78350f;font-size:14px;font-weight:800;line-height:1.55;">👤 CÁCH HOẠT ĐỘNG &amp; TÌNH HUỐNG MINH HỌA:<br>' + escapeHtml(typeof scrubPreviewGold_ === 'function' ? scrubPreviewGold_(m.story || '') : (m.story || '')) + '</div><div class="neo-card" style="background:#eff6ff;border-color:#2563eb;color:#1e3a8a;font-size:13px;font-weight:800;">🔒 Bảng giá chính thức &amp; mức ưu đãi VIP sẽ được công bố đồng loạt vào ngày Khai Trương!</div>')
    : ('<div style="font-size:16px;font-weight:900;color:#b45309;margin-bottom:8px;">Giá niêm yết: ' + fmtGold(price) + ' VÀNG</div>' +
      '<div class="neo-card" style="background:#fffbeb;border-color:#d97706;color:#78350f;font-size:14px;font-weight:800;line-height:1.55;">👤 VÍ DỤ THỰC TẾ DỄ HIỂU:<br>' + escapeHtml(typeof scrubPreviewGold_ === 'function' ? scrubPreviewGold_(m.story || '') : (m.story || '')) + '</div>' +
      '<div class="neo-card" style="background:#f0fdf4;border-color:#16a34a;color:#166534;font-size:14px;font-weight:800;line-height:1.55;white-space:pre-line;">💎 PHÂN TÍCH LỢI ÍCH &amp; CON SỐ LỜI CỤ THỂ:\n' + escapeHtml(m.profit || '') + '</div>' + extra + vipNote + sellBox);
  AppUI.openModal('XEM CHI TIẾT: ' + m.n, html, '#0f172a', '#facc15', '<button class="btn btn-sm btn-yellow" data-act="openMarket">← QUAY LẠI CHỢ ĐEN</button>');
}

function renderTetCoupletsSideHtml() {
  if (Number(AppState.rules.TET_EVENT_ON) === 0 || AppState.liteMode) return '';
  var maiSvg = '<svg width="74" height="58" viewBox="0 0 80 60"><path d="M6 52 Q30 34 74 10" stroke="#451a03" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M26 38 Q40 44 58 40" stroke="#451a03" stroke-width="2.5" fill="none"/><circle cx="22" cy="30" r="8" fill="#facc15" stroke="#111" stroke-width="2"/><circle cx="44" cy="18" r="9" fill="#fde047" stroke="#111" stroke-width="2"/><circle cx="64" cy="24" r="7.5" fill="#facc15" stroke="#111" stroke-width="2"/><circle cx="48" cy="40" r="7" fill="#fef08a" stroke="#111" stroke-width="2"/><circle cx="22" cy="30" r="2.5" fill="#dc2626"/><circle cx="44" cy="18" r="2.8" fill="#dc2626"/><circle cx="64" cy="24" r="2.5" fill="#dc2626"/></svg>';
  var daoSvg = '<svg width="74" height="58" viewBox="0 0 80 60"><path d="M74 52 Q50 34 6 10" stroke="#451a03" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M54 38 Q40 44 22 40" stroke="#451a03" stroke-width="2.5" fill="none"/><circle cx="58" cy="30" r="8" fill="#f9a8d4" stroke="#111" stroke-width="2"/><circle cx="36" cy="18" r="9" fill="#f472b6" stroke="#111" stroke-width="2"/><circle cx="16" cy="24" r="7.5" fill="#fbcfe8" stroke="#111" stroke-width="2"/><circle cx="32" cy="40" r="7" fill="#f9a8d4" stroke="#111" stroke-width="2"/><circle cx="58" cy="30" r="2.5" fill="#be123c"/><circle cx="36" cy="18" r="2.8" fill="#be123c"/><circle cx="16" cy="24" r="2.5" fill="#be123c"/></svg>';
  var botOrn = '<div style="font-size:24px;margin-top:6px;filter:drop-shadow(0 2px 2px #111);">🏮</div>';
  return '<div class="tet-couplet-side tet-couplet-left" aria-hidden="true">' + maiSvg +
    '<div class="tet-couplet-en"><span>STUDY</span><span>SMART</span><span>GET</span><span>10/10</span><span style="color:#fff;">✦</span><span>ZERO</span><span>STRESS</span><span>ALL</span><span>WIN!</span></div>' +
    '<div class="tet-couplet-vn">🌼 Học thật thông minh<br>Thi 10/10 rạng danh!</div>' + botOrn + '</div>' +
    '<div class="tet-couplet-side tet-couplet-right" aria-hidden="true">' + daoSvg +
    '<div class="tet-couplet-en"><span>NEW</span><span>WORDS</span><span>EVERY</span><span>DAY</span><span style="color:#fff;">✦</span><span>TOP</span><span>SCORE</span><span>ALL</span><span>WAY!</span></div>' +
    '<div class="tet-couplet-vn">🌸 Từ mới mỗi ngày<br>Top điểm cả năm!</div>' + botOrn + '</div>';
}
function renderTetCoupletMobHtml() {
  if (Number(AppState.rules.TET_EVENT_ON) === 0 || AppState.liteMode) return '';
  var maiM = typeof s16ArtImg === 'function' ? s16ArtImg('mai', 'mob-arch-fl', 'Hoa Mai', '🌼') : '🌼';
  var daoM = typeof s16ArtImg === 'function' ? s16ArtImg('dao', 'mob-arch-fl', 'Hoa Đào', '🌸') : '🌸';
  return '<div class="tet-mob-arch" aria-hidden="true"><div class="tet-mob-row">' + maiM +
    '<div class="tet-mob-scrolls">' +
      '<div class="tet-mob-plaque"><div class="tet-mob-en">STUDY SMART, GET 10/10</div><div class="tet-mob-vn">🌼 Học thông minh · Thi 10!</div></div>' +
      '<div class="tet-mob-plaque"><div class="tet-mob-en">NEW WORDS EVERY DAY</div><div class="tet-mob-vn">🌸 Từ mới mỗi ngày · Top!</div></div>' +
    '</div>' + daoM + '</div></div>';
}
var _dashBuffClockId = null;
function fmtCountdownFE_(expMs) {
  var rem = Math.max(0, Math.floor((expMs - Date.now()) / 1000));
  if (rem >= 86400) return Math.ceil(rem / 86400) + ' ngày';
  var h = Math.floor(rem / 3600), m = Math.floor((rem % 3600) / 60), s = rem % 60;
  return h > 0 ? (h + 'g ' + String(m).padStart(2, '0') + 'p') : (String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0'));
}
function startDashBuffClock_() {
  if (_dashBuffClockId) clearInterval(_dashBuffClockId);
  _dashBuffClockId = setInterval(function () {
    if (AppState.screen !== 'dashboard') { clearInterval(_dashBuffClockId); _dashBuffClockId = null; return; }
    if (typeof updateWingClockTick_ === 'function') updateWingClockTick_();
    document.querySelectorAll('[data-exp]').forEach(function (el) {
      var exp = parseInt(el.getAttribute('data-exp'), 10) || 0, lb = el.getAttribute('data-lbl') || '';
      if (exp <= Date.now()) el.remove();
      else { var cdS = el.querySelector('.s16-cd'); if (cdS) cdS.textContent = fmtCountdownFE_(exp); else el.textContent = lb + ' • ' + fmtCountdownFE_(exp); }
    });
  }, 1000);
}
