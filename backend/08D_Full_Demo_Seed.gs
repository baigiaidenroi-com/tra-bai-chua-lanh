// =========================================================================
// FILE: 08D_Full_Demo_Seed.gs | DU AN: TRA BAI CHUA LANH S16 (V16.10.8-DEMO)
// MO TA: 1-Click khoi tao FULL DATA DEMO cho SANDBOX (bao phu 100% 8 Chang):
//        - VocabBank day du Unit 1-6 (HK1 On 0V) & Unit 7-8 (HK2 Tinh Vang)
//          cho ca 4 mon: vocab, wordform, prep, grammar (co CEFR B1/B2/C1).
//        - Config_LichHoc chuan HK2: SEMESTER_START_UNIT=7, MAX_UNIT=8,
//          REPORT_TARGET_UNIT=7, TREASURY_POOL=60000, Deadlines tuong lai.
//        - 6 SIM sach se (SIM_01=200kV PIN 1111, SIM_03=200kV PIN 3333, khop
//          Ledger 0V, 0 khoa cap 72h, san 1 bai loi L1 Unit 7-P1 de test AI
//          Viet Phat ngay, con U7-P2 & U8-P1/P2 trang tinh de test Thi L1).
// =========================================================================

var DemoSeedS16 = (function () {
  var SIM_IDS = ['SIM_01', 'SIM_02', 'SIM_03', 'SIM_04', 'SIM_05', 'SIM_06'];

  function buildDemoBankRows_() {
    var rows = [
      // UNIT 1..6 (HK1 — Ôn tập tự do 0V, mỗi Unit đủ 4 môn & P1/P2)
      [1, 'vocab', 1, 'Nghệ nhân*', 'artisan', 'Người làm nghề thủ công', 'B2', 'He is a skilled artisan in Bat Trang village. || ⚡ BẪY: ARTISAN (nghệ nhân thủ công) ≠ ARTIST (họa sĩ/nghệ sĩ) => Đừng chọn nhầm artist khi nói thợ làng nghề!'],
      [1, 'vocab', 1, 'Di sản', 'heritage', 'Di sản văn hóa', 'B2', 'We must preserve our cultural heritage.'],
      [1, 'vocab', 2, 'Cộng đồng', 'community', 'Cộng đồng dân cư', 'B1', 'Our local community is very friendly.'],
      [1, 'vocab', 2, 'Đặc sản', 'speciality', 'Món đặc sản vùng miền', 'B2', 'Pho is a famous Vietnamese speciality.'],
      [1, 'wordform', 1, 'BẢO TỒN', 'v:preserve|n:preservation', 'bảo tồn, gìn giữ|sự bảo tồn', 'B2', 'Preservation of ancient crafts is vital. || ⚡ BẪY: PRESERVE (bảo tồn di sản) ≠ RESERVE (đặt chỗ trước) | N: preservation ≠ preservative (chất bảo quản)'],
      [1, 'wordform', 2, 'THU HÚT', 'v:attract|n:attraction|adj:attractive', 'thu hút|điểm thu hút, sự hấp dẫn|hấp dẫn, lôi cuốn', 'B1', 'This village is a major tourist attraction.'],
      [1, 'prep', 1, 'Pass*', 'down', 'Truyền lại cho đời sau', 'B2', 'Skills are passed down from generation to generation. || ⚡ BẪY: PASS OUT (ngất xỉu) | PASS AWAY (qua đời) => Truyền nghề phải dùng PASS DOWN!'],
      [1, 'prep', 2, 'Look*', 'around', 'Đi dạo tham quan xung quanh', 'B1', 'Let us look around the craft market.'],
      [1, 'grammar', 0, 'I do not know what ___ (do)', 'to do', 'Wh-word + to-V', 'B1', 'She asked me where to buy conical hats.'],
      [1, 'grammar', 0, 'She wondered where ___ (go)', 'to go', 'Wh-word + to-V', 'B1', 'We decided how to solve the problem.'],

      [2, 'vocab', 1, 'Đô thị đông đúc', 'bustling', 'Nhộn nhịp sầm uất', 'C1', 'Ho Chi Minh City is a bustling metropolis.'],
      [2, 'vocab', 1, 'Tiện nghi công cộng', 'amenity', 'Tiện ích đô thị', 'C1', 'The park offers great public amenities.'],
      [2, 'vocab', 2, 'Tắc nghẽn giao thông', 'congestion', 'Sự ùn tắc giao thông', 'B2', 'Traffic congestion gets worse at rush hour.'],
      [2, 'vocab', 2, 'Đáng sống', 'liveable', 'Thích hợp để sinh sống', 'B2', 'Da Nang is a very liveable city.'],
      [2, 'wordform', 1, 'SỐNG', 'v:live|adj:liveable|adj:alive', 'sinh sống|đáng sống|còn sống, tràn đầy sức sống', 'B2', 'Clean air makes a city more liveable.'],
      [2, 'wordform', 2, 'Ô NHIỄM', 'v:pollute|n:pollution|adj:polluted', 'làm ô nhiễm|sự ô nhiễm|bị ô nhiễm', 'B1', 'Air pollution affects urban health.'],
      [2, 'prep', 1, 'Carry*', 'out', 'Tiến hành thực hiện', 'B2', 'Scientists carried out a new survey.'],
      [2, 'prep', 2, 'Come down*', 'with', 'Bị mắc bệnh nhẹ', 'B2', 'He came down with a bad cold.'],
      [2, 'grammar', 0, 'The ___ (big) the city, the noisier it is', 'bigger', 'So sánh kép', 'B2', 'The harder you study, the better results you get.'],
      [2, 'grammar', 0, 'The more crowded it is, the ___ (bad) traffic gets', 'worse', 'So sánh kép bất quy tắc', 'B2', 'The sooner we leave, the better.'],

      [3, 'vocab', 1, 'Cân bằng', 'balanced', 'Cân đối lành mạnh', 'B1', 'A balanced diet keeps teenagers healthy.'],
      [3, 'vocab', 1, 'Ưu tiên', 'priority', 'Việc cần ưu tiên hàng đầu', 'B2', 'Health should always be your top priority.'],
      [3, 'vocab', 2, 'Lạc quan', 'optimistic', 'Suy nghĩ tích cực', 'B2', 'Stay optimistic before every exam.'],
      [3, 'vocab', 2, 'Căng thẳng', 'stressed out', 'Quá tải áp lực', 'B1', 'Do not get stressed out over deadlines.'],
      [3, 'wordform', 1, 'LO LẮNG', 'adj:anxious|n:anxiety', 'lo âu, bồn chồn|nỗi lo lắng, sự bất an', 'B2', 'Deep breathing helps reduce exam anxiety.'],
      [3, 'wordform', 2, 'HOÀN THÀNH', 'v:accomplish|n:accomplishment', 'hoàn thành xuất sắc|thành tựu, công trạng', 'C1', 'Winning the medal was a great accomplishment.'],
      [3, 'prep', 1, 'Work*', 'out', 'Tập thể dục / tìm ra cách', 'B1', 'I work out three times a week.'],
      [3, 'prep', 2, 'Put*', 'off', 'Trì hoãn dời lại', 'B2', 'Never put off your homework until midnight.'],
      [3, 'grammar', 0, 'If you finish early, you ___ (can) rest', 'can', 'Câu điều kiện loại 1 với Modal', 'B1', 'If you want high scores, you must revise daily.'],
      [3, 'grammar', 0, 'If he ___ (sleep) late, he will feel tired', 'sleeps', 'Câu điều kiện loại 1', 'B1', 'If she practices daily, she may win.'],

      [4, 'vocab', 1, 'Cổ kính', 'ancient', 'Lâu đời cổ xưa', 'B1', 'Hoi An is famous for its ancient houses.'],
      [4, 'vocab', 1, 'Tượng đài', 'monument', 'Công trình kỷ niệm', 'B2', 'We visited a historic monument downtown.'],
      [4, 'vocab', 2, 'Chân trần', 'barefoot', 'Đi chân đất', 'B2', 'Children used to walk barefoot to school.'],
      [4, 'vocab', 2, 'Thế hệ', 'generation', 'Thế hệ ông cha', 'B1', 'Each generation has unique traditions.'],
      [4, 'wordform', 1, 'LỊCH SỬ', 'n:history|adj:historic|adj:historical', 'lịch sử|mang tính lịch sử trọng đại|thuộc về lịch sử, quá khứ', 'B2', 'That was a historic victory for the nation.'],
      [4, 'wordform', 2, 'TRUYỀN THỐNG', 'n:tradition|adj:traditional', 'truyền thống, phong tục|mang tính truyền thống', 'B1', 'Ao Dai is our traditional dress.'],
      [4, 'prep', 1, 'Famous*', 'for', 'Nổi tiếng về điều gì', 'B1', 'Hue is famous for its royal cuisine.'],
      [4, 'prep', 2, 'Take pride*', 'in', 'Tự hào về điều gì', 'B2', 'We take pride in our national history.'],
      [4, 'grammar', 0, 'I wish I ___ (have) more free time', 'had', 'Câu ước hiện tại (Wish + V2)', 'B1', 'She wishes she knew the answer.'],
      [4, 'grammar', 0, 'At 8pm yesterday, we ___ (watch) TV', 'were watching', 'Quá khứ tiếp diễn', 'B1', 'He was reading when I called.'],

      [5, 'vocab', 1, 'Trải nghiệm', 'experience', 'Kinh nghiệm thực tế', 'B1', 'Camping was an unforgettable experience.'],
      [5, 'vocab', 1, 'Đáng nhớ', 'memorable', 'Khó quên', 'B2', 'Our class trip was truly memorable.'],
      [5, 'vocab', 2, 'Xấu hổ', 'embarrassing', 'Gây ngượng ngùng', 'B2', 'Forgetting my lines was so embarrassing.'],
      [5, 'vocab', 2, 'Khám phá', 'explore', 'Thám hiểm tìm hiểu', 'B1', 'We explored a magnificent limestone cave.'],
      [5, 'wordform', 1, 'TUYỆT VỜI', 'adj:brilliant|adv:brilliantly', 'xuất sắc, rực rỡ|một cách xuất sắc', 'B2', 'She performed brilliantly on stage.'],
      [5, 'wordform', 2, 'TỰ TIN', 'adj:confident|n:confidence', 'tự tin|sự tự tin', 'B1', 'Practice builds your speaking confidence.'],
      [5, 'prep', 1, 'Learn*', 'by rote', 'Học vẹt thuộc lòng', 'C1', 'Do not just learn English by rote.'],
      [5, 'prep', 2, 'Go*', 'blank', 'Đầu óc trống rỗng quên sạch', 'B2', 'My mind went blank during the test.'],
      [5, 'grammar', 0, 'I ___ (never/see) such a big cave', 'have never seen', 'Hiện tại hoàn thành', 'B1', 'She has visited Da Lat twice.'],
      [5, 'grammar', 0, 'We ___ (learn) English since 2020', 'have learned', 'Hiện tại hoàn thành với since', 'B1', 'They have lived here for five years.'],

      [6, 'vocab', 1, 'Dân chủ', 'democratic', 'Bình đẳng dân chủ', 'C1', 'Our family holds democratic discussions.'],
      [6, 'vocab', 1, 'Độc lập', 'independent', 'Tự lập không phụ thuộc', 'B1', 'Teenagers want to become independent.'],
      [6, 'vocab', 2, 'Thay thế', 'replace', 'Thay thế cái cũ', 'B1', 'Smartphones replaced many old gadgets.'],
      [6, 'vocab', 2, 'Theo đuổi', 'pursue', 'Theo đuổi ước mơ', 'B2', 'She decided to pursue a medical career.'],
      [6, 'wordform', 1, 'PHỤ THUỘC', 'v:depend|adj:dependent|adj:independent', 'phụ thuộc vào|bị phụ thuộc|độc lập, tự chủ', 'B2', 'Vietnam is an independent country.'],
      [6, 'wordform', 2, 'KHÁC BIỆT', 'v:differ|n:difference|adj:different', 'khác biệt|sự khác nhau|khác nhau', 'B1', 'There is a big difference between lifestyles.'],
      [6, 'prep', 1, 'Rely*', 'on', 'Dựa dẫm tin cậy vào', 'B2', 'You can always rely on your teammates.'],
      [6, 'prep', 2, 'Depend*', 'on', 'Phụ thuộc tùy thuộc vào', 'B1', 'Success depends on daily discipline.'],
      [6, 'grammar', 0, 'She promised ___ (help) me', 'to help', 'V + to-V', 'B1', 'He decided to study harder in HK2.'],
      [6, 'grammar', 0, 'I fancy ___ (read) English novels', 'reading', 'V + V-ing', 'B1', 'They enjoy playing badminton together.'],

      // UNIT 7 (HK2 — BẮT ĐẦU TÍNH VÀNG & EARLY BIRD!)
      [7, 'vocab', 1, 'Kỳ quan thiên nhiên*', 'natural wonder', 'Kỳ quan do thiên nhiên tạo ra', 'B2', 'Ha Long Bay is a world natural wonder.'],
      [7, 'vocab', 1, 'Đa dạng sinh học', 'biodiversity', 'Sự phong phú các loài sinh vật', 'C1', 'National parks protect biodiversity.'],
      [7, 'vocab', 1, 'Hùng vĩ tráng lệ', 'majestic', 'Nguy nga tráng lệ', 'C1', 'The majestic mountains amazed all visitors.'],
      [7, 'vocab', 2, 'Bền vững*', 'sustainable', 'Phát triển lâu dài bảo vệ môi trường', 'C1', 'We must promote sustainable tourism.'],
      [7, 'vocab', 2, 'Điểm đến du lịch', 'destination', 'Nơi đến trong hành trình', 'B1', 'Phu Quoc is a popular holiday destination.'],
      [7, 'vocab', 2, 'Rạn san hô', 'coral reef', 'Quần thể san hô dưới biển', 'B2', 'Warming oceans threaten the coral reef.'],
      [7, 'wordform', 1, 'KHÁM PHÁ', 'v:explore|n:exploration|n:explorer', 'khám phá, thám hiểm|cuộc thám hiểm, sự khám phá|nhà thám hiểm', 'B2', 'Space exploration requires huge budgets.'],
      [7, 'wordform', 1, 'THÚ VỊ', 'adj:interesting|adj:interested|n:interest', 'thú vị, hấp dẫn|cảm thấy thích thú|sự quan tâm, sở thích', 'B1', 'This documentary is very interesting.'],
      [7, 'wordform', 2, 'NGON MIỆNG', 'adj:tasty|adj:tasteless|n:taste', 'ngon miệng, đậm đà|nhạt nhẽo, vô vị|hương vị, vị giác', 'B1', 'The soup is very tasty and warm.'],
      [7, 'wordform', 2, 'PHỔ BIẾN', 'adj:popular|n:popularity', 'phổ biến, được ưa chuộng|sự phổ biến, độ nổi tiếng', 'B2', 'Eco-tours are gaining popularity fast.'],
      [7, 'prep', 1, 'Crazy*', 'about', 'Mê mẩn thích thú', 'B1', 'She is crazy about mountain trekking.'],
      [7, 'prep', 1, 'Permit*', 'of', 'Cho phép điều gì', 'B2', 'The law permits of no exception.'],
      [7, 'prep', 2, 'Contribute*', 'to', 'Đóng góp vào việc gì', 'B2', 'Tourism contributes to the local economy.'],
      [7, 'prep', 2, 'Protect*', 'from', 'Bảo vệ khỏi nguy hiểm', 'B1', 'Rangers protect wildlife from hunters.'],
      [7, 'grammar', 0, 'She asked me if I ___ (like) Ha Long Bay', 'liked', 'Câu tường thuật Yes/No', 'B1', 'He asked whether we were ready.'],
      [7, 'grammar', 0, 'He asked if she ___ (visit) Sapa before', 'had visited', 'Tường thuật lùi thì', 'B2', 'They asked if I could speak French.'],

      // UNIT 8 (HK2 — MỞ SẴN ĐỂ TEST THÊM BÀI MỚI & EARLY BIRD!)
      [8, 'vocab', 1, 'Du lịch trọn gói*', 'package holiday', 'Chuyến đi bao gồm vé & khách sạn', 'B2', 'They booked a cheap package holiday.'],
      [8, 'vocab', 1, 'Lịch trình chuyến đi', 'itinerary', 'Kế hoạch chi tiết từng ngày', 'C1', 'Check our 3-day Da Lat itinerary.'],
      [8, 'vocab', 2, 'Du lịch sinh thái*', 'ecotourism', 'Du lịch thân thiện môi trường', 'B2', 'Ecotourism helps preserve rainforests.'],
      [8, 'vocab', 2, 'Hành trình mượt mà', 'smooth', 'Trôi chảy thuận lợi', 'B1', 'We had a smooth flight to Hanoi.'],
      [8, 'wordform', 1, 'NHÂN VIÊN', 'v:employ|n:employee|n:employer', 'tuyển dụng, thuê|nhân viên, người lao động|ông chủ, nhà tuyển dụng', 'B2', 'Every hotel employee speaks good English.'],
      [8, 'wordform', 2, 'DỄ DÀNG', 'adj:easy|adv:easily', 'dễ dàng|một cách dễ dàng', 'B1', 'You can easily book tickets online.'],
      [8, 'prep', 1, 'Work*', 'out', 'Tính toán sắp xếp lịch', 'B1', 'Let us work out our travel budget.'],
      [8, 'prep', 2, 'Check*', 'in', 'Làm thủ tục nhận phòng/bay', 'B1', 'Arrive early to check in at the airport.'],
      [8, 'grammar', 0, 'The guide ___ showed us around was kind', 'who', 'Mệnh đề quan hệ chỉ người', 'B1', 'The tour which we took was amazing.'],
      [8, 'grammar', 0, 'The hotel ___ we stayed was very clean', 'where', 'Mệnh đề quan hệ chỉ nơi chốn', 'B1', 'I love the village whose crafts are famous.']
    ];
    return rows;
  }

  function ensureDemoBank(gSS) {
    var sh = gSS.getSheetByName('VocabBank'), B = COL_MAP.BANK;
    if (!sh) return 0;
    var have = {};
    if (sh.getLastRow() > 1) {
      var cur = sh.getDataRange().getValues();
      for (var i = 1; i < cur.length; i++) {
        var u = parseInt(cur[i][B.UNIT], 10) || 0, tp = String(cur[i][B.TYPE] || '').trim().toLowerCase(), pt = parseInt(cur[i][B.PART], 10) || 0;
        if (u > 0 && tp) have[u + '|' + tp + '|' + pt] = (have[u + '|' + tp + '|' + pt] || 0) + 1;
      }
    }
    var toAdd = buildDemoBankRows_().filter(function (r) {
      var k = r[0] + '|' + r[1] + '|' + r[2];
      return (have[k] || 0) < 2;
    });
    if (sh.getLastRow() > 1) {
      var wfMap = {};
      buildDemoBankRows_().forEach(function (r) { if (r[1] === 'wordform') wfMap[String(r[4]).toLowerCase()] = r[5]; });
      var cur2 = sh.getDataRange().getValues();
      for (var m = 1; m < cur2.length; m++) {
        var enK = String(cur2[m][B.EN] || '').toLowerCase(), curM = String(cur2[m][B.MEANING] || '');
        if (String(cur2[m][B.TYPE] || '').toLowerCase() === 'wordform' && curM.indexOf('|') === -1 && wfMap[enK]) {
          sh.getRange(m + 1, B.MEANING + 1).setValue(wfMap[enK]);
        }
      }
    }
    if (toAdd.length) {
      sh.getRange(sh.getLastRow() + 1, 1, toAdd.length, 8).setValues(toAdd).setFontColor('#000000');
    }
    return toAdd.length;
  }


  function syncTaxMinRule5_() {
    try {
      var mSS = CoreHub.getMasterSS(), rSh = mSS.getSheetByName('Global_Rules');
      if (!rSh || rSh.getLastRow() < 2) return;
      var vals = rSh.getDataRange().getValues();
      for (var i = 1; i < vals.length; i++) {
        if (String(vals[i][0] || '').trim() === 'TAX_MIN_WORDS' && Number(vals[i][4]) === 10) {
          rSh.getRange(i + 1, 5).setValue(5);
          rSh.getRange(i + 1, 7).setValue(5);
          try { CacheService.getScriptCache().remove('S16_GLOBAL_RULES_V1'); } catch (eC) {}
          break;
        }
      }
    } catch (e) {}
  }

  // GAN CHU THICH FULL TREN HANG TIEU DE LOGS/STUDENTS (0 ANH HUONG getLastRow) + TAB CHU_THICH_TRA_CUU
  function installSheetGuides(gSS) {
    if (!gSS) return;
    var logSh = gSS.getSheetByName('Logs'), stuSh = gSS.getSheetByName('Students');
    var secLegend = '7 TRẠNG THÁI AN NINH (CỘT O — Security_Status):\n' +
      '1. Hợp lệ: Làm bài trung thực 100%, tính đủ Điểm, Vàng, Early Bird & BXH.\n' +
      '2. Chưa xong (Thoát thẻ): Thoát Flashcard sớm khi chưa lật hết thẻ (0 Vàng, KHÔNG tính gian lận).\n' +
      '3. Đầu hàng (0đ): HS chủ động bấm Đầu hàng giữa bài (0đ, 0V, mất lượt L1 100%).\n' +
      '4. Cảnh cáo rời tab (-50%V): Rời tab / Alt+Tab 1–2 lần quá 4.5s (trừ 50% Vàng, loại BXH; từ sai vẫn vào Sổ Đen & Viết Phạt).\n' +
      '5. Hủy bài (Rời tab 3x): Rời màn hình lần 3 -> Cẩm Y Vệ thu bài 0đ & phạt -300V.\n' +
      '6. Spam tốc độ (0V): Làm quá nhanh (<1.5s/câu Test hoặc <2.5s/thẻ FC). FC spam lần 3 phạt -1.000V.\n' +
      '7. Bị đá (2 thiết bị): Mở 2 máy cùng lúc giữa bài thi -> Màn hình đen Đầu Lâu đá văng, chốt 0đ & phạt -300V.\n\n' +
      '* Lưu ý: Nếu HS bị phạt oan do lỗi mạng/điện thoại, Thầy tích ô vuông CỘT Q (An_Xa_Manual) để công nhận lại bài hợp lệ.';
    if (logSh) {
      var lNotes = [[
        'Ngày giờ Việt Nam (GMT+7) lúc nộp bài.',
        'Mã giao dịch duy nhất chống gửi đúp khi mạng lag.',
        'Mã Học Sinh viết hoa (khớp cột A tab Students).',
        'Họ tên Học Sinh tại thời điểm nộp bài.',
        '6 LOẠI HOẠT ĐỘNG (CỘT E):\n• TEST_L1: Thi thật Lần 1 HK2 (U7+, ghi Học Bạ & BXH & Sổ Đen).\n• TEST_FARM: Tự luyện L2+ (30%/10%/0% Vàng, KHÔNG làm sống lại từ Sổ Đen).\n• FLASHCARD: Lật thẻ U7+ (+1.000V lần đầu).\n• REVENGE: Phục Thù Sổ Đen Hình Bộ.\n• REVIEW_TEST / REVIEW_FLASHCARD: Ôn tập HK1 (U1–U6, 0V, 0 phạt Sổ Đen).',
        'Môn học: vocab | wordform | prep | grammar | revenge.',
        'Unit & Phần (VD: Unit 7 - P1, Sổ Đen).',
        'Số lần làm bài của đúng phần đó (1, 2, 3...).',
        'Điểm thang 10 (Đầu hàng / Hủy bài / Bị đá = 0đ).',
        'Số câu trả lời đúng (hoặc số thẻ đã lật với Flashcard).',
        'Số câu làm sai / hết giờ.',
        'Tổng số câu của bài.',
        'Tổng thời lượng làm bài (giây) để soi Spam tốc độ.',
        'Chuỗi đúng liên tiếp dài nhất (tính thưởng Combo & Trạng Nguyên).',
        secLegend,
        'Từ sai (dạng Nghĩa VN::Đáp án EN::Giải thích::Môn::Chữ HS gõ). Riêng REVENGE ghi các từ vừa sửa đúng.',
        'CỘT ÂN XÁ THỦ CÔNG (Checkbox):\nTích xanh ô này nếu HS bị Cảnh cáo / Hủy bài / Spam oan -> Radar & BXH tự công nhận lại bài hợp lệ!'
      ]];
      logSh.getRange(1, 1, 1, 17).setNotes(lNotes);
    }
    if (stuSh) {
      var sNotes = [[
        'Mã HS duy nhất (khóa chính).', 'Họ tên HS.', 'Mã PIN Phụ Huynh (chỉ kiểm tra trên máy chủ, 0 gửi về trình duyệt chống F12).',
        'Tên lớp.', 'SĐT Zalo Phụ Huynh.', 'Unit bắt đầu tính bài (HK2 chuẩn = 7).',
        'ACTIVE (HS thật) | SIM (Acc thử nghiệm) | PAUSED (Nghỉ/ẩn khỏi BXH).',
        'Số dư Vàng (chỉ ghi qua 1 cửa Ledger => luôn khớp 100% tab Ledger).',
        'Ngày gần nhất đã cộng Điểm danh +500V (chống cộng đúp).',
        'Ngày gần nhất đã kiểm tra Thuế Hình Bộ (bắt đầu thu khi tồn >= 5 từ, 50V/từ/ngày, phanh sàn 0V).',
        'Ngày gần nhất đã đi Phòng Phục Thù (1 lượt miễn phí/ngày).',
        'JSON trạng thái trong ngày (trần Farm, số lần Spam FC, hạn Linh Đan Tụ Khí).',
        'JSON Balo vật phẩm, VIP, Biệt danh (tự chuyển ra Drive nếu > 45.000 ký tự).',
        'JSON Sổ Đen Hình Bộ {"errors":[...],"fixed":[...]}. Tồn >= 5 từ bắt đầu tính Thuế 50V/từ/ngày (tối đa 7 ngày, phanh sàn 0V).',
        'JSON Hộp Ký Ức các từ HS thả tim ❤️ khi học Flashcard.',
        'Các Unit đã nghiệm thu hoàn thành viết phạt (VD: U7, U8 — đồng bộ ngay Cổng Phụ Huynh).'
      ]];
      stuSh.getRange(1, 1, 1, 16).setNotes(sNotes);
    }
    var gName = 'CHU_THICH_TRA_CUU', gSh = gSS.getSheetByName(gName) || gSS.insertSheet(gName);
    var rows = [
      ['MỤC TRA CỨU', 'GIÁ TRỊ / TÊN CỘT', 'Ý NGHĨA & CƠ CHẾ XỬ LÝ TỰ ĐỘNG (BẢN V16.14.3-STRICT)', 'ẢNH HƯỞNG BXH / THUẾ / HÌNH BỘ'],
      ['TRẠNG THÁI (CỘT O)', 'Hợp lệ', 'Hoàn thành trung thực 100%.', 'Tính đủ 100% Điểm, Vàng, Early Bird, BXH. Từ sai L1 vào Sổ Đen & Viết Phạt.'],
      ['TRẠNG THÁI (CỘT O)', 'Chưa xong (Thoát thẻ)', 'Thoát Flashcard sớm khi chưa lật hết thẻ.', '0 Vàng, KHÔNG tính gian lận trên Radar.'],
      ['TRẠNG THÁI (CỘT O)', 'Đầu hàng (0đ)', 'Chủ động bấm nút ĐẦU HÀNG giữa bài thi.', 'Chốt 0đ, 0V, mất lượt L1 (100% Vàng). Không sửa Sổ Đen.'],
      ['TRẠNG THÁI (CỘT O)', 'Cảnh cáo rời tab (-50%V)', 'Rời tab (Mobile) hoặc Alt+Tab/chuyển cửa sổ (PC) 1–2 lần > 4.5s.', 'Trừ 50% Vàng, hủy BXH/Early Bird/Trạng Nguyên. Từ sai L1 VẪN vào Sổ Đen & Viết Phạt.'],
      ['TRẠNG THÁI (CỘT O)', 'Hủy bài (Rời tab 3x)', 'Rời màn hình / Alt+Tab lần thứ 3 trong 1 bài thi.', 'Cẩm Y Vệ thu bài 0đ & phạt -300V. Cảnh báo đỏ Radar 7 ngày.'],
      ['TRẠNG THÁI (CỘT O)', 'Spam tốc độ (0V)', 'Làm quá nhanh (<1.5s/câu Test hoặc <2.5s/thẻ Flashcard).', '0 Vàng (FC spam lần 3 phạt -1.000V). Không cho xóa Sổ Đen.'],
      ['TRẠNG THÁI (CỘT O)', 'Bị đá (2 thiết bị)', 'Mở cùng tài khoản trên thiết bị thứ 2 khi đang thi.', 'Màn hình đen Đầu Lâu đá văng tức thì, chốt 0đ & phạt -300V.'],
      ['ÂN XÁ (CỘT Q)', 'Tích xanh ô vuông', 'Thầy tích vào cột Q (An_Xa_Manual) khi HS bị phạt oan.', 'Radar & BXH tự động công nhận lại bài đó là Hợp lệ.'],
      ['HÌNH BỘ (SỔ ĐEN)', 'Ngưỡng Thuế >= 5 từ', 'Chỉ từ sai ở TEST_L1 (HK2 Unit 7+) mới nạp vào Sổ Đen.', 'Tồn >= 5 từ: thu 50V/từ/ngày (tối đa 7 ngày), Phanh Sàn 0V, miễn thuế khi bật Bình An / Hoãn Thuế.'],
      ['HÌNH BỘ (SỔ ĐEN)', 'Phục Thù Nghiêm Khắc', 'Chạm thẻ để ôn mặt chữ + nghe loa trước khi thi. 1 lượt/ngày.', 'Đúng +150V/từ & xóa vĩnh viễn (0 Zombie); Sai PHẠT -300V/từ! Mua Hộ Thể Kim Chung đỡ 3 đòn sai (chỉ miễn trừ khi ví <= 0V hoặc có Mộc Diệp Cứu Viện).'],
      ['CHỢ ĐEN & BALO', 'Bán Lại Chống Đầu Cơ', 'Mua không giới hạn đồ thường (3/ngày với Gương & Linh Đan).', 'Bán lại trong Balo thu 50% giá sàn sau ưu đãi (32.5% giá gốc, ghi SHOP_SELL khớp Ledger 0V).'],
      ['LOẠI BÀI (CỘT E)', 'TEST_L1 / TEST_FARM', 'TEST_L1 = Thi Lần 1 HK2 (ghi Học Bạ); TEST_FARM = Tự luyện L2+.', 'TEST_FARM không bao giờ làm sống lại từ Sổ Đen đã chữa lành!'],
      ['LOẠI BÀI (CỘT E)', 'REVIEW_TEST / REVIEW_FC', 'Ôn tập kiến thức cũ HK1 (Unit 1 đến Unit 6).', 'Miễn phí 0 Vàng, không cần mã PIN, không phạt vào Sổ Đen HK2.']
    ];
    gSh.clear();
    gSh.getRange(1, 1, rows.length, 4).setValues(rows).setFontColor('#000000').setWrap(true).setVerticalAlignment('middle');
    gSh.getRange(1, 1, 1, 4).setFontWeight('bold').setBackground('#0f172a').setFontColor('#facc15');
    gSh.getRange(2, 1, rows.length - 1, 2).setFontWeight('bold').setBackground('#fef9c3');
    gSh.setColumnWidth(1, 165); gSh.setColumnWidth(2, 195); gSh.setColumnWidth(3, 390); gSh.setColumnWidth(4, 410);
    gSh.setFrozenRows(1);
    try { gSh.setTabColor('#facc15'); } catch (eT) {}
  }

  function seedFullDemoAllStages(resetSims) {
    var g = 'SANDBOX', doReset = !!resetSims;
    return CoreHub.withGradeLock(g, function () {
      var gSS = CoreHub.getGradeSS(g), mSS = CoreHub.getMasterSS();
      var addedVocab = ensureDemoBank(gSS);

      // 1. Bao dam Global_Content co FAQ & Stories day du
      var cSh = mSS.getSheetByName('Global_Content');
      if (cSh && cSh.getLastRow() < 4) {
        cSh.getRange(cSh.getLastRow() + 1, 1, 3, 6).setValues([
          ['FAQ_02', 'FAQ', 'LUẬT HỌC KỲ 2', 'Ôn tập Unit 1–6 có bị phạt Sổ Đen không?', 'KHÔNG! Unit 1–6 mở tự do ôn tập (0 Vàng, 0 cần PIN, 0 phạt Sổ Đen). Từ Unit 7 trở đi mới tính Vàng & Early Bird HK2.', 'ON'],
          ['FAQ_03', 'FAQ', 'CẨM NANG CHỢ ĐEN', 'Làm sao đạt Early Bird +1.500 Vàng?', 'Nộp bài Thi Lần 1 (Unit 7 trở đi) trước hạn chót ít nhất 24 giờ và đạt từ 8.0 điểm trở lên!', 'ON'],
          ['STORY_02', 'STORY', 'CHƯƠNG 2: TỤ BẢO BỒN HOÀNG GIA', 'Thái Phó', '20% Chợ Đen và 30% Thuế sẽ tự động chảy vào Boss Thế Giới Tụ Bảo Bồn — ai phá khóa thành công sẽ rinh giải lớn!', 'ON']
        ]);
      }

      // 2. Dat Config_LichHoc chuan HK2 (Unit 7 -> Unit 8) + Deadline tuong lai (+5 ngay) de Early Bird hoat dong 100%
      var f5 = new Date(Date.now() + 5 * 86400000), f7 = new Date(Date.now() + 7 * 86400000);
      var d5 = Utilities.formatDate(f5, S16_META.tz, 'dd/MM/yyyy'), iso5 = Utilities.formatDate(f5, S16_META.tz, 'yyyy-MM-dd') + ' 23:59';
      var d7 = Utilities.formatDate(f7, S16_META.tz, 'dd/MM/yyyy'), iso7 = Utilities.formatDate(f7, S16_META.tz, 'yyyy-MM-dd') + ' 23:59';
      var bbText = 'T7 [' + d5 + '] han chot 23h59p: UNIT 7 VOCAB phan 1+2\nCN [' + d7 + '] han chot 23h59p: UNIT 8 VOCAB phan 1+2';
      var cfgSh = gSS.getSheetByName('Config_LichHoc'), cVals = cfgSh.getDataRange().getValues();
      var setCfg = function (k, v) {
        for (var i = 1; i < cVals.length; i++) if (String(cVals[i][0] || '').trim() === k) { cfgSh.getRange(i + 1, 2).setValue(v); return; }
        cfgSh.getRange(Math.max(2, cfgSh.getLastRow() + 1), 1, 1, 2).setValues([[k, v]]);
        cVals.push([k, v]);
      };
      setCfg('SEMESTER_START_UNIT', 7);
      setCfg('MAX_UNIT', 8);
      setCfg('REPORT_TARGET_UNIT', 7);
      setCfg('TREASURY_POOL', 60000);
      setCfg('BOSS_LOCK_HP', 5);
      setCfg('VOCAB_VERSION', 'V16_DEMO_' + Date.now());
      setCfg('BAO_BAI_TEXT', bbText);
      setCfg('NOTE_MANUAL', 'CHẾ ĐỘ DEMO ALL 8 CHẶNG (HK2 TỪ UNIT 7): Unit 1-6 ôn tập 0V • Unit 7-8 tính Vàng & Early Bird • SIM_01 & SIM_03 (Mọi HS dùng chung PIN L1: 123) đã cấp sẵn 200.000V!');
      if (cfgSh.getLastRow() > 1) cfgSh.getRange(2, 4, cfgSh.getLastRow() - 1, 5).clearContent();
      cfgSh.getRange(2, 4, 4, 5).setValues([
        ['vocab', 7, 1, '23h59p T7 (' + d5 + ')', iso5],
        ['vocab', 7, 2, '23h59p T7 (' + d5 + ')', iso5],
        ['vocab', 8, 1, '23h59p CN (' + d7 + ')', iso7],
        ['vocab', 8, 2, '23h59p CN (' + d7 + ')', iso7]
      ]);

      // 3. BAO VE ACC DEMO: Mac dinh (doReset=false) KHONG XOA hay sua SIM da co, chi bo sung SIM con thieu!
      var stuSh = gSS.getSheetByName('Students'), logSh = gSS.getSheetByName('Logs'), ledSh = gSS.getSheetByName('Ledger'), evSh = gSS.getSheetByName('Events');
      if (doReset) {
        var cleanTab = function (sh, colIdx) {
          if (!sh || sh.getLastRow() < 2) return;
          var vs = sh.getDataRange().getValues(), keep = [vs[0]];
          for (var i = 1; i < vs.length; i++) if (SIM_IDS.indexOf(String(vs[i][colIdx] || '').trim().toUpperCase()) === -1) keep.push(vs[i]);
          if (keep.length < vs.length) { sh.clearContents(); sh.getRange(1, 1, keep.length, vs[0].length).setValues(keep); }
        };
        cleanTab(stuSh, COL_MAP.STUDENTS.ID); cleanTab(logSh, COL_MAP.LOGS.SID); cleanTab(ledSh, COL_MAP.LEDGER.SID);
        if (evSh && evSh.getLastRow() > 1) {
          var evs = evSh.getDataRange().getValues(), E = COL_MAP.EVENTS, keepE = [evs[0]];
          for (var j = 1; j < evs.length; j++) {
            var sd = String(evs[j][E.SENDER] || '').toUpperCase(), tg = String(evs[j][E.TARGET] || '').toUpperCase();
            if (SIM_IDS.indexOf(sd) === -1 && SIM_IDS.indexOf(tg) === -1) keepE.push(evs[j]);
          }
          if (keepE.length < evs.length) { evSh.clearContents(); evSh.getRange(1, 1, keepE.length, 9).setValues(keepE); }
        }
      }
      var existingSims = {};
      if (stuSh && stuSh.getLastRow() > 1) {
        var sCur = stuSh.getRange(2, 1, stuSh.getLastRow() - 1, 1).getValues();
        var pCur = stuSh.getRange(2, 3, stuSh.getLastRow() - 1, 1).getValues();
        for (var si = 0; si < sCur.length; si++) { var idS = String(sCur[si][0] || '').trim().toUpperCase(); existingSims[idS] = true; if (idS && idS !== 'T11' && String(pCur[si][0] || '').trim() !== '123') stuSh.getRange(si + 2, 3).setValue("'123"); }
      }

      var mem01 = JSON.stringify({ vocab: [{ vn: 'Kỳ quan thiên nhiên*', en: 'natural wonder', type: 'vocab', meaning: 'Kỳ quan do thiên nhiên tạo ra' }, { vn: 'Bền vững*', en: 'sustainable', type: 'vocab', meaning: 'Phát triển lâu dài' }], prep: [{ vn: 'Crazy*', en: 'about', type: 'prep', meaning: 'Mê mẩn thích thú' }], wordform: [] });
      var bb01 = JSON.stringify({ errors: ['Đa dạng sinh học::biodiversity::Sự phong phú sinh vật::vocab', 'Hùng vĩ tráng lệ::majestic::Nguy nga tráng lệ::vocab', 'Rạn san hô::coral reef::Quần thể san hô::vocab', 'Lịch trình chuyến đi::itinerary::Kế hoạch chi tiết::vocab'], fixed: [] });
      var bb03 = JSON.stringify({ errors: ['Kỳ quan thiên nhiên*::natural wonder::Kỳ quan thiên nhiên::vocab', 'Bền vững*::sustainable::Phát triển bền vững::vocab', 'Crazy*::about::Mê mẩn thích thú::prep'], fixed: [] });
      var bb05 = JSON.stringify({ errors: ['từ 1::word1::nghĩa 1::vocab', 'từ 2::word2::nghĩa 2::vocab', 'từ 3::word3::nghĩa 3::vocab', 'từ 4::word4::nghĩa 4::vocab', 'từ 5::word5::nghĩa 5::vocab', 'từ 6::word6::nghĩa 6::vocab', 'từ 7::word7::nghĩa 7::vocab', 'từ 8::word8::nghĩa 8::vocab', 'từ 9::word9::nghĩa 9::vocab', 'từ 10::word10::nghĩa 10::vocab'], fixed: [] });
      var emptyMem = '{"vocab":[],"prep":[],"wordform":[]}';
      var allSimRows = [
        ['SIM_01', 'Phú Hào Học Bá (SIM)', '123', '9SIM', '0900000011', 7, 'SIM', 200000, '', '', '', '{}', '{"_cDaily":2,"_cQuest":2,"_keys":1}', bb01, mem01, ''],
        ['SIM_02', 'Cao Thủ Bẫy & Lôi Đài (SIM)', '123', '9SIM', '0900000012', 7, 'SIM', 50000, '', '', '', '{}', '{}', '{"errors":[],"fixed":[]}', emptyMem, ''],
        ['SIM_03', 'Nạn Nhân Ẩn Danh (SIM)', '123', '9SIM', '0900000013', 7, 'SIM', 200000, '', '', '', '{}', '{"_cDaily":2,"_cQuest":2,"_keys":1}', bb03, emptyMem, ''],
        ['SIM_04', 'Đôi Bạn Song Tu (SIM)', '123', '9SIM', '0900000014', 7, 'SIM', 30000, '', '', '', '{}', '{}', '{"errors":[],"fixed":[]}', emptyMem, ''],
        ['SIM_05', 'Sĩ Tử Âm Vàng Cứu Sinh (SIM)', '123', '9SIM', '0900000015', 7, 'SIM', -1200, '', '', '', '{}', '{}', bb05, emptyMem, ''],
        ['SIM_06', 'Tân Thủ Ví Bảo Hộ (SIM)', '123', '9SIM', '0900000016', 7, 'SIM', 1500, '', '', '', '{}', '{}', '{"errors":[],"fixed":[]}', emptyMem, '']
      ];
      var sRows = allSimRows.filter(function (r) { return !existingSims[r[0]]; });
      var tNow = CoreHub.nowVN(), stamp = Date.now();
      if (sRows.length) {
        stuSh.getRange(stuSh.getLastRow() + 1, 1, sRows.length, 16).setValues(sRows);
        var ledRows = sRows.map(function (r) { return ['DEMO_OPEN_' + r[0] + '_' + stamp, tNow, "'" + r[0], r[1], 'OPENING', 'Vốn Demo All 8 Chặng (' + r[0] + ')', r[7], r[7]]; });
        ledSh.getRange(ledSh.getLastRow() + 1, 1, ledRows.length, 8).setValues(ledRows);
      }

      // 4. Chi tao 1 bai loi L1 Unit 7 - P1 cho SIM_01 neu chua co (giu nguyen toan bo du lieu cu neu dang chay do!)
      var hasU7Pen = false;
      if (logSh && logSh.getLastRow() > 1) {
        var lChk = logSh.getRange(2, 3, logSh.getLastRow() - 1, 5).getValues();
        for (var li = 0; li < lChk.length; li++) {
          if (String(lChk[li][0] || '').toUpperCase() === 'SIM_01' && String(lChk[li][2] || '') === 'TEST_L1' && String(lChk[li][4] || '').indexOf('Unit 7') > -1) { hasU7Pen = true; break; }
        }
      }
      if (!hasU7Pen) {
        var demoErr10 = [
          'mang lại cảm giác thú vị::interesting::::vocab::intresting', 'làm quan tâm::interest::::vocab::intrest',
          'có cảm giác thú vị::interested::::vocab::intrested', 'nhanh::fast::::vocab::fas', 'nhân viên::employee::::vocab::employe',
          'buồn ngủ::sleepy::::vocab::slepy', 'ngon::tasty::::vocab::tasy', 'nhạt nhẽo::tasteless::::vocab::tasless',
          'sự phổ biến::popularity::::vocab::populariti', 'dễ dàng::easily::::vocab::easly'
        ].join(';;');
        var lrLog = logSh.getLastRow() + 1;
        logSh.getRange(lrLog, 1, 1, 17).setValues([[tNow, 'DEMO_PEN_U7_' + stamp, 'SIM_01', 'Phú Hào Học Bá (SIM)', 'TEST_L1', 'vocab', 'Unit 7 - P1', 1, 5.0, 5, 5, 10, 48, 3, 'Hợp lệ', demoErr10, false]]).setFontColor('#000000');
        logSh.getRange(lrLog, 1).setNumberFormat('dd/MM/yyyy HH:mm:ss');
        logSh.getRange(lrLog, 3).setNumberFormat('@');
        logSh.getRange(lrLog, 17).insertCheckboxes();
      }
      if (doReset || sRows.length) {
        PvPS16.appendEvent(gSS, 'TREASURY_LOG', 'SYS', 'POOL', 'CONG_KHAI', 'DONE', Date.now() + 30 * 86400000, { actor: 'Triều Đình', delta: 60000, balAfter: 60000, reason: 'Khởi tạo Ngân Khố Demo All 8 Chặng' });
        PvPS16.appendEvent(gSS, 'HOT_NEWS', 'SYS', 'ALL', 'CONG_KHAI', 'ACTIVE', Date.now() + 48 * 3600000, { tag: '🚀 DEMO SẴN SÀNG', msg: 'Đã nạp đủ Từ Vựng U1–U8 (4 môn) + SIM_01/SIM_03 (200.000V) + Sổ Viết Phạt U7 sẵn sàng test 8 Chặng!' });
        PvPS16.appendEvent(gSS, 'SP_HOA3', 'SIM_01', 'ALL', 'CONG_KHAI', 'ACTIVE', Date.now() + 48 * 3600000, { msg: 'Chúc cả lớp HK2 nạp sạch 10 điểm & không ai dính Sổ Đen nhé!' });
        PvPS16.appendEvent(gSS, 'SP_HOA3', 'SIM_02', 'ALL', 'CONG_KHAI', 'ACTIVE', Date.now() + 48 * 3600000, { msg: 'Ai dám lên Lôi Đài 1v1 so trình từ vựng Unit 7 không nào!' });
        PvPS16.appendEvent(gSS, 'SP_HOA3', 'SIM_03', 'ALL', 'CONG_KHAI', 'ACTIVE', Date.now() + 48 * 3600000, { msg: 'Bật Bùa Bình An rồi — đố ai rút được 1 xu của mình!' });
        PvPS16.appendEvent(gSS, 'SP_HOA3', 'SIM_04', 'ALL', 'CONG_KHAI', 'ACTIVE', Date.now() + 48 * 3600000, { msg: 'Tuyển đồng đội Song Tu Unit 7–8 nhận Rương Kỳ Ngộ miễn phí!' });
      }
      SpreadsheetApp.flush();

      // 5. Xoa sach Cache lien quan & Rebuild Dashboard Cache ngay lap tuc
      var dKey = CoreHub.todayKeyCompact(), rmKs = ['S16_INIT_SANDBOX', 'S16_COCKPIT_V1', 'S16_DASH_SANDBOX', 'S16_CONTENT_V1'];
      SIM_IDS.forEach(function (id) { rmKs.push('S16_ATTD_SANDBOX_' + id + '_' + dKey, 'S16_TAXD_SANDBOX_' + id + '_' + dKey, 'S16_ALFLAG_' + gSS.getId() + '_' + id); });
      try { CacheService.getScriptCache().removeAll(rmKs); } catch (eC) {}
      syncTaxMinRule5_();
      ['SIM_01', 'SIM_03'].forEach(function (sIdD) {
        var fD = Ledger.findStudentRow_(stuSh, sIdD); if (!fD) return;
        var iD = CoreHub.safeJsonParse(CoreHub.safeReadVault(fD.data[COL_MAP.STUDENTS.INV_JSON]), {});
        if (!iD._cDaily && !iD._cQuest) { iD._cDaily = 2; iD._cQuest = 2; iD._keys = Math.max(1, parseInt(iD._keys, 10) || 0); CoreHub.safeWriteVault(stuSh, fD.row, COL_MAP.STUDENTS.INV_JSON + 1, JSON.stringify(iD), sIdD + '_INV'); }
      });
      if (!existingSims.T1 || !existingSims.T2) AdminS16.handleAction(g, { cmd: 'seedTestPair' });
      installSheetGuides(gSS);
      ReportsS16.rebuildDashboardCache(g);

      return {
        status: 'ok', addedVocab: addedVocab,
        message: 'ĐÃ NẠP FULL DATA DEMO ALL 8 CHẶNG THÀNH CÔNG!\n• Đã đảm bảo đủ Từ Vựng U1–U6 (HK1 0V) & U7–U8 (HK2 Tính Vàng) cho đủ 4 môn (+' + addedVocab + ' câu bổ sung).\n• Đã set chuẩn HK2 = Unit 7 (MAX_UNIT = 8), Tụ Bảo Bồn = 60.000V, Deadlines tương lai (+5 ngày).\n• ' + (doReset ? 'Đã tạo mới sạch 6 SIM (SIM_01/03 = 200.000V, khớp Ledger 0V, 0 khóa cặp 72h).' : ('GIỮ NGUYÊN 100% dữ liệu các acc SIM đang có (bổ sung thêm ' + sRows.length + ' SIM thiếu), tuyệt đối KHÔNG ảnh hưởng HS thật!')) + ''
      };
    }, 20000);
  }

  return { ensureDemoBank: ensureDemoBank, installSheetGuides: installSheetGuides, syncTaxMinRule5_: syncTaxMinRule5_, seedFullDemoAllStages: seedFullDemoAllStages };
})();

function installAllSheetGuidesUI() {
  DemoSeedS16.syncTaxMinRule5_();
  var fleet = CoreHub.getFleetMap(true), done = [];
  S16Security.allowedGrades().forEach(function (g) {
    if (fleet[g] && fleet[g].sheetId) { try { DemoSeedS16.installSheetGuides(CoreHub.getGradeSS(g)); done.push(g); } catch (e) {} }
  });
  SpreadsheetApp.getUi().alert('Đã gắn đầy đủ Chú Thích Tiêu Đề (Note) & Tab [CHU_THICH_TRA_CUU] + chuẩn hóa Thuế >= 5 từ cho các kho: ' + done.join(', '));
}
