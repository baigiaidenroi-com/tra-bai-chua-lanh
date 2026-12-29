# CODE MAP — TRẢ BÀI CHỮA LÀNH S16 (V16.15.10-AUDIT-R2)
Build: `BLD-20261226-S16-AUDIT-R2` · Tổng: 31 Backend `.gs` + 31 Frontend `.js` + 2 Frontend `.css` + 149 WebP Assets (100% module `<= 420` dòng)

## 1. Kiến trúc SSOT (Single Source of Truth)
- **Cổng API duy nhất:** `backend/00C_Audit_Gateway.gs` (`S16Gateway.dispatch`) — kiểm tra kiểu dữ liệu, phân loại `readCommands`, khóa `exclusive` theo `effGrade`, khóa `revealSecret`, chặn `dedupeDrive`/`promoteLive`, kiểm soát `amount` âm riêng cho `adminAction:adminGold`.
- **Trung tâm Xác thực:** `backend/00A_Audit_Security.gs` (`S16Security`) — `T11` vào thẳng qua `adminStamp()` (không mật khẩu, vẫn dùng token 48-hex TTL 2h), `T1/T2` vào thẳng & tự duyệt PIN Phụ Huynh, học sinh thật giữ bắt buộc mã đăng nhập >= 8 ký tự & PIN >= 6 ký tự; `verifyVaultPassword` bảo vệ ghi/xóa Két Sắt.
- **Sổ Cái 1 cửa:** `backend/01_Schema_And_Ledger.gs` (`Ledger.commitInternal_`) — WAL `AUDIT_LEDGER` bên trong `CoreHub.withGradeLock`.
- **Chấm điểm máy chủ:** `backend/03C_Server_Assessment.gs` (`S16Assessment`) — chụp đề bất biến (`keepOrder`/`spyOrderKeys`), ghi nhận Upsale nóng (`recordUpsale`) và chấm 100% tại server.

## 2. Bản đồ tệp Backend (31 tệp `.gs`)
| Tệp | Số dòng | Giới hạn |
| :--- | :---: | :---: |
| `backend/00A_Audit_Security.gs` | 129 | <= 420 |
| `backend/00B_Audit_Operations.gs` | 60 | <= 420 |
| `backend/00C_Audit_Gateway.gs` | 138 | <= 420 |
| `backend/00_Core_Hub.gs` | 391 | <= 420 |
| `backend/01A_Schema_Manager.gs` | 163 | <= 420 |
| `backend/01_Schema_And_Ledger.gs` | 264 | <= 420 |
| `backend/02_API_Router.gs` | 372 | <= 420 |
| `backend/03B_Economy_VIP_Perks.gs` | 378 | <= 420 |
| `backend/03C_Server_Assessment.gs` | 152 | <= 420 |
| `backend/03_Study_And_Revenge.gs` | 417 | <= 420 |
| `backend/04B_PvP_Engine.gs` | 405 | <= 420 |
| `backend/04C_PvP_Boss_Tet.gs` | 419 | <= 420 |
| `backend/04D_Balo_Buy_Use.gs` | 160 | <= 420 |
| `backend/04_Rules_Catalog.gs` | 288 | <= 420 |
| `backend/05B_Chest_Combo_Engine.gs` | 408 | <= 420 |
| `backend/05_Community_Recovery.gs` | 361 | <= 420 |
| `backend/06_Reports_Zalo_Word.gs` | 398 | <= 420 |
| `backend/07B_Deploy_HK2_Cron.gs` | 268 | <= 420 |
| `backend/07C_Migration_Sandbox.gs` | 321 | <= 420 |
| `backend/07D_Secret_Vault.gs` | 261 | <= 420 |
| `backend/07E_Sheet_Beautifier.gs` | 355 | <= 420 |
| `backend/07F_Audit_Admin_Tools.gs` | 27 | <= 420 |
| `backend/07_Admin_Cockpit.gs` | 256 | <= 420 |
| `backend/08B_AI_Vocab_Tools.gs` | 125 | <= 420 |
| `backend/08C_Beta_Lab_Bug_Checkpoint.gs` | 357 | <= 420 |
| `backend/08D_Full_Demo_Seed.gs` | 397 | <= 420 |
| `backend/08E_Error_Telemetry.gs` | 277 | <= 420 |
| `backend/08F_Checkpoint_Integrity.gs` | 86 | <= 420 |
| `backend/08_Visual_Sim_6Students.gs` | 351 | <= 420 |
| `backend/09B_Student_Penalty_Submit.gs` | 369 | <= 420 |
| `backend/09_Penalty_And_VisionAI.gs` | 411 | <= 420 |

## 3. Bản đồ tệp Frontend (33 tệp `.js` / `.css`)
| Tệp | Số dòng | Giới hạn |
| :--- | :---: | :---: |
| `frontend/css_theme.css` | 418 | <= 420 |
| `frontend/css_v15_addons.css` | 172 | <= 420 |
| `frontend/js_admin_mig_ui.js` | 179 | <= 420 |
| `frontend/js_admin_penalty.js` | 374 | <= 420 |
| `frontend/js_admin_penalty_tools.js` | 131 | <= 420 |
| `frontend/js_admin_rules_sim.js` | 399 | <= 420 |
| `frontend/js_admin_suite.js` | 286 | <= 420 |
| `frontend/js_admin_vault.js` | 195 | <= 420 |
| `frontend/js_api_secure.js` | 58 | <= 420 |
| `frontend/js_auth_dash.js` | 401 | <= 420 |
| `frontend/js_balo_actions.js` | 266 | <= 420 |
| `frontend/js_balo_vltk.js` | 319 | <= 420 |
| `frontend/js_beta_bug_ui.js` | 202 | <= 420 |
| `frontend/js_chest_ui.js` | 288 | <= 420 |
| `frontend/js_combo_guide.js` | 196 | <= 420 |
| `frontend/js_core.js` | 374 | <= 420 |
| `frontend/js_economy_ui.js` | 372 | <= 420 |
| `frontend/js_flight_log.js` | 269 | <= 420 |
| `frontend/js_item_encyclopedia.js` | 397 | <= 420 |
| `frontend/js_item_guides_v158.js` | 327 | <= 420 |
| `frontend/js_market_pvp.js` | 339 | <= 420 |
| `frontend/js_parent_portal.js` | 222 | <= 420 |
| `frontend/js_parent_social.js` | 135 | <= 420 |
| `frontend/js_pc_wings.js` | 262 | <= 420 |
| `frontend/js_preview_mode.js` | 114 | <= 420 |
| `frontend/js_pvp_boss_tet.js` | 294 | <= 420 |
| `frontend/js_router_events.js` | 414 | <= 420 |
| `frontend/js_storage_safe.js` | 15 | <= 420 |
| `frontend/js_student_penalty.js` | 184 | <= 420 |
| `frontend/js_study_exam.js` | 392 | <= 420 |
| `frontend/js_study_prepare.js` | 37 | <= 420 |
| `frontend/js_telemetry_ui.js` | 163 | <= 420 |
| `frontend/js_ui_hk2.js` | 385 | <= 420 |

## Cập Nhật Bản Đồ Mã Nguồn Final V3 (29/12/2026)
<!-- FINAL-V3-CODEMAP -->
- Tổng quy mô chuẩn hóa: 35 tệp `backend/*.gs` (`<= 420L`) + 37 tệp `frontend/*` (`<= 420L`) + 15 tệp `scripts/*.py` (`<= 420L`) + 149 ảnh `assets/*.webp` + 11 tệp `data/ts10/*.json`.
- Bộ 1-Click Auto-Deployer V3.0: `scripts/setup_wizard.py`, `scripts/deployer_pack.py`, `scripts/deployer_remote.py`, `scripts/auto_deployer.py`, `scripts/s16_1click_deployer.py`.
