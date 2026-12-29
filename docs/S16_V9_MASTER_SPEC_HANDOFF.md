# S16 V9.0 MASTER BLUEPRINT & HANDOFF SPEC (TRẢ BÀI CHỮA LÀNH — MR.TIẾN)

> **MỤC ĐÍCH TÀI LIỆU:** Bản đặc tả chuẩn hóa 100% (Single Source of Truth) để chuyển sang hội thoại mới **không mất 1 chi tiết nào** và **bắt tay CODE ngay PHA 1** mà không cần bàn lại từ đầu.

---

## 0. QUY TẮC BẮT BUỘC (GUARDRAILS KHÔNG ĐƯỢC VI PHẠM)

1. **Bảo toàn giao diện:** Giữ 100% phong cách **Neo-Brutalism** (viền đen dày, bóng cứng offset, tương phản cao), tối ưu siêu nhẹ cho điện thoại học sinh **2GB RAM** và PC RAM thấp.
2. **Xưng hô:** Dùng **`thầy`** và **`bạn`** — TUYỆT ĐỐI KHÔNG gọi học sinh là *"bé"*.
3. **Giới hạn kích thước module:** Mọi tệp `.gs` và `.js` bắt buộc **`<= 420` dòng**. Mọi tệp `.gs` sửa xong phải đồng bộ đủ 3 bản (`backend/*.gs`, `GS_CAN_EDIT/*.gs`, `GS_CAN_EDIT/*.gs.txt`).
4. **Kế toán & Kiểm định:** `Ledger` đối soát lệch **`0V`**. Mọi `.bat` phải thuần ASCII, 0 dấu `(` `)`, 0 ký tự đặc biệt (`>`, `<`, `|`, `&`, `^`) trong lệnh `echo`. Quét cú pháp JS token 0 lỗi trước khi xuất ZIP.
5. **Môi trường Staging:**
   * URL Staging: `https://tra-bai-chua-lanh-git-staging-bai-giai-den-roi.vercel.app/sandbox.html?sb=1`
   * Apps Script Staging: `S16_STAGING_LAB` · GSheet Sandbox: `DATA_SANDBOX_S16` (`1A0MkCX_9wdzN1B-hX8UG47kMMuY7O7NZZwg8Ux96OCY`).
   * Nền tảng mã nguồn hiện tại: `S16_AUDIT_R2_FULL\` đã áp xong bản vá **V8.4** (gồm `BO_FULL_S16_V16_16_VA_ROBOT_V7_DUAL_LIVE.zip` + `BO_FULL_V8_3_500K_AUTO_GHOST_5MAN_ZERO_LAG.zip` + `BO_FULL_V8_4_ALL_7_SCENARIOS_LIVE_GOLD.zip`).
6. **Phong cách bàn giao code:** Không hướng dẫn chung chung; luôn xuất trọn gói ZIP sẵn sàng giải nén đè (hoặc khối code hoàn chỉnh kèm mốc neo dòng chính xác).

---

## 1. 🛡️ HIẾN CHƯƠNG NHÂN VĂN & BẢO VỆ HỌC SINH (GOM VÀO 1 KHU VỰC RIÊNG TRÊN APP!)

> **Yêu cầu UX:** Tạo 1 mục nổi bật riêng (nút **`🛡️ Hiến Chương Nhân Văn`** ngay đầu Cẩm Nang + liên kết nhỏ dưới Sảnh Chính) liệt kê rõ **10 cam kết bảo vệ & công bằng** để học sinh và phụ huynh đọc thấy sự tâm huyết và công bằng tuyệt đối của thầy:

1. **🎓 Học Giỏi Là Giáp Mạnh Nhất (`Kim Thân Học Bá 24h · 0V`):** Chỉ cần đạt **`>= 9.5đ`** ở 1 bài Thi L1 thật, bạn tự động nhận **miễn nhiễm `100%` PvP suốt 24 giờ** — không tốn 1 đồng Vàng nào!
2. **✅ Đúng Câu Nào, Cộng Vàng Câu Đó (`100%` Công Bằng):** Mọi nỗ lực học thật đều được ghi nhận **`+700V`/câu đúng** ở Thi L1 (không bao giờ cắt Vàng của bạn dưới 5.0đ).
3. **⏳ Đủ 3 Ngày Thuộc Bài Mới Mở Thi L1:** Khi thầy mở Unit mới, `72 giờ` đầu chỉ mở Tàng Kinh Các (Flashcard) để bạn ôn chắc từ vựng trước — không ép thi vội mất điểm oan.
4. **🛡️ Ví Bảo Hộ Học Sinh Mới (`< 30.000V`):** Ví dưới `30.000V` được Triều Đình bảo vệ tuyệt đối, không ai có thể tấn công rút Vàng của bạn.
5. **✨ Chống Đánh Hội Đồng (`Kim Thân Hộ Pháp 12h`):** Chịu đủ **`2/2` đòn mất Vàng** trong ngày, hệ thống tự bật giáp bất tử **`100%` trong 12 giờ** — chặn đứng mọi hành vi quấy rối tập thể.
6. **⚖️ Tự Động Bảo Vệ Bạn Ví Nhỏ Trước Đại Gia:** Cơ chế Bơm Lực Tầng 3 (`3.900–6.000V`) nếu cố đánh bạn ví nhỏ (`40.000V`, thu tối đa `+3.400V`) sẽ **tự lỗ vốn** → đại gia tự nhiên chỉ săn đại gia (`>= 100.000V`), bảo vệ tự nhiên cho các bạn ít Vàng!
7. **⚖️ Luật Phá Giới Công Bằng (Không Bắn Trộm Từ Lồng Bất Tử):** Đang có `Học Bá 24h` / `Kim Thân 12h` / `Ẩn Thân 72h` mà chủ động đi đánh bạn khác → hệ thống tự hủy ngay lớp bất tử của chính người đánh.
8. **💚 Chữa Lành Sổ Đen `0` Mất Máu:** Học sinh ví `<= 0V` hoặc được bạn tặng `💚 Bùa Mộc - Cứu Bạn` được ôn sửa toàn bộ Sổ Đen mà không bị phạt `-600V`/câu sai.
9. **🕊️ Tôn Trọng Danh Dự & Quyền Riêng Tư:**
   * Đột kích Boss Tụ Bảo Bồn gõ sai `0/3` (`0` sát thương) **tuyệt đối KHÔNG nêu tên công khai** (chỉ hiện ẩn danh).
   * `🪞 Bùa Thủy - Soi Mặt` **chỉ soi kẻ đánh lén**, vĩnh viễn bảo mật danh tính ân nhân tặng quà/cứu bồ ẩn danh — và **hoàn `100%` Bùa** nếu soi không ra ai!
10. **🕊️ Chế Độ Khối 6 Hòa Bình & Minh Bạch 100% Dòng Tiền:** Khối 6 tắt hoàn toàn PvP đối kháng, chỉ giữ học tập, hợp sức đánh Boss chung và Giao Lưu Đấu Trí; mọi khoản thuế `15%` PvP/Phản Đòn/1v1 đều chảy **`100%` vào 🏺 Tụ Bảo Bồn** để cả lớp cùng hưởng!

---

## 2. KINH TẾ VĨ MÔ CHUẨN HÓA (10 VÀNG = 1 VNĐ · 0% TRẦN CỨNG ÉP BUỘC)

* **Tỷ giá cố định:** **`10 Vàng = 1 VNĐ`** (`100.000V = 10.000đ` · `1.000.000V = 100.000đ`).
* **Admin Dashboard (`T11`):** Mọi vị trí hiển thị số Vàng của HS & tổng lớp đều hiện kèm quy đổi **`1.097.000V (≈ 109.700đ)`**.
* **Mục tiêu cuối năm (`12 Unit · 252 ngày` · 0% trần cứng):**
  * **Super HS Thông Minh:** `~1.097.000V` (`~110kđ/năm`) · **Super Lớp 9 (+ TS10):** `~1.158.000V` (`~116kđ/năm`).
  * **Super HS Keo Kiệt (0 mua gì):** L7–9 `~956.000V` (`~95.6kđ` — thấp hơn Super chịu chơi!) · L6 Hòa Bình `~1.068.000V` (`~106.8kđ`).
  * **HS Bình Thường / Khá (`78%`):** `~563.000V` (`~56.3kđ/năm`).
  * **HS Đối Phó (`65%` bài, `45%` đúng):** `~136.000V` (`~13.6kđ/năm`).
  * **Dự toán 1 lớp 30 HS:** `~1.586.000 VNĐ/năm` (`~793.000đ/kỳ`, TB `~53.000đ/HS/năm`).

### Nguồn Vàng VÀO (Faucets)
| Nguồn | Con số chuẩn (`10V=1đ`) | Ghi chú / Chốt chặn |
| :--- | :--- | :--- |
| Thi L1 (`TEST_L1`) | **`+700V`/câu đúng** | Đúng câu nào cộng câu đó; khóa **`72h`** đầu sau khi mở Unit mới. |
| Combo L1 | `+50 / +100 / +100 / +200 / +600V` mỗi 10 chuỗi | Mua nóng cứu chuỗi trong phòng thi đắt **`2x`** (`4.800V`). |
| Early Bird L1 | **`+3.000V`/bài** | Nộp sớm `>= 24h` trước hạn & đạt `>= 8.0đ`. |
| Tuyệt đối `10/10` L1 | **`+2.000V`** + `1` 🟡 Rương Nhiệm Vụ | Tách rõ HS Giỏi và HS Trung bình. |
| Điểm danh & Flashcard lần đầu | **`0V` tiền mặt** → **`+1` 🟡 Rương Nhiệm Vụ** | Điểm danh yêu cầu có học thật `>= 1` bài/ngày; bán nhanh Rương `+600V`. |
| BXH cuối Unit | Top 1: `8kV` · Top 2–3: `4kV` · Top 4–5: `2kV` | Chống cộng dồn 4 BXH (chỉ nhận 1 giải cao nhất/Unit). |
| Phục Thù Sổ Đen & Cày L2+ | Phục thù đúng `+300V`, sai **`-600V`** · Cày L2+ trần `+600V/N` | Không thể cố tình sai để cày. |
| Ôn Thi TS10 (Lớp 9) | Lv1 `+80V` · Lv2 `+120V` · Lv3 `+180V` (trần **`+1.200V/N`**) | Chỉ trả Vàng cho câu mới khi cụm 10 câu đạt `>= 60%`. |
| Tết Hái Lộc | `1.000–4.000V`/ngày (1 lượt/N) | Tự khóa theo ngày hết hạn **`TET_END_ISO`** (14 ngày/năm). |

### Nguồn Vàng RA (Sinks) & Phân Bổ Đốt Vĩnh Viễn vs 🏺 Tụ Bảo Bồn
* **Chợ Đen, VIP 30N, Linh Vệ Sĩ, Đặc Quyền:** **`90%` ĐỐT VĨNH VIỄN** · **`10%` → 🏺 Tụ Bảo Bồn**.
* **Thuế Sổ Đen Hình Bộ lũy tiến:** `1–4` từ: `0V` · `5–9` từ: **`150V/từ/ngày`** · `>=10` từ: **`250V/từ/ngày`** (`75%` đốt · `25%` → Hũ).
* **Thuế PvP, Phản Đòn & Lôi Đài 1v1 (`15%`):** **`100%` → 🏺 Tụ Bảo Bồn** (ghi rõ trên thông báo; đóng 100% chuyển tiền lậu).
* **🏛️ Phí Bảo Hiểm Ngân Khố Hoàng Gia (Hút máu âm thầm lũy tiến):** `< 300kV`: **`0%`** · `300k–800kV`: **`0,18%/ngày`** · `> 800kV`: **`0,45%/ngày`** (VIP 1/2/3 giảm `25%/45%/65%`; `50%` đốt · `50%` → Hũ). Hiển thị lịch sự: *"🛡️ Cẩm Y Vệ đang canh kho Vàng lớn (`>300kV`) — Lên VIP giảm tới 65% phí bảo hiểm!"*.
* **Luyện Linh Vệ Sĩ 5 Cảnh Giới + Lương Tuần:** Cấp 1 Tập Sự (`0V`) → Cấp 2 Hộ Vệ (`12kV`, nuôi `800V/tuần`, `+3%` L1) → Cấp 3 Đại Tướng (`30kV`, `1.6k/T`, `+6%`) → Cấp 4 Nguyên Soái (`60kV`, `2.4k/T`, `+9%`) → Cấp 5 Chí Tôn (`110kV`, `3.2k/T`, `+12%` + Khung Hoàng Kim). *(Không đủ tiền nuôi tuần thì Linh Vệ Sĩ tạm nghỉ `0%` bonus, không trừ âm ví.)*
* **Mở Rộng Kho Rương "Càng Về Sau Càng Rẻ":** Mặc định `5` ô Rương (Ngăn 1 Vật Phẩm luôn `∞`). Các lần mở: `L1(+2 ô): 8k` → `L2(+2): 7k` → `L3(+2): 6k` → `L4(+3): 4.4k` → `L5(+3): 3k` → `L6(+3): 2k` → `L7(+5 lên 25 ô): 1.6kV` (tổng đốt `32kV`).
* **Gói VIP (Tất cả hạn `30 Ngày`) + 👑 Rương Đại Gia:**
  * **VIP 1 (`11.000V`):** `-15%` Shop, `+2` ô Rương, `-25%` Phí Kho, quà ngay `1` Gương.
  * **VIP 2 (`25.000V`):** `-25%` Shop, `+4` ô Rương, `-45%` Phí Kho, quà ngay `1` Gương + `1` Bình An 1N + `1` Chìa + mở Rương Phú Hào (`9.000V`, max `2`/N).
  * **VIP 3 (`44.000V`):** `-35%` Shop, `+6` ô Rương, `-65%` Phí Kho, quà ngay `2` Gương + `1` Bình An 3N + `1` Chìa + mở Siêu Rương Đế Vương (`20.000V`, max `1`/N, độc quyền rơi `Chiến Giáp 14N`) + Cứu Bồ.
  * **Mốc Tích Điểm `👑 VIP ĐẠI GIA`:** Tổng chi 30N chạm `60k / 120k / 200kV` tự thưởng **`👑 Rương Đại Gia`** (rơi phiếu giảm `40%–50%` hạn 48h & mảnh Combo kích đốt tiếp!).
* **Thuật toán Rương Anti-Complete & Co-Pay:** Rương Nhiệm Vụ **KHÔNG bán bằng tiền** (chỉ rơi từ học thật). Khi HS đã có `2/3` mảnh của 1 Bộ Siêu Combo, xác suất rơi mảnh thứ `3` hạ `< 2%` (ép vào Shop mua nốt!). Tăng tỷ lệ rơi **Phiếu giảm giá `40%–50%` hạn 48h** (nâng Linh Vệ Sĩ / mua VIP / mua Khiên).

---

## 3. CƠ CHẾ CÔNG – THỦ TINH GIẢN: "BƠM LỰC MUA XÁC SUẤT" & 14 BÙA NGŨ HÀNH

### A. 1 Bùa Tấn Công Duy Nhất (`🗡️ Bùa Kim - Rút Vàng` · `2.000V`) + 3 Tầng Bơm Xác Suất
Gộp `SP_KIM1` + `SP_BREAK` thành **1 lá bùa duy nhất**. Khi phóng vào mục tiêu:
* **Gặp `0` Giáp:** `100%` trúng → rút `6%` ví (`2.500–6.000V`), thuế `15%` vào Hũ → thực thu max `+5.100V` (**HS Thường lời `+3.100V`, VIP 3 lời `+3.800V`**).
* **Gặp mục tiêu CÓ KHIÊN** (`Bình An 1N = 70%` chặn · `3N = 75%` · `7N = 80%`): chọn 1 trong 3 tầng bơm tiền (áp dụng giảm VIP cho cả tiền bơm!):
  * **Tầng 1 (Phóng Thường · `+0V`):** Xuyên cơ bản (`20–30%`), bào `-1` Giáp, rút max `6.000V` (thu `+5.100V`).
  * **Tầng 2 (🔥 Bơm Phá Giáp · `+2.000V`):** **`+35%`** xuyên (`55–65%`), bào `-2` Giáp, rút max `8.000V` (thu **`+6.800V`**, VIP 3 EV **`+1.480V`**).
  * **Tầng 3 (💥 Kích Nổ Xuyên · `+4.000V`):** **`+65%`** xuyên (`85–95%`), bào `-3` Giáp, rút max `10.000V` (thu **`+8.500V`**, VIP 3 EV **`+3.750V`** — SIÊU LỜI nhưng hệ thống đốt `5.4k–7.5kV`!).
* **Bẫy Phản Đòn Bí Mật (nổ TRƯỚC Khiên, ẩn hoàn toàn khi chọn mục tiêu):** Nếu dẫm trúng `⚡ Bùa Kim - Phản Đòn`, hủy toàn bộ đòn (kể cả Tầng 3!), lật mặt ngay, phạt kẻ đánh `-4.000V` → bên Thủ nhận **`+3.400V`**, `600V` (`15%`) vào Hũ!
* **Chốt an toàn:** Khóa cặp `24h` tách riêng cho PvP và `1v1` (Song Tu/Quà/Hóa Hình không khóa cặp). Ví người đánh `>= 10.000V`. Khiên nhỏ không đè Khiên lớn (vá `+1` Giáp). Flash Sale max `-35%` không cộng dồn VIP. Tặng Quà `allowVip: false + 10%` gói (cấm tặng Chìa/Rương/Bùa công).
* **🏮 Mật Báo Giang Hồ (Khối 7–9):** Dòng tin hài hước chạy ngang chỉ đích danh Top 3 đại gia ví `>= 100.000V` đang `0` Giáp (*"🏮 MẬT BÁO: Phú Hào [Tên] (185kV) hôm nay ra phố quên mang Khiên..."*).

### B. Danh Mục Chuẩn Hóa (Cắt từ 48 xuống Đúng `14` Bùa Ngũ Hành + `6` Vật Phẩm)
* **🪙 KIM (3):** `🗡️ Bùa Kim - Rút Vàng` (`2k`, 3 tầng bơm) · `⚡ Bùa Kim - Phản Đòn` (1 lần Balo `2k`, max 2/N; Gói 7N 4 lần VIP 2+ `16k`) · `🏅 Bùa Kim - Nhân Điểm 10` (`2k`, `+15%` L1 `>=9đ`, trần `+2.8kV`).
* **🌿 MỘC (2):** `🌿 Bùa Mộc - Học Chung 48h` (`2k`, max 1/tuần, `>=8.5đ` nhận `+1` Rương) · `💚 Bùa Mộc - Cứu Bạn Sổ Đen` (`2.4k`, 0 giảm VIP, buff 0 mất máu + 3 soi chữ, cho ẩn danh).
* **💧 THỦY (3):** `🪞 Bùa Thủy - Soi Mặt` (`2k`, chỉ soi thù địch, hoàn `100%` nếu không ra) · `🕵️ Bùa Thủy - Mật Thám` (`1.6k`, check lộ mặt + nút `💨 Xóa Dấu 24h` `4k`) · `❄️ Bùa Thủy - Hoãn Thuế 72h` (`2k`, độc quyền hoãn Thuế Sổ Đen cho cả L6 & 7–9).
* **🔥 HỎA (3):** `⚔️ Bùa Hỏa - Thách Đấu 1v1` (`3k`/bên, 0 giảm VIP → thắng `+5.1k`, `900V` vào Hũ; L6 đổi tên `🎓 Giao Lưu Đấu Trí 1v1` cược `1k`) · `🔥 Bùa Hỏa - Giữ Chuỗi L1` (`2.4k`; mua nóng trong thi `4.8k`) · `📢 Bùa Hỏa - Loa Toàn Khối 48h` (`7k`).
* **🪨 THỔ (4):** `🛡️ Bùa Thổ - Bình An 1N / 3N / 7N` (`2.5k / 6k / 12k` — `2/3/5` Giáp chặn `70/75/80%`, chỉ thủ PvP, 7N cần VIP 1+) · `🪨 Bùa Thổ - Ẩn Thân 72h` (`9.6k`, max 1/tuần, tàng hình hoàn toàn, tự hủy nếu đi đánh) · `🎭 Bùa Thổ - Hóa Hình 24h` (`2.4k`, vui thuần túy: 0 mất Giáp, 0 Phản Đòn, 0 khóa cặp) · `⏳ Bùa Thổ - Thêm 45 Giây` (`2k`; mua nóng trong thi `4k`).
* **🎒 VẬT PHẨM (6):** `🔮 Gương Soi Đề` (`2.4k`) · `🍵 Linh Đan Tập Trung 25p` (`5k`) · `🔔 Chuông Đỡ Phạt` (`1.6k`) · `🔍 Kính Lúp Soi Chữ` (`1.2k`, dùng cả L1 & Sổ Đen) · `📜 Sắc Lệnh Đại Xá` (`24k`, VIP 1+) · `🗝️ Chìa Khóa Rương` (`2.4k`).
* **🔥 3 SIÊU GHÉP 3:** `👑 Ấn Thiên Đỉnh` (`ITM1+SP_KIM3+SP_HOA2`: `+25%` L1 trần `4.5kV` + cứu 2 câu + `>=9.5đ` tặng 1 Rương + 1 Chìa) · `⚖️ Pháp Đỉnh` (`ITM3+LOUPE+SP_THUY3`: đỡ 5 đòn + 5 soi + `+600V`/từ) · `⚔️ Thần Giáp 3N` (`PEACE_3D+SP_KIM2+SP_THUY3`: `4/5` Giáp `85%` + `2` Phản Đòn Chí Tôn `+3.74kV` & hồi `+1` Giáp + Miễn Thuế `72h`).
* **Bảng `[XEM]` bắt buộc cho 100% vật phẩm:** Ưu tiên lập **Bảng ROI 3 mốc `7 Ngày | 15 Ngày | 30 Ngày`** (Không mua mất bao nhiêu · Mua tốn bao nhiêu · Lãi ròng / Lãi VIP 3) + Rủi ro & lưu ý A–Z.

---

## 4. HƯỚNG VẼ BỘ ICON BÙA NGŨ HÀNH (PHONG CÁCH THỔ ĐỊA PHÙ / THẦN HÀNH PHÙ — VLTK)

* **Bố cục đồng nhất cho toàn bộ `14` lá Bùa:** Lá bùa giấy dọc cổ điển kiểu **Thổ Địa Phù / Thần Hành Phù trong Võ Lâm Truyền Kỳ (VLTK)** — hình chữ nhật đứng hơi uốn lượn nhẹ, viền hoa văn cổ trang phát sáng, triện đỏ nhỏ ở đỉnh trên cùng, nền trong suốt/vuông gọn nén WebP (`256×256`, `< 15KB`/ảnh).
* **Quy ước 5 màu hệ Ngũ Hành (cùng hành = cùng tông màu nền giấy, khác họa tiết trung tâm để nhận diện trong 0,5 giây):**
  * **🪙 Hành KIM (Vàng kim ánh bạch kim):** (1) Rút Vàng: *kiếm/kim châm rút đồng xu vàng*; (2) Phản Đòn: *khiên gương sấm sét phản tia*; (3) Nhân Điểm 10: *ấn triện số 10 & tia sáng trạng nguyên*.
  * **🌿 Hành MỘC (Xanh ngọc bích / lá cổ):** (4) Học Chung: *2 chiếc lá kết nối vòng tròn*; (5) Cứu Bạn: *cành liễu/lá xanh tỏa hào quang hồi sinh*.
  * **💧 Hành THỦY (Xanh băng / lam ngọc):** (6) Soi Mặt: *kính bát quái chiếu sáng mắt thần*; (7) Mật Thám: *nón lá/khăn che mặt & dấu chân tan biến*; (8) Hoãn Thuế: *bông tuyết đóng băng cuốn sổ*.
  * **🔥 Hành HỎA (Đỏ son / cam rực lửa):** (9) Thách Đấu 1v1: *song kiếm rực lửa giao nhau*; (10) Giữ Chuỗi: *lông chim phượng hoàng lửa*; (11) Loa Toàn Khối: *chiêng/trống lệnh phát sóng lửa*.
  * **🪨 Hành THỔ (Nâu hổ phách / vàng đất cổ):** (12) Bình An: *ấn khiên thạch bảo vệ tỏa sáng*; (13) Ẩn Thân: *làn khói mây che bóng người tàng hình*; (14) Hóa Hình: *mặt nạ hồ ly/hề tinh nghịch*; (15) Thêm 45 Giây: *đồng hồ cát cổ phát quang*.

---

## 5. TỤ BẢO BỒN LIVE TỨC THÌ + ĐỒNG BỘ 0,2S + GIAO DIỆN 4 Ô & CHẾ ĐỘ KHỐI 6

* **Tụ Bảo Bồn (Boss Thế Giới):** `20.000 HP`, chu kỳ **`14 ngày`**, **0 chặn lượt/ngày**, trần công lao cá nhân **`20% = 4.000 HP`/HS**, **`0%` trùng từ** (`_bossSeen`). Vé Thường `6.000V` (`3` từ → `1.400 HP`) · Vé Đại Gia `11.000V` (`5` từ → `2.800 HP`). Nổ trước hạn: chia **`75%` Hũ** theo `%` dame + `+2` Rương cho Top 1 MVP & Last-Hit, giữ `25%` mồi Boss sau (hết hạn 14N chưa chết: rơi `45%`, giữ `55%`). Hộp mua vé hiện **Bảng Phân Tích A–Z**. Không hiện HS không tham gia; **`0` dame hiển thị ẩn danh tuyệt đối**.
* **Vi Nhịp RAM `livePulse` (`120–250ms`, không `ScriptLock`, không mở Sheet):** Đọc thẳng `CacheService` (`S16_LIVE_<grade>`). Nhịp `2,5–3s` khi đang xem Tụ Bảo Bồn / Boss `< 25%` HP; `8–10s` ở Sảnh Chính; `60s`/tạm dừng trong Phòng Thi.
* **Đua Kill Cuối nguyên tử (Atomic Cycle Rollover):** Nếu Boss #1 vừa bị bạn B kết liễu trong lúc bạn A đang gõ bài, sát thương của A **tự động giáng mở màn lên Boss #2 kèm thưởng `+15%` Đòn Khai Màn** — `0%` báo lỗi ức chế, `0%` mất vé! Hiệu ứng WOW tụt HP + số dame bay + chớp sáng `📜 Sổ Log Tụ Bảo Bồn` cho mọi HS đang xem.
* **Giao diện tinh gọn & 2 Tầng Thông Báo:**
  * **Thanh TOP đúng `4` ô trên 1 hàng:** `[🛡️ Giáp]` · `[💥 Đòn / ✨ Kim Thân]` · `[⚡ 1 Buff nóng + ✨ +N ▼]` · `[⚖️ Sổ Đen]`.
  * **Tầng 1 — Thanh `⚡ CẦN PHẢN HỒI NGAY (MUST-INTERACT)`:** Chiến Thư 1v1 (`NHẬN ĐẤU` / `Từ chối`), Mưa Lì Xì (`NHẶT BAO`), Khảo Bài (`TRẢ BÀI`).
  * **Tầng 2 — `👤 NHẬT KÝ CÁ NHÂN (72H)`:** Đủ 2 chiều 30 dòng, tự xóa `Kẻ Giấu Mặt` cũ sau khi soi xong, kèm nút `⚔️ TRẢ ĐŨA`, giấu trạng thái lộ mặt của kẻ đánh (bảo vệ Mật Thám).
  * **Vá lỗi danh sách bạn:** Nạp `AppState.students` từ `pv.targets` ngay sau đăng nhập.
  * **Chế độ Khối 6 Hòa Bình (`PVP_ATTACK_ON = 0` trong `Config_LichHoc`):** Ẩn toàn bộ Bùa công/thủ PvP & Mật Báo, giữ 100% học tập, Boss chung, VIP, Linh Vệ Sĩ, Giao Lưu Đấu Trí 1v1.

---

## 6. CHIẾN DỊCH ÔN THI TUYỂN SINH 10 TP.HCM 2027 (KHỐI 9) & QUẢN LÝ KHO `RAW_OCR_TS10\`

* **9 Chuyên Đề JSON tĩnh CDN (`data/ts10/`):** `01_phonetics`, `02_stress`, `03_mcq_vocab_grammar`, `04_signs_notices`, `05_reading_tf_mcq`, `06_guided_cloze`, `07_word_formation`, `08_dictionary_entry`, `09_sentence_transform` + `matrix_hcm_2027.json`, chia **3 Level** (`Cơ bản / Khá / Vận dụng cao`).
* **Reading siêu trực quan:** 2 cột PC / lật nhanh Mobile, bấm câu hỏi **tự cuộn & tô sáng vàng đúng `evidence_quote` nguyên văn trong đoạn văn + Dịch + Bảng Paraphrase + Bẫy Sở + nút lưu vào Ký Ức**. Phát âm/Trọng âm bắt buộc đủ **IPA 4 đáp án + Công thức có điều kiện**.
* **Tự động hóa 100%:** Countdown ngày thi TS10 2027, 3 Nhiệm vụ thích ứng theo chuyên đề yếu nhất, Sổ Đen Chuyên Đề, thưởng `+80/+120/+180V` (cụm `>=60%`, trần `1.200V/N`) + `1` 🟡 Rương.
* **Quản lý kho OCR 3 ngăn + `SHA-256` (`1_CLICK_XU_LY_OCR_TS10.bat`):** `01_CHO_XU_LY\` → `02_DA_NHAP_APP\` / `03_LOI_CAN_XEM\` + `MANIFEST_TS10.json` (tự nhận file mới/đã sửa, lọc trùng `q_hash`, kiểm định Reading `evidence_quote` 100%) + **Admin `T11 → Tab 7: 🎯 KHO TS10`** (Ma trận màu 9×3, Sổ theo dõi file OCR, Trình soi/sửa câu hỏi, Ra-đa Lớp 9).

---

## 7. LỘ TRÌNH THỰC THI 4 PHA RẠCH RÒI (BẮT ĐẦU NGAY PHA 1 TRONG CHAT MỚI!)

* **PHA 1 (Code ngay đầu chat mới):** Backend V9.0 (`00C`, `02`, `03B`, `04B`, `04C`, `04D`, `04E`, `05`, `05B`, `07` — tất cả `<= 420L`): Kinh tế `10V=1đ`, 3 Tầng Bơm Xác Suất, Phí Bảo Hiểm Ngân Khố, Linh Vệ Sĩ 5 Bậc, Mở Kho Rương giảm dần, VIP 30N + Rương Đại Gia, Boss `20k HP` + `livePulse` `0,2s` + Atomic Rollover `+15%` Khai Màn + ẩn danh 0 dame, Khối 6 Hòa Bình, khóa 3 ngày mở L1, Upsale `2x`.
* **PHA 2:** Frontend V9.0 (`js_auth_dash`, `js_roi_and_hud`, `js_market_pvp`, `js_economy_ui`, `js_balo_vltk`, `js_ui_hk2`, `js_router_events`, `js_study_exam`, `css_v15_addons` — tất cả `<= 420L`): Thanh TOP 4 ô, Thanh `MUST-INTERACT`, Bảng `[XEM]` ROI 3 mốc `7N/15N/30N`, Mục **🛡️ Hiến Chương Nhân Văn**, Mật Báo Giang Hồ, Bảng Mua Vé Boss A–Z + WOW LIVE, VNĐ trên Admin Dashboard, Build & chạy 9 cổng QA + 29 ca R2.
* **PHA 3:** Vẽ trọn bộ `14` Bùa Ngũ Hành phong cách **Thổ Địa Phù / Thần Hành Phù VLTK** (`.webp`) + nâng cấp **Robot POV V9.0** kiểm định 7 màn 2 chiều mới.
* **PHA 4:** Module **Ôn Thi TS10 TP.HCM 2027 (Khối 9)** + Script **`1_CLICK_XU_LY_OCR_TS10.bat`** + Tab Admin **`🎯 KHO TS10`**.
