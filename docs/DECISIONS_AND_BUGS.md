> **CẬP NHẬT CÓ HIỆU LỰC: AUDIT R1 — 26/12/2026. CHƯA PHÊ DUYỆT LIVE.**
> Phần lịch sử bên dưới được giữ để đối chiếu. Khi mâu thuẫn, ưu tiên hướng dẫn AUDIT R1 và báo cáo kiểm toán.

### Danh mục đang có hiệu lực
Xem BAO_CAO_AUDIT.md và audit/PHAT_HIEN_VA_XU_LY.json: 36 hạng mục xử lý và 16 nhóm rủi ro còn lại.
Các quyết định: fail-closed; không PIN123; chấm máy chủ; giữ lịch sử; khóa thật; tạm dừng khi giao dịch không rõ; AI chỉ tư vấn; ảnh mới không chủ động công khai; nhánh review trước Production.
Không dùng lời kết luận “hết lỗi” của lịch sử bên dưới như kết quả của R1.

---

# SỔ CÁI QUYẾT ĐỊNH KIẾN TRÚC (ADR) & LỖI XƯƠNG MÁU — S16 V9.0
> Gộp `Decisions.md` + `Bugs.md`. Tổng hợp toàn bộ bài học từ V1 → V9.0 để AI không bao giờ lặp lại lỗi cũ.

## Phần A — Quyết Định Kiến Trúc Cốt Lõi (WHY)
1. **ADR-01 — 1 Master Brain + 5 Kho Dữ Liệu Độc Lập + Per-Grade Mutex Lock:** Khối 6 thi đông không bao giờ làm nghẽn Khối 9; mỗi khối giữ file Sheet riêng sạch nhẹ cho 300+ HS.
2. **ADR-02 — Sổ Cái Độc Quyền (`Ledger.commit`):** Mọi giao dịch Vàng đều ghi đồng bộ `Ledger` và `Students.GOLD` trong 1 transaction, đảm bảo kiểm toán 100% lệch `0` Vàng.
3. **ADR-03 — Tách Lab 6 Sĩ Tử thành 10 chặng ngắn (`runSimChunk`):** Chặn triệt để lỗi timeout 30–60s của Google Apps Script khi chạy 28 kịch bản E2E.
4. **ADR-04 — Chấm ảnh viết phạt bằng Smart Rubric 3 tầng + Hỗ trợ cả `AQ.` và `AIza`:** Vừa chống viết nhăng cuội (`legibilityScore`), vừa công bằng với nét chữ viết tay học sinh Việt Nam, tránh phạt oan.
5. **ADR-05 — Đặt nút nộp ảnh viết phạt theo từng Unit ngay trong Cổng Phụ Huynh (V8.3):** Giữ Sảnh Chính học sinh gọn đẹp nguyên bản, đồng thời tự hiện cả Unit HK1/Test có lỗi L1.

## Phần B — Sổ Cái Lỗi Đã Khắc Phục (KHÔNG ĐƯỢC TÁI PHẠM)
| Phiên bản | Triệu chứng lỗi | Nguyên nhân gốc | Cách vá & Cổng khóa vĩnh viễn |
| :--- | :--- | :--- | :--- |
| `V2–V4` | Chạy 28 kịch bản Lab 6 Sĩ Tử bị im bặt/timeout; bấm Hóa thân văng ra Login | Ghi Ledger gọi nhiều lệnh lẻ chậm + chạy 1 lượt quá 60s | Tăng tốc Ledger 4x + chia 10 chặng (`runSimChunk`) + tắt Heartbeat khi Hóa thân |
| `V7.1` | Mở `sandbox.html` bị màn hình trắng (chỉ thấy nền kem chấm bi) | Hàm `addPenaltyImages_` trong `js_admin_penalty.js` thiếu `async` trước `await` | Thêm `async` + **Gate 6B** kiểm tra mọi `await` bắt buộc nằm trong `async function` |
| `V8–V8.1` | Dán khóa Gemini `AQ....` (Vertex Express) báo lỗi không chấm được ảnh | Chỉ gọi cổng `generativelanguage` AI Studio, không thử `aiplatform` Vertex | Tự dò tuyến `VERTEX_V1`/`VERTEX_V1B1`/`AI_STUDIO` + nút Test & Copy lỗi chi tiết |
| `V8.2` | Chấm ảnh viết tay học sinh hay bắt oan chữ nối nét hoặc không rõ số lần | Prompt 1 tầng quá cứng & hiển thị `10 / 5` gây hiểu nhầm | Smart Rubric 3 tầng + `legibilityScore` 1–10 + hiển thị `15 lần (YC >= 5)` |
| `V9.0` | **Bấm `1-Click Lên Live` đẩy nhầm chế độ `SANDBOX` ra `index.html`** | `sandbox.html` trên GitHub đã thay `__ENV_MODE__` thành `'SANDBOX'` từ lúc build | `promoteSandboxToLive_` thay cả `ENV_MODE: 'SANDBOX'` → `'LIVE'` + **Gate 7 & Gate 9** |
| `V9.0` | **Cron 2h sáng xóa mất bài nộp ảnh viết phạt (`PENALTY_SUBMIT`) sau 7 ngày** | `cronNightlyHousekeeping2am` chỉ giữ 30 ngày cho `MAIL_INBOX`, còn lại xóa sau 7 ngày | Giữ `PENALTY_SUBMIT` đủ **45 ngày** và không bao giờ xóa `UNREAD_ADMIN` + **Gate 7 & Gate 9** |
| `V9.0` | **Thanh báo bản mới (`s16UpdateBar`) không bao giờ hiện** | `clientVersion` bị ghim chết ở `'V16.0.1'` suốt từ V1 đến V8.3 | Đồng bộ `V16.9.0` cả BE/FE + **Gate 7** khóa khớp 100% |
| `V9.0` | **Hút `VocabBank` HK1 cũ chưa khóa khối (`withGradeLock`)** | Ghi thẳng vào `VocabBank` không bọc Mutex Lock | Bọc `CoreHub.withGradeLock(g, ..., 15000)` + **Gate 9** |


## Cập nhật V16.15.10-AUDIT-R2 (BLD-20261226-S16-AUDIT-R2)
- Chốt `T11`/`T1`/`T2` không mật khẩu qua `S16Security.adminStamp()` & `TEST_BYPASS_*`; giữ xác thực chặt cho HS thật.
- Khóa `revealSecret` vĩnh viễn trên Két Sắt `07D_Secret_Vault.gs`, bảo vệ ghi/xóa bằng `verifyVaultPassword`.
- Xóa bỏ hàm mồ côi `flushPendingPvpAlerts`, `renderHomeSosBannerHtml`, `openTreasuryLedgerModal`.
- Xem chi tiết 11 nhóm lỗi `R2-01..R2-11` trong `BUG_LEDGER.md` và `ACCEPTANCE_REPORT.md`.

## Cập Nhật ADR & Vá Lỗi Ẩn Final V3 (29/12/2026)
<!-- FINAL-V3-ADR -->
- **ADR-FINAL-01:** Toàn bộ 35 Backend `.gs`, 37 Frontend và 15 Scripts `.py` đạt chuẩn `<= 420` dòng; giữ nguyên 3 tệp Robot Playwright cục bộ (`pov_scenarios_full.cjs`, `robot_pov_s16.cjs`, `pov_director_ui.cjs`) để bảo toàn ngữ cảnh `addInitScript`.
- **ADR-FINAL-02:** Đã vá dứt điểm và khóa hồi quy `T55` toàn bộ 8 lỗi ẩn ứng dụng + 7 lỗi 1-Click Deployer.
