# KHO TINH HOA VĨNH VIỄN — XƯỞNG NẠP KHO ĐỀ & OCR TỰ ĐỘNG S16 (DISTILLERY VAULT)

> Lưu vĩnh viễn 100% kiến trúc, ngưỡng phân luồng và khuôn Meta-Prompt rút trích từ **ELT Studio V10.10.8** và **6 kho mã nguồn OCR** (OpenDataLoader-PDF 2.7.0, MinerU 4.4.6, OCRmyPDF 17.15.1, PaddleOCR 3.8.0, Ultralytics 8.4.245, Tesseract 5.5.5). Khi triển khai xưởng OCR về sau, AI đọc trực tiếp tệp này — không cần tải lại các gói ZIP/RAR gốc.

## 1. Tinh Hoa Thuật Toán 7 Nguồn
- **ELT Studio V10.10.8:** `analyzePdfPageTriageV3`, `preprocessBlobForVisionOcrV5` (biển báo `<=420px -> 480px`, trang chuẩn `1650px`), `isOcrPageSuspect` (`confidence<85` / `truncated` / `<15` ký tự), `auditOcrManifestOnDrive_`, xoay vòng 100% Key Model-First, `v91_meta_prompt_engine.js`.
- **OpenDataLoader-PDF 2.7.0:** `TriageProcessor` (`imageRatio>=0.40`, `nonWsChunks<=5`, ký tự vỡ font `U+FFFD`), `XYCutPlusPlusSorter` (`MULTI_COLUMN_X_SHIFT_RATIO=2.0`, `BASELINE_EPSILON=0.1`), `HeaderFooterProcessor`.
- **MinerU 4.4.6:** Chuẩn trung gian `MiddleJson` (`S16_MIDDLE_DOC.json`), đọc tăng tiến theo cửa sổ trang (`progressive-reading`), vá mã Unicode/IPA.
- **OCRmyPDF 17.15.1:** Soi lớp text từng trang, xoay đúng chiều, tăng tương phản mềm khử nền xám photocopy, giải phóng Canvas (`width=0`, `URL.revokeObjectURL`) ngay sau mỗi trang.
- **PaddleOCR 3.8.0:** Phân vùng bố cục `PP-Structure` (Passage / Questions / Dictionary Box / Sign Image).
- **Ultralytics 8.4.245:** `SAHI Tiled Inference` & cắt khung độ phân giải cao cho Biển báo (`04_signs_notices`) và Khung từ điển (`08_dictionary_entry`).
- **Tesseract 5.5.5:** `docqual` chấm điểm chất lượng cấp trang để chỉ Re-OCR đúng trang lỗi.

## 2. Luật Cứng Dây Chuyền 4 Trạm 1-Click (Khi Làm Sau)
1. **Phân mẻ cứng `<= 15 trang/mẻ`**, checkpoint phụ mỗi 5 trang lên Drive (`S16_INGEST_JOBS/<JobID>/MANIFEST.json`), hỗ trợ Resume 100% và có nút **`[Mở Drive]`** xem nguyên bản từng mẻ.
2. **Zero-DOM-Text:** Tuyệt đối không in text OCR/JSON ra màn hình trong lúc chạy; chỉ hiện Stepper 4 Trạm + Progress Bar 2 tầng (`% tổng`, `Phase`, `Step`, `Mẻ/Trang`, `ETA`).
3. **Giữ gạch chân Phát âm `<u>...</u>`:** `.docx` bắt trực tiếp `<w:u>` từ `word/document.xml`; `.pdf` có trang Phát âm tự chuyển Vision OCR.
4. **Nối câu vắt trang (15 dòng đuôi Mẻ k-1)** + mã chống trùng `q_hash` (SHA-256).
5. **Meta-Prompt 10 Khuôn Rời + Micro-batch 5–8 câu/request + 2 Đường Ray** (Tự động xoay Key & Xuất Prompt dán AI Web Pro) + **Kiểm toán 5 Cổng** (bắt buộc `evidence_quote` khớp nguyên văn `passage`, đủ 4 IPA Phát âm, vá phẫu thuật <= 2 lượt).
