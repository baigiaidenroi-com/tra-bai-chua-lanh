> **CẬP NHẬT CÓ HIỆU LỰC: AUDIT R1 — 26/12/2026. CHƯA PHÊ DUYỆT LIVE.**
> Phần lịch sử bên dưới được giữ để đối chiếu. Khi mâu thuẫn, ưu tiên hướng dẫn AUDIT R1 và báo cáo kiểm toán.

### Giao diện R1
frontend/css_theme.css giữ nguyên byte và SHA-256. 149 ảnh giữ nguyên. Chỉ bổ sung vào css_v15_addons.css để ẩn keyboard/toast đóng và căn nút đăng nhập.
Thêm ô mã học sinh vì yêu cầu xác thực, không thay chủ đề gốc. Chỉ có bằng chứng DOM giả lập desktop/mobile/storage-blocked, không khẳng định đã thử mọi WebView/thiết bị hay CDN Charts thật.

---

# CHUẨN THIẾT KẾ NEO-BRUTALISM HOÀNG GIA — S16 V10.0-P1 (KHÓA CỨNG)
> QUY TẮC TỐI THƯỢNG: Giữ nguyên **100% bản sắc Neo-Brutalism gốc** của `frontend/css_theme.css` (SHA-256 khóa tại Gate 9: `bad2427776f46ed1dc6efd38509abdc46e7c7101e2ed96ca4cff5fcb55b67fbe`).

## 1. Hệ Màu & Khung Neo-Brutalism Bắt Buộc
- **Nền chấm bi:** `#FFF8E6` (`radial-gradient(#cbd5e1 1.2px, transparent 1.2px) / 20px 20px`) · Dark mode `#0f172a`.
- **Viền & Bóng cứng:** `border: 3px–4px solid #111111`, `box-shadow: 4px 4px 0 #111111` (khung Hoàng Gia `8px 8px 0 #111111`).
- **Thanh tiêu đề Hoàng Gia:** `#facc15` chữ `#111`, nhãn `TRẢ BÀI CHỮA LÀNH — Dò từ không quạu, Gia đạo bình an`, biển `BaiGiaiDenRoi.com`.
- **Màu nút ngữ nghĩa:** Đỏ `#ef4444` · Xanh dương `#2563eb` · Xanh lá `#16a34a` · Vàng `#facc15` · Tím `#7c3aed` · Cam `#ea580c`.

## 2. Bố Cục Responsive & Chuẩn Mobile RAM 2 GB / Zalo WebView
- **Login:** `max-width: 600px` · **Học sinh:** `max-width: 980px` · **Admin PC:** `body.admin-wide` mở Full-Width `100%`.
- **Mobile `< 768px`:** 0 bảng tràn ngang, 0 `backdrop-filter`, 0 pháo hoa Canvas, xóa sạch DOM modal & hủy instance `Chart.js` khi đóng.
- **Bàn phím ảo S16:** Bắt buộc giữ nguyên cơ chế không dùng bàn phím gợi ý từ của điện thoại khi thi từ vựng.

## 3. Quy Ước Ngôn Ngữ & Xưng Hô (Bắt Buộc)
- Trong giao diện và thông báo cho học sinh: xưng **"thầy"** và gọi **"bạn"** (hoặc **"con"** khi nhắn phụ huynh) — **TUYỆT ĐỐI KHÔNG dùng chữ `"bé"`** (đã khóa kiểm tra tự động ở Gate 5).
- Khi xuất đề ôn / báo cáo dán MS Word (`06_Reports_Zalo_Word.gs`): 100% Plain Text sạch không markdown (`**`, `*`, `#`), chỉ dùng mũi tên `=>`.

- **Ngôn từ học đường chuẩn mực (Gate 5):** Cấm tuyệt đối các từ bài bạc (`Nổ Hũ`, `Vé số`, `Độc đắc`, `Cược`) — thay bằng `Khai Mở Kim Khố`, `Phiếu Thiên Cơ`, `Trạng Nguyên Thiên Cơ`, `Lập Cam Kết`.

## Khóa Bảo Toàn Giao Diện V3.0 (29/12/2026)
<!-- FINAL-V3-DESIGN -->
- Khóa cứng SHA-256 0 byte thay đổi ở Gate 9 (`T55`) cho CẢ HAI tệp CSS: `frontend/css_theme.css` và `frontend/css_v15_addons.css` cùng 149/149 ảnh `assets/*.webp`.
- `s16ArtImg` (`frontend/js_pc_wings.js`) gỡ bỏ hoàn toàn inline `onerror=`, chuyển sang `data-s16-fb` + bắt lỗi ảnh pha capture an toàn CSP.
