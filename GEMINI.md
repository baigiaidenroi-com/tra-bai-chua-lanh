> **CẬP NHẬT CÓ HIỆU LỰC: AUDIT R1 — 26/12/2026. CHƯA PHÊ DUYỆT LIVE.**
> Phần lịch sử bên dưới được giữ để đối chiếu. Khi mâu thuẫn, ưu tiên hướng dẫn AUDIT R1 và báo cáo kiểm toán.

### Quy tắc hiện hành bổ sung
Giữ khóa CSS, assets, schema, giới hạn 420 dòng và tiếng Việt có dấu. R1 dùng ScriptLock chung thật, không còn hứa per-grade độc lập. Mọi entrypoint HTTP đi qua S16Gateway; API riêng POST, auditProtocol 2, phiên theo vai trò. Học sinh có mã riêng, PIN phụ huynh riêng; không PIN mặc định. Đề thi được cấp/chấm trên máy chủ. Chạy `python scripts/check_all.py` + `2_CAP_NHAT_1_CLICK.bat` (QA 9 Cổng + Rebuild Manifest + Khóa 2 tệp CSS + Tách Deployer `<=420L`) trước bàn giao. PASS cục bộ không duyệt LIVE. Không dùng các hướng dẫn promote/rollback/xóa lịch sử cũ.

---

# HIẾN PHÁP & RÀO CHẮN KỸ THUẬT — TRẢ BÀI CHỮA LÀNH S16 (V9.0)
> Tệp chuẩn đọc đầu tiên cho mọi phiên AI (gộp `Agents.md` + `Constraints.md`). Mọi quy tắc dưới đây được khóa tự động bởi **9-Gate QA Auditor**.

## 1. Kiến Trúc & Nguyên Tắc Sắt
1. **Hạ tầng:** 1 Não Bộ Trung Tâm (`Master Brain` — 4 Tab) điều phối 5 Kho Dữ Liệu độc lập (`SANDBOX, 6, 7, 8, 9` — mỗi kho 6 Tab), Frontend HTML tĩnh trên Vercel/GitHub Pages (`sandbox.html` & `index.html`, 0 iframe `/exec`).
2. **Ngân sách dòng (Gate 1):** Mọi tệp `.gs` và `.js/.css` bắt buộc `<= 420 dòng` (tuyệt đối `<= 450`). Không cắt tắt mã.
3. **Khóa cứng Schema (Gate 3 & 7):** Truy cập cột qua `COL_MAP` và tên tab chuẩn `CoreHub.SHEET_NAMES`. Chỉ thêm cột mới ở cuối bảng. Chuỗi `> 45.000` ký tự đẩy sang Drive JSON Vault (`04_DRIVE_JSON_VAULT`).
4. **Sổ Cái Độc Quyền (Gate 7):** Trình duyệt KHÔNG tự cộng/trừ Vàng. Mọi biến động Vàng bắt buộc đi qua `Ledger.commit` trong `CoreHub.withGradeLock` (CẤM ghi trực tiếp cột `COL_MAP.STUDENTS.GOLD` ngoài `01_Schema_And_Ledger.gs`).
5. **Chống trùng & Chống phạt oan:** Điểm danh/Thuế/Phục thù khóa theo ngày máy chủ (`Asia/Ho_Chi_Minh`) + `txId`. Thuế Hình Bộ có Phanh Sàn `0V`. Cron 2h sáng bảo vệ `PENALTY_SUBMIT` tối thiểu 45 ngày và `UNREAD_ADMIN`.
6. **Bảo mật 0 lộ khóa (Gate 4):** CẤM hardcode `AIza...`, `AQ....`, `ghp_...`, `sk-...`. PIN Phụ Huynh & Admin SHA-256 xác thực trên máy chủ. Kẻ ném bùa ẩn danh che thành `"Kẻ Giấu Mặt"` ngay từ máy chủ.
7. **Chuẩn Mobile yếu (RAM 2 GB) & Zalo WebView (Gate 5 & 6B):** 0 `alert/confirm/prompt`, 0 `onclick=`, 0 `backdrop-filter`, 0 `window.blur`, 0 `await` ngoài `async function`. Gói đăng nhập `< 30 KB`, 1 Heartbeat 60s duy nhất.

## 2. Vùng Cấm Sửa (No-Go Zones)
- **KHÔNG** thay đổi bất kỳ byte nào của `frontend/css_theme.css` (giữ 100% Neo-Brutalism gốc — kiểm chứng bằng SHA-256 ở Gate 9) trừ khi người dùng yêu cầu trực tiếp.
- **KHÔNG** dùng chữ `"bé"` để gọi học sinh — dùng `"thầy"` và `"bạn"` (hoặc `"con"` trong lời nhắn gửi phụ huynh).
- **KHÔNG** sửa `promoteSandboxToLive_` mà quên chuyển `ENV_MODE: 'SANDBOX'` → `'LIVE'`.
- **KHÔNG** để lệch `S16_META.clientVersion` và `S16_CONFIG.CLIENT_VERSION`.

## 3. Quy Chuẩn Xuất Bản & Bàn Giao
- Luôn chạy `python3 scripts/build_s16_html.py` → `python3 scripts/qa_auditor_s16.py` (9 Cổng + Regression Suite = `0` lỗi) trước khi xuất `.zip`.
- Khi có sửa tệp `.gs` backend: xuất đầy đủ gói `.zip` KÈM từng tệp `.gs.txt` đã sửa đặt rời ngay bên ngoài để mở copy thẳng trên Mobile.
- Đọc đủ bộ 9 Tệp Sống trong `/docs/`: `ARCHITECTURE.md`, `FLOWS.md`, `ENV_AND_DEPS.md`, `DESIGN_SYSTEM.md`, `DECISIONS_AND_BUGS.md`, `ROADMAP_CHECKLIST.md`, `CHANGELOG_ROLLBACK.md`, `HANDOVER.md`.

## Quy Ước Đánh Số Phiên Bản (`version.json`, `00_Core_Hub.gs`, `js_core.js`)
- Bắt đầu chuẩn hóa từ **`v1.00`**.
- Cập nhật nhỏ / sửa lỗi / tinh chỉnh giao diện: tăng số lẻ 2 chữ số (`v1.01`, `v1.02`, ..., `v1.99`).
- Chỉ nhảy số lớn (`v2.00`, `v3.00`...) khi có **Big Update** tính năng lớn.

## 4. Chống Quên Luật & Kho Tinh Hoa Vĩnh Viễn (Gate 10 Auto-Lock)
- Mọi quy tắc/tinh hoa chốt trong chat BẮT BUỘC ghi vào `docs/LOCKED_RULES_LEDGER.json` (tự kiểm định qua `scripts/rule_lock_guard.py`).
- Kho tinh hoa OCR & Ingest lưu vĩnh viễn tại `docs/S16_OCR_INGEST_DISTILLERY.md`; đọc trực tiếp, không nạp lại ZIP gốc.
