> **CẬP NHẬT CÓ HIỆU LỰC: AUDIT R1 — 26/12/2026. CHƯA PHÊ DUYỆT LIVE.**
> Phần lịch sử bên dưới được giữ để đối chiếu. Khi mâu thuẫn, ưu tiên hướng dẫn AUDIT R1 và báo cáo kiểm toán.

### Luồng R1 ưu tiên
Đăng nhập: ID + mã riêng → phiên; tài khoản thử cần Admin. PIN riêng → xác nhận phụ huynh ngắn hạn trước L1.
Bài học: beginAssessment → đề cố định → ghi câu trả lời → máy chủ chấm → nhật ký giao dịch → kết quả máy chủ.
Giao dịch: requestId ổn định → hash payload → STARTED → nghiệp vụ → DONE; lỗi ghi không rõ → IN_DOUBT, đối soát.
Khôi phục: MAINTENANCE → kiểm tra checkpoint V2 → backup trước ghi → đổi epoch → ghi/đối chiếu → tiếp tục giữ bảo trì.
Phát hành: cấu hình sandbox cách ly → check_all → nhánh review → Preview → phiếu nghiệm thu → mới xét Production.

---

# 6 DÒNG CHẢY DỮ LIỆU SỐNG CÒN — TRẢ BÀI CHỮA LÀNH S16 (V9.0)

## Flow 1: Đăng Nhập, Chống Cache HK1 & Heartbeat 60s
1. Học sinh chọn Khối (`SANDBOX/6/7/8/9`) → `init` tải danh sách rút gọn + `seasonId` + `vocabVersion`.
2. `SeasonGuard` kiểm tra `seasonId` trong IndexedDB: nếu sang học kỳ mới (HK2) tự xóa sạch cache HK1 cũ.
3. Nhập Mã HS → `loginSync` trả gói `< 30 KB` (30 bài gần nhất, **KHÔNG trả PIN**), máy chủ tự chạy Điểm danh & Thuế Hình Bộ (có Phanh sàn `0V` & chống lặp ngày).
4. `HeartbeatMgr` chạy 1 nhịp duy nhất mỗi 60 giây: đối chiếu `clientVersion` với `S16_META.clientVersion` — nếu khác tự bật thanh xanh `s16UpdateBar` báo cập nhật 2s.

## Flow 2: Trả Bài, Phục Thù & Sổ Cái Vàng Độc Quyền
1. HS làm Flashcard / Thi L1 / Farm / Phục thù → gửi `studyAction` lên `03_Study_And_Revenge.gs`.
2. Máy chủ khóa khối bằng `CoreHub.withGradeLock(grade)`, chấm điểm, ghi `Logs` và gọi duy nhất `Ledger.commit()` để cập nhật đồng thời `Ledger` và cột `Students.GOLD`.
3. Phục thù xử lý nguyên tử 1 lần, chỉ khóa cột `LAST_REVENGE` sau khi lưu thành công; sai L1 được đẩy vào Sổ Đen `BB_JSON` & `Logs.ERRORS` để Cổng Phụ Huynh và Sổ Phạt đọc trực tiếp.

## Flow 3: 15 Bùa Ngũ Hành, Lôi Đài 1v1 & Mưa Lì Xì
1. Mọi thao tác PvP đi qua `pvpAction` (`04B_PvP_Engine.gs`) và `communityAction` (`05_Community_Recovery.gs`).
2. Kẻ ném bùa ẩn danh được che ngay trên máy chủ thành `"Kẻ Giấu Mặt"` trong payload gửi nạn nhân (chống soi F12); chỉ lộ tên thật khi nạn nhân dùng Thủy Kính (`SP_THUY1`).

## Flow 4: HS Tự Nộp Ảnh Viết Phạt Trong Cổng Phụ Huynh → AI Vision 3 Tầng
1. Trong **Cổng Phụ Huynh → Sổ Tay Viết Phạt**, hệ thống hiện tự động mọi Unit có lỗi L1 (kể cả Unit 1 test khi HK2 đặt từ Unit 7).
2. HS bấm **`NỘP BÀI VIẾT PHẠT UNIT X`** → chọn 1–6 ảnh vở viết tay (tự nén nhẹ) → `studentPenaltyAction: submitImages` (`09B_Student_Penalty_Submit.gs`).
3. Máy chủ kiểm tra hạn mức lượt/ngày, kiểm tra mã băm ảnh SHA-256 (chặn 2 HS nộp chung 1 ảnh), lưu ảnh gốc vào Drive `05_ANH_VIET_PHAT/Khoi_X/U_Y`, gọi `PenaltyAiS16.callGeminiVision` (tự dò cổng `VERTEX_V1`/`VERTEX_V1B1`/`AI_STUDIO` theo khóa `AQ.`/`AIza`), chấm bằng bộ Rubric 3 tầng (`PASS`, `PASS_WITH_NOTE`, `PENDING_TEACHER`, `FAIL_SCRIBBLE`, `FAIL_CONTENT`).
4. Đạt 100% → tự Tick `U{X}` trên `Students.PENALTY_CHK`, gửi thư chúc mừng vào `MAIL_INBOX` của HS và đẩy sự kiện `PENALTY_SUBMIT` (`UNREAD_ADMIN`, bảo vệ 45 ngày bởi Cron 2h sáng) về Hộp Hậu Kiểm Tab 2 Admin.

## Flow 5: Nghiệm Thu Lab 6 Sĩ Tử Mẫu (28 Kịch Bản / 10 Chặng)
1. Admin vào `sandbox.html` → Tab 4 → chạy `runSimChunk` qua 10 chặng ngắn (~5–8s/chặng, 0 timeout) tạo 6 sĩ tử `SIM_01..SIM_06`, kiểm toán 6/6 Sổ Cái lệch `0` Vàng.
2. Admin bấm Hóa thân xem trực tiếp góc nhìn từng sĩ tử, test mua đồ/ném bùa thật trên Sandbox, rồi bấm dọn sạch 6 sĩ tử mẫu.

## Flow 6: Pre-Flight Gate → 1-Click Lên Live & Rollback 10 Giây
1. Admin mở Tab 5 → bấm **Kiểm Định Pre-Flight** (`preflightGate`: Phase 1 + Phase 2 Smoke Test + EV an toàn).
2. Bấm **1-Click Lên Live** (`promoteLive`): đọc `sandbox.html` trên GitHub, quét chống lộ khóa, tự sao lưu `index.html` cũ thành `backup_index_YYYYMMDD_HHmm.html`, chuyển sạch `ENV_MODE: 'SANDBOX'` → `'LIVE'` và ghi đè `index.html` + ghi `Release_Log`.
3. Nếu cần lùi bản: bấm **Quay Lùi Bản Cũ (10s)** (`rollbackLive`) khôi phục tức thì từ `S16_LAST_BACKUP_HTML`.

## Luồng 1-Click Auto-Update V3.0 (29/12/2026)
<!-- FINAL-V3-FLOWS -->
`DROP_ZIP_HERE/*.zip` => `2_CAP_NHAT_1_CLICK.bat` => Backup vào `BACKUPS/` => Giải nén có lá chắn bảo vệ tệp cấu hình máy => Đồng bộ 35 tệp `GS_CAN_EDIT/` => Bắt buộc chạy `build_s16_html.py` tính lại `BUILD_MANIFEST.json` => Bắt buộc chạy QA 9 Cổng (lỗi => tự quay lui backup) => Đẩy nhánh `[staging]` GitHub/Vercel + Đẩy GAS (`clasp push --force` & `clasp deploy -i <id>`) => Kiểm tra HTTP 200 => Chuyển ZIP vào `ARCHIVE_ZIPS/`.
