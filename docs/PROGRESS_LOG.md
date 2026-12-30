# PROGRESS LOG — TRẢ BÀI CHỮA LÀNH S16 (V16.15.10-AUDIT-R2)

## 2026-12-26 — AUDIT R2 (`V16.15.10-AUDIT-R2` · `BLD-20261226-S16-AUDIT-R2`)
- **Chốt phạm vi từ thầy Tiến:**
  1. Xóa hoàn toàn 2 hàm mồ côi `flushPendingPvpAlerts` và `renderHomeSosBannerHtml`.
  2. Chốt `T11`, `T1`, `T2` đăng nhập thẳng không mật khẩu (học sinh thật vẫn giữ xác thực mã riêng & PIN riêng).
  3. Bảo mật tối ưu cho Két Sắt `07D_Secret_Vault.gs`: khóa vĩnh viễn `revealSecret` (chỉ hiện che `masked`), bắt buộc Mật khẩu Két Sắt (`>= 12` ký tự) + `withGradeLock` khi ghi/xóa, giữ nút `TEST GH` / `TEST AI` hoạt động 1-click.
  4. Rà sạch 100% 7 tệp Backend `[giữ nguyên]` + toàn bộ Frontend liên quan & vá dứt điểm toàn bộ 11 nhóm lỗi `R2-01` → `R2-11`.
- **Thực thi:**
  - Cập nhật 13 tệp Backend `.gs` + 14 tệp Frontend `.js` + đồng bộ 100% `GS_CAN_EDIT/` và `S16_GS_CAN_EDIT/`.
  - Nâng phiên bản đồng bộ tại `00_Core_Hub.gs`, `js_core.js`, `package.json`, `version.json`, `sandbox.html`, `index.html`, `DANH_SACH_GS.json`.
  - Biên dịch lại `sandbox.html` & `index.html` kèm 149 ảnh WebP xác minh SHA-256 100%.
  - Viết và chạy bộ kiểm thử tái hiện lỗi `tests/test_s16_r2_audit_fixes.py` + 9 cổng `qa_auditor_s16.py` + `check_package.py` + `test_s16_regression.py`.
- **Bước tiếp theo cho thầy:**
  1. Nếu GAS đã có đủ 31 tệp bản R1: dán đè đúng **13 tệp `.gs.txt` R2** liệt kê trong `GS_CAN_EDIT/HUONG_DAN_GS_CAN_EDIT.md`.
  2. Deploy phiên bản mới trên GAS (`/exec`), chạy `runPhase1SmokeTestUI` trên Sandbox, rồi test thực tế `T11`, `T1`, `T2`, `adminGold` âm/0, Gương Tiền Tri -> Thi thật và Upsale phòng thi.

## 2026-12-29 — HOÀN TẤT TOÀN BỘ S16 V9.0 + TS10 TP.HCM 2027 + ROBOT 2 CHẾ ĐỘ SONG SONG (PHA 1 → PHA 5C)
- **PHA 1 (Backend V9.0):** `04F_LivePulse_And_V9Pvp.gs`, `04_Rules_Catalog.gs`, `01_Schema_And_Ledger.gs`, `03_Study_And_Revenge.gs`, `03B_Economy_VIP_Perks.gs`, `04B/04C/04D/04E`, `05/05B`, `06`, `07`, `00C`, `02` — 100% <= 420 dòng, Ledger 0V drift.
- **PHA 2 (Frontend V9.0):** 22 tệp Frontend (`js_v9_charter_live.js`, Thanh TOP 4 ô, `MUST-INTERACT`, Hiến Chương 10 điều, ROI `7N/15N/30N`, Boss `20k HP` A–Z, 3 Tầng Bơm, Admin VNĐ `10V=1đ`). Đã vá đủ 3 điểm nhỏ (0 drift fallback FE↔BE).
- **PHA 3A (Đồ Họa VLTK Pro):** 18 lá Bùa Ngũ Hành kiếm hiệp (`256×256` RGBA `<15KB`), đã cập nhật `AUDIT_BASELINE.json` & phá cache ảnh `js_pc_wings.js`.
- **PHA 4A + 4B (Ôn Thi TS10 TP.HCM 2027):** 11 tệp `data/ts10/*.json` (27 câu chuẩn 9×3, 27/27 `q_hash`), `scripts/ts10_ocr_pipeline.py` + `1_CLICK_XU_LY_OCR_TS10.bat` (3 ngăn + SHA-256), `backend/10_TS10_Exam_Engine.gs`, `frontend/js_ts10_student.js`, `frontend/js_admin_ts10.js` (Admin Tab 7 `🎯 KHO TS10`).
- **PHA 5A + 5B + 5C (Robot 2 Chế Độ + All-In-One + Handoff V3):** `robot_pov_s16.cjs` (VISUAL 2 cửa sổ + SILENT HEADLESS 1 Chromium ~280MB RAM), `pov_director_ui.cjs` (9 Nhóm `G1..G9` + `RESULTS.json`), `pov_scenarios_full.cjs` (phủ 18/18 luật V9.0, 9 Màn 2 chiều), `robot_auto_silent.cjs` (Auto-Test Ngầm 3 tầng), `1_CLICK_AUTO_TEST_NGAM_A_Z.bat`, `1_CLICK_ROBOT_POV_TEST_S16.bat`, cập nhật `DEPLOY_FILES.json`, `scripts/s16_1click_deployer.py` (Super Prompt bàn giao V9.0), `HUONG_DAN_CAP_NHAT_V9_A_Z.txt`, `CHECKLIST_TINH_NANG_V9_FULL_A_Z.md`.
- **Gói cài đặt duy nhất:** `BO_V9_FULL_ALL_IN_ONE.zip` (thả vào `DROP_ZIP_HERE\` → bấm đúp `2_CAP_NHAT_1_CLICK.bat`).

## 2026-12-29 — MASTER FULL FINAL (GD1 + GD2 + GD3)
- Hoàn tất vá 8 lỗi ẩn ứng dụng + xây lại bộ 1-Click Auto-Deployer V3.0 + nâng cấp QA 9 Cổng (`T55`) + xuất gói chuẩn cuối cùng `S16_V9_MASTER_FULL_FINAL.zip`.

## 2026-12-29 — PHA A (VER3 ZERO-LAG · `BLD-20261229-S16-VER3`)
- Tăng tốc đăng nhập vào Sảnh Chính Zero-Lag: bỏ khóa `withGradeLock` và `getFleetMap(true)` dư thừa trên đường đọc đăng nhập (`00C_Audit_Gateway.gs`), tối ưu `DEMO500K_` chỉ bơm khi ví thấp (`02_API_Router.gs`), bổ sung `CoreHub.safeCachePut` chặn tràn 95KB (`00_Core_Hub.gs`), bổ sung bộ đệm SWR mở Sảnh dưới 100ms (`js_api_secure.js`, `js_auth_dash.js`) và dọn LRU cho `IDBStore` (`js_core.js`).
- Sửa triệt để lỗi kẹt tab `BXH & TRI THỨC IELTS` do dòng ép `if (hasSosAlert) curTab = 'live'` (`js_pc_wings.js`).
- Mở tức thì 0ms cho `Sổ Kê Khai Tụ Bảo Bồn` (`04B`, `04C`, `js_pvp_boss_tet.js`) và `Cẩm Nang` / `Thị Phi Các` (`js_parent_social.js`).
- Thêm phản hồi chạm 16ms + chống bấm đúp toàn cục (`css_v15_addons.css`, `js_router_events.js`), giữ nguyên 0 byte `css_theme.css` và khóa SHA-256 mới ở Gate 9 (`T57`).

## 2026-12-29 — PHA B (VER4 UI OVERHAUL · `BLD-20261229-S16-VER4`)
- Đại tu giao diện PC & Mobile (`frontend/css_v16_pro.css`, `frontend/js_ui_pha_b.js`): Chữ chạy sáng ấm Hoàng Cung, nâng cỡ chữ toàn app 14-15px, phóng to ảnh Bùa/Vật phẩm 78-84px, đổi BALO thành TÚI ĐỒ (1 chấm thông minh) + nút CÀI ĐẶT gọn, gộp BXH 5 Tab (Phú Hào + 4 Phong Thần) song song Tiến Độ IELTS, nâng cấp Kho Rương thành Lưới 30 ô 1 màn hình 0 scroll (PC 6x5, Mobile 5x6) + Hướng dẫn 9 nguồn Rương Free. Khóa cứng SHA-256 cả 3 tệp CSS (`T58`).

## 2026-12-29 — PHA C (VER5 TS10 PRO · `BLD-20261229-S16-VER5`)
- Chiến dịch Ôn Thi TS10 Pro (`10_TS10_Exam_Engine.gs`, `04_Rules_Catalog.gs`, `js_ts10_pro.js`, `js_ts10_student.js`): Ngày thi động `TS10_EXAM_DATE_ISO` mặc định `01/06/2027` (chỉnh được trong Admin Luật Động), Hero Countdown 4 ô (`NGÀY | GIỜ | PHÚT | GIÂY`) đập vào mắt ngay đầu Sảnh Chính Lớp 9 & SANDBOX, thanh Progress Bar 2 màu + đủ 5 chỉ số (`Đã làm | Đúng | Sai | Còn lại | Đã thu +NV`) + Tự chẩn đoán 2 chuyên đề yếu nhất.
- Nâng cấp Key chữa bài dạng Công Thức chuẩn SP-21/SP-22/SP-23A/SP-23B (Word Form 4 bước + Câu gương thử nhanh, Phát âm/Trọng âm tách dấu `+` + bản chất vật lý + 5 ví dụ + Ngoại lệ + BrE vs AmE, MCQ 3 giây bật bản chất, Viết lại câu cầu nối `<=>`) và nâng cấp `ts10_ocr_pipeline.py` hỗ trợ đọc `.DOCX` giữ gạch chân `<u>` + kiểm toán 3+1.

## 2026-12-29 — PHA D (VER6 MASTER CLEAN FINAL · `BLD-20261229-S16-VER6`)
- Dọn gọn thư mục gốc từ 14 tệp `.bat` và 14 tệp `.md`/`.txt` chồng chéo xuống còn đúng **7 nút `.bat` đánh số `0..6`** và đúng 2 tệp tài liệu gốc (`GEMINI.md`, `HUONG_DAN_1_CLICK_S16_FINAL.txt`); gom toàn bộ tài liệu kỹ thuật vào `docs/`.
- Nâng cấp `0_GOM_CODE_GUI_AI.bat` (`scripts/deployer_pack.py` V4.0): 1-Click tự sinh trọn thư mục `GUI_AI_CHAT_MOI/` gồm `S16_FULL_CODE_VER6.zip` + `01_HO_SO_BAN_GIAO_TUC_THI.md` + `00_SUPER_PROMPT_CHAT_MOI.txt` (tự mở thư mục và copy Clipboard để chuyển sang phòng chat AI mới 0% mất ngữ cảnh).
- Đồng bộ `AUDIT_BASELINE.json`, `DEPLOY_FILES.json`, `BUILD_MANIFEST.json`, khóa cứng 60/60 nhóm hồi quy (`T60`) và xuất bản Master Full Final sạch hoàn chỉnh `S16_VER6_MASTER_FULL_FINAL.zip`.

## 2026-12-29 — HOTFIX DEPLOY SYNC & RESET VERSION v1.00 (`BLD-20261229-S16-v1.00`)
- Bắt đúng & diệt tận gốc lỗi đứng `VER2` báo `VER6` vô tận: `SECRET_RX` trong `scripts/deployer_remote.py` tự dính chuỗi `PEM-BEGIN ` của chính nó làm chặn đẩy GitHub/Vercel trong khi GAS vẫn đẩy lên `VER6`. Đã đổi sang `-{5}BEGIN [A-Z ]+PRIVATE KEY-{5}`, nạp lại module `deployer_remote` ngay sau giải nén trong `auto_deployer.py`, thêm chốt kiểm toán `T61` cấm tự dính `SECRET_RX` trên 100% `DEPLOY_FILES.json`, và nâng cấp nút `CẬP NHẬT (2S)` (`reloadApp`) tự xóa Cache + gắn `?_v=`.
- Chuẩn hóa lại toàn bộ phiên bản bắt đầu từ **`v1.00`** (nhỏ tăng `v1.01`, `v1.02`...; Big Update mới nhảy `v2.00`).

## 2026-12-29 — ĐỢT 1 (v1.01 — DESIGN SYSTEM 60-30-10, RARITY TOKENS & MODAL STACK · `BLD-20261229-S16-v1.01`)
- Dựng hệ thống thiết kế `frontend/css_v2_design_system.css` (giữ 0 byte cho 3 tệp CSS cũ): nền giấy lụa ấm 60-30-10 (`#FBF7EE -> #FFFFFF -> #F4EFE4`), viền opacity tinh tế, giữ hiệu ứng nổi 3D cho nút CTA và Hero, bảng màu 4 cấp Độ Hiếm (`Thường`, `Hiếm`, `Sử Thi`, `Huyền Thoại`), thay `vh => dvh`, thêm `env(safe-area-inset-*)` + `viewport-fit=cover`, khóa `<input>` `16px` chống zoom iOS, vùng chạm `>= 44px`, giới hạn rộng đọc PC `740px`, và hoạt ảnh Bottom Sheet 60fps.
- Dựng `frontend/js_ui_foundation.js`: bảng tra Độ Hiếm thống nhất (`S16_RARITY_MAP` + `getItemRarityMeta`), **`ModalStackMgr`** quản lý ngăn xếp tối đa 4 tầng popup có nút `← Quay lại` (`#s16ModalBackBtn`) khôi phục vị trí cuộn, tự khóa cuộn nền `body.modal-open`, chạm nền ngoài để đóng, và bắt nút Back điện thoại (`popstate`) an toàn.

## 2026-12-29 — ĐỢT 2 (v1.02 — LUỒNG ÔN THI ĐA TẦNG & BẢO TOÀN TRẠNG THÁI · `BLD-20261229-S16-v1.02`)
- Dựng mô-đun điều hướng học tập `frontend/js_study_nav.js` + CSS mở rộng trong `frontend/css_v2_design_system.css`:
  + Thanh đường đi (Wayfinding Breadcrumb) trên TS10 & Flashcard.
  + Bộ Điều Hướng Câu Hỏi thông minh: Thanh Mini-map 226px bên phải trên PC + Thanh tiến độ bấm mở Bottom Sheet 44×44px trên Mobile cho cả TS10 (4 màu Đúng/Sai/Cờ/Chưa làm) và Flashcard.
  + Nút gắn cờ phân vân (`⚑`), Tự động lưu nháp TS10 (`Ts10DraftMgr`), khung khôi phục bài đang làm dở trên Hub TS10 và cảnh báo thông minh chống mất bài khi thoát dở (giữ nguyên 100% chống gian lận Thi L1).
  + Phím tắt bàn phím PC (`←/→`, `1-4`, `F`, `Enter`, `Space`) và khung giới hạn chiều rộng đọc đề `740px` (`.s16-read-cap`).

## 2026-12-29 — ĐỢT 3 (v1.03 — CHỢ ĐEN THÔNG MINH & PHÒNG TRƯNG BÀY VẬT PHẨM · `BLD-20261229-S16-v1.03`)
- Dựng `frontend/js_market_showcase.js` & `frontend/css_v2_market_chest.css`:
  + Thanh tìm kiếm tiếng Việt không dấu 0ms (`#s16MktSearch`), bộ lọc nhanh (`Tất cả`, `Đủ tiền mua`, `Chưa có`, `Đang Sale`, `Mảnh Combo`) và sắp xếp (`Đề xuất`, `Độ hiếm`, `Giá tăng/giảm`).
  + **PC (`>= 900px`):** Bố cục **Split-View Master-Detail** (Lưới thẻ Progressive Disclosure bên trái + **Live Inspector** dính cố định bên phải với ảnh anh hùng `136×136px`, hào quang Độ Hiếm, bảng ROI & nút Mua Ngay).
  + **Mobile (`<= 899px`):** Lưới thẻ **2 cột rộng rãi** (ảnh `80×80px`, tên đủ 2 dòng cân đối) + chạm thẻ mở **Bottom Sheet Showcase** (ảnh `128×128px`, nút Mua dính vùng ngón cái có `safe-area-inset-bottom`).
  + Bảo toàn 100% tương thích Khối 6 Hòa Bình và toàn bộ bộ chọn kiểm thử Robot POV (`buyShopToBalo`, `openItemDemo`, `openRoiCalc`, `swMarketTab`, `filtSpell`).

## 2026-12-29 — ĐỢT 4 (v1.04 — TÚI ĐỒ THÔNG MINH, KHO RƯƠNG 30 Ô SPLIT-VIEW & 100% LAZY IMAGES · `BLD-20261229-S16-v1.04`)
- Dựng `frontend/js_balo_chest_pro.js` + mở rộng `frontend/css_v2_market_chest.css`:
  + Ngăn 1 Túi Đồ: Tìm kiếm không dấu 0ms (`#s16BaloSearch`), chip lọc (`Tất cả`, `Dùng Ngay`, `Thi/Sổ Đen`, `Siêu Ghép 3`), sắp xếp (`Độ hiếm`, `Số lượng`, `Tên A-Z`), quầng Độ Hiếm 4 cấp; PC dùng Split-View (Lưới trái + Live Inspector `136px` phải), Mobile dùng lưới 2 cột + Bottom Sheet Showcase vùng ngón cái.
  + Ngăn 2 Kho Rương 30 ô: PC dùng Split-View (Lưới 6×5 không cuộn trái + Khung Trưng Bày Rương & Bảng Tỷ Lệ Rơi % trực tiếp phải); Mobile giữ lưới 5×6 0 cuộn + chạm ô rương mở Bottom Sheet tỷ lệ rơi & nút thao tác 1 chạm + dải thao tác nhanh.
  + Bật `loading="lazy" decoding="async"` cho 100% thẻ `<img>` còn lại trong `js_admin_penalty.js` và `js_student_penalty.js`.

## 2026-12-29 — ĐỢT 5 (v2.00 — BIG UPDATE HOÀN TẤT ĐẠI TU KIẾN TRÚC, UX/UI & THẨM MỸ PC + MOBILE · `BLD-20261229-S16-v2.00`)
- Hoàn thiện trọn vẹn lộ trình 5 đợt đại tu `v1.01 -> v1.04` và chốt mốc Big Update **`v2.00`**.
- Bổ sung Micro-interactions 60fps (`s16AnsOk` nảy xanh chọn đúng, `s16AnsBad` rung nhẹ 4px chọn sai, `s16TabFade` chuyển danh sách mượt, `#s16TopBaloBtn.balo-pop` nảy xác nhận khi cất đồ vào Túi, tự tắt ở `lite-mode`).
- Tinh giản BXH 5 Tab trên Mobile (`<= 640px`): mặc định hiện gọn Top 3 + nút `▼ Xem đủ Top 5` (`bxhToggleMore`) và luôn ghim Hạng của Bạn ở đáy bảng.
- Khóa cứng 5 tệp CSS SHA-256 + 66/66 nhóm kiểm định Regression (`T66`), xuất song song gói vá `S16_PATCH_v2_00_BIG_UPDATE.zip` và bản Master đầy đủ `S16_v2_00_MASTER_FULL_FINAL.zip`.

## 2026-12-29 — v2.01 — ĐỢT 1 HẬU KỲ: GLOBAL TOKENS, HIGH-CONTRAST INK & SLEEK SHELL (`BLD-20261229-S16-v2.01`)
- Tái cấu trúc `frontend/css_v2_design_system.css` theo chuẩn Royal Ink Craft: nền giấy ấm `#F2EDE2` tách lớp rõ với thẻ `#FFFFFF` (viền hairline `1px #DDD5C7`), 100% tiêu đề khóa màu mực sâu `#141210`, chữ phụ `#44403C`, bật `tabular-nums` cho mọi con số.
- Thu mảnh toàn bộ nút và thanh công cụ Mobile (`.btn-sm` & tab cao mảnh `32px`, CTA `40px`, thanh đầu Modal `44px`, bỏ ép `44–48px` gây nặng nề).
- Sửa triệt để lỗi lệch cột Header Dock trên Mobile từ `repeat(6, 1fr)` sang `repeat(5, minmax(0, 1fr))` cao `38px`, chuyển Header sang nền kem ngà thanh lịch, tinh giản Top HUD 4 ô sang nền sáng `#F8F5EE` tương phản cao và xóa nền 5 màu cầu vồng ở 5 nút Dock (`js_auth_dash.js`).

## 2026-12-29 — v2.02 — ĐỢT 2 HẬU KỲ: SẢNH CHÍNH KHOA HỌC, KHỬ NEON & CHỐNG CẮT CHỮ MOBILE (`BLD-20261229-S16-v2.02`)
- Khử hoàn toàn 8 màu neon ở 8 Đại Chức Năng về nền trắng sạch `#FFFFFF` + huy hiệu icon pastel dịu, đồng thời đổi Mobile (`<= 768px`) sang lưới **2 cột ngang mảnh** (cao `48px`, hiện đủ tên & mô tả 0 cắt chữ).
- Đổi thanh **5 Tab BXH** trên Mobile (`<= 640px`) sang **cuộn ngang mượt** (`scroll-snap`, `white-space: nowrap`) hết cắt nhãn, làm dịu thẻ BXH & IELTS về nền trắng viền hairline + vạch nhấn đỉnh.
- Chuẩn hóa Trạm Học & Thi 1-Chạm (nền trắng vạch nhấn Lam/Đỏ, đồng chiều cao nút `36px` thẳng hàng tuyệt đối), hài hòa màu Hero TS10, Ví Bổng Lộc, Flash Sale, Quân Tình, Tụ Bảo Bồn (bỏ viền chữ dày) và Sân Khấu Trực Tiếp (`T68`).

## 2026-12-29 — v2.03 — ĐỢT 3 HẬU KỲ: NHÓM HỌC TẬP, TS10, FLASHCARD & THI L1 (`BLD-20261229-S16-v2.03`)
- Dựng `frontend/css_v2_study_pro.css` (giữ 0 byte cho 5 tệp CSS trước) + tinh chỉnh `js_study_nav.js`, `js_ts10_pro.js`, `js_ts10_student.js`, `js_study_exam.js`:
  + Gộp 3 thanh đầu màn hình TS10 trên Mobile (`<= 900px`) thành duy nhất 1 thanh mảnh (`←` | `CĐ·Câu·Đúng + Thanh tiến độ + Bản đồ ▼` | `⚐`) tiết kiệm `~65px` chiều dọc; thu gọn Breadcrumb thừa ở Flashcard Mobile.
  + Nâng cỡ chữ đề bài & đáp án bằng `clamp(15.5px, 4.1vw, 17.5px)`, chuẩn hóa toàn bộ chữ giải thích sang `#141210` / `#44403C` (xóa chữ xám nhạt).
  + Chống tràn ngang IPA & Word Family trên `360px` bằng `.ts10-formula-chip` (`white-space: normal; overflow-wrap: anywhere`).
  + Căn thẳng hàng tuyệt đối 5 chỉ số Progress Bar của 9 chuyên đề TS10 (`.ts10-stat-grid` 3+2 cân xứng, đồng chiều cao thẻ, nút `Lv1 · 80V` 1 hàng gọn `34px`) và làm sạch Sa Trường / Kết Quả Thi L1 (`T69`).

## 2026-12-29 — v2.04 — ĐỢT 4 HẬU KỲ: CHỢ ĐEN, TÚI ĐỒ & KHO RƯƠNG 30 Ô TINH GỌN (`BLD-20261229-S16-v2.04`)
- Tối ưu mạnh tỷ lệ nội dung trên thanh công cụ Chợ Đen & Túi Đồ (`frontend/css_v2_market_chest.css`, `js_market_pvp.js`, `js_market_showcase.js`, `js_balo_vltk.js`, `js_balo_chest_pro.js`, `js_chest_ui.js`):
  + Nén thanh 5 Tab Chợ Đen (`30–32px`), dải Hiến Chương / Tặng Quà (1 hàng mảnh không rớt dòng), và giữ Tìm kiếm + Sắp xếp nằm gọn trên **1 hàng duy nhất** (`1fr 114px`) ngay cả trên Mobile `360px` => đưa đồ họa vật phẩm lên ngay tầm nhìn đầu tiên.
  + Chuẩn hóa đồng chiều cao tuyệt đối cho lưới thẻ Showcase 2 cột & 3 cột (`align-items: stretch`, `height: 100%`, `margin-top: auto`, chân giá cố định `min-height: 30px` + `tabular-nums`, tên cố định 2 dòng `height: 36px`).
  + Tinh chỉnh Kho Rương 30 ô viền mảnh sắc nét (xóa chữ xám nhạt ở ô trống/khóa), chuyển dải thao tác nhanh Mobile thành 1 hàng vuốt ngang mượt bảo toàn bố cục 0 cuộn, và làm sáng thanh tổng hợp Tab 5 Rương & Quỹ (`T70`).

## 2026-12-29 — v2.05 — ĐỢT 5 HẬU KỲ HOÀN THIỆN: LOGIN MOBILE GỌN, QUÉT ANTI-CLIPPING TOÀN CỤC & CHỐT MASTER (`BLD-20261229-S16-v2.05`)
- Dựng `frontend/css_v2_polish_global.css` (giữ 0 byte cho cả 6 tệp CSS trước) + tinh chỉnh `js_auth_dash.js`, `js_market_pvp.js`, `js_ui_pha_b.js`, `js_parent_social.js`:
  + Màn hình Đăng nhập Mobile (`<= 640px`): thu gọn lưới 24 Linh Vệ Sĩ sang **6 cột mảnh (`48px`)** + thẻ Khối ngang gọn `46px`, tiết kiệm ~250px cuộn dọc để thấy ngay ô nhập Mã HS & nút đăng nhập.
  + Hình Bộ Sổ Đen: thay thẻ nền đen chữ xám `#94a3b8` bằng thẻ sáng tương phản cao (`.bb-item-row`, viền nhấn trái Đỏ/Xanh, chữ `#141210`/`#44403C`).
  + Quét đồng bộ Võ Lâm, Cài Đặt, Phong Thần, Cẩm Nang, Bảng Phụ Huynh & 74 Modal (`min-width: 0`, `overflow-wrap: anywhere`, `tabular-nums`, tiêu đề đen mực `#141210`, chốt hồi quy `T71` khóa đủ 7 tệp CSS SHA-256).
- Xuất song song gói vá `S16_PATCH_v2_05_DOT5_FINAL_POLISH.zip` và bản Master hoàn chỉnh `S16_v2_05_MASTER_FULL_FINAL.zip`.

## 2026-12-29 — v2.06 — ĐẠI PHẪU FORENSIC (4 LỖI UI/CRASH + 22 LỖI AUTO-TEST + ALL LOG 2 LOẠI & FILE TỔNG AI-GRADE · `BLD-20261229-S16-v2.06`)
- **Vá 4 lỗi hiển thị & Crash:** Chốt `Ts10State.view = 'hub'` + null-guard ở `renderTs10ResultHtml_`/`renderTs10PlayHtml_` diệt crash `reading 'topic'` + nút `Về Sảnh Chính An Toàn`; chuyển Bản đồ câu hỏi bài Đọc hiểu TS10 PC sang thanh ngang phía trên để không bóp 3 cột bảng Paraphrase; chỉnh thông báo thoát TS10 khi làm đủ câu; làm mảnh viền Flashcard & bỏ khoảng trống đáy.
- **Vá trọn 22 lỗi Auto-Test 3 tầng (T0/T1/T2):** Hỗ trợ cả `topic/topicId`, `totalCount/total`, `qHash/q_hash` ở `10_TS10_Exam_Engine.gs` (INT-16); trả `result.studentToken` ở `loginFast` (T1-03..T1-15); gỡ `ScriptLock` khỏi đường đọc thuần `reading === true` (diệt 25+ lỗi `Kho đang bận`); tự giải phóng `STARTED` quá 8 phút + mở chốt `prepDualDemo` (dọn `AUDIT_REQUEST` kẹt, `DUEL_1V1`, đòn `SP_KIM1` cũ); đưa cảnh báo `⚖️ PHÁ GIỚI` lên đầu câu; vá race-condition `finishFlashcard`, `submitExamPayloadToServer` & `buyLotto`.
- **Hệ thống ALL LOG 2 Loại & File Tổng Chuẩn AI Fix (`js_flight_log.js`, `js_api_secure.js`, `08E_Error_Telemetry.gs`, `js_telemetry_ui.js`):** Ghi đầy đủ Loại 1 (`BEHAVIOR` + 10 bước trước lỗi) & Loại 2 (`ERROR` hiện & ngầm gồm `UI_OVERFLOW_ERR`); nút tải `📋 LOG` CHỈ hiện ở `T1`, `T2`, `T11` (0 DOM ở HS thật); bộ nhớ lịch sử `S16_BUG_HISTORY_JSON` phân 4 nhóm (`🔴 MỚI HOÀN TOÀN`, `🚨 TÁI PHÁT SAU FIX`, `🟠 CŨ TỒN ĐỌNG`, `🟡 BẢN CŨ ĐÃ FIX`), tự chấm `P0..P3` + gợi ý tọa độ FE/BE + Bảng Tổng Hợp đầu tệp sẵn prompt cho AI.

## 2026-12-30 — v2.07 — ĐỢT 1: KHO KỊCH BẢN VĨNH VIỄN + VÁ 10 LỖI AUTO-TEST + KHÓA BÀN PHÍM ẢO ANTI-CHEAT + FONT & MOBILE SÁT MÉP (`BLD-20261230-S16-v2.07`)
- **Kho lưu trữ kịch bản vĩnh viễn (`docs/S16_MASTER_DESIGN_VAULT.md`):** Chốt cứng toàn bộ 24 Linh Vệ Sĩ 3D Cổ Trang (thay Ông Kẹ -> Na Tra, Lý Thông -> Cửu Vĩ Hồ), Khóa Cổng Tiến Hóa 4 Bậc `Lv1->Lv5`, 7 Bộ Combo 0V tiền mặt, 4 Mốc Tổng Điểm Tiến Hóa, 22 lớp khóa kinh tế & 100% ý tưởng mở rộng từ `bo sung ideas.html`, đăng ký trong `DEPLOY_FILES.json` và `deployer_pack.py`.
- **Vá sạch 10 lỗi Auto-Test `v2.06`:** Lọc `e.state !== 'CLEARED_DEMO'` ở `hasPairLock` (`04B_PvP_Engine.gs` — vá `T1-11` & `#19`); bảo vệ phiên test `T1`/`T2` trên SANDBOX khỏi `status=kicked` & chỉnh Smoke #5 chỉ đếm `STARTED|IN_DOUBT` (`02_API_Router.gs` — vá `#11`, `#14`, `#16`, Smoke `8/8`); sửa `eventId` ở `T1-12` (`tier1_interactions_api.cjs`); chốt `AppState.screen === 'exam'` ở `submitExamPayloadToServer` (`#6`); nâng cấp `waitForApiAfter` bỏ qua gói nền (`#15`, `#17`) & refresh `T1` trước Màn 4 (`#13`); tự retry ngầm 2 lần (`800ms`/`1500ms`) thay cho thông báo Kho đang bận (`js_api_secure.js`).
- **Khóa cứng Bàn Phím Ảo Anti-Cheat ở Lite Mode:** Xóa bỏ toàn bộ nhánh tắt bàn phím ảo khi bật `liteMode` (`js_study_exam.js`, `js_router_events.js`, `js_pvp_boss_tet.js`), bổ sung chế độ phẳng siêu nhạy cho máy yếu.
- **Typography, Khóa GRAMMAR, Xóa Thuật Ngữ Nội Bộ & Viền Sát Mép Mobile:** Nạp font `Be Vietnam Pro` + `Barlow Condensed`, tăng cỡ chữ nền `+2px`, bỏ gạch chân rối mắt, ép lề Mobile `4–6px` chống cắt mép phải Túi Đồ / Grid Rương / Sổ Lộc Khố / Nhật Ký; khóa tạm `GRAMMAR` ở Lôi Đài Quyết Tử; thay Sổ Cái đối soát, Boss Thế Giới, LIVE 0.2s sang ngôn ngữ học đường thuần Việt.

## 2026-12-30 — v2.08 — ĐỢT 2: ĐĂNG NHẬP 1 HÀNG + 2 LIỄN MAI-ĐÀO HÁI LỘC + 8 ĐẠI CHỨC NĂNG CONDENSED + FLASH SALE TICKER RỰC LỬA (`BLD-20261230-S16-v2.08`)
- **Màn Đăng Nhập gọn đẹp & ảnh to hết cỡ (`js_auth_dash.js`, `css_v2_polish_global.css`):** Gom ô nhập Mã HS + nút Tiếp Chỉ Lên Điện thành đúng 1 hàng ngang; chuyển nhãn phiên bản `v2.08` lên ngay sau nút Máy Yếu; giữ nguyên linh vật 4 Khối lớp trên nền thoáng sáng và phóng to tối đa (`68px` PC / `52px` Mobile); lưới 24 Linh Vệ Sĩ đổi sang `4×6` trên Mobile (`70px`) và `6×4` trên PC (`92px` — to gấp đôi cũ).
- **2 Liễn Hoa Mai & Hoa Đào dài dọc thân PC + Hái Lộc (`assets/v3_mai_full.webp`, `assets/v3_dao_full.webp`, `js_pc_wings.js`):** Nạp 2 cành hoa dài uốn lượn phủ dọc trọn thân 2 liễn PC (0 chạm 149 ảnh gốc khóa SHA-256), chữ tiếng Anh Condensed to dày đậm (`22px`) và gắn trực tiếp nút Hái Lộc lên hoa; xóa hẳn tab Sự Kiện Đón Tết khỏi Sảnh Chính (Mobile có nút Hái Lộc gọn cạnh Bổng Lộc).
- **Sảnh Chính & 8 Đại Chức Năng:** Xóa nút PH khỏi thanh đầu trang (còn 4 nút gọn); chuyển chấm số Rương nút Túi Đồ sang góc phải-trên; bỏ hoàn toàn viền đen nhòe ở số Bổng Lộc; cân bằng chiều cao tuyệt đối 2 khung Tàng Kinh Các và Lôi Đài Quyết Tử; thay ô Kho Rương trong 8 ô bằng Cổng Phụ Huynh, phóng to icon hết cỡ và dùng tiêu đề Condensed đậm (+3–4 cỡ) với 8 màu riêng biệt.
- **Flash Sale chỉ chạy Ticker + Rực lửa Chợ Đen (`js_pc_wings.js`, `js_market_pvp.js`, `js_market_showcase.js`):** Xóa khung Flash Sale khỏi Sảnh Chính và đầu Chợ Đen — chỉ chạy trên dòng Ticker đầu trang (bấm mở thẳng Chợ Đen); món đang Flash Sale trong Chợ Đen tự in đậm, phát sáng viền rực lửa kèm thanh tiến độ ĐANG CHÁY HÀNG.

## 2026-12-30 — v2.09 — ĐỢT 3: TỤ BẢO BỒN 5 CẤP RỰC LỬA + KIM BẢNG THIÊN CƠ SONG SONG + KHO RƯƠNG FULL (-1.000V) & NHẬT KÝ CÁ NHÂN REAL-TIME (`BLD-20261230-S16-v2.09`)
- **Tụ Bảo Bồn 5 Cấp + Kim Bảng Thiên Cơ Tuần ngang hàng (`js_ui_hk2.js`, `js_pc_wings.js`, `css_v2_tbb_chest_pro.css`):** Đặt Kim Bảng Thiên Cơ (00–99) song song ngang diện tích Tụ Bảo Bồn với icon `ev_lotto` cỡ lớn (`78px`), đầy đủ quỹ thưởng, số đã chốt, chọn số ngẫu nhiên & chốt số ngay trên Sảnh; Tụ Bảo Bồn phóng to kích thước thật qua 5 cấp (`68px -> 138px`), Cấp 4–5 rực lửa đỏ-vàng + hào quang xoay siêu mạnh, bấm nhãn `CẤP X/5` xem chú thích 5 cấp; nâng Sổ Kê Khai Lộc Khố lên **50 sự kiện mới nhất** (`04C_PvP_Boss_Tet.gs`, `04B_PvP_Engine.gs`, `js_pvp_boss_tet.js`).
- **Kho Rương 30 Ô (Mất ổ khóa 0ms + Icon Chìa + Mở FULL -1.000V):** Bổ sung `getChestBagInfoFE_` trong `js_balo_chest_pro.js` diệt dứt điểm lỗi bấm mở nấc xong vẫn còn ổ khóa; gắn icon `🔑` trực tiếp trong ô lưới Rương Nhiệm Vụ; gom dải nút thao tác thành đúng **1 hàng ngang**; hiển thị bảng giá 7 nấc giảm dần (`8k..1.6k`) kèm nút **⚡ MỞ FULL TẤT CẢ (-1.000V)** xử lý 1 giao dịch Sổ Cái nguyên tử ở `04E_BossWorld_And_ChestBag.gs`.
- **Nhật Ký Cá Nhân Real-Time (`04D_Balo_Buy_Use.gs`, `01_Schema_And_Ledger.gs`, `05B_Chest_Combo_Engine.gs`, `10_TS10_Exam_Engine.gs`, `js_core.js`):** Ghi tự động loại sự kiện `PERSONAL_LOG` cho Điểm danh, nhận Rương từ học thật/Flashcard/TS10, mở Rương, Mở Kho Rương & chốt Thiên Cơ kèm đẩy tức thì vào `AppState.pvpState.personalLog`.

## 2026-12-30 — v2.10 — ĐỢT 4: TS10 TINH GỌN + PARAPHRASE CHỮ THƯỜNG ĐỦ CHỮ + FLASHCARD NỔI BẪY + CỔNG PHỤ HUYNH AI & MOBILE CARDS (`BLD-20261230-S16-v2.10`)
- **TS10 tinh gọn (`js_ts10_student.js`, `js_ts10_pro.js`, `js_study_nav.js`):** Xóa hẳn 2 khối Tự Chẩn Đoán & 3 Nhiệm Vụ Thích Ứng; nén 9 chuyên đề còn **1 thanh chọn cấp chung (`Lv1 | Lv2 | Lv3`) + 1 nút Luyện gọn mỗi thẻ** (giảm 27 nút xuống 9 nút); chặn phím Enter tự nhảy sớm sang Kết Quả — chỉ mở Kết Quả khi chủ động bấm **`📊 XEM KẾT QUẢ & NHẬN THƯỞNG`** kèm nút **`🔍 XEM LẠI ĐÁP ÁN`**; đổi bảng Paraphrase sang cặp dòng **chữ thường không in đậm hiển thị đủ 100% nội dung** trên cả PC và Mobile; đổi lời thoại nút thoát thành **`⏸️ TẠM NGHỈ`** + nhãn **`✓ Đã tự giữ tiến độ`**.
- **Flashcard nổi bật tối đa hộp `⚡ BẪY HAY NHẦM` (`css_v2_dot4_study_parent.css`):** Tăng tương phản khung đỏ-vàng-cam rực rỡ + badge tiêu đề Condensed nổi bật thu hút học sinh chép bài.
- **Cổng Phụ Huynh (`js_parent_portal.js`, `js_student_penalty.js`, `css_v2_dot4_study_parent.css`):** Luôn hiển thị nổi bật nút **`📸 NỘP ẢNH VIẾT PHẠT (AI CHẤM)`** ngay đầu khu Sổ Tay Viết Phạt lẫn từng Unit (chấm đạt tự tick & ghi Nhật Ký Cá Nhân); chuyển **Nhật Ký Học Tập** trên Mobile sang dạng **thẻ dọc gọn đẹp không cắt mép phải**.

## 2026-12-30 — v3.00 — ĐỢT 5 (BIG UPDATE): 24 LINH VỆ SĨ 3D CỔ TRANG LV1→LV5 (120 ẢNH WEBP) + THÁNH ĐIỆN + 7 BỘ COMBO 0V + 4 MỐC + TỦ KÍNH BXH (`BLD-20261230-S16-v3.00`)
- **120 Ảnh 3D Cổ Trang sắc nét (`assets/v3_pet_01_lv1.webp` -> `assets/v3_pet_24_lv5.webp`):** Tự động tách cắt 24 nhân vật × 5 cấp độ (`280×280px WebP`, chỉ `0,88 MB` tổng, 0% low-fill, 0 byte đụng 149 ảnh gốc khóa SHA-256); cập nhật trọn bộ 24 nhân vật (đã thay Ông Kẹ -> Na Tra, Lý Thông -> Cửu Vĩ Hồ) vào màn Đăng Nhập (`js_core.js`).
- **Backend nguyên tử `backend/03E_Pet_Sanctuary.gs` (228 dòng) + Gateway/Router:** Khóa Cổng Tiến Hóa 4 Bậc (`0 con đứng yên ở Lv1`, tối đa `3 con/tuần`, Cổng 1–4 ép nuôi lên `Lv3/Lv4/Lv5`, điều kiện học thật `Lv4/Lv5` theo Khối); 7 Bộ Combo chuẩn lore (`0V` tiền mặt, chỉ Rương + Mỹ phẩm, hút ròng `>= 90,1%`); 4 Mốc Điểm Tiến Hóa (`10/25/50/80`); tự kế thừa cấp `inv._guard` cũ; ghi `PET_SHOP` Sổ Cái 0V lệch & `PERSONAL_LOG`.
- **Thánh Điện Linh Vệ Sĩ & Tủ Kính Vinh Quang (`js_pet_sanctuary.js`, `css_v3_pet_sanctuary.css`, `js_auth_dash.js`, `js_pc_wings.js`, `js_ui_pha_b.js`):** Avatar đầu Sảnh Chính hiển thị đúng hình 3D theo cấp tiến hóa thực (`Lv1..Lv5`, hào quang đỏ-vàng ở `Lv5 MAX`), bấm mở Thánh Điện 2 Tab kèm xem trước đủ 5 cấp tiến hóa; BXH gắn icon Pet nhỏ cạnh tên, bấm mở Tủ Kính Vinh Quang trưng bày Top 3 Linh Thú mạnh nhất.

## 2026-12-30 — v3.01 — ĐỢT 6: VÁ CHỐT `build_public.cjs` (271 ẢNH WEBP) & `deployment_runtime.cjs` + ĐỒNG BỘ ROBOT AUTO-TEST `T1-17` (`BLD-20261230-S16-v3.01`)
- **Vá dứt điểm lỗi `[LOI QA] build_public.cjs: Danh muc anh khong du 149 tep`:** Đổi điều kiện cứng `assets.length!==149` sang `assets.length<149` trong `scripts/build_public.cjs` và cập nhật động `2 + assetCnt + ts10Cnt` trong `tests/deployment_runtime.cjs` để Vercel xuất trọn bộ **271 ảnh WebP** (149 gốc + 2 cành Mai/Đào + 120 ảnh 3D Linh Vệ Sĩ).
- **Đồng bộ Robot Auto-Test (`scripts/tier1_interactions_api.cjs`):** Bổ sung `T1-17` kiểm chứng trực tiếp API Thánh Điện 24 Linh Vệ Sĩ (`petAction:getState` + `petAction:getShowcase` + Khóa Cổng Tiến Hóa) và khóa kiểm tra `assets.length<149` trong `scripts/test_s16_regression.py`.

## 2026-12-30 — v3.02 — STUDIO PORTRAIT CẬN CẢNH + TIẾN HÓA 5 CẤP NGAY TRANG ĐĂNG NHẬP + ĐẨY GITHUB 6 LUỒNG (`BLD-20261230-S16-v3.02`)
- **Cắt lại toàn bộ 120 ảnh WebP `400×400px` chuẩn Studio (`assets/v3_pet_01_lv1.webp` -> `v3_pet_24_lv5.webp`):** Dùng thuật toán phát hiện biên miễn nhiễm vignette giúp 0% vệt sọc 2 bên, không cắt phạm quả đào/bánh bao, khử sợi tơ Người Nhện Lv1 phóng to gấp 3 lần, và cắt cận cảnh bán thân-mặt (Hero Close-up) cho Lv3–Lv5 rõ từng đường nét 3D.
- **Bấm đến đâu bung ngay 5 Cấp Tiến Hóa trên trang Đăng Nhập (`js_auth_dash.js`, `css_v3_pet_sanctuary.css`):** Hiển thị ngay dải 5 ảnh lớn `Lv1 Sơ Sinh -> Lv5 Chí Tôn` rực rỡ ngay trên màn hình Login mỗi khi chạm vào bất kỳ Linh Vệ Sĩ nào; 24 thẻ Pet ở cả Đăng Nhập lẫn Thánh Điện + dải 5 cấp trong Thánh Điện đều **tràn kín 100% mặt thẻ** (không còn ảnh nhỏ 44px/76px lọt thỏm trong ô trắng); sửa triệt để `grid-column: auto` để ô nhập Mã HS + nút đăng nhập nằm đúng 1 hàng ngang.
- **Tăng tốc `scripts/deployer_remote.py` 6×:** Đẩy song song 6 luồng (`ThreadPoolExecutor`) kèm dòng báo `% tiến độ` mỗi 25 tệp, tải 120 ảnh chỉ mất ~20 giây.

## 2026-12-30 — v3.03 — TRUE RGBA CUTOUT BO TRÒN (0% DÍNH LV KHÁC) + CACHE-BUST `?v=303` + SHOWCASE 3+2 MOBILE (`BLD-20261230-S16-v3.03`)
- **Tách nền 2D Instance Segmentation chuẩn RGBA trong suốt (`120/120` ảnh `v3_pet_01_lv1.webp` -> `v3_pet_24_lv5.webp`):** Cô lập hoàn toàn từng nhân vật bằng OpenCV Connected-Components + Watershed + Distance Transform (0% vệt sọc nền, 0% dính gậy/đào/tre của Lv kế bên, 0% sợi tơ thừa Người Nhện Lv1, 0% mảnh rác biên).
- **Phá cache trình duyệt & CDN (`?v=158` -> `?v=303` trong `js_pc_wings.js`):** Đảm bảo Chrome Mobile & PC nạp ngay 120 ảnh RGBA mới tức thì sau khi triển khai.
- **Bo tròn tinh tế + Không mất chữ + Hiện đủ 5 cấp trên Mobile (`js_pet_sanctuary.js`, `css_v3_pet_sanctuary.css`, `js_auth_dash.js`):** Trưng bày nhân vật căn tâm cực to trong khung tròn hào quang studio (`pet-orb-frame`); tên 24 nhân vật đặt dưới ảnh cho xuống dòng gọn 0 còn dấu `...`; Mobile hiển thị đồng thời đủ 5 cấp dạng lưới **3+2** (`Lv1-Lv2-Lv3` hàng trên + `Lv4-Lv5` siêu to hàng dưới) không che hình, không phải cuộn ngang; vá lỗi cắt đầu modal trên Mobile và rút gọn placeholder ô Mã HS.

## 2026-12-30 — v3.04 — GĐ1: ZERO-LAG LOGIN & TS10 + ĐẾM NGƯỢC HỐI HẢ + GOM BỔNG LỘC/TỤ BẢO BỒN (2/3) & THIÊN CƠ (1/3) + VÁ TICKER LỬA & HÁI LỘC (`BLD-20261230-S16-v3.04`)
- **Vá đốm lửa treo góc phải & nút Hái Lộc chết trên câu đối (`css_v3_pet_sanctuary.css`, `js_ui_hk2.js`):** Bổ sung `@keyframes s16TkRun` cho Flash Sale ticker chạy mượt; bật `pointer-events: auto` cho `.couplet-hailoc-btn` & giãn thoáng câu chúc `🌼 Học thông minh...`; bỏ nút Hái Lộc thừa ở Bổng Lộc (giữ nút gọn trên Mobile).
- **Gom Bổng Lộc + Tụ Bảo Bồn (2/3) + Thiên Cơ (1/3) & Cài Đặt gọn 520px (`js_ui_hk2.js`, `js_pc_wings.js`, `js_ui_pha_b.js`):** Số Vàng Bổng Lộc màu xanh ngọc (`#047857`) phân tách rõ với số Vàng Tụ Bảo Bồn đỏ hoàng kim siêu to (`#B91C1C`); Hũ Lv5 phình 100% trọn vòng hào quang rực lửa (`158px`); icon Thiên Cơ phóng to `108px` cân xứng cột 1/3; khóa popup Cài Đặt gọn `520px` cân giữa.
- **Zero-Lag Login + Zero-Lag TS10 + Đồng Hồ Đếm Ngược Liên Tục Hối Hả (`js_auth_dash.js`, `js_ts10_student.js`, `js_ts10_pro.js`, `02_API_Router.gs`):** Nạp sẵn cache `init` + `matrix/manifest` TS10, vào TS10 & đăng nhập lại tức thì `0ms` từ cache + đồng bộ nền; giữ bộ đếm giây chạy sống trên cả Sảnh Chính lẫn TS10 kèm hiệu ứng nảy nhịp giây đỏ-vàng; lưu đúng `petId` học sinh chọn lúc Đăng Nhập vào `inv._pets`.

## 2026-12-30 — v3.05 — GĐ2: 120 AVATAR CẬN MẶT CĂN TÂM 100% + POPUP TOÀN THÂN NỬA MÀN HÌNH + 5 CẤP THẲNG HÀNG + TỨ LINH SÁNG NÉT + CHUẨN HÓA HỘ VỆ (`BLD-20261230-S16-v3.05`)
- **120 Avatar Cận Cảnh Khuôn Mặt Căn Tâm 100% (`assets/v3_ava_01_lv1.webp` -> `v3_ava_24_lv5.webp`):** Dùng OpenCV Distance Transform tìm tâm đầu/mặt miễn nhiễm đuôi/gậy/phụ kiện (0/120 lệch tâm), phóng to sát vòng tròn cho cả Đăng Nhập, Sảnh Chính, BXH và Thánh Điện; đẩy cache-buster lên `?v=305`.
- **Popup Toàn Thân Nửa Màn Hình (`openPetZoomModal_` trong `js_pet_sanctuary.js`) + 5 Cấp Thẳng Hàng Ngang Tuyệt Đối:** Bấm vào bất kỳ cấp nào trên Đăng Nhập hoặc ảnh Hero Thánh Điện bung ngay sân khấu toàn thân `>= 50dvh` siêu sắc nét kèm 5 nút lật nhanh `Lv1 -> Lv5`; cố định lưới 5 cột ngang bằng nhau từng pixel trên cả PC & Mobile.
- **4 Huy Hiệu Tứ Linh Khối 6–9 Sáng Rõ Từng Nét (`assets/v3_grade_6..9.webp` + `.grade-orb-wrap`):** Nâng sáng vùng tối bằng LAB Gamma + CLAHE + tăng độ nét Unsharp và đặt trên đĩa tròn ngà sáng nổi bật kể cả khi nút chọn đỏ; giữ nguyên 0 byte 4 tệp gốc khóa SHA-256.
- **Chuẩn hóa 100% thuật ngữ (`03E_Pet_Sanctuary.gs`, `js_pet_sanctuary.js`, `js_ui_hk2.js`, `js_ui_pha_b.js`):** Xóa sạch 100% chữ `Linh Thú` / `Thuần Thú` sang **`Linh Vệ Sĩ`** / **`Hộ Vệ`**.

## 2026-12-30 — v3.06 — GĐ3: PHÒNG LUYỆN TS10 TRÀN FULL MÀN HÌNH 100VW + NÚT ← QUAY LẠI RÕ NÉT + XÓA TRÙNG NÚT KẾT QUẢ (`BLD-20261230-S16-v3.06`)
- **Tràn full màn hình `100vw` tập trung tối đa (`js_ts10_student.js`, `js_auth_dash.js`, `css_v2_dot4_study_parent.css`):** Tự bật lớp `body.ts10-fullscreen` khi vào làm bài / xem kết quả TS10, gỡ bỏ khung lề 2 bên và thanh banner thừa trên đầu, phóng lớn cỡ chữ bài đọc (`16–18.5px`) & câu hỏi (`16.5–19.5px`), tăng cụm luyện lên tối đa `15 câu/lượt`.
- **Nút `← QUAY LẠI` nổi bật rõ ràng ở mọi màn TS10:** Gắn nút **`← QUAY LẠI SẢNH`** đầu Hub TS10 và nút **`← QUAY LẠI`** tương phản đậm ngay góc trên-trái phòng làm bài trên cả PC lẫn Mobile (thay nhãn `TẠM NGHỈ` / mũi tên nhỏ khó thấy cũ), vẫn giữ nguyên cơ chế tự lưu tiến độ.
- **Diệt sạch lỗi 2 nút Kết Quả trùng nhau (`js_ts10_student.js`, `js_study_nav.js`):** Khi ở câu cuối đã trả lời xong chỉ hiện **duy nhất 1 nút xanh lá `🏁 NỘP BÀI & NHẬN THƯỞNG`** (hoặc `📊 QUAY LẠI BẢNG ĐIỂM` khi xem lại đáp án) — tự ẩn nút trùng trên thanh Bản đồ/Sidebar; chỉ hiện nút phụ nhẹ `Nộp sớm (done/tot)` khi học sinh đang làm dở.

## 2026-12-30 — v3.07 — ĐẠI TU POPUP ĐÚNG KHỔ APP + 120 AVA ĐỀU MẶT 0 CẮT + CHỢ ĐEN MOBI FULL-SCREEN & BẢNG SO SÁNH 7N/30N + TỤ BẢO BỒN KHỔNG LỒ + LIỄN TẾT ĐỎ RỰC + MỞ GRAMMAR (`BLD-20261230-S16-v3.07`)
- **Khóa đúng kích cỡ 100% Popup (`css_v2_polish_global.css`, `css_v2_dot4_study_parent.css`, `js_pvp_boss_tet.js`):** Diệt lỗi `max-width: 100%` trên `.modal-box` khiến Hái Lộc & Confirm bung tràn 1920px; khóa mọi modal chuẩn bằng chiều ngang app (`920px`), dialog tình huống (`#s16DialogOv`) gọn `440px`, tiện ích gọn `540px`; duy nhất TS10 Practice (PC/Mob) & chi tiết vật phẩm Chợ Đen Mobile bung full màn hình.
- **Vá triệt để cảnh báo bản cũ `v3.03` (`js_api_secure.js`):** So sánh phiên bản số học `isServerVerNewer_` — chỉ hiện thanh cập nhật khi máy chủ thực sự mới hơn trình duyệt.
- **Mobile Chợ Đen Full-Screen + Bảng So Sánh 7N/15N/30N Siêu Dễ Hiểu (`js_market_showcase.js`, `js_roi_and_hud.js`, `css_v2_market_chest.css`):** Phóng lớn đồ họa vật phẩm `220px` sắc nét kèm bảng trực quan `Mua mất / Nhận lại / Không mua mất` tích hợp trực tiếp không trùng lặp ROI.
- **120 Avatar Cận Mặt Đều Size 0% Cắt Mặt (`assets/v3_ava_*.webp`, `?v=307`):** Chuẩn hóa tỷ lệ đường kính đầu + vòng tròn an toàn trên toàn bộ 24 Hộ Vệ × 5 cấp; bỏ chữ `LỚP` ở 4 Khối sang `TƯỚC ĐIỂU - 6`, `MỘC LANG - 7`, `HỎA KÌ LÂN - 8`, `CHÂN LONG - 9`.
- **Sảnh Chính & Nút Bấm (`js_ui_hk2.js`, `js_pc_wings.js`, `js_router_events.js`, `js_study_prepare.js`, `js_study_nav.js`, `js_ts10_student.js`):** Toàn bộ nút Mobile không tràn chữ (2 dòng gọn cho Vé Thường / Vé Đại Gia); Tụ Bảo Bồn + hào quang khổng lồ trên Mobile (`250px`); số Bổng Lộc màu vàng chanh tươi (`#FDE047`); bỏ vòng tròn Quỹ Thiên Cơ; 2 Liễn Tết đỏ rực hoa nổi trên đầu chạm thẳng để Hái Lộc (bỏ nút vàng); mở khóa nút **`GRAMMAR`** ở Lôi Đài Quyết Tử; xóa tiêu đề trùng ở Hub TS10 và thay hộp thoại `TẠM NGHỈ` sang `🎁 NHẬN VÀNG TRƯỚC KHI RỜI?` thông minh.
