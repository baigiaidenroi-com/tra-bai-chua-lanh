// =========================================================================
// FILE: js_item_encyclopedia.js | DU AN: TRA BAI CHUA LANH S16 (V16.14.4-WOW)
// MO TA: Bach khoa chi tiet ALL vat pham & 3 Goi VIP (co list full quyen loi,
//        % tiet kiem, lien ket Combo & vi du minh hoa rieng cho PREVIEW/LIVE
//        100% tu nhien, KHONG bi thay chu "Vang (cong bo...)" kho doc).
// =========================================================================

var ITEM_ENCYC_S16 = {
  VIP1: { badge: '🥉 HẠNG ĐỒNG · 30 NGÀY',
    perks: [
      '<b>Giảm thẳng -15% toàn bộ Chợ Đen & Upsale phòng thi</b> suốt 30 ngày (cứ mua 10 phần chỉ trả 8.5 phần!).',
      '<b>Giảm -15% giá mua 🗝️ Chìa Khóa Hoàng Gia</b> để mở Rương Nhiệm Vụ.',
      '<b>Tăng tỷ lệ nổ đồ Hiếm & Siêu Hiếm Rương Nhiệm Vụ từ 15% → 22%</b> (giảm mạnh tỷ lệ rơi ô cơ bản từ 45% xuống 35%).',
      '<b>Mở khóa 3 đặc quyền chỉ dành cho VIP 1+:</b> 👑 Sắc Lệnh Đại Xá Hình Bộ · 🧿 Bùa Bình An 7 Ngày (4 Giáp) · 💺 Chọn Chỗ Ngồi VIP trên lớp.',
      '<b>Tặng ngay 1 🔮 Gương Tiền Tri Soi Đề</b> vào Balo + <b>Huy hiệu Ấn Tín Đồng lấp lánh</b> cạnh tên.'
    ],
    exPrev: 'Bạn Châu chăm mua Gương Tiền Tri, Bùa Bình An và Chìa Khóa mỗi tuần. Nhờ có VIP 1 giảm -15% mọi đơn liên tục 30 ngày + được tặng sẵn 1 Gương Tiền Tri và mở khóa Chọn Chỗ Ngồi VIP, tổng tiền tiết kiệm cuối tháng vượt xa chi phí kích hoạt gói!',
    exLive: 'Bạn Châu mỗi tháng chi khoảng 100.000V ở Chợ Đen. Kích hoạt VIP 1 (12.000V) giúp tiết kiệm ngay 15.000V tiền giảm giá -15% + nhận quà 1 Gương Tiền Tri (2.000V) → LÃI RÒNG ngay +5.000V chưa tính đặc quyền mở khóa!'
  },
  VIP2: { badge: '🥈 HẠNG BẠC · 30 NGÀY · BÁN CHẠY',
    perks: [
      '<b>Giảm mạnh -25% toàn bộ Chợ Đen & Upsale phòng thi</b> (mua 4 món chỉ phải trả tiền 3 món — tiết kiệm 1/4 chi phí mỗi đơn!).',
      '<b>Giảm -15% phí Đột Kích Tụ Bảo Bồn Hoàng Gia</b> & <b>-25% giá 🗝️ Chìa Khóa Hoàng Gia</b>.',
      '<b>Mở khóa độc quyền 💎 Rương Phú Hào (tối đa 2 rương/ngày, 0 cần Chìa)</b> — luôn nổ bộ đôi 2 vật phẩm cao cấp!',
      '<b>Tăng mạnh tỷ lệ nổ đồ Hiếm & Siêu Hiếm Rương Nhiệm Vụ lên 30%</b> (gấp đôi người thường!).',
      '<b>Mở khóa toàn bộ đặc quyền VIP 1 + thêm 📝 Giảm 50% Dòng Viết Phạt (VIP 2+)</b>.',
      '<b>Tặng ngay 2 🔮 Gương Tiền Tri</b> vào Balo + <b>Huy hiệu Kim Bài Bạc + Khung Sảnh Bạc phát sáng</b>!'
    ],
    exPrev: 'Bạn Khánh thường xuyên mua bùa thi L1, săn Chìa Khóa mở Rương Nhiệm Vụ và Đột Kích Tụ Bảo Bồn. Có VIP 2, mọi đơn mua đều rẻ hơn đúng 1/4 (-25%), phí Đột Kích rẻ hơn -15%, lại mở được Rương Phú Hào mỗi ngày → dùng 1 tháng đã hoàn vốn và dư lời cực lớn!',
    exLive: 'Bạn Khánh chi ~140.000V/tháng ở Chợ Đen & Đột Kích. Bật VIP 2 (28.000V) tiết kiệm ngay 35.000V (-25%) + 4.500V phí Đột Kích + quà 2 Gương (4.000V) = Tổng lợi ích 43.500V → LÃI RÒNG +15.500V!'
  },
  VIP3: { badge: '👑 CHÍ TÔN ĐẾ VƯƠNG · 90 NGÀY · LỜI NHẤT',
    perks: [
      '<b>Giảm kịch sàn -35% toàn bộ Chợ Đen & Upsale phòng thi suốt 90 NGÀY (trọn 3 tháng Học Kỳ 2!)</b> — tiết kiệm hơn 1/3 giá mọi đơn!',
      '<b>Giảm -25% phí Đột Kích Tụ Bảo Bồn</b> & <b>-35% giá 🗝️ Chìa Khóa Hoàng Gia</b>.',
      '<b>ĐẶC QUYỀN RƯƠNG ĐỈNH CAO: XÓA SẠCH 0% Ô CƠ BẢN</b> khi mở Rương Nhiệm Vụ (100% rơi từ Bậc Cao Cấp trở lên, tới <b>45% nổ đồ Hiếm & Siêu Hiếm!</b>).',
      '<b>Mở khóa độc quyền 👑 Siêu Rương Đế Vương (1 rương/ngày, 0 cần Chìa)</b> — luôn nổ 3 món siêu cấp hoặc Chiến Giáp 14 Ngày!',
      '<b>Mở khóa ĐỘC QUYỀN 2 MÓN CHÍ TÔN VIP 3:</b> 👑 Chiến Giáp Đế Vương 14 Ngày (6 Giáp + Miễn Thuế + Phản Đòn) & 🤝 Cứu Bồ Đồng Đội (-50% Viết Phạt cho bạn thân).',
      '<b>Tặng ngay 2 🔮 Gương Tiền Tri + 1 🟢 Rương Chuyên Cần</b> + <b>Khung Sảnh Hoàng Kim Đế Vương lấp lánh toàn khối</b>!'
    ],
    exPrev: 'Bạn Đức đầu tư 1 lần gói VIP 3 dùng trọn 3 tháng Học Kỳ 2: mọi vật phẩm từ Gương, Linh Đan đến Chìa Khóa đều rẻ hơn hơn 1/3 (-35%), mở Rương Nhiệm Vụ không bao giờ trúng ô thấp nhất, lại mở được Siêu Rương Đế Vương & khoác Chiến Giáp 14 Ngày bất bại toàn khối!',
    exLive: 'Trong 90 ngày, bạn Đức chi ~250.000V ở Chợ Đen. Nhờ VIP 3 (65.000V) giảm kịch sàn -35% tiết kiệm tới 87.500V + giảm Đột Kích 15.000V + quà 5.500V = Tổng lợi ích 108.000V → LÃI RÒNG +43.000V!'
  },
  ITM1: { combo: '🔥 Bộ Săn Điểm 10 (1/3)',
    perks: [
      'Mở chế độ <b>Thám Thính soi nháp 100% câu hỏi</b> của bài Thi L1 trước khi bước vào thi thật (lượt soi nháp 0 ghi điểm, 0 phạt Sổ Đen).',
      'Mua sẵn cất trong Balo (tối đa 3 cái/ngày); dùng ngay tại Sảnh Kiểm Tra trước khi bấm Mở Phong Ấn Thi Thật.',
      'Ráp cùng <i>Kim — Bài Trạng Nguyên</i> & <i>Hỏa — Phụng Liên Trảm</i> để kích hoạt <b>🔥 Bộ Săn Điểm 10</b> (+15% thưởng & tặng 🟡 Rương Nhiệm Vụ)!'
    ],
    exPrev: 'Bạn Minh chuẩn bị thi L1 Unit 7 Word Form 15 câu khó. Thay vì thi mù dễ sai nhiều câu rồi dính Thuế Hình Bộ cả tuần, Minh bật Gương Tiền Tri xem trước toàn bộ 15 câu, ôn thuộc làu 3 phút rồi mới vào thi thật đạt trọn 10/10!',
    exLive: 'Bỏ vốn 2.000V (VIP 3 chỉ 1.300V) soi trước đề 15 câu → vào thi thật 10/10 thu 3.000V + 520V Combo + 1.500V Early Bird = +5.020V → LÃI RÒNG +3.020V và né sạch Thuế Sổ Đen!'
  },
  ITM2: {
    perks: [
      'Kích hoạt <b>25 phút Tập Trung Tuyệt Đối</b> (hiện đồng hồ đếm ngược lấp lánh ngay trên đầu Sảnh Chính).',
      'Trong 25 phút: Linh Vệ Sĩ chuyển sang <b>100% cộng thưởng (+5% → +15%, không bao giờ trừ)</b> & <b>nhân đôi (x2) thưởng Combo</b> cho mọi bài Thi L1 đạt &ge; 9.0đ!',
      'Không giới hạn số bài thi L1 trong 25 phút — ôn kỹ sẵn 2–3 phần rồi uống 1 viên để ăn trọn thưởng 1 lượt!'
    ],
    exPrev: 'Tối cuối tuần, bạn Lan ôn sẵn 3 bài L1 (Vocab P1, P2 và Prep P1). Lan bấm kích hoạt Linh Đan Tụ Khí trong Balo rồi làm liền cả 3 bài đạt 9.5–10đ trong 25 phút → cả 3 bài đều được Linh Vệ Sĩ cộng dương + x2 Combo cực khủng!',
    exLive: 'Bỏ vốn 4.500V (VIP 2 chỉ 3.375V), làm 3 bài L1 đạt >= 9.0đ trong 25 phút nhận thêm tới +7.500V → LÃI RÒNG ngay +3.000V → +4.125V!'
  },
  ITM3: { combo: '⚖️ Bộ Khắc Tinh Sổ Đen (1/3)',
    perks: [
      '<b>Đỡ trọn 3 cú gõ sai đầu tiên</b> trong Phòng Phục Thù Hình Bộ (không bị phạt trừ Vàng ở 3 lần sai đó!).',
      'Mua sẵn cất Balo rẻ hơn tới <b>37%</b> so với mua khẩn cấp khi đang thi trong Phòng Phục Thù.',
      'Ráp cùng <i>👁️ Thiên Nhãn</i> & <i>🔍 Kính Lúp</i> bật <b>⚖️ Bộ Khắc Tinh Sổ Đen</b> (tăng mạnh thưởng/từ & tặng thêm +1 lượt Phục Thù miễn phí trong ngày!).'
    ],
    exPrev: 'Bạn Khoa có 8 từ Sổ Đen nhưng chưa chắc chắn hoàn toàn 100%. Vì luật mới gõ sai trong Phòng Phục Thù bị phạt nặng, Khoa mang sẵn Hộ Thể Kim Chung cất trong Balo để đỡ an toàn 3 cú trượt đầu tiên, vừa tiết kiệm 37% so với mua gấp!',
    exLive: 'Mỗi cú sai Hình Bộ bị phạt -300V (3 cú = -900V). Mua sẵn 1.000V rẻ hơn 37% so với mua khẩn cấp 1.600V trong phòng thi!'
  },
  ITM4: {
    perks: [
      'Ngăn Thái Phó xáo trộn vị trí câu hỏi khi chuyển từ màn <b>Soi Nháp Gương Tiền Tri</b> sang <b>Thi Thật L1</b>.',
      'Giữ y nguyên 100% thứ tự câu 1 → câu cuối giúp bạn gõ đúng nhịp trí nhớ không bị khựng.'
    ],
    exPrev: 'Bạn Nam vừa soi nháp bài Word Form 20 câu dài bằng Gương Tiền Tri. Nam bật Bùa Ngưng Đọng để khi vào Thi Thật thứ tự câu vẫn y hệt lúc soi → giữ trọn mạch Combo 10 liên tiếp đạt 10/10!',
    exLive: 'Giữ nguyên mạch Combo 10 (+520V) + Kim Bài Trạng Nguyên (+2.200V) + Early Bird (+1.500V) = ăn trọn +4.220V thưởng phụ!'
  },
  ITM5: {
    perks: [
      '<b>Rút nhanh 3 từ ngẫu nhiên</b> ra khỏi Sổ Đen Hình Bộ ngay lập tức để hạ số từ xuống dưới ngưỡng 5 từ (<b>cắt Thuế hàng ngày ngay!</b>).',
      '<b>Lưu ý luật Sổ Tay Thù Vặt:</b> 3 từ đó sẽ ẩn đi và sau <b>2–5 lần đăng nhập</b> Thái Phó sẽ bất ngờ khảo lại (gõ đúng xóa vĩnh viễn + nhận thưởng; gõ sai văng ngược lại Sổ Đen!).'
    ],
    exPrev: 'Bạn Vy đang tồn đúng 7 từ Sổ Đen nên ngày nào cũng bị thu Thuế (ngưỡng &ge; 5 từ). Vy dùng Thánh Chỉ Ân Xá rút ngay 3 từ → Sổ Đen tụt xuống còn 4 từ (ngưng Thuế ngay lập tức!), rồi tranh thủ ôn kỹ 3 từ đó chờ Thái Phó khảo lại!',
    exLive: 'Tụt từ 7 xuống 4 từ giúp cắt đứt -350V/ngày × 7 ngày = tiết kiệm 2.450V Thuế + khi trả bài Sổ Thù Vặt đúng nhận lại +300V!'
  },
  SP_DAIXA: { badge: '🔒 YÊU CẦU VIP 1+',
    perks: [
      '<b>Quét sạch 100% TOÀN BỘ từ sai</b> trong Sổ Đen Hình Bộ về 0 chỉ bằng 1 chạm — cắt đứt hoàn toàn Thuế hàng ngày ngay lập tức!',
      '<b>Đặc quyền dành riêng từ VIP 1 trở lên</b> (được áp dụng giảm giá VIP & săn Flash Sale tới -45%!).',
      '<b>Lưu ý luật Sổ Tay Thù Vặt:</b> Toàn bộ từ được đại xá sẽ chờ Thái Phó khảo bài bất ngờ sau 2–5 lần đăng nhập (chỉ được xin khất 1 lần duy nhất!).'
    ],
    exPrev: 'Bạn Hùng lỡ để Sổ Đen dồn tới 25 từ nên ngày nào cũng bị chảy máu Thuế nặng. Hùng bật VIP 1 rồi dùng Sắc Lệnh Đại Xá quét sạch 25 từ về 0 trong 1 giây, cắt đứt Thuế ngay rồi tranh thủ học kỹ lại trước khi Thái Phó hỏi thăm!',
    exLive: 'Để yên 25 từ sẽ mất -1.250V/ngày (-8.750V/tuần, -37.500V/tháng). Đại Xá quét sạch ngay + trả bài Thù Vặt đúng nhận lại +2.500V!'
  },
  LOUPE: { combo: '⚖️ Bộ Khắc Tinh Sổ Đen (3/3)',
    perks: [
      'Mở gợi ý <b>2 chữ cái đầu tiên + tổng số ký tự + phát loa đọc chuẩn</b> ngay trong Phòng Phục Thù Hình Bộ & Tự Luyện (không dùng trong Thi L1).',
      'Mua không giới hạn số lượng, cực kỳ hữu ích với những từ dài khó nhớ mặt chữ.',
      'Ráp đủ 3 món <i>Kim Chung + Thiên Nhãn + Kính Lúp</i> bật <b>⚖️ Bộ Khắc Tinh Sổ Đen</b>!'
    ],
    exPrev: 'Bạn Thảo đang Phục Thù Sổ Đen gặp từ dài "biodiversity" bị quên cách viết. Thảo bấm Kính Lúp → hiện ngay gợi ý "bi... (12 ký tự)" kèm giọng đọc chuẩn → gõ đúng 100%, né phạt trừ Vàng & xóa vĩnh viễn khỏi Sổ Đen!',
    exLive: 'Bỏ 800V (VIP 3 chỉ 520V) để né phạt sai -300V, nhận +150V sửa đúng và cắt vĩnh viễn -50V/ngày tiền thuế của từ đó!'
  },
  STREAK: {
    perks: [
      '<b>Tự động vá liền mạch chuỗi ngày chuyên cần</b> nếu bạn lỡ bận hoặc ốm quên vào App 1 ngày.',
      'Giữ nguyên tiến độ nhận 🟢 Rương Chuyên Cần chuỗi 3 ngày & thành tích học tập không bị tụt về 0.'
    ],
    exPrev: 'Bạn An học đều đặn suốt 13 ngày liên tiếp, tối ngày 14 bị sốt quên vào App. Nhờ mua sẵn Bùa Vá Chuỗi trong Balo, chuỗi 14 ngày của An được bảo toàn nguyên vẹn!',
    exLive: 'Bảo vệ nguyên vẹn chuỗi ngày chuyên cần & các mốc Rương thưởng trị giá hàng nghìn Vàng.'
  },
  PEACE_1D: {
    perks: [
      'Tạo <b>2 Lớp Giáp bảo vệ (tỷ lệ chặn 70% đòn tấn công)</b> trong suốt <b>24 giờ</b>.',
      '<b>Tự động Đóng Băng Thuế Hình Bộ 24 giờ</b> (tặng kèm tác dụng Hoãn Thuế miễn phí!).'
    ],
    exPrev: 'Bạn Phúc vừa lên Top Phú Hào nên tối nay dễ bị nhiều bạn bắn bùa rút Vàng. Phúc bật Bùa Bình An 24h để vừa dựng 2 Lớp Giáp chặn đòn, vừa miễn Thuế Hình Bộ suốt 1 ngày!',
    exLive: 'Chỉ cần chặn 1 phát Kim Châm đã giữ lại 3.200V–4.500V + miễn 1 ngày Thuế → LỜI NGAY từ đòn chặn đầu tiên!'
  },
  PEACE_3D: { combo: '⚔️ Bộ Bất Bại Võ Lâm (1/2)',
    perks: [
      'Tạo <b>3 Lớp Giáp kiên cố (tỷ lệ chặn 75% đòn)</b> + <b>Đóng Băng Thuế Hình Bộ suốt 72 giờ</b>.',
      '<b>Tiết kiệm ngay -19%</b> so với mua lẻ 3 lần gói 24h.',
      'Ráp cùng <i>⚡ Kim — Cang Phản Phệ / Phản Chấn</i> bật <b>⚔️ Bộ Bất Bại Võ Lâm</b>: mỗi lần phản đòn thành công tự hồi phục +1 Lớp Giáp!'
    ],
    exPrev: 'Bạn Mai muốn an tâm cày bài trọn 3 ngày cuối tuần mà không phải canh gia hạn khiên. Gói 3 Ngày vừa rẻ hơn mua lẻ 19%, vừa nâng sức bền lên 3 Lớp Giáp + miễn Thuế 72h!',
    exLive: 'Giá 8.500V thay vì 3 × 3.500V = 10.500V → tiết kiệm ngay 2.000V (-19%), chỉ ~2.833V/ngày!'
  },
  PEACE_7D: { badge: '🔒 YÊU CẦU VIP 1+ · TIẾT KIỆM -35%', combo: '⚔️ Bộ Bất Bại Võ Lâm (1/2)',
    perks: [
      'Tạo <b>4 Lớp Giáp siêu bền (tỷ lệ chặn 80% đòn)</b> + <b>Đóng Băng Thuế Hình Bộ trọn 7 ngày</b>.',
      '<b>Tiết kiệm tới -35%</b> so với mua lẻ 7 lần gói 24h (đặc quyền mở khóa từ VIP 1+!).',
      'Ráp cùng <i>Phản Phệ / Phản Chấn</i> tự hồi phục +1 Lớp Giáp mỗi khi phản đòn thành công!'
    ],
    exPrev: 'Bạn Đức đứng Top 1 Phú Hào cả khối, ngày nào cũng bị săn đón. Đức mua 1 lần gói 7 Ngày rẻ hơn mua lẻ tới 35%, sở hữu 4 Lớp Giáp cực dày và yên tâm học suốt cả tuần!',
    exLive: 'Chỉ 16.000V thay vì 24.500V (tiết kiệm 8.500V = -35%), tính ra chỉ ~2.285V/ngày cho 4 Lớp Giáp!'
  },
  PEACE_14D: { badge: '👑 CHÍ TÔN ĐỘC QUYỀN VIP 3', combo: '⚔️ Bộ Bất Bại Võ Lâm (Sẵn đủ bộ!)',
    perks: [
      '<b>Siêu phẩm Chí Tôn chỉ dành riêng cho VIP 3:</b> Gộp trọn <b>6 Lớp Giáp (chặn 85%)</b> + <b>Miễn Thuế 14 ngày</b> + <b>Phản Chấn Kim Cang hút ngược không giới hạn suốt 14 ngày</b>!',
      '<b>Tiết kiệm tới hơn 65%</b> so với mua lẻ 2 tuần Bình An 7N + 2 tuần Phản Chấn 7N (đặc biệt VIP 3 còn được giảm tiếp -35%!).',
      'Ai đánh lén bạn sẽ lập tức bị lật mặt, phản đòn hút ngược Vàng và bạn còn <b>tự hồi phục +1 Lớp Giáp</b>!'
    ],
    exPrev: 'Bạn Đức là Đế Vương VIP 3 muốn phòng thủ tuyệt đối 2 tuần liền. Thay vì mua rời 2 tuần Bình An + 2 tuần Phản Chấn tốn gần gấp 3 lần, Đức khoác Chiến Giáp Đế Vương 14 Ngày vừa siêu rẻ vừa bất khả xâm phạm toàn khối!',
    exLive: 'Tổng giá trị lẻ 68.000V → Giá VIP 3 chỉ 22.750V (TIẾT KIỆM TỚI 45.250V!) cho 6 Giáp + Miễn Thuế + Phản Chấn 14 ngày!'
  },
  SP_REFLECT7D: { combo: '⚔️ Bộ Bất Bại Võ Lâm (2/2)',
    perks: [
      'Khoác giáp <b>Phản Chấn không giới hạn số lần suốt 7 ngày</b>: bất kỳ ai bắn bùa đánh lén bạn đều bị chặn sạch, bêu tên trên Bản Tin Hóng Hớt & bị hút ngược Vàng!',
      'Khi mang cùng <i>🧿 Bùa Bình An</i> tự động bật <b>⚔️ Bộ Bất Bại Võ Lâm</b> (mỗi lần phản đòn tự hồi phục +1 Lớp Giáp!).'
    ],
    exPrev: 'Bạn Bảo đứng Top 2 Phú Hào, mỗi tuần bị 5–6 bạn đánh lén. Bảo bật Phản Chấn 7 Ngày → suốt cả tuần kẻ nào đánh lén cũng tự mất tiền ngược cho Bảo, chẳng mấy chốc Bảo thu lại vượt xa vốn mua bùa!',
    exLive: 'Chặn 5 cú đánh = né mất ~15.000V + hút ngược 5 × 2.000V = +10.000V → Tổng lợi ích ~25.000V (vượt xa giá 18.000V)!'
  },
  SP_BREAK: {
    perks: [
      'Vũ khí chuyên trị các đại gia bật Bùa Bình An: <b>tỷ lệ xuyên khiên tới 60%</b> (tăng lên <b>70%</b> nếu ví bạn giàu gấp đôi đối thủ!).',
      '<b>LUÔN bào rụng -2 Lớp Giáp Bình An</b> ngay cả khi đối thủ đỡ được sát thương — khiến khiên nhanh chóng vỡ vụn!'
    ],
    exPrev: 'Bạn Long thấy Top 1 đang bật Bùa Bình An 3 Giáp nên bùa thường khó xuyên. Long phóng Phá Giáp Hỏa Tiễn → bào thẳng -2 Lớp Giáp khiến khiên đối thủ gần như vỡ tan và xuyên thẳng rút thưởng lớn!',
    exLive: 'Xuyên thủng khiên Phú Hào rút mạnh thưởng + phá nát 2 lớp giáp khiến đối thủ mất nửa giá trị gói Bình An!'
  },
  SP_SPY_CHECK: {
    perks: [
      'Mở bảng <b>Mật Thám 2 Chiều</b> kiểm tra toàn bộ các phi vụ đánh lén bạn đã thực hiện trong 72 giờ qua.',
      'Báo rõ phi vụ nào <b>đã bị đối thủ dùng Thủy Kính soi ra mặt</b> và phi vụ nào vẫn an toàn — hỗ trợ bấm <b>Xóa Dấu Vết 24h</b> để ẩn mình hoàn toàn!'
    ],
    exPrev: 'Bạn Quân vừa phóng bùa ẩn danh lên Top 1, lo sợ bị Top 1 soi ra mặt trả đũa. Quân thuê Mật Thám kiểm tra tình hình trước để chủ động Xóa Dấu Vết hoặc bật khiên phòng thủ kịp thời!',
    exLive: 'Chi 1.200V kiểm tra & xóa dấu vết để tránh bị Phú Hào trả đòn mất 4.500V–6.000V!'
  },
  SP_KIM1: {
    perks: [
      '<b>Ẩn danh 100%</b> trích ngay <b>4%</b> ví của 1 Phú Hào không bật khiên (những bạn ví thấp được Ví Bảo Hộ tự bảo vệ).',
      'Đồng thời <b>bào mòn -1 Lớp Giáp</b> nếu đối thủ đang bật Bùa Bình An.'
    ],
    exPrev: 'Bạn Hải thấy bạn Nam đang đứng Top giàu mà quên bật Bùa Bình An. Hải phóng Kim — Châm Trích Lộc ẩn danh → vừa rút thưởng nhanh gọn vừa bào giáp, đối thủ chỉ thấy tên "Kẻ Giấu Mặt"!',
    exLive: 'Bỏ vốn 2.500V (VIP 3 chỉ 1.625V), thu ròng sau thuế tới +3.600V → LÃI RÒNG ngay +1.100V → +1.975V!'
  },
  SP_KIM2: { combo: '⚔️ Bộ Bất Bại Võ Lâm (2/2)',
    perks: [
      '<b>Gài bẫy kín trong Balo</b> (đối thủ hoàn toàn không biết bạn đang gài bẫy!).',
      'Tự động kích nổ khi bị đánh lén: chặn 100% sát thương, <b>lột mặt nạ đích danh thủ phạm</b> & <b>hút ngược Vàng</b> từ kẻ tấn công!',
      'Ráp cùng <i>🧿 Bùa Bình An</i> bật <b>⚔️ Bộ Bất Bại Võ Lâm</b> (tự hồi +1 Lớp Giáp khi bẫy nổ!).'
    ],
    exPrev: 'Bạn Trang mua sẵn 1 lá Kim — Cang Phản Phệ giấu kín trong Balo. Tối đó bạn Huy định đánh lén Trang → bẫy bất ngờ nổ tung, Trang không mất một xu nào mà còn lột mặt & hút ngược tiền từ Huy!',
    exLive: 'Bỏ 1.800V giữ nguyên ví + hút ngược +2.000V về tay → LỜI RÒNG tiền mặt + bảo toàn cả kho Vàng!'
  },
  SP_KIM3: { combo: '🔥 Bộ Săn Điểm 10 (2/3)',
    perks: [
      'Lập Cam Kết Học Bá trước khi vào Thi L1: đạt <b>&ge; 9.5đ &amp; 0 lần rời màn hình</b> sẽ được <b>nhân đôi (x2) toàn bộ thưởng Combo</b>!',
      'Ráp đủ 3 món <i>Gương Tiền Tri + Kim — Bài Trạng Nguyên + Hỏa — Phụng Liên Trảm</i> kích hoạt <b>🔥 Siêu Bộ Săn Điểm 10</b> (nhân tiếp x1.5 Trạng Nguyên + tặng thêm 1 🟡 Rương Nhiệm Vụ!).'
    ],
    exPrev: 'Bạn Linh ôn rất kỹ Unit 7 và tự tin đạt 10/10. Linh tích chọn Kim — Bài Trạng Nguyên ngay tại Sảnh Kiểm Tra → thi đạt 10/10 (0 rời Tab) lập tức nhân đôi thưởng Combo cực đậm!',
    exLive: 'Bỏ vốn 1.500V (VIP 2 chỉ 1.125V) nhận thêm tới +2.200V thưởng Trạng Nguyên → LÃI RÒNG ngay +700V → +1.075V!'
  },
  SP_MOC1: {
    perks: [
      'Kết đôi <b>Song Tu 48 giờ</b> cùng 1 người bạn thân để cùng nhau tạo động lực hoàn thành bài Thi L1 đạt &ge; 8.5đ.',
      'Khi cả 2 cùng hoàn thành mục tiêu trong 48h: <b>cả 2 đều nhận thưởng + tặng thêm 🟢 Rương Chuyên Cần miễn phí</b>!'
    ],
    exPrev: 'Bạn An rủ bạn Bình lập khế ước Song Tu 48h để cùng ôn Unit 7. Tối hôm đó cả 2 đều thi L1 đạt 9.0đ → cả đôi bạn cùng nhận thưởng nóng và rinh thêm Rương miễn phí!',
    exLive: 'Cả 2 cùng xong L1 >= 8.5đ: mỗi bạn nhận +500V + 1 Rương miễn phí → Tổng quà 2 bạn trị giá ~4.000V!'
  },
  SP_MOC2: {
    perks: [
      'Gửi tặng bạn thân đang kẹt Sổ Đen gói <b>Bảo Hộ 0 Mất Máu (không bị phạt gõ sai) + Hoãn Thuế + 1 Thiên Nhãn</b>!',
      'Khi người bạn đó vượt khó sửa đúng từ, Triều Đình tự động <b>hoàn lại 50% chi phí nghĩa hiệp</b> cho bạn!'
    ],
    exPrev: 'Bạn Tú thấy bạn cùng bàn đang kẹt nhiều từ Sổ Đen, sợ gõ sai bị phạt nặng. Tú gửi tặng Mộc — Diệp Cứu Viện giúp bạn bật khiên 0 Mất Máu để yên tâm gỡ sạch Sổ Đen, lại được Triều Đình hoàn nửa chi phí!',
    exLive: 'Bỏ 1.000V giúp bạn gỡ Sổ Đen 0 mất máu — bạn sửa xong >= 3 từ được hoàn ngay +500V (thực chi chỉ 500V)!'
  },
  SP_THUY1: {
    perks: [
      'Phá tan màn che ẩn danh của <b>TẤT CẢ</b> các phi vụ đánh lén nhằm vào bạn suốt <b>72 giờ qua</b> chỉ với 1 lần kích hoạt!',
      'Lộ rõ đích danh đích danh tên thủ phạm ngay trong Cột 2 <i>SOS Live & Mật Án</i>.'
    ],
    exPrev: 'Bạn Khôi sáng mở App thấy bị "Kẻ Giấu Mặt" bắn liền 2 phát bùa. Khôi dùng Thủy — Kính Chiếu Yêu 1 phát quét lộ sạch danh tính tất cả thủ phạm trong 72h qua để lên kế hoạch phản đòn!',
    exLive: 'Chỉ 1.500V soi ra toàn bộ thủ phạm trong 72h để trả đòn lấy lại tới 3.600V!'
  },
  SP_THUY2: { combo: '⚖️ Bộ Khắc Tinh Sổ Đen (2/3)',
    perks: [
      'Cấp <b>3 lượt soi khung chữ & phát loa đọc mẫu</b> trong Phòng Phục Thù Hình Bộ và Tự Luyện (không dùng trong Thi L1).',
      '1 lá bùa cứu trọn 3 từ khó — cực kỳ an toàn dưới luật phạt gõ sai nghiêm khắc của Hình Bộ!',
      'Ráp cùng <i>Kim Chung + Kính Lúp</i> bật <b>⚖️ Bộ Khắc Tinh Sổ Đen</b>!'
    ],
    exPrev: 'Bạn Nhi vào Phòng Phục Thù gặp đúng 3 từ dài khó nhớ. Nhi bật 1 lá Thiên Nhãn soi chuẩn khung chữ cả 3 từ → gõ đúng 100%, vừa né phạt nặng vừa xóa vĩnh viễn cả 3 từ!',
    exLive: '1.200V cứu 3 từ (chỉ 400V/từ): nhận +450V sửa đúng + né 900V tiền phạt + cắt thuế vĩnh viễn!'
  },
  SP_THUY3: {
    perks: [
      '<b>Đóng băng 100% Thuế Nuôi Tù Hình Bộ suốt 72 giờ (3 ngày)</b> — không mất 1 đồng thuế nào dù Sổ Đen đang &ge; 5 từ!',
      'Rất phù hợp những ngày bận ôn thi giữa kỳ/cuối kỳ chưa kịp vào Phòng Phục Thù.'
    ],
    exPrev: 'Bạn Tùng đang tồn 15 từ Sổ Đen nhưng 3 ngày tới bận thi học kỳ ở trường. Tùng bật Thủy — Băng Hoãn Thuế 72h để đóng băng sạch Thuế suốt 3 ngày, thi xong mới thảnh thơi vào diệt Sổ Đen!',
    exLive: 'Tồn 15 từ mất 2.250V thuế/3 ngày → dùng bùa 1.500V tiết kiệm ngay +750V (tồn 20 từ lời tới +1.500V)!'
  },
  SP_HOA1: {
    perks: [
      'Mở <b>Lôi Đài Đồng Đề 1v1 (5 từ Unit HK2)</b> thách đấu trực tiếp 1 đối thủ (có thể chọn gửi Ẩn Danh hoặc Công Khai!).',
      'Kèo cân bằng 50–50: cả 2 thi đúng cùng 1 bộ 5 từ, ai đúng nhiều hơn & gõ nhanh hơn sẽ ẵm trọn giải thưởng!'
    ],
    exPrev: 'Bạn Dũng tự tin thuộc sạch từ vựng Unit 7 nên gửi Chiến Thư 1v1 thách đấu bạn Thành. Cả 2 cùng thi chung 5 từ trong chưa tới 1 phút — Dũng gõ đúng 5/5 nhanh hơn 3 giây và ẵm trọn giải thưởng cực đã!',
    exLive: 'Cọc 2.000V, thắng trận ẵm trọn 3.400V → LÃI RÒNG ngay +1.400V trong chưa tới 1 phút!'
  },
  SP_HOA2: { combo: '🔥 Bộ Săn Điểm 10 (3/3)',
    perks: [
      '<b>Bảo hiểm chuỗi Combo trong Thi L1:</b> Lỡ gõ nhầm 1 câu vẫn <b>giữ nguyên chuỗi Combo</b> đang có (không bị tụt về 0!).',
      'Mua sẵn cất Balo rẻ hơn tới <b>37%</b> so với mua cứu Combo khẩn cấp trong phòng thi.',
      'Ráp cùng <i>Gương Tiền Tri + Kim — Bài Trạng Nguyên</i> kích hoạt <b>🔥 Siêu Bộ Săn Điểm 10</b>!'
    ],
    exPrev: 'Bạn Phương đang có chuỗi Combo 8 cực đẹp trong bài Thi L1 thì lỡ tay gõ thừa 1 chữ ở câu 9. Nhờ tích sẵn Hỏa — Phụng Liên Trảm, chuỗi Combo không bị đứt mà nối thẳng lên 9 → 10 ăn trọn thưởng lớn!',
    exLive: 'Mua sẵn 2.000V rẻ hơn 37% so với Upsale 3.200V trong phòng thi, giữ trọn chuỗi Combo & thưởng Trạng Nguyên tới +2.200V!'
  },
  SP_HOA3: {
    perks: [
      'Phát lời nhắn/lời chúc cá nhân lên <b>Loa Phường 3 Tầng chớp nháy lấp lánh</b> trên đỉnh Sảnh Chính của toàn bộ học sinh trong khối suốt <b>48 giờ</b>!',
      'Chữ to in đậm phát sáng nổi bật — tự động chia 2 làn chạy mượt dù nhiều Phú Hào cùng phát loa.'
    ],
    exPrev: 'Bạn Vinh vừa đứng Top 1 bài kiểm tra Unit 7 muốn gửi lời chúc cực chất hoặc lời thách đấu lên Lôi Đài cho cả khối cùng thấy suốt 2 ngày liên tục!',
    exLive: 'Chỉ 5.000V lên sóng lấp lánh toàn khối liên tục 48 giờ (~104V/giờ!).'
  },
  SP_THO3: {
    perks: [
      '<b>Bơm nóng thêm +45 giây</b> cho câu hỏi dài ngay trong phòng thi (hợp lệ dùng trong cả <b>Thi L1</b>, tối đa 2 lần/bài!).',
      'Mua sẵn trong Chợ Đen <b>rẻ hơn tới 40%</b> so với bấm mua gấp +45 giây khi đồng hồ tụt xuống 8 giây trong phòng thi!'
    ],
    exPrev: 'Bạn My đang Thi L1 gặp câu Word Form có tới 4 ô nhập dài mà đồng hồ chỉ còn vài giây. My bấm ngay nút +45S từ lá Thổ — Sơn Định Thời mua sẵn trong Balo → dư dả thời gian gõ chuẩn 100%, giữ trọn mạch Combo và tiết kiệm 40% chi phí so với mua gấp!',
    exLive: 'Mua sẵn 1.500V rẻ hơn 40% so với Upsale nóng 2.500V trong phòng thi (tiết kiệm 1.000V/lần)!'
  },
  KEY_ROYAL: {
    perks: [
      '<b>Chìa khóa duy nhất</b> để mở <b>🟡 Rương Nhiệm Vụ</b> — mở khóa kho báu chứa Bùa Bình An, Gương Tiền Tri, Linh Đan Tụ Khí hoặc Cặp Combo xịn!',
      '<b>Được áp dụng giảm giá VIP (-15% / -25% / -35%)</b> và thường xuyên xuất hiện trong <b>Giờ Vàng Flash Sale (-40% → -45%)</b>!',
      'VIP càng cao khi tra Chìa mở Rương tỷ lệ nổ đồ Hiếm càng lớn — riêng <b>VIP 3 xóa sạch 0% ô cơ bản</b>!'
    ],
    exPrev: 'Bạn Minh hoàn thành trọn môn Vocab Unit 7 nhận được 1 🟡 Rương Nhiệm Vụ. Minh canh khung Giờ Vàng 17h30 săn Chìa Khóa giảm sốc -40% để tra mở Rương và nổ ngay Bùa Bình An 3 Ngày cực hời!',
    exLive: 'Giá gốc 2.000V (VIP 3 chỉ 1.300V · Flash Sale chỉ 1.200V) nhưng mở ra đồ niêm yết từ 2.500V đến 16.000V!'
  },
  AUCTION: {
    perks: [
      '<b>Đấu giá bí mật cuối tháng</b> tranh phần quà đời thực độc quyền do Thầy Tiến trao tận tay trên lớp!',
      '<b>An toàn cực cao:</b> Người đặt cao nhất thắng giải; tất cả các bạn đặt thấp hơn đều được <b>tự động hoàn lại 90%</b>!'
    ],
    exPrev: 'Cuối tháng Thầy Tiến mở Đấu Giá Kín 1 phần quà thật duy nhất. Bạn Hân và bạn Tú cùng đặt giá kín — Hân thắng rinh quà độc quyền, còn Tú vẫn được hoàn lại tới 90% nên hoàn toàn yên tâm tham gia!',
    exLive: 'Hân đặt 25.000V thắng quà độc quyền; Tú đặt 21.000V vẫn được hoàn tự động 90% (+18.900V)!'
  },
  PERK_NICK: {
    perks: [
      'Khóa <b>độc quyền 1 Biệt Danh Hoàng Cung</b> hiển thị nổi bật ngay cạnh tên bạn trên tất cả 4 Bảng Phong Thần suốt <b>30 ngày</b>.',
      '<b>Chính sách Đổi Ngang 100% bảo vệ người mua:</b> Nếu biệt danh bạn chọn đã có người đặt trước, bạn được Đổi Ngang sang vật phẩm Chợ Đen tương đương giá trị, không lo mất trắng!'
    ],
    exPrev: 'Bạn Kiên khóa độc quyền biệt danh [Độc Cô Cầu Bại] chạy cạnh tên trên khắp Sảnh Chính và 4 Bảng Phong Thần suốt cả tháng cực ngầu!',
    exLive: 'Khóa độc quyền 30 ngày (18.000V); nếu trùng biệt danh vẫn được Đổi Ngang 100% giá trị sang đồ Chợ Đen!'
  },
  PERK_SEAT: { badge: '🔒 YÊU CẦU VIP 1+ · GIỚI HẠN 2 SUẤT/TUẦN',
    perks: [
      '<b>Đặc quyền ĐỜI THỰC:</b> Tự chọn vị trí ngồi theo ý muốn suốt 1 tuần ngay trên lớp học!',
      'Phiếu điện tử gửi thẳng về bảng duyệt của Thầy Tiến — cực kỳ khan hiếm (chỉ <b>2 suất/tuần/lớp</b>).'
    ],
    exPrev: 'Bạn Ngân đã có VIP 1, tích đủ điểm đổi ngay Phiếu Chọn Chỗ Ngồi VIP gửi thẳng Thầy Tiến duyệt — cả tuần được ngồi đúng vị trí đẹp cạnh bạn thân!',
    exLive: 'Chi 35.000V đổi quyền lực chọn chỗ ngồi 1 tuần trên lớp (giới hạn 2 suất/tuần)!'
  },
  PERK_HALF: { badge: '🔒 YÊU CẦU VIP 2+ · GIỚI HẠN 1 LẦN/THÁNG',
    perks: [
      '<b>Giảm ngay một nửa (-50%) số dòng viết phạt</b> của 1 Unit (phiếu gửi thẳng về bảng Admin cho Thầy duyệt Tick!).',
      'Đặc quyền cao cấp mở khóa từ <b>VIP 2 trở lên</b> (tối đa 1 lần/tháng).'
    ],
    exPrev: 'Bạn Hoàng lỡ sai nhiều từ trong 1 Unit phải chép 50 dòng phạt. Nhờ có VIP 2, Hoàng đổi Phiếu Giảm 50% để chỉ cần chép 25 dòng mà vẫn đảm bảo ôn thuộc từ!',
    exLive: 'Chi 50.000V giảm ngay một nửa số dòng chép phạt của 1 Unit!'
  },
  PERK_ALLY: { badge: '👑 CHÍ TÔN ĐỘC QUYỀN VIP 3',
    perks: [
      '<b>Đặc quyền Chí Tôn chỉ dành riêng cho VIP 3:</b> Dùng để <b>giảm 50% số dòng viết phạt hộ 1 người bạn thân</b> trong lớp!',
      'Tự động gửi thư thông báo tới bạn nhận và <b>vinh danh nghĩa hiệp khắp toàn khối</b> trên Bản Tin Hóng Hớt!'
    ],
    exPrev: 'Bạn thân của bạn Lộc bị chép phạt khá nhiều. Lộc là VIP 3 Đế Vương chơi lớn đổi Phiếu Cứu Bồ giảm ngay nửa số dòng phạt cho bạn mình — được vinh danh lẫy lừng cả lớp!',
    exLive: 'Chi 60.000V cứu bồ giảm 50% viết phạt cho bạn thân & vinh danh toàn khối!'
  },
  TET_PA: { badge: '🧧 TẾT LIMITED · SIÊU HỜI -48%',
    perks: [
      '<b>Gói Combo Tết siêu tiết kiệm (-48% so với mua lẻ!):</b> Nhận gộp cùng lúc <b>🧿 Bùa Bình An 3 Ngày (3 Giáp)</b> + <b>❄️ Hoãn Thuế 72h</b> + <b>👁️ 1 Thiên Nhãn</b>!',
      'Chỉ mở bán duy nhất trong dịp Sự Kiện Đón Tết Hoàng Cung.'
    ],
    exPrev: 'Bạn My chọn Combo Tết Limited để nhận gộp cả Bình An 3 Ngày, Hoãn Thuế 72h lẫn Thiên Nhãn với mức giá tiết kiệm tới gần một nửa (-48%) so với mua lẻ từng món!',
    exLive: 'Tổng giá trị thật 9.700V → Giá Tết chỉ 5.000V → TIẾT KIỆM NGAY 4.700V (-48%)!'
  },
  TET_FW: { badge: '🧧 TẾT LIMITED · RẺ HƠN -20%',
    perks: [
      'Bắn Pháo Hoa gửi lời chúc Tết trên nền <b>Đỏ–Vàng chớp nháy lấp lánh</b> chạy khắp toàn khối suốt <b>24 giờ</b>!',
      'Chi phí <b>rẻ hơn 20%</b> so với Loa Phường thường mà hiệu ứng Tết siêu rực rỡ.'
    ],
    exPrev: 'Đầu năm bạn Thảo bắn 1 quả Pháo Hoa Khai Xuân gửi lời chúc cả lớp thi 10/10 chạy nổi bật khắp đỉnh màn hình suốt 24 giờ!',
    exLive: 'Chỉ 4.000V (rẻ hơn Loa Phường 5.000V tới 20%) cho 24 giờ chúc Tết toàn khối!'
  },
  TET_LX: { badge: '🧧 TẾT LIMITED',
    perks: [
      'Gửi tặng <b>1 Bao Lì Xì kèm lời chúc bất ngờ</b> cho bạn thân trong lớp (chọn được chế độ <b>Công Khai</b> hoặc <b>Người Bí Ẩn</b>!).',
      'Bạn nhận được mở bao rinh quà Lì Xì ngẫu nhiên cực vui đầu năm.'
    ],
    exPrev: 'Bạn Khoa gửi tặng Bao Lì Xì Tết bí ẩn kèm lời chúc hài hước cho bạn Lan — Lan mở Hòm Thư nhận bao Lì Xì bất ngờ cực kỳ thích thú!',
    exLive: 'Chi 3.000V tặng bạn thân phong bao Lì Xì ngẫu nhiên +1.500V → +2.500V kèm lời chúc!'
  }
};
function openRichItemDemoModal(itemKey) {
  AppState.inMarketModal = false;
  var m = (typeof ITEM_DEMO_META_S16 !== 'undefined' && ITEM_DEMO_META_S16[itemKey]) || null;
  var e = ITEM_ENCYC_S16[itemKey] || null;
  var kg = (typeof KID_GUIDES_S16 !== 'undefined' && KID_GUIDES_S16[itemKey]) || null;
  if (!m && !e && !kg) { AppUI.toast('Đang cập nhật mô tả chi tiết cho vật phẩm này!'); return; }
  var titleN = (m && m.n) || (kg && kg.name) || itemKey, isPv = typeof isStudentPreviewMode === 'function' && isStudentPreviewMode();
  var price = m ? getRuleNum(m.k, m.d) : 0;
  var isVipItem = itemKey.indexOf('VIP') === 0, isNoVipDisc = isVipItem || itemKey.indexOf('PERK_') === 0 || itemKey === 'AUCTION';
  var badges = [];
  if (isPv) badges.push(previewPriceBadgeHtml());
  else if (price > 0) badges.push('<span class="pill" style="background:#fef08a;color:#9a3412;font-size:13px;padding:3px 10px;">💰 Giá niêm yết: ' + fmtGold(price) + ' VÀNG</span>');
  if (e && e.badge) badges.push('<span class="pill" style="background:#111;color:#facc15;">' + escapeHtml(e.badge) + '</span>');
  if (e && e.combo) badges.push('<span class="pill" style="background:#ffedd5;color:#c2410c;border-color:#ea580c;">' + escapeHtml(e.combo) + '</span>');
  var perksHtml = (e && e.perks && e.perks.length)
    ? '<div class="neo-card" style="background:#f0fdf4;border-color:#16a34a;color:#14532d;font-size:13.5px;line-height:1.6;">' +
        '<div style="font-weight:900;color:#15803d;margin-bottom:5px;">' + (isVipItem ? '👑 DANH SÁCH TOÀN BỘ QUYỀN LỢI ĐẶC QUYỀN:' : '⚙️ CƠ CHẾ HOẠT ĐỘNG &amp; QUYỀN LỢI CHI TIẾT:') + '</div>' +
        e.perks.map(function (p) { return '<div style="margin-bottom:4px;font-weight:700;">• ' + p + '</div>'; }).join('') + '</div>'
    : '';
  var exTxt = isPv ? ((e && e.exPrev) || '') : ((e && e.exLive) || (m && m.story) || '');
  var exHtml = exTxt ? '<div class="neo-card" style="background:#fffbeb;border-color:#d97706;color:#78350f;font-size:13.5px;font-weight:800;line-height:1.58;">🎯 <b>VÍ DỤ MINH HỌA THỰC TẾ:</b><br>' + escapeHtml(exTxt) + '</div>' : '';
  var vipDiscBox = '';
  if (!isNoVipDisc && price > 0) {
    if (isPv) {
      vipDiscBox = '<div class="neo-card" style="background:#eff6ff;border-color:#2563eb;color:#1e3a8a;font-size:13px;font-weight:800;line-height:1.55;">👑 <b>ƯU ĐÃI MUA RẺ KHI CÓ VIP &amp; GIỜ VÀNG:</b><br>• <b>VIP 1</b> giảm ngay <b>-15%</b> · <b>VIP 2</b> giảm <b>-25%</b> · <b>VIP 3</b> giảm kịch sàn <b>-35%</b>!<br>• Săn đúng <b>Giờ Vàng Flash Sale (17h30 / 19h30)</b> có thể giảm sốc tới <b>-35% → -45%</b>!</div>';
    } else {
      var v1 = Math.round(price * (100 - getRuleNum('VIP1_DISC_PCT', 15)) / 100), v2 = Math.round(price * (100 - getRuleNum('VIP2_DISC_PCT', 25)) / 100), v3 = Math.round(price * (100 - getRuleNum('VIP3_DISC_PCT', 35)) / 100);
      vipDiscBox = '<div class="neo-card" style="background:#eff6ff;border-color:#2563eb;font-size:13.5px;"><b>👑 BẢNG GIÁ KHI CÓ VIP (TIẾT KIỆM THÊM):</b><br>• Giá thường: <b>' + fmtGold(price) + 'V</b> | VIP 1 (-15%): <b>' + fmtGold(v1) + 'V</b><br>• VIP 2 (-25%): <b>' + fmtGold(v2) + 'V</b> | VIP 3 (-35%): <b style="color:#dc2626;">' + fmtGold(v3) + 'V</b> (tiết kiệm ngay ' + fmtGold(price - v3) + 'V/lần mua!)</div>';
    }
  } else if (isPv && isVipItem) {
    vipDiscBox = '<div class="neo-card" style="background:#eff6ff;border-color:#2563eb;color:#1e3a8a;font-size:13px;font-weight:800;">🔒 Mức giá chính thức của cả 3 gói VIP sẽ được công bố đồng loạt vào ngày Khai Trương!</div>';
  }

  var liveExtra = '';
  if (!isPv) {
    if (m && m.profit && !(e && e.exLive)) liveExtra += '<div class="neo-card" style="background:#f0fdf4;border-color:#16a34a;color:#166534;font-size:13.5px;font-weight:800;white-space:pre-line;">💎 PHÂN TÍCH LỢI ÍCH:\n' + escapeHtml(m.profit) + '</div>';
    if (m && m.dynBB) {
      var bbCnt = (AppState.profile && AppState.profile.blackbook && AppState.profile.blackbook.errors) ? AppState.profile.blackbook.errors.length : 12;
      var perDay = Math.max(1, bbCnt) * getRuleNum('TAX_PER_WORD_DAY', 50);
      liveExtra += '<div class="neo-card" style="background:#fef2f2;border-color:#dc2626;color:#991b1b;font-size:13px;font-weight:800;">⚠️ THIỆT HẠI CỦA RIÊNG BẠN (' + bbCnt + ' từ Sổ Đen): Mỗi ngày <b>-' + fmtGold(perDay) + 'V</b> · 7 ngày <b>-' + fmtGold(perDay * 7) + 'V</b> · 30 ngày <b>-' + fmtGold(perDay * 30) + 'V</b>!</div>';
    }
    var canSell = ['ITM1','ITM2','ITM3','ITM4','ITM5','LOUPE','STREAK','SP_KIM2','SP_KIM3','SP_MOC3','SP_THUY2','SP_HOA2','SP_THO3'].indexOf(itemKey) > -1;
    if (canSell && price > 0) {
      var sellP = (typeof calcSellBackPriceFE === 'function') ? calcSellBackPriceFE(price) : Math.floor(price * 0.28);
      liveExtra += '<div style="font-size:12.5px;font-weight:800;color:#92400e;margin-top:6px;">💰 Mua dư không dùng hết? Bán lại trong Balo thu về ngay <b>+' + fmtGold(sellP) + ' Vàng</b> (~28% giá gốc).</div>';
    }
  }

  var icH = typeof s16ItemIconHtml === 'function' ? s16ItemIconHtml(itemKey, 'mkt-ic-lg') : '';
  var kidBox = (typeof renderKidGuideBoxHtml_ === 'function') ? ('<div style="margin-bottom:9px;">' + renderKidGuideBoxHtml_(itemKey, false) + '</div>') : '';
  var html = '<div style="display:flex;gap:10px;align-items:center;margin-bottom:9px;">' + icH + '<div style="display:flex;gap:6px;flex-wrap:wrap;">' + badges.join('') + '</div></div>' + kidBox + perksHtml + exHtml + vipDiscBox + liveExtra;
  AppUI.openModal('XEM CHI TIẾT: ' + titleN, html, '#0f172a', '#facc15', '<button class="btn btn-sm btn-yellow" data-act="openMarket">← QUAY LẠI CHỢ ĐEN</button>');
}
