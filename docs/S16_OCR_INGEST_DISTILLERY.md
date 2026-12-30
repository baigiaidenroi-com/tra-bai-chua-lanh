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

## 3. Thực Thi Giai Đoạn 1 — Xưởng `ocr_studio/` Hybrid 5 Tầng (`v3.09`)
- **Phần cứng mục tiêu:** Windows PC `i5-8250U / 12GB RAM / NVIDIA MX130 2GB VRAM` — cấm cài Docling, Unstructured, MinerU, Java/Stirling-PDF, Tesseract hay chạy VLM GGUF nặng lên GPU 2GB.
- **5 Tầng sản xuất trong `ocr_studio/` (100% `<= 420` dòng/tệp):**
  1. `stage1_gatekeeper.py`: Bóc `.docx` thẳng từ XML `word/document.xml` (đoạn văn, bảng, textbox) bảo toàn 100% `<w:u>` thành `<u>...</u>`; phân loại trang `.pdf` bằng `PyMuPDF` (tỷ lệ ảnh, chữ vỡ font, bố cục 2 cột, phục hồi nét gạch vector hoặc chuyển Vision OCR cho trang Phát âm).
  2. `stage2_preprocess.py`: OpenCV khử bóng chụp điện thoại, CLAHE + làm nét nhẹ giữ gạch chân mảnh, xoay thẳng góc nghiêng `0.5°–15°`, cắt lề thừa và tách mẻ `5–6` trang/mẻ kèm `gc.collect()`.
  3. `stage3_ocr_hybrid.py`: Xoay vòng pool API key Gemini Flash (`KeyRotator` có cooldown 429 & cách ly key hỏng) làm nhánh chính + tự động chuyển `RapidOCR` (`rapidocr-onnxruntime` CPU `<200MB RAM`, 0 VRAM) khi offline/hết key + lưu checkpoint JSONL từng trang chống mất tiến độ.
  4. `stage4_exambank_extract.py` + `stage4_ts10_bridge.py`: Ép khuôn Ngân hàng Đề JSON chuẩn có vá cắt cụt JSON + bộ tách Regex offline + lọc trùng giữ bản đầy đủ hơn + tự tách tệp đạt chuẩn 100% vào `RAW_OCR_TS10/01_CHO_XU_LY/` và tệp cần bổ sung nhanh vào `ocr_studio/output/`.
  5. `stage5_export_docx.py`: Xuất tệp `.docx` lề hẹp tiết kiệm mực, chuyển ngược `<u>...</u>` thành gạch chân Word thật (`run.underline = True`) kèm bảng đáp án & giải thích.

## 4. Tinh Chỉnh Thực Chiến Giai Đoạn 2 — Kiểm Toán 5 Cổng & Benchmark 5 Mẫu Đề Khó (`v3.10`)
- **Tầng 1 (`stage1_gatekeeper.py`):** Bổ sung `sort_two_column_blocks` (XY-Cut sắp thứ tự đọc đúng cột trái -> cột phải cho PDF 2 cột) và `strip_repeated_headers_footers` (tự lọc tiêu đề đầu/chân trang & số trang lặp lại ở sách `>50` trang).
- **Tầng 2 (`stage2_preprocess.py`):** Bổ sung `analyze_image_quality` đo độ mờ Laplacian, độ lệch sáng cục bộ và góc nghiêng để tự chọn profile xử lý thích ứng (`clean_digital` / `soft_photocopy` / `heavy_phone_shadow`), tránh làm mất nét gạch chân mảnh và đường kẻ bảng biểu.
- **Tầng 3 (`stage3_ocr_hybrid.py`):** Chấm điểm chất lượng trang `score_ocr_page_quality` (`docqual` 0–100), tự Re-OCR phẫu thuật tối đa 1 lượt đúng trang điểm `< 75` và chuẩn hóa IPA/Unicode (`normalize_ipa_and_unicode`).
- **Tầng 4C (`stage4_audit_repair.py`):** Kế thừa đoạn văn mẹ (`propagate_shared_passages`) cho cụm câu Đọc hiểu/Cloze liên tiếp, Kiểm toán 5 Cổng (`audit_questions_5gates`), Vá phẫu thuật micro-batch `<= 2` lượt (`surgical_repair_questions`) và xuất Đường Ray 2 (`export_web_ai_repair_prompts`) tạo gói Prompt dán AI Web Pro.
- **Tầng 6 (`stage6_benchmark.py`):** Tự động sinh & chấm điểm 5 mẫu đề khó nhất (Word gạch chân, PDF 2 cột, PDF scan mờ có bảng, ảnh chụp nghiêng có bóng, sách ôn thi 52 trang) đo tốc độ và RAM đỉnh Python.

## 5. Khép Kín Giai Đoạn 3 — Đồng Bộ Google Drive `S16_INGEST_JOBS` & Giám Sát Web Admin Tab 7.4 (`v3.11`)
- **Backend GAS (`backend/10B_OCR_Ingest_Sync.gs` + `10_TS10_Exam_Engine.gs` + `00C_Audit_Gateway.gs`):** 3 lệnh chỉ Admin (`getIngestStatus`, `pushIngestJob`, `syncTs10Manifest`) có khóa `CoreHub.withGradeLock`, lưu `MANIFEST.json` từng mẻ vào `S16_INGEST_JOBS/<JobID>/`, chỉ mục 40 mẻ gần nhất `INDEX.json` và bản đối chiếu `MANIFEST_SYNC.json` trên Drive (không sửa `COL_MAP` Sheet).
- **Web Admin Tab 7.4 (`frontend/js_admin_ts10_ingest.js` + `js_admin_ts10.js`):** Tuân thủ tuyệt đối **Zero-DOM-Text** — chỉ hiển thị Stepper 4 Trạm, thanh tiến độ 2 tầng (`% tổng`, `Phase`, `Step`, `Mẻ/Trang`, `ETA`), nút **`[📂 MỞ DRIVE]`**, trạng thái khớp kho `Drive ↔ Vercel` và nút **`[☁️ ĐỒNG BỘ MANIFEST]`**.
- **Cầu nối Python chuẩn thư viện gốc (`ocr_studio/modules/stage7_s16_sync.py`):** 0 cài thêm gói pip; tự tạo `latest_ingest_job.json`, xác thực `T11` qua `verifyAdminLogin` (Audit Protocol 2) và đẩy trạng thái mẻ + `MANIFEST_TS10.json` lên GAS/Drive qua cờ `--sync-gas`, `--sync-only` hoặc mục `[6]` trong `6_NAP_DE_OCR_TS10.bat`.

## 6. Phân Vai Lai Gemini (`AQ.`/`AIza`) + Groq (`gsk_`) Tiết Kiệm 70–100% Token (`v3.20`)
- **AI Key Hub Pro (`key_hub_store.py`, `key_hub_probe.py`, `key_hub_groq.py`, `key_hub_ui.py`, `key_hub_server.py`):** Quản lý trực quan theo từng tài khoản Gmail trên trình duyệt cục bộ `127.0.0.1:8765` (lưu tại `ocr_studio/keys_vault.json`, 0% lộ lên GitHub), hỗ trợ cả 3 loại khóa `AQ.` (Vertex Express), `AIza` (AI Studio) và `gsk_` (Groq).
- **Phân vai chống cháy quota Gemini:**
  - **Tầng 1–2 & 5:** 100% chạy cục bộ (`0` token AI).
  - **Tầng 3 (Vision OCR ảnh mờ / 2 cột / bảng / gạch chân):** Gemini `AQ./AIza` làm chính → Groq Vision (`meta-llama/llama-4-scout-17b-16e-instruct`) dự phòng #1 → RapidOCR CPU dự phòng #2 offline.
  - **Tầng 4 & 4C (Ép khuôn JSON Ngân hàng Đề + Vá phẫu thuật 5 Cổng `<= 2` lượt):** **Groq `gsk_` (`llama-3.3-70b-versatile` / `qwen/qwen3-32b` / `llama-3.1-8b-instant`) chạy TRƯỚC** → Gemini dự phòng → Regex Offline, giúp đề `.docx`/PDF chữ tốn `0` token Gemini và sách scan giảm `65–75%` lượng gọi Gemini.
