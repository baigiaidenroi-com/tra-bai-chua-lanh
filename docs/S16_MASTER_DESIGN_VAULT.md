# S16 MASTER DESIGN VAULT — KHO LƯU TRỮ KỊCH BẢN & KIẾN TRÚC VĨNH VIỄN
> **Tệp khóa cứng sống cùng kho mã nguồn (`DEPLOY_FILES.json` + `0_GOM_CODE_GUI_AI.bat` + `test_s16_regression.py`).**
> CẤM xóa hoặc lược bỏ nội dung khi nâng phiên bản hoặc chuyển phòng chat AI mới.

---

## 1. Hệ Sinh Thái 24 Linh Vệ Sĩ 3D Cổ Trang (`Lv1 → Lv5`) — Bản Chốt Cuối (0% Lạm Phát)
* **Danh sách 24 nhân vật cố định (lưới `4×6` Mobile / `6×4` PC — đã loại Ông Kẹ → Na Tra, Lý Thông → Cửu Vĩ Hồ):**
  1. Tôn Ngộ Không · 2. Đường Tam Tạng · 3. Trư Bát Giới · 4. Sa Tăng
  5. Phù Đổng Thiên Vương · 6. Sơn Tinh · 7. Thủy Tinh · 8. Sọ Dừa
  9. Na Tra · 10. Long Vương · 11. Hằng Nga · 12. Cửu Vĩ Hồ
  13. Superman · 14. Batman · 15. Người Nhện · 16. Người Sói · 17. Thanos
  18. Hello Kitty · 19. Pikachu · 20. Ông Già Noel
  21. Hắc Vô Thường · 22. Bạch Vô Thường · 23. Songoku · 24. Vương Tiễn
* **Tài nguyên ảnh 3D mới (bảo toàn 0 byte 149 ảnh gốc khóa SHA-256):**
  * `assets/v3_pet_01_lv1.webp` → `assets/v3_pet_24_lv5.webp` (120 ảnh vuông `320×320px WebP`, tải `loading="lazy"`).
  * `assets/v3_mai_full.webp`, `assets/v3_dao_full.webp` (2 cành hoa dài dọc Liễn PC); giữ hình linh vật ở màn Đăng Nhập theo đúng yêu cầu.
* **Thang giá Nâng Cấp (`Lv1 → Lv5`):** `Lv1→2: 3.000V` | `Lv2→3: 9.000V` | `Lv3→4: 22.000V` | `Lv4→5 (MAX): 46.000V` (Tổng `80.000V/con`; cả 24 con MAX hút `2.055.500V/HS`).
* **Khóa Cổng Tiến Hóa 4 Bậc (Ép nuôi thật, không mua dồn `Lv1` bỏ xó):**
  * Luật cứng: **0 con đứng yên ở `Lv1`** (đang có 1 con `Lv1` phải nuôi lên `Lv2` mới mở mua tiếp) + trần tối đa **3 con `Lv1` mới/tuần** theo `CoreHub.nowVN()`.
  * **Cổng 1 (`#1→#4`):** `0V · 2.000V · 2.500V · 3.000V` (giữ 0 con `Lv1`).
  * **Cổng 2 (`#5→#8`):** `4.000V/con` — cứ 1 con đạt `Lv3` mở thêm 1 ô (`4 con Lv3` mới đủ 8 ô).
  * **Cổng 3 (`#9→#16`):** `6.000V/con` — cứ 1 con đạt `Lv4` mở thêm 2 ô (`4 con Lv4` mới đủ 16 ô).
  * **Cổng 4 (`#17→#24`):** `8.000V/con` — cứ 1 con đạt `Lv5 MAX` mở thêm 2 ô (`4 con Lv5 MAX` mới đủ 24 ô).
  * **Điều kiện học thật `Lv4/Lv5` (phân luồng theo Khối):** `Lv4` cần `>= 3` bài Thi L1 `>= 8.5đ` (Khối 9 tính thêm `>= 30` câu TS10 mới đúng); `Lv5` cần `>= 6` bài Thi L1 `>= 8.5đ` (Khối 9 tính thêm `>= 60` câu TS10 mới đúng).
* **7 Bộ Combo Chuẩn Lore (`0V` tiền mặt — chỉ Rương không bán nhanh + Mỹ phẩm — hoàn hiện vật `12,3%–28,1%`, hút ròng Vàng mặt `>= 90,1%`):**
  1. **Tây Du Thỉnh Kinh (4):** Tam Tạng, Ngộ Không, Bát Giới, Sa Tăng → `Lv2`: 1 Rương NV · `Lv3`: 1 Rương Phú Hào + 1 Chìa · `Lv5`: **3 Siêu Rương Đế Vương + 2 Chìa + Khung "Đấu Chiến Thắng Phật"**.
  2. **Hào Khí Việt Nam (4):** Phù Đổng, Sơn Tinh, Thủy Tinh, Sọ Dừa → `Lv2`: 1 Rương NV · `Lv3`: 1 Rương Phú Hào · `Lv5`: **2 Siêu Rương Đế Vương + 1 Rương Đại Gia + Danh hiệu**.
  3. **Thần Tiên Phong Thần (4):** Na Tra, Long Vương, Hằng Nga, Cửu Vĩ Hồ → `Lv2`: 1 Rương NV · `Lv3`: 1 Rương Phú Hào · `Lv5`: **2 Siêu Rương Đế Vương + 1 Rương Đại Gia + Danh hiệu**.
  4. **Vũ Trụ Siêu Anh Hùng (5):** Superman, Batman, Người Nhện, Người Sói, Thanos → `Lv2`: 1 Rương NV + 1 Chuyên Cần · `Lv3`: 1 Rương Phú Hào + 1 Chìa · `Lv5`: **3 Siêu Rương Đế Vương + 1 Rương Đại Gia + Khung "Đa Vũ Trụ"**.
  5. **Biệt Đội Phép Màu (3):** Hello Kitty, Pikachu, Ông Già Noel → `Lv2`: 1 Rương NV · `Lv3`: 1 Rương Phú Hào · `Lv5`: **2 Siêu Rương Đế Vương + Khung "Ánh Sao"**.
  6. **Âm Dương Nhị Sứ (2):** Hắc Vô Thường, Bạch Vô Thường → `Lv2`: 1 Rương Chuyên Cần · `Lv3`: 1 Rương NV + 1 Chìa · `Lv5`: **1 Siêu Rương Đế Vương + 1 Rương Phú Hào + Danh hiệu**.
  7. **Nhị Đại Chiến Thần (2):** Songoku, Vương Tiễn → `Lv2`: 1 Rương Chuyên Cần · `Lv3`: 1 Rương NV + 1 Chìa · `Lv5`: **1 Siêu Rương Đế Vương + 1 Rương Phú Hào + Danh hiệu**.
* **4 Mốc Tổng Điểm Tiến Hóa (`Tổng (Lv - 1)`, `Lv1 = 0đ`, max `96đ`):**
  * `10đ`: 1 Rương Nhiệm Vụ · `25đ`: 1 Rương Phú Hào · `50đ`: 1 Siêu Rương Đế Vương + Danh hiệu "Đại Sư Thuần Thú" · `80đ`: 2 Siêu Rương Đế Vương + 1 Rương Đại Gia + Khung Hoàng Kim Vĩnh Viễn.
* **Trưng bày đẹp & không choán chỗ:** Avatar đỉnh Sảnh Chính hiển thị đúng hình 3D `Lv1..Lv5` (chạm mở Thánh Điện); icon nhỏ cạnh tên trên Bảng Vàng bấm mở **Tủ Kính Vinh Quang** trưng bày 3 con mạnh nhất + số Bộ Combo.

---

## 2. 22 Lớp Khóa Chống Lạm Phát, Trục Lợi & Bản Mở Rộng Từ `bo sung ideas.html`
> Lưu trọn vẹn để áp dụng cho `v3.00` và các bản mở rộng sau (tuyệt đối bảo vệ tỷ giá `10V = 1đ`).

1. **Tổng trần giảm giá Chợ Đen `<= 45%`**, trần bán lại Balo `<= 40%` giá gốc (triệt tiêu mua rẻ bán lại).
2. **Chống đổi Pet nóng (khi mở kỹ năng bị động):** hồi chiêu 15 phút Ô Chính / 60 phút Ô Trợ Chiến, tối đa 3 lần đổi/ngày.
3. **Thưởng định kỳ (Long Vương / Batman ở bản kỹ năng):** bắt buộc `>= 3` ngày học thật/tuần (`L1 >= 7.0đ` hoặc 10 câu TS10 `>= 60%`), vật phẩm tặng gắn `nonSellable`.
4. **Hoàn mảnh Combo (Thanos):** giới hạn 2 lần/tuần, `noSell: true`, không cộng mốc VIP Đại Gia.
5. **Trần cộng dồn VIP 3:** Sa Tăng cộng giảm Phí Kho tới trần cứng `-80%`; Sơn Tinh chặn PvP tới trần cứng `90%`.
6. **Vượt sức chứa Kho Rương tạm thời:** nhận nhiều Rương thưởng Combo (VD `31/30`) không bị mất Rương, chỉ khóa mua thêm cho tới khi mở dưới trần `30`.
7. **Chống Race Condition 2 tab:** mọi lệnh `buyPet`/`upgradePet`/`claimPetCombo`/`claimPetMilestone` bắt buộc qua `S16Operations.run + withGradeLock`, cờ `inv._pets.cb` khóa vĩnh viễn 1 lần/đời.
8. **Trần thưởng tổng hợp học tập:** tổng buff Pet (1 Chính `100%` + 1 Trợ Chiến `35%`) khóa cứng `<= +15%` Vàng L1 (Khối 6 `<= +8%`) và không vượt `TS10_DAILY_CAP`.
9. **Snapshot Pet khi mở đề (`beginAssessment`):** đổi Pet giữa giờ không đổi hiệu lực bài đang thi.
10. **Làm tròn xuống `Math.floor` cho kỹ năng số nguyên ở Ô Trợ Chiến.**
11. **Chế Độ Hòa Bình Khối 6 (`PVP_ATTACK_ON = 0`):** mở đủ 24 con `Lv1→Lv5` hút Vàng hòa bình; tự lọc đồ PvP công trong Rương thưởng Combo sang đồ học tập tương đương; bản kỹ năng tự đổi kỹ năng PvP sang học tập.
12. **Chống cày giả Thức Tỉnh bằng bài HK1 (0V):** chỉ tính `TEST_L1` từ `semesterStartUnit` trở đi hoặc `seenHashes` mới ở TS10.
13. **Nén JSON `inv._pets` (`~260 byte`):** giữ nguyên 16 cột `COL_MAP`, không vượt giới hạn `45.000` ký tự Google Sheets; tự kế thừa cấp `inv._guard` cũ.
14. **VIP Đại Gia chỉ cộng `Math.abs(deltaGold)` thực trừ trên Ledger.**
15. **Chống bơm Vàng chéo qua Quà Tặng:** vật phẩm nhận qua Quà Tặng gắn `gifted: true` (cấm bán lại).
16. **Cấm bán nhanh Rương thưởng Combo thành Vàng mặt.**
17. **100% mốc thời gian tính theo `CoreHub.nowVN()` trên máy chủ.**
18. **Chống chồng chiết khấu nâng cấp Pet:** tối đa 1 nguồn giảm giá/lần nâng, trần `<= 25%`.
19. **Bảo toàn cờ `inv._pets.cb` khi chuyển học kỳ/lên lớp (`hk2CleanSlate`)** — 0 nhận thưởng lặp.
20. **Phân luồng Thức Tỉnh Khối 6–8 vs Khối 9** (Khối 6–8 không bị kẹt vì chưa có TS10).
21. **Thanos ở Khối 6 chỉ áp dụng cho `COMBO_TEN` & `COMBO_REV`.**
22. **Sổ Cái 0V (`category: 'PET_SHOP'` + `PET_COMBO_CLAIM` 0V)** — `auditLedger` luôn lệch `0V`.

### Kho Vật Phẩm Mở Rộng & Kịch Bản Hút Vàng Dài Hạn (Lưu Dự Phòng Cho `v3.1+`)
* **Nhóm Vật Phẩm Mỹ Phẩm & Hỗ Trợ Pet (100% hút Vàng ròng):** Cỏ Tiên / Bánh Bao Năng Lượng (`1k–1.2kV`), Tinh Thạch / Đan Dược Đột Phá (`3.5k–4kV`, -15% phí lên cấp, max 1/lần), Lệnh Bài Triệu Tập (`3k–3.5kV`, max 1/tuần), Hộ Chiếu Xoay Đội Hình (`1.5kV`), Khung Hào Quang Nguyên Tố / Tứ Linh (`8k–18kV` vĩnh viễn), Hiệu Ứng Nền Thẻ Bảng Vàng (`12kV`), Thẻ Đặt Biệt Danh Pet (`4kV`), Quà Thân Mật mở thoại hiếm (`2kV`), Phấn Phát Sáng Tủ Kính (`5kV/7N`), Ô Lưu Preset Đội Hình (`6kV`), Rương Trang Trí Mỹ Phẩm (`5kV`), Huy Hiệu Tông Sư / Chứng Nhận Học Bá (`15k–25kV` khi có `>= 2–3` Pet Lv5), Gói Khởi Nghiệp Hòa Bình Khối 6 (`3.5kV`, 1 lần/đời).
* **Nhóm Kịch Bản Hút Vàng Tự Nhiên:** Bậc thang sưu tập + Khóa cổng tiến hóa; Đua Top Tủ Kính Vinh Quang BXH; Xả Vàng tránh Phí Bảo Hiểm Ngân Khố `> 300.000V`; Đầu tư kép (mua Kính Lúp/Linh Đan để đạt `>= 8.5đ` mở khóa Thức Tỉnh `Lv4–5`); Mỹ phẩm trang trí thuần hút ròng `100%`.
* **Kho Ý Tưởng Cải Tiến Dài Hạn (`bo sung ideas.html`):** Evolution Preview `Lv5`, 3 Preset Đội Hình, Đá Thức Tỉnh từ điểm 10, Câu thoại đồng hành khi đạt chuỗi 5, Lộ trình Tân Thủ Khối 6 (7 ngày, đọc chậm `0.85x`, cúp Hòa Bình, bạn cùng bàn, Audio Playlist Unit), Spaced Repetition `1-3-7-14` ngày, Dictation Nghe-Viết, Tô đỏ từng ký tự gõ sai, Word Family Tree, Confusing Words, Biểu đồ dòng Vàng 7 ngày cho Admin, Cảnh báo biến động Sổ Cái bất thường.

---

## 3. Lộ Trình 6 Đợt Triển Khai Code (`v2.07 → v3.01`)
* **Đợt 1 (`v2.07` — Hoàn tất):** Lưu kho vĩnh viễn `docs/S16_MASTER_DESIGN_VAULT.md`; vá sạch 10 lỗi Auto-Test `v2.06` + tự retry ngầm `"Kho đang bận"`; khóa cứng Bàn Phím Ảo Anti-Cheat ở Lite Mode; chuẩn hóa Font không gạch chân (`Be Vietnam Pro` + `Barlow Condensed`), cỡ chữ `+2px`, viền sát mép Mobile (`4–6px`), diệt cắt mép phải; xóa thuật ngữ nội bộ/kỹ thuật (`Sổ Cái đối soát`, `Boss Thế Giới`, `LIVE 0.2s`); khóa tạm `GRAMMAR` ở Lôi Đài Quyết Tử.
* **Đợt 2 (`v2.08`):** Màn Đăng Nhập gọn 1 hàng + đưa nhãn ver sau `MÁY YẾU` + phóng to lưới 4 Khối lớp (giữ hình linh vật rõ thoáng theo ý thầy) & lưới 24 Pet (`4×6` Mobile / to gấp đôi PC); 2 Liễn PC cành Mai–Đào dài dọc thân gắn nút `🌸 Hái Lộc` (bỏ tab Đón Tết); 8 Đại Chức Năng (thay `Kho Rương` bằng `Cổng Phụ Huynh`, xóa nút `PH` trên đầu, icon to tối đa, tiêu đề Condensed đậm `+3–4px` 8 màu riêng); chấm số Túi Đồ góc phải-trên; bỏ viền đen nhòe ở số Bổng Lộc; cân thẳng 2 khung Trạm Học; Flash Sale chỉ chạy Ticker + rực lửa `"🔥 ĐANG CHÁY HÀNG"` trong Chợ Đen.
* **Đợt 3 (`v2.09`):** Kim Bảng Thiên Cơ Tuần đặt ngang hàng Tụ Bảo Bồn (icon to, đủ thông tin); Tụ Bảo Bồn 5 cấp phình to dần thật sự + chú thích bấm xem + rực lửa đỏ/hào quang mạnh Cấp 4–5 + Sổ Lộc Khố 50 dòng; Kho Rương 30 ô (1 hàng nút, icon `🔑` trong ô Rương cần chìa, bảng giá 7 nấc thực `8k..1.6k` + nút `⚡ MỞ FULL TẤT CẢ (-1.000V)`, mất ổ khóa `0ms`); Nhật Ký Cá Nhân cập nhật tức thì mọi sự kiện thưởng.
* **Đợt 4 (`v2.10`):** TS10 tinh gọn (xóa 2 khung Tự Chẩn Đoán & 3 Nhiệm Vụ, nén 9 chuyên đề còn thanh chọn cấp chung + nút mảnh, chặn tự nhảy Kết Quả — chỉ mở khi bấm nút `📊 XEM KẾT QUẢ`, bảng Paraphrase 100% chữ thường không cắt chữ, lời thoại Tạm Nghỉ thân thiện); Flashcard nổi bật tối đa hộp `⚡ BẪY HAY NHẦM`; Cổng Phụ Huynh gắn sẵn nút `📸 Chụp / Tải ảnh chép phạt (AI chấm & tự tick)` ở từng Unit + Nhật Ký Học Tập Mobile dạng thẻ dọc.
* **Đợt 5 (`v3.00` — Big Update):** Cắt nén trọn bộ 120 ảnh WebP 24 Linh Vệ Sĩ 3D Cổ Trang (`assets/v3_pet_01_lv1.webp` → `v3_pet_24_lv5.webp`) + Dựng **Thánh Điện Linh Vệ Sĩ** (Khóa Cổng Tiến Hóa 4 Bậc `Lv1→Lv5`, 7 Bộ Combo 0V tiền mặt, 4 Mốc Điểm Tiến Hóa, Tủ Kính Vinh Quang BXH, Chế Độ Hòa Bình Khối 6, 22 lớp khóa kinh tế).
* **Đợt 6 (`v3.01`):** Nghiệm thu toàn diện PC `1440px` + Mobile `360px`, cập nhật đồng bộ Robot Auto-Test 3 tầng cho 100% tính năng mới, xuất bộ Master cuối.
