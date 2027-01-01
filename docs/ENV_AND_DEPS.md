> **CẬP NHẬT CÓ HIỆU LỰC: AUDIT R1 — 26/12/2026. CHƯA PHÊ DUYỆT LIVE.**
> Phần lịch sử bên dưới được giữ để đối chiếu. Khi mâu thuẫn, ưu tiên hướng dẫn AUDIT R1 và báo cáo kiểm toán.

### Môi trường R1 ưu tiên
Python 3.10+, Node.js 22+, Git; không có dependency npm cần npm install. Browser audit mở rộng cần Playwright/Chromium riêng.
build-config.json chứa URL thử/LIVE công khai, không chứa khóa bí mật. Thầy phải cấu hình sandbox và xác minh Master/Sheet/Drive.
S16_ALLOWED_GRADES mặc định SANDBOX; S16_AUTH_PEPPER_V2 và các hash S16_LOGIN_V2_/S16_PARENT_V2_ phải lưu riêng.
Production cần chốt S16_ALLOW_PRODUCTION sau nghiệm thu. Mọi giới hạn/quota thực tế cần đo trên tài khoản triển khai.

---

# BÍ MẬT MÔI TRƯỜNG, SCRIPT PROPERTIES & THƯ VIỆN DUYỆT — S16 V9.0
> Gộp `ENV.template.md` + `Dependencies.md`. **Gate 8 QA** tự động xác minh 100% khóa trong `backend/*.gs` đều nằm trong bảng này.

## 1. Toàn Bộ 10 Khóa `ScriptProperties` (Giới hạn GAS: 500 KB tổng · 9 KB/khóa)
> Kiểm toán dung lượng thực tế bất cứ lúc nào qua Menu Google Sheets **TRẢ BÀI S16 → 8. Soi Bộ Nhớ GAS Properties (500 KB)** hoặc API Admin `adminAction: auditProperties`.

| Tên Khóa | Tác Dụng & Nơi Cấu Hình |
| :--- | :--- |
| `S16_ADMIN_SHA256` | Hash SHA-256 mật khẩu Admin (đặt qua Menu TRẢ BÀI S16 → Mục 3). |
| `S16_GEMINI_API_KEY` | Khóa Gemini AI Vision chấm ảnh viết phạt (hỗ trợ cả `AIza...` AI Studio & `AQ....` Vertex Express). |
| `S16_GEMINI_BEST_ROUTE` | Cache tuyến `GATEWAY|MODEL` chạy ngon nhất sau khi tự dò (giảm độ trễ chấm ảnh). |
| `S16_GEMINI_MODEL` | Model Gemini ưu tiên do giáo viên chọn (`AUTO` hoặc tên model cụ thể). |
| `S16_GITHUB_REPO` | Tên kho GitHub chứa `sandbox.html` & `index.html` (VD: `baigiaidenroi-com/tra-bai-chua-lanh`). |
| `S16_GITHUB_TOKEN` | GitHub PAT (quyền `repo`/`contents:write`) dùng cho 1-Click Promote Live & Rollback 10s. |
| `S16_LAST_BACKUP_HTML` | Đường dẫn tệp `backup_index_YYYYMMDD_HHmm.html` mới nhất để Rollback 10s. |
| `S16_EPOCH_BOOT` | Mốc Quét Cache 5 Tầng (bump 1-Click để ép toàn bộ trình duyệt/Zalo tải lại bản mới). |
| `S16_ROOT_FOLDER_NAME` | Thư mục gốc Drive cách ly cho Staging. |
| `S16_MASTER_SS_ID` | Spreadsheet ID của file `TRA_BAI_S16_MASTER_BRAIN`. |
| `S16_VAULT_META_JSON` | Metadata ngày hết hạn (EXP) của GitHub/Gemini + các Token/API Key phụ trong Két Sắt Admin Tab 6 (giới hạn an toàn 8.2 KB). |
| `S16_LATEST_ERR_DIGEST` | Metadata Push Notification bản tổng hợp lỗi 01h00 sáng mới nhất (File Drive, số lỗi Mới/Tái phát/Đã fix, danh sách Khối & ID). |
| `S16_FIXED_BUGS_JSON`, `S16_BUG_HISTORY_JSON` | Sổ đăng ký bổ sung các lỗi đã fix kèm ngày/giờ GMT+7 và phiên bản đã vá để tự gắn nhãn khi máy HS gửi log cũ. |

## 2. Biến Thay Thế Khi Biên Dịch HTML (`scripts/build_s16_html.py`)
| Placeholder | Ý Nghĩa |
| :--- | :--- |
| `__MASTER_EXEC_URL__` | Đường link Web App `/exec` duy nhất của dự án Apps Script `TRA_BAI_S16_MASTER_BRAIN` |
| `__ENV_MODE__` | Tự thay thành `'SANDBOX'` cho `sandbox.html` và `'LIVE'` cho `index.html` |

## 3. Thư Viện Được Duyệt (Approved Dependencies Only)
- **Frontend (`frontend/`):** Vanilla JavaScript ES2017 + CSS thuần + duy nhất 1 CDN nhẹ `chart.js@4.4.1/dist/chart.umd.min.js` (`defer`) cho 3 biểu đồ Cổng Phụ Huynh. **CẤM** thêm React/Tailwind/Canvas Confetti.
- **Backend (`backend/`):** 100% Google Apps Script built-in (`SpreadsheetApp`, `DriveApp`, `UrlFetchApp`, `PropertiesService`, `CacheService`, `LockService`, `ScriptApp`, `Utilities`).
- **Build & QA (`scripts/`):** Chỉ dùng Python 3 standard library (`os`, `re`, `sys`, `hashlib`, `subprocess`, `zipfile`).


## Audit R1: cấu hình bổ sung (thay thế các cam kết tự LIVE cũ)

- `S16_ALLOWED_GRADES`: danh sách phân cách bằng dấu phẩy; mặc định chỉ SANDBOX. Không tự thêm 6,7,8,9 khi chưa nghiệm thu.
- `S16_AUTH_PEPPER_V2`: bí mật sinh tự động cho hash mã; sao lưu kín, không xóa hay thay thủ công.
- `S16_LOGIN_V2_` và `S16_PARENT_V2_`: tiền tố khóa động theo hash khối + mã học sinh; chứa hash mã riêng, không lưu mã rõ.
- `S16_SESSION_V2_`: tiền tố CacheService cho phiên; không phải cấu hình nhập tay.
- Mật khẩu Admin mới tối thiểu 12 ký tự. Phiên Admin 2 giờ, học sinh 6 giờ, xác nhận phụ huynh 10 phút; cache bị thu hồi thì đăng nhập lại.
- Từ R1, nút promote/rollback HTML cũ bị chặn. `S16_GITHUB_TOKEN` là cấu hình legacy, không cần cho uploader Git mới.
- `build-config.json` tách URL SANDBOX/LIVE. Không chứa mật khẩu hoặc token.
- Build/kiểm thử cần Python 3.10+ và Node.js 22+. Uploader cần Git; không cài thư viện npm ngoài.
- `S16_ALLOW_PRODUCTION` trên Vercel: chỉ đặt `I_HAVE_COMPLETED_S16_ACCEPTANCE` sau nghiệm thu thật. Đây là chốt thao tác, không phải bằng chứng hệ thống an toàn.

## Cập Nhật Cấu Hình 1-Click V3.0 (29/12/2026)
<!-- FINAL-V3-ENV -->
- `config_deploy.json`: Lưu cấu hình không chứa bí mật (`github_repo`, `github_branch=staging`, `gas_script_id`, `gas_deploy_id`, `vercel_staging_url`), được bảo vệ tự động khi giải nén ZIP.
- `%USERPROFILE%\.gh_universal_token.json` & `%USERPROFILE%\.clasprc.json`: Lưu token GitHub và phiên đăng nhập Google ngoài thư mục dự án.
- `scripts/build_s16_html.py`: Xóa hoàn toàn URL GAS mặc định cứng; bắt buộc đọc duy nhất từ `build-config.json`.
| `S16_DEV_WATCH_V1` | ScriptProperties | Theo dõi lịch sử đổi thiết bị 7 ngày gần nhất theo học sinh (`grade:sid`) để tự động bật cảnh báo đỏ trên Admin T11 khi `>= 3` máy hoặc `>= 3` lần đổi (`v3.56`). |
| `S16_V4_ADMIN_BOARD_V1` | ScriptProperties | Lưu cấu hình Công Tắc Thế Giới B (`FULL_OPEN`/`LIMIT_30M`/`LIMIT_20M`/`LIMIT_15M`/`WEEKEND_ONLY`/`EXAM_OFF`) và trạng thái tick ẩn của Bảng Việc Cần Chốt trên Admin T11 (`v3.57`). |
| `S16_V4_GRAMMAR_VIDEO_V1` | ScriptProperties | Danh mục 12–18 chuyên đề Học Viện Ngữ Pháp Video YouTube theo Khối/Unit + Công thức chốt & Bẫy TS10 (`v3.58`). |
| `S16_CLASS_TEST3P_V1` | ScriptProperties | Lưu điểm Kiểm tra 3 phút tại lớp theo từng học sinh để đối chứng với điểm L1 ở nhà trên Cổng Phụ Huynh (`v3.59`). |
