> **CẬP NHẬT CÓ HIỆU LỰC: AUDIT R1 — 26/12/2026. CHƯA PHÊ DUYỆT LIVE.**
> Phần lịch sử bên dưới được giữ để đối chiếu. Khi mâu thuẫn, ưu tiên hướng dẫn AUDIT R1 và báo cáo kiểm toán.

### Kiến trúc R1
Luồng: HTML → S16Gateway → S16Security → nghiệp vụ trong ScriptLock → AUDIT_REQUEST/AUDIT_LEDGER → Sheet/Drive.
SchemaManager tách sang 01A; đề trong 03C; checkpoint V2 trong 08F.
Ranh giới triển khai tách source với dist: web chỉ hai HTML + 149 ảnh từ danh mục. Apps Script chưa có manifest thực tế trong nguồn, không tự đoán để thay.
Không có ACID đa Sheet. Khóa chung có thể là nút thắt. Master/Fleet và file Drive phải được cách ly thật cho sandbox.

---

# KIẾN TRÚC & MÔ HÌNH TƯ DUY — TRẢ BÀI CHỮA LÀNH S16 (V9.0)
> Gộp `Architecture.md` + `Mental-Model.md`: bản đồ đầy đủ của 20 tệp Backend `.gs`, 20 tệp Frontend, 10 Tab Schema và cây thư mục Google Drive.

## 1. Mô Hình Tư Duy Sản Phẩm (Mental Model)
- **Mục tiêu:** Ứng dụng trả bài tiếng Anh THCS (Global Success Khối 6–9) kết hợp gamification kiểu Hoàng Cung/Võ Lâm (Bổng lộc Vàng, 15 Bùa Ngũ Hành ẩn danh, Lôi Đài 1v1, Mưa Lì Xì, Phục Thù 0 mất máu, Ân Xá Hoàn Lương) giúp học sinh thích ôn từ vựng, đồng thời cung cấp **Cổng Phụ Huynh** minh bạch (biểu đồ, Sổ Phạt từng Unit, HS tự chụp ảnh vở viết phạt để AI Gemini Vision chấm & tự Tick) và **Phòng Thí Nghiệm 6 Sĩ Tử Mẫu** cho giáo viên nghiệm thu trên Sandbox trước khi bấm 1-Click lên Live.

## 2. Sơ Đồ Hạ Tầng 3 Tầng (0đ Chi Phí)
```text
[HS / Phụ Huynh / Admin — Mobile 2GB RAM, Zalo WebView & PC]
   ├── sandbox.html (ENV_MODE='SANDBOX' — Thử nghiệm & Lab 6 Sĩ Tử)
   └── index.html   (ENV_MODE='LIVE'    — Học sinh thật 4 Khối 6–9)
          │  ▲  (HTTPS GET/POST JSON -> Link /exec duy nhất)
          ▼  │
[Google Apps Script — TRA_BAI_S16_MASTER_BRAIN (backend/ 13 tệp .gs)]
   ├── Master Brain Sheet (4 Tab: Fleet_Registry, Global_Rules, Global_Content, Release_Log)
   ├── 5 Kho Dữ Liệu Độc Lập (SANDBOX, 6, 7, 8, 9 — mỗi kho 6 Tab + Per-Grade Mutex Lock)
   ├── Google Drive [app TRA BAI NEW 2k7]
   │      ├── 00_MASTER_BRAIN/
   │      ├── 01_SANDBOX_THU_NGHIEM/
   │      ├── 02_DATA_LIVE_HK2/
   │      ├── 03_ARCHIVE_HK1_VA_BACKUP/
   │      ├── 04_DRIVE_JSON_VAULT/ (chống tràn ô > 45.000 ký tự)
   │      └── 05_ANH_VIET_PHAT/Khoi_X/U_Y/ (ảnh vở viết tay HS nộp)
   ├── Gemini Vision API (hỗ trợ cả AI Studio AIza... & Vertex Express AQ....)
   └── GitHub REST API (1-Click Promote sandbox.html -> index.html & Rollback 10s)
```

## 3. Schema Khóa Cứng 10 Tab (`CoreHub.SHEET_NAMES` & `COL_MAP`)
### A. Master Brain (4 Tab)
| Tên Tab | Số Cột | Cấu Trúc Cột (`COL_MAP`) |
| :--- | :---: | :--- |
| `Fleet_Registry` | 9 | `GRADE, SHEET_ID, SHEET_URL, SEASON_ID, STATUS, ARCHIVE_URL, LAST_HOUSEKEEP, DASH_CACHE, META_JSON` |
| `Global_Rules` | 7 | `ID, GROUP, NAME, TYPE, VALUE, UNIT, DEFAULT_VAL` (133 thông số động + thanh EV chống lạm phát) |
| `Global_Content` | 6 | `ID, TYPE, GROUP, TITLE, BODY, STATUS` (FAQ / Cốt truyện Hoàng Cung / Thông báo) |
| `Release_Log` | 7 | `ID, TIME, BUILD, CLIENT_VER, TARGET, SCORE, NOTE` |

### B. Mỗi Kho Dữ Liệu Khối: `SANDBOX, 6, 7, 8, 9` (6 Tab)
| Tên Tab | Số Cột | Cấu Trúc Cột (`COL_MAP`) |
| :--- | :---: | :--- |
| `Students` | 16 | `ID, NAME, PIN, LOP, ZALO, START_UNIT, STATUS, GOLD, LAST_ATTEND, LAST_TAX, LAST_REVENGE, FARM_JSON, INV_JSON, BB_JSON, MEM_JSON, PENALTY_CHK` |
| `VocabBank` | 8 | `UNIT, TYPE, PART, VN, EN, MEANING, CEFR, EXAMPLES` |
| `Config_LichHoc` | 8 | Cột A–B: `KEY, VAL` · Cột C trống · Cột D–H: `DL_TYPE, DL_UNIT, DL_PART, DL_DISP, DL_ISO` |
| `Logs` | 17 | `TIME, TX_ID, SID, NAME, ACT_TYPE, SUBJECT, UNIT_PART, ATTEMPT, SCORE, CORRECT, WRONG, TOTAL, DUR_SEC, MAX_COMBO, SEC_STATUS, ERRORS, AN_XA` |
| `Ledger` | 8 | `TX_ID, TIME, SID, NAME, CATEGORY, DESC, DELTA, BAL_AFTER` |
| `Events` | 9 | `ID, TIME, TYPE, SENDER, TARGET, ANON, STATE, EXPIRES, PAYLOAD` (PvP, Mật Thư, `MAIL_INBOX`, `PENALTY_SUBMIT`) |

## 4. Trách Nhiệm 20 Tệp Backend & 20 Tệp Frontend
- **Backend (`backend/`):** `00_Core_Hub` (Schema/Lock/Vault/Auth/Props Audit) · `01_Schema_And_Ledger` (Init/Ledger/Điểm danh/Thuế) · `02_API_Router` (`doGet`/`doPost`/SmokeTest P1) · `03_Study_And_Revenge` (Thi L1/Farm/Phục thù/Vật phẩm) · `04_Rules_Catalog` (133 luật/EV) · `04B_PvP_Engine` (15 Bùa Ngũ Hành) · `05_Community_Recovery` (Lôi Đài 1v1/Mưa Lì Xì/Rương/Ân Xá) · `06_Reports_Zalo_Word` (Báo cáo Zalo/Word/Cache 10p) · `07_Admin_Deploy_HK2` (Cockpit/GitHub 1-Click/HK2 Clean Slate/Cron 2h) · `08_Visual_Sim_6Students` (Lab 6 Sĩ Tử 28 kịch bản 10 chặng) · `08B_AI_Vocab_Tools` (Prompt IELTS/Đũa Thần/Lọc từ) · `09_Penalty_And_VisionAI` (Sổ Phạt 12 Unit + Gemini Vision 3 Tầng `AQ.`/`AIza`) · `09B_Student_Penalty_Submit` (Cổng HS tự nộp ảnh + SHA-256 chống trùng + Admin Hậu kiểm).
- **Frontend (`frontend/`):** `css_theme.css` (Neo-Brutalism khóa cứng) + 12 tệp JS biên dịch thành `sandbox.html` & `index.html` qua `scripts/build_s16_html.py`.

## Cập Nhật Chuẩn Hóa Final V3 (29/12/2026)
<!-- FINAL-V3-HARDENING -->
- Hợp nhất Schema & Ghi Lô: `01A_Schema_Manager.gs` bổ sung `EXTRA_GRADE_TABS`, bọc `withGradeLock` cho `ensureMasterTabs`/`ensureGradeTabs`, và cung cấp `upsertGradeConfigBatch`/`upsertGradeConfigKey` thay 4 vòng lặp rời rạc ở `04C`, `04E`, `06`, `07`.
- Bộ 1-Click Auto-Deployer V3.0 (mọi tệp `<= 420` dòng): `scripts/setup_wizard.py`, `scripts/deployer_pack.py`, `scripts/deployer_remote.py`, `scripts/auto_deployer.py`, `scripts/s16_1click_deployer.py`.
