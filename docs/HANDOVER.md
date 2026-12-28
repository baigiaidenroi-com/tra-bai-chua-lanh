> **CẬP NHẬT CÓ HIỆU LỰC: AUDIT R1 — 26/12/2026. CHƯA PHÊ DUYỆT LIVE.**
> Phần lịch sử bên dưới được giữ để đối chiếu. Khi mâu thuẫn, ưu tiên hướng dẫn AUDIT R1 và báo cáo kiểm toán.

### Bàn giao R1
Bản ứng viên SANDBOX, chưa phê duyệt LIVE. ZIP ở lần bàn giao này mới là tệp đầu ra được xác minh; những liên kết hỏng trước đây không phải bằng chứng hoàn thành.
Nguồn đầy đủ backend/*.gs; GS_CAN_EDIT là bản sao tiện cập nhật, không import hai bộ.
Mở BAT_DAU_TAI_DAY.md, HUONG_DAN_A_Z.md, BAO_CAO_AUDIT.md, NGHIEM_THU_LIVE.md và QUAY_LUI.md.
Repo/project giữ nguyên, nhưng uploader tạo nhánh review; không có push/deploy thật nào được thực hiện bởi lượt audit.

---

# HỒ SƠ BÀN GIAO SỐNG — TRẢ BÀI CHỮA LÀNH S16 (LIVING HANDOVER)
> Gộp `Handover.md` + `Models.md`. Khối **Chỉ Số Sống** bên dưới được `scripts/build_s16_html.py` tự động cập nhật ở MỌI lần build!

<!-- S16_LIVE_TELEMETRY_START -->
## Chỉ Số Sống (Tự Động Cập Nhật Bởi `scripts/build_s16_html.py`)
- **Phiên bản hiện hành:** `V16.15.10-AUDIT-R2` (`BLD-20261226-S16-AUDIT-R2`)
- **Quy mô mã nguồn:** `32` tệp Backend `.gs` (`<= 420L`) · `34` tệp Frontend (`<= 420L`)
- **Dung lượng HTML biên dịch:** `sandbox.html` (`829.4 KB`) · `index.html` (`829.4 KB`)
- **Cổng kiểm định:** 9-Gate QA Auditor + Neo-Brutalism CSS SHA-256 Lock + Static regression checks + GAS mock runtime tests (not cloud acceptance)
<!-- S16_LIVE_TELEMETRY_END -->

## 1. Trạng Thái Vận Hành & Phân Vai AI (`Models.md`)
- **Trạng thái hiện tại:** Đang nghiệm thu trên **SANDBOX** (`https://tra-bai-chua-lanh.vercel.app/sandbox.html`), sẵn sàng đẩy 1-Click lên Live HK2 (`index.html`) sau khi vá 4 lỗi ngầm ở `V9.0`.
- **Kho GitHub / Vercel:** `baigiaidenroi-com/tra-bai-chua-lanh`.
- **Phân vai Model AI trong App (`09_Penalty_And_VisionAI.gs`):**
  - Chấm ảnh viết phạt (Admin & HS tự nộp): ưu tiên model Flash-Lite 500 RPD (`gemini-2.5-flash-lite` / `gemini-2.5-flash` / `gemini-3.5-flash-lite`), tự dò tuyến `VERTEX_V1` / `VERTEX_V1B1` / `AI_STUDIO` hỗ trợ cả khóa `AQ....` và `AIza...`.
  - Soạn từ vựng IELTS (`08B_AI_Vocab_Tools.gs`): sinh prompt copy thủ công dán AI ngoài rồi nạp lại vào `VocabBank`.

## 2. Cách Chuyển Chat Mới / AI Khác Không Mất Ngữ Cảnh
1. Đính kèm duy nhất tệp `FINAL_S16_V9_0_STANDARDIZED_MASTER.zip`.
2. Yêu cầu AI đọc `GEMINI.md` → `docs/HANDOVER.md` → `docs/ARCHITECTURE.md` → `docs/DECISIONS_AND_BUGS.md` trước khi viết bất kỳ dòng code nào.
