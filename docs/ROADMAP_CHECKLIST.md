> **CẬP NHẬT CÓ HIỆU LỰC: AUDIT R1 — 26/12/2026. CHƯA PHÊ DUYỆT LIVE.**
> Phần lịch sử bên dưới được giữ để đối chiếu. Khi mâu thuẫn, ưu tiên hướng dẫn AUDIT R1 và báo cáo kiểm toán.

### Ưu tiên hiện tại
Chặn LIVE tới khi nghiệm thu cloud thật hoàn tất. Tiếp theo: tải/lock AI, quota và lưu trữ lịch sử; chuẩn hóa xác thực; hoàn thiện hàng đợi bản nháp; kiểm thử mọi tổ hợp kinh tế; quyền ảnh cũ; phục hồi Drive/Properties/trigger; kiểm thử Windows/Zalo/CDN thật.
Mỗi mục cần bằng chứng và người chịu trách nhiệm. Dùng NGHIEM_THU_LIVE.md, không tự tích ô theo kết quả mock.

---

# LỘ TRÌNH & BẢNG KIỂM ĐỊNH CỨNG 9 CỔNG — S16 V9.0
> Gộp `Roadmap.md` + `Checklist.md`: 1 lượt = 1 hạng mục sạch, CHỈ phát hành khi đạt **9/9 Cổng QA = 0 lỗi**.

## 1. Bảng Kiểm Định Cứng Trước Khi Xuất Bản (`python3 scripts/qa_auditor_s16.py`)
- [ ] **Gate 1 (Line Budget):** Mọi tệp `.gs`, `.js`, `.css` `<= 420 dòng`, `GEMINI.md <= 40 dòng`.
- [ ] **Gate 2 (No Dup Func):** 0 hàm global trùng tên ở Backend và Frontend.
- [ ] **Gate 3 (Bindings & COL_MAP):** 100% `data-act`, `data-in`, `data-chg` có handler; 100% `COL_MAP.*` hợp lệ; 0 trùng DOM ID tĩnh.
- [ ] **Gate 4 (Security):** 0 lộ `AIza`, `AQ.`, `ghp_`, `sk-`; 0 `onclick=/oninput=/onchange=` XSS.
- [ ] **Gate 5 (Mobile & Copy Rules):** 0 `alert/confirm/prompt`, 0 `backdrop-filter`, 0 `confetti`, 0 `window.blur`, 0 dùng chữ `"bé"` gọi học sinh.
- [ ] **Gate 6 & 6B (Syntax):** 0 lỗi ngoặc/chuỗi/regex; 0 `await` nằm ngoài `async function`.
- [ ] **Gate 7 (Contract & Integrity):** `S16_META.clientVersion === S16_CONFIG.CLIENT_VERSION`, `buildId` khớp 100%, 0 ghi trực tiếp `STUDENTS.GOLD` ngoài `01_Schema_And_Ledger.gs`, `promoteLive` chuyển sạch `ENV_MODE: 'SANDBOX'` → `'LIVE'`, Cron 2h sáng bảo vệ `PENALTY_SUBMIT` 45 ngày.
- [ ] **Gate 8 (Living Docs & ENV):** Đủ 9 Tệp Sống và 100% khóa `S16_*` ScriptProperties được tài liệu hóa trong `docs/ENV_AND_DEPS.md`.
- [ ] **Gate 9 (Regression & Neo-Brutalism Lock):** `scripts/test_s16_regression.py` PASS 100%, mã băm SHA-256 của `css_theme.css` giữ nguyên 0 byte thay đổi.

## 2. Lộ Trình HK2 & Scale-Up Kế Tiếp
1. **[DONE — V9.0]** Chuẩn hóa trọn bộ 9 Tệp Sống + QA 9 Cổng + Regression Suite + Vá 4 lỗi ngầm trước khi lên Live + Soi Bộ Nhớ GAS Properties.
2. **[NEXT — Lên Live HK2]** Chạy Lab 6 Sĩ Tử (28/28 ĐẠT) trên `sandbox.html` → Hút `VocabBank` & Báo Bài HK2 cho 4 Khối 6–9 → Bấm Pre-Flight Gate → **1-Click Lên Live** (đã vá triệt để lỗi `ENV_MODE`).
3. **[BACKLOG HK2 — Khi cần]** Tách `07_Admin_Deploy_HK2.gs` (`418L`) thành `07_Admin_Cockpit.gs` + `07B_Deploy_And_Cron.gs` trước khi thêm tính năng Admin mới (VD: Thưởng Vàng tự động khi AI chấm viết phạt đạt 100%, Form nhập lô HS đầu năm).

## Hạng Mục Đã Khóa Cứng Ở Bản Master Full Final (29/12/2026)
<!-- FINAL-V3-CHECKLIST -->
- [x] Hợp nhất 100% 35 `.gs` + 37 Frontend + 149 WebP + 11 data TS10, lọc sạch 913 mục rác Chrome/pycache/bản sao trùng.
- [x] Vá trọn 8 lỗi ẩn ứng dụng + 7 lỗi 1-Click Auto-Deployer + nâng cấp QA 9 Cổng (`T55`).
- [ ] Nghiệm thu cloud thực tế trên nhánh `[staging]` + GAS Staging trước khi cấu hình `S16_ALLOW_PRODUCTION` mở khóa LIVE.
