#!/usr/bin/env python3
"""TRẢ BÀI CHỮA LÀNH S16 V14.3-STRICT — Persistent Regression & Visual Lock Suite (Gate 9)."""
import hashlib, json, os, py_compile, re, sys
if hasattr(sys.stdout, 'reconfigure'):
    try: sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    except Exception: pass
if hasattr(sys.stderr, 'reconfigure'):
    try: sys.stderr.reconfigure(encoding='utf-8', errors='replace')
    except Exception: pass

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXPECTED_CSS_SHA256 = "ec042894ffd756a50fabf524db2e97dcc5066cf11cdb3c1f46fbfceb21b8566b"
EXPECTED_CSS_ADDONS_SHA256 = "bf042676eb0df91173b56b876e429039981cb2555be78a0d0169b695a2549088"


def main() -> int:
    # T1: Compile all Python scripts cleanly
    py_cnt = 0
    for fn in sorted(os.listdir(os.path.join(BASE, "scripts"))):
        if fn.endswith(".py"):
            py_compile.compile(os.path.join(BASE, "scripts", fn), doraise=True)
            py_cnt += 1
    assert py_cnt >= 3, f"Expected >= 3 scripts, got {py_cnt}"

    # T2: Neo-Brutalism + Tụ Bảo Bồn SVG CSS Visual Lock
    css_sha = hashlib.sha256(open(os.path.join(BASE, "frontend/css_theme.css"), "rb").read()).hexdigest()
    assert css_sha == EXPECTED_CSS_SHA256, f"T2 CSS LOCK FAILED: {css_sha} != {EXPECTED_CSS_SHA256}"

    # T3: Compiled sandbox.html (SANDBOX) & index.html (LIVE) parity + synced V16.14.3-STRICT version
    sb = open(os.path.join(BASE, "sandbox.html"), encoding="utf-8").read()
    lv = open(os.path.join(BASE, "index.html"), encoding="utf-8").read()
    assert "ENV_MODE: 'SANDBOX'" in sb and "CLIENT_VERSION: 'v3.23'" in sb, "T3 sandbox.html invalid ENV/Version"
    assert "ENV_MODE: 'LIVE'" in lv and "CLIENT_VERSION: 'v3.23'" in lv, "T3 index.html invalid ENV/Version"
    assert "ENV_MODE: 'SANDBOX'" not in lv, "T3 index.html leaked SANDBOX mode!"

    # T4: Simulate promoteSandboxToLive_ JS regex on real sandbox.html -> MUST convert to LIVE!
    sim_live = re.sub(r"ENV_MODE\s*:\s*['\"]SANDBOX['\"]", "ENV_MODE: 'LIVE'", sb.replace("__ENV_MODE__", "LIVE"))
    assert "ENV_MODE: 'LIVE'" in sim_live and "ENV_MODE: 'SANDBOX'" not in sim_live, "T4 promoteLive simulation failed!"

    # T5: Housekeeping 2am protects PENALTY_SUBMIT (45d + UNREAD_ADMIN) & VocabBank write uses withGradeLock!
    b07b = open(os.path.join(BASE, "backend/07B_Deploy_HK2_Cron.gs"), encoding="utf-8").read()
    nightly = b07b[b07b.index('function cronNightlyHousekeeping2am'):b07b.index('function cronBuildDailyErrorDigest1am')]
    assert 'KEEP_ALL' in nightly and 'deleteRows' not in nightly and 'clearContents' not in nightly, 'T5 destructive cron retention regression!' 
    assert "withGradeLock(g, function () { var dstBank" in b07b, "T5 VocabBank lock guard missing!"

    # T6: 00_Core_Hub.gs & 02_API_Router.gs expose SHEET_NAMES & auditProperties!
    b00 = open(os.path.join(BASE, "backend/00_Core_Hub.gs"), encoding="utf-8").read()
    b02 = open(os.path.join(BASE, "backend/02_API_Router.gs"), encoding="utf-8").read()
    assert "SHEET_NAMES" in b00 and "function auditProperties()" in b00, "T6 CoreHub SSOT/auditProperties missing!"
    assert "params.cmd === 'auditProperties'" in b02, "T6 Router auditProperties route missing!"

    # T7: HK2 Unit 1-6 Review-Only (0V), BXH Anti-Double-Reward & Pending Rules Group
    b03 = open(os.path.join(BASE, "backend/03_Study_And_Revenge.gs"), encoding="utf-8").read()
    b04 = open(os.path.join(BASE, "backend/04_Rules_Catalog.gs"), encoding="utf-8").read()
    b06 = open(os.path.join(BASE, "backend/06_Reports_Zalo_Word.gs"), encoding="utf-8").read()
    assert "isReviewOnlyUnit_" in b03 and "REVIEW_FLASHCARD" in b03 and "REVIEW_TEST" in b03, "T7 Unit 1-6 Review-Only guard missing!"
    assert "G0_HK2_PENDING" in b04 and "VIP1_COST" in b04 and "TET_EVENT_ON" in b04, "T7 HK2 Rules Catalog missing!"
    assert "Math.max(totals[u.id] || 0, amt)" in b06, "T7 BXH anti-double-reward missing!"

    # T8: Anti-false-kick (deviceId + Quiet Exam) & Safe Tab-Away threshold (4.5s + checking guard)
    jc = open(os.path.join(BASE, "frontend/js_core.js"), encoding="utf-8").read()
    je = open(os.path.join(BASE, "frontend/js_study_exam.js"), encoding="utf-8").read() + open(os.path.join(BASE, "frontend/js_study_prepare.js"), encoding="utf-8").read()
    assert "deviceId" in jc and "isBusyInStudyScreen" in jc and "kickStrikes" in jc, "T8 Anti-false-kick missing in js_core.js!"
    assert "TAB_AWAY_MIN_SEC" in je and "ex.checking" in je and "ex.isReviewOnly" in je, "T8 Safe tab-away guard missing!"

    # T9: Phase 2 Economy Engine (VIP 1-3, Flash Sale, Dai Xa, 4 Upsales, NickSwap 0-cash-refund, Auction)
    b03b = open(os.path.join(BASE, "backend/03B_Economy_VIP_Perks.gs"), encoding="utf-8").read()
    jeco = open(os.path.join(BASE, "frontend/js_economy_ui.js"), encoding="utf-8").read()
    assert "calcShopPrice" in b03b and "buyVip" in b03b and "claimNickSwap" in b03b and "adminSettleAuction" in b03b, "T9 EconomyS16 missing!"
    assert "handleEconomyClick" in jeco and "openNickSwapModal" in jeco and "openAdminPerksModal" in jeco, "T9 js_economy_ui.js missing!"

    # T10: Linh Ve Si +-5%, Linh Dan Tu Khi 25m (no Farm inflation), & 3 in-exam Hot Upsales
    assert "elixirUntil" in b03 and "petDelta" in b03 and "boostDate" not in b03, "T10 Elixir/Pet upgrade missing or old Farm inflation still present!"
    assert "UPSALE_TIME" in je and "UPSALE_COMBO" in je and "UPSALE_SHIELD" in je, "T10 In-exam Hot Upsales missing!"

    # T11: Phase 3 Boss World Treasury, 2-Tier Raid, Peace Shield HP, Armor Break, Spy 2-Way & Tet Event
    b04b = open(os.path.join(BASE, "backend/04B_PvP_Engine.gs"), encoding="utf-8").read()
    b04c = open(os.path.join(BASE, "backend/04C_PvP_Boss_Tet.gs"), encoding="utf-8").read()
    jpbt = open(os.path.join(BASE, "frontend/js_pvp_boss_tet.js"), encoding="utf-8").read()
    assert "startBossRaid" in b04c and "submitBossRaid" in b04c and "buyPeace" in b04c and "castArmorBreak" in b04c and "spyCheck" in b04c and "startTetHaiLoc" in b04c, "T11 BossTetPvpS16 missing!"
    assert "handleBossTetClick" in jpbt and "queueOrShowPvpAlerts" in jpbt and "openPublicTreasuryModalLive" in jpbt, "T11 js_pvp_boss_tet.js missing!"

    # T12: Quiet Exam Mode for SOS Alerts & Live Treasury Hook on Ledger
    b01 = open(os.path.join(BASE, "backend/01_Schema_And_Ledger.gs"), encoding="utf-8").read()
    assert "BossTetPvpS16.onLedgerExpense" in b01, "T12 Ledger->Treasury auto-feed missing!"
    assert "isBusyInStudyScreen()" in jpbt and "pendingAlerts" in jc, "T12 Quiet Exam Alert Queue missing!"

    # T13: Self-Healing CoreHub.getGradeSS / extractSheetId_ (prevents Illegal spreadsheet id when URL pasted in Sheet_ID)
    assert "extractSheetId_" in b00 and "AUTO-HEAL" in b00, "T13 CoreHub self-healing getGradeSS missing!"

    # T14: Phase 4 Migration Center (Dry-Run 0-write, Auto A-Z, 3-Stage Amnesty Quest, 100% Real-to-Sandbox 8 Personas)
    b07c = open(os.path.join(BASE, "backend/07C_Migration_Sandbox.gs"), encoding="utf-8").read()
    jmig = open(os.path.join(BASE, "frontend/js_admin_mig_ui.js"), encoding="utf-8").read()
    assert "dryRunAuditGrade" in b07c and "migrateGradeAutoAZ" in b07c and "mirrorRealToSandbox" in b07c and "processHk2AmnestyQuest" in b07c, "T14 MigrationS16 missing!"
    assert "renderMigrationCenterHtml" in jmig and "renderRealPersonasPanelHtml" in jmig and "handleMigrationClick" in jmig, "T14 js_admin_mig_ui.js missing!"

    # T15: Phase 5 5-Layer Cache Purge (vercel.json + S16_EPOCH_BOOT + EpochGuard) & 1-Click Bat
    vj = open(os.path.join(BASE, "vercel.json"), encoding="utf-8").read()
    bat = open(os.path.join(BASE, "2_CAP_NHAT_1_CLICK.bat"), encoding="utf-8").read()
    uploader = open(os.path.join(BASE, 'scripts/push_review.py'), encoding='utf-8').read()
    assert "no-store" in vj and "auto_deployer.py" in bat and "refs/heads/" in uploader and "--force" not in uploader, "T15 review-only upload or cache missing!"
    assert "S16_EPOCH_BOOT" in b00 and "EpochGuard" in jc, "T15 S16_EPOCH_BOOT/EpochGuard missing!"

    # T16: Phase 5 Bug Bounty 1-Tap, Beta 16 Coverage, Unlimited Drive Checkpoints & Lab 48 Scenarios
    b08c = open(os.path.join(BASE, "backend/08C_Beta_Lab_Bug_Checkpoint.gs"), encoding="utf-8").read()
    jbeta = open(os.path.join(BASE, "frontend/js_beta_bug_ui.js"), encoding="utf-8").read()
    assert "submitBugReport" in b08c and "reviewBugReport" in b08c and "createDriveCheckpoint" in b08c and "restoreDriveCheckpoint" in b08c and "getBetaCoverageBoard" in b08c and "runSimChunkV10" in b08c, "T16 BetaOpsS16 missing!"
    assert "openBugReportModal" in jbeta and "renderBetaCoverageHtml" in jbeta and "renderCacheAndCheckpointHtml" in jbeta, "T16 js_beta_bug_ui.js missing!"

    # T17: Re-entrant withGradeLock prevents self-deadlock on mirrorRealToSandbox -> saveGradeConfig
    assert "_heldLocks" in b00 and "if (_heldLocks.__script) return fn();" in b00, "T17 re-entrant withGradeLock missing!"
    assert "return CoreHub.withGradeLock('SANDBOX'" not in b07c, "T17 premature return in mirrorRealToSandbox!"
    # T18: Black-Box Flight Recorder (js_flight_log.js) + 48/48 resilient vocab/perk fixes
    jfl = open(os.path.join(BASE, "frontend/js_flight_log.js"), encoding="utf-8").read()
    b04b = open(os.path.join(BASE, "backend/04B_PvP_Engine.gs"), encoding="utf-8").read()
    b04c = open(os.path.join(BASE, "backend/04C_PvP_Boss_Tet.gs"), encoding="utf-8").read()
    assert "S16FlightLog" in jfl and "downloadTxt" in jfl and "unhandledrejection" in jfl, "T18 Flight Recorder missing!"
    assert "PENDING_TEACHER" in b08c and "artisan" in b04c, "T18 Lab 48 resilient fixes missing!"
    # T19: Secret Vault (07D_Secret_Vault.gs + js_admin_vault.js) + EXP countdown + admin guard
    b07d = open(os.path.join(BASE, "backend/07D_Secret_Vault.gs"), encoding="utf-8").read()
    jv = open(os.path.join(BASE, "frontend/js_admin_vault.js"), encoding="utf-8").read()
    assert "SecretVaultS16" in b07d and "S16_VAULT_META_JSON" in b07d and "getExpiryAlerts" in b07d and "testGitHubToken" in b07d, "T19 SecretVaultS16 missing!"
    assert "renderSecretVaultHtml" in jv and "renderVaultTopAlertBannerHtml" in jv and "vaultTestAi" in jv and "revealSecret" not in jv, "T19 js_admin_vault.js R2 vault lock missing!"
    assert "mode === 'vaultAction'" in b02 and "s16DenyIfNotAdmin_" in b02, "T19 vaultAction admin guard missing!"
    # T20: V10.5-SCALE optimizations (0-Sheet Heartbeat, Chunked Bank Cache, 5-col countPastAttempts, Logs Archive, AI Key Pool rotation)
    b01 = open(os.path.join(BASE, "backend/01_Schema_And_Ledger.gs"), encoding="utf-8").read()
    b03 = open(os.path.join(BASE, "backend/03_Study_And_Revenge.gs"), encoding="utf-8").read()
    b04b = open(os.path.join(BASE, "backend/04B_PvP_Engine.gs"), encoding="utf-8").read()
    b04c = open(os.path.join(BASE, "backend/04C_PvP_Boss_Tet.gs"), encoding="utf-8").read()
    b07b = open(os.path.join(BASE, "backend/07B_Deploy_HK2_Cron.gs"), encoding="utf-8").read()
    b09 = open(os.path.join(BASE, "backend/09_Penalty_And_VisionAI.gs"), encoding="utf-8").read()
    assert "S16_ALFLAG_" in b02 and "S16_ALFLAG_" in b04c, "T20 0-Sheet Heartbeat flag missing!"
    assert "S16_INIT_" in b02 and "S16_BK_" in b02 and "putAll" in b02, "T20 Init/Chunked Bank cache missing!"
    assert "S16_ATTD_" in b01 and "S16_TAXD_" in b01, "T20 Lock-free Attendance/Tax cache missing!"
    assert "getRange(2, 3, lr - 1, 5)" in b03 and "KEEP_ALL" in b07b, "T20 Fast submitTest / Logs archive missing!"
    assert "getAiKeyPool" in b07d and "callGeminiWithPool_" in b09, "T20 Multi-Key AI rotation missing!"
    # T21: V10.7-TURBO Zero-Lag Login (prewarmGradeInit, loginFast, T11 skip loginSync, parallel Admin, optional TU_HUYET_GATE_ON=0)
    b04 = open(os.path.join(BASE, "backend/04_Rules_Catalog.gs"), encoding="utf-8").read()
    b07 = open(os.path.join(BASE, "backend/07_Admin_Cockpit.gs"), encoding="utf-8").read()
    jad = open(os.path.join(BASE, "frontend/js_auth_dash.js"), encoding="utf-8").read()
    jas = open(os.path.join(BASE, "frontend/js_admin_suite.js"), encoding="utf-8").read()
    assert "s16ApiLoginFast_" in b02 and "sid === 'T11'" in b02, "T21 loginFast / T11 fast-path missing!"
    b06 = open(os.path.join(BASE, "backend/06_Reports_Zalo_Word.gs"), encoding="utf-8").read()
    assert "TU_HUYET_GATE_ON" in b04 and "S16_COCKPIT_V1" in b07 and "tid === 'ALL' && st !== 'ACTIVE'" in b07 and "g !== 'SANDBOX' && st !== 'ACTIVE'" in b06, "T21 TU_HUYET_GATE_ON / Cockpit cache / SIM fix missing!"
    assert "prewarmGradeInit" in jad and "_pvpPromise" in jad and "Promise.all(tasks)" in jas, "T21 FE Zero-Lag login missing!"
    # T22: V10.8-DEMO (No cfgApi on Login, 5 slim icon buttons, Old-App 2-step Arena, HK2=Unit 7, 08D_Full_Demo_Seed)
    b08d = open(os.path.join(BASE, "backend/08D_Full_Demo_Seed.gs"), encoding="utf-8").read()
    jse = je
    assert "seedFullDemoAllStages" in b08d and "SEMESTER_START_UNIT', 7" in b08d, "T22 08D_Full_Demo_Seed missing!"
    assert 'data-act="cfgApi"' not in jad, "T22 LINK API leaked onto Login screen!"
    assert "TÀNG KINH CÁC" in jse and "LÔI ĐÀI QUYẾT TỬ" in jse and "pickArenaChoice" in jse, "T22 Old-App 2-step Arena UI missing!"
    # T23: V10.9-SAFE (Permanent USERPROFILE .bat, Full-Screen Black Skull Kick, Safe Non-Destructive Demo Seed)
    assert "Downloads" not in uploader and ".s16_gh_config" not in uploader and "verified_sources" in uploader, "T23 unsafe source/token selection!"
    assert "showSkullKickOverlay" in jad and "☠️" in jad and "s16_dev_id" in jc, "T23 Full-Screen Skull Kick or s16_dev_id preserve missing!"
    assert "seedFullDemoAllStages(resetSims)" in b08d and "existingSims" in b08d, "T23 Safe non-destructive Demo Seed missing!"
    # T24: V11.0-UX (Inline Home SOS, SVG Header + Balo Count, EN-First Flashcard + Royal Frame, PC Alt+Tab, Sell-Back Anti-Arbitrage)
    b03b2 = open(os.path.join(BASE, "backend/03B_Economy_VIP_Perks.gs"), encoding="utf-8").read()
    jmk = open(os.path.join(BASE, "frontend/js_market_pvp.js"), encoding="utf-8").read()
    jbt = open(os.path.join(BASE, "frontend/js_pvp_boss_tet.js"), encoding="utf-8").read()
    jps = open(os.path.join(BASE, "frontend/js_parent_social.js"), encoding="utf-8").read()
    jrt = open(os.path.join(BASE, "frontend/js_router_events.js"), encoding="utf-8").read()
    assert "sellBaloItem" in b03b2 and "SHOP_SELL" in b03b2, "T24 Anti-Arbitrage sellBaloItem missing!"
    assert "renderHomeSosBannerHtml" not in jbt and "flushPendingPvpAlerts" not in jbt and "dismissHomeSos" in jbt, "T24 R2 orphan SOS functions must be deleted!"
    assert "countBaloItems" in jad and "svgIcon_" in jad, "T24 Crisp SVG icons + Balo badge missing!"
    assert "TIẾNG ANH •" not in jse and "NGHĨA TIẾNG VIỆT &amp; GHI NHỚ" not in jse and "hasFocus" in jse and "buildStudyFrameHead_" in jse, "T24 Clean EN-first Flashcard / Royal Frame / PC Alt+Tab missing!"
    jbl_t24 = open(os.path.join(BASE, "frontend/js_balo_vltk.js"), encoding="utf-8").read()
    assert 'data-acc="UK"' in jps and "sellBaloItem" in jbl_t24 and ">XEM<" in jmk, "T24 Hộp Ký Ức UK/US or Chợ Đen XEM/Sell missing!"

    # T25: Deep-Dive Anti-Zombie Hình Bộ + Clean Security_Status (`PARTIAL` vs `ABORT`) + Proper Surrender UI + TAB_WARN Penalty
    b09 = open(os.path.join(BASE, "backend/09_Penalty_And_VisionAI.gs"), encoding="utf-8").read()
    assert "secStatus = 'PARTIAL'" in b03 and "actType === 'TEST_L1' && errItems.length" in b03, "T25 Flashcard PARTIAL or L1-only BB guard missing!"
    assert "actL !== 'FLASHCARD'" in b06 and "finishExamSession(true)" in jrt, "T25 Radar ABORT filter or UI Surrender logging missing!"
    assert "sc9 !== 'SURRENDER' && sc9 !== 'ABORT'" in b09, "T25 TAB_WARN penalty guard missing!"
    # T26: V11.1-FINAL (TAX_MIN_WORDS=5, Vietnamese Col O Security_Status + secCode/secLabel, KICKED_2DEV, Pre-check Revenge limit, Sheet Guides + CHU_THICH_TRA_CUU)
    assert "TAX_MIN_WORDS: 5" in open(os.path.join(BASE, "backend/01A_Schema_Manager.gs"), encoding="utf-8").read() and "'TAX_MIN_WORDS', 'Số từ tồn bắt đầu thu Thuế', 'num', 5" in b04, "T26 TAX_MIN_WORDS=5 missing!"
    assert "secCode" in b00 and "secLabel" in b00 and "Hủy bài (Rời tab 3x)" in b00 and "Bị đá (2 thiết bị)" in b00, "T26 Vietnamese Security_Status labels missing!"
    assert "installSheetGuides" in b08d and "CHU_THICH_TRA_CUU" in b08d, "T26 Sheet Guides & Legend tab missing!"
    assert "usedRevToday" in jmk and "kicked2Dev" in jad, "T26 Revenge pre-check or mid-exam 2-dev kick log missing!"
    # T27: Login vs Dashboard Header Isolation (prevents avIcon/baloCnt leaking into renderLoginScreen)
    lg_blk = jad[jad.index("function renderLoginScreen"):jad.index("function openApiUrlModal")]
    ds_blk = jad[jad.index("function renderDashboardScreen"):jad.index("function showSkullKickOverlay")]
    assert "avIcon" not in lg_blk and "baloCnt" not in lg_blk and "cfgApi" not in lg_blk, "T27 Dashboard var leaked into renderLoginScreen!"
    assert "s16TopBaloBtn" in ds_blk and "dockIc('ic_balo'" in ds_blk, "T27 Dashboard missing crisp WebP icons + Balo count!"
    # T28: V11.2-POLISH (2-Col News+SOS, Clean 5-Tab Chợ Đen, Optimistic 0ms Buy, Shimmering VIP Crest + Celebrate, LITE Info Popup, Per-line WF meaning)
    jhk2 = open(os.path.join(BASE, "frontend/js_ui_hk2.js"), encoding="utf-8").read()
    assert "news-sos-grid" in jhk2 and "SOS LIVE &amp; MẬT ÁN" in jhk2 and "CHI TIẾT &amp; DEMO" not in jhk2, "T28 2-Col News+SOS or leftover DEMO text!"
    assert "openVoLamHubModal" in jmk and "getDailyBoughtCntFE" in jmk and ">KHÔNG GIỚI HẠN<" not in jmk, "T28 Clean 5-Tab Chợ Đen or LIMIT-only notes!"
    assert "runOptimisticShopBuy" in jeco and "showVipCelebrateOverlay" in jeco, "T28 Optimistic 0ms Buy or VIP Celebrate missing!"
    assert "openLiteModeInfoModal" in jbt and "vip-crest-" in jad, "T28 LITE Info modal or Shimmering VIP Crest missing!"
    # T29: V12.0-HYPER (Smart 3-Deal Flash Sale, Strict VIP Lock, 1/day Hái Lộc, Top 3 Raid Winners, 3-Line Ticker, Tết Couplets, 0ms PIN 123 & VK DEL/BACK)
    b04b = open(os.path.join(BASE, "backend/04B_PvP_Engine.gs"), encoding="utf-8").read()
    b04c = open(os.path.join(BASE, "backend/04C_PvP_Boss_Tet.gs"), encoding="utf-8").read()
    assert "getFlashDealsForSlot_" in b03b2 and "curV.tier >= metaV.tier" in b03b2, "T29 Smart Flash Sale or Strict VIP lock missing!"
    assert "haiLocDoneToday" in b04b and "recentWinners" in b04b and "winnerName: me.name" in b04c, "T29 1/day Hái Lộc or Top 3 Raid Winners missing!"
    assert "pin === '123'" not in b02 and "S16Security.parentPin" in b02 and "tuHuyetByUnit" in b06, "T29 PIN bypass or Per-Unit Top Mistakes regression!"
    assert "renderTetCoupletsSideHtml" in jhk2 and "SỔ KÊ KHAI LỘC KHỐ" in jhk2 and "ĐANG SỞ HỮU" in jhk2, "T29 Tết Couplets / Fun Treasury / VIP Lock UI missing!"
    assert "handleVkPress_" in jrt and "pointerdown" in jrt and "_promotingSpy" in jrt, "T29 Pro 0ms VK or Anti-Double Spy Promote missing!"
    # T30: V12.1-ULTIMATE (recentLogs sync fixes L1 loop, PC blur Anti-Cheat, Combo Gold FX, VIP Tier Gating + PEACE_14D + Gift Friend, Animated Chest + Visual Lotto Stubs + Ghost Quiz + 3-Tier 10-Buyer Ticker)
    b05 = open(os.path.join(BASE, "backend/05_Community_Recovery.gs"), encoding="utf-8").read()
    assert "giftItemToFriend" in b03b2 and "minVip: 3" in b03b2 and "PEACE_14D" in b04c, "T30 VIP Tier Gating / PEACE_14D / Gift Friend missing!"
    assert "LOTTO_DRAW" in b05 and "ghostWords" in b04b and "openVipChest" in open(os.path.join(BASE, "backend/05B_Chest_Combo_Engine.gs"), encoding="utf-8").read(), "T30 VIP Chest / Lotto Draw / Ghost Words missing!"
    assert "AppState.recentLogs.unshift" in jse and "isDesk" in jse and "hasFocus" in jse and "🔥 CHÁY COMBO" in jse, "T30 recentLogs fix / PC blur Anti-Cheat / Combo FX missing!"
    assert "openGiftItemModal" in jeco and "buildNewChestAndLottoHtml" in jmk and "runNewChestAnimStage_" in open(os.path.join(BASE, "frontend/js_chest_ui.js"), encoding="utf-8").read(), "T30 Animated Chest / Gift Modal / Visual Lotto Stubs missing!"
    # T31: V12.2-MOBILE (Delayed Surprise Ghost Quest 2..5 Logins + Pro Mobile 2-Row Header, 6-Button Dock, Mai/Đào Mobile Arch, 4x2 App Tiles & 1-Col Stack)
    assert "triggerAtLogin" in b03b2 and "tickGhostLogins" in b04b and "tickGhostLogins" in b02, "T31 Delayed Ghost Quest 2..5 logins missing!"
    jpw_t31 = open(os.path.join(BASE, "frontend/js_pc_wings.js"), encoding="utf-8").read()
    assert "dash-action-dock" in jad and "tile-grid-8-pro" in jpw_t31 and "stack-mob-2" in jpw_t31, "T31 Pro Mobile Header Dock / 4x2 Tiles / Stack missing!"
    assert "tet-mob-arch" in jhk2 and "tet-mob-plaque" in jhk2, "T31 Mobile Cành Mai + Cành Đào Couplet Arch missing!"
    # T32: Top-of-file JS Sanity Guard (no stray HTML/string literal at line 1 of any JS/GS file, dash-header inside renderDashboardScreen)
    for _dir in ["frontend", "backend"]:
        for _fn in sorted(os.listdir(os.path.join(BASE, _dir))):
            if not _fn.endswith((".js", ".gs")): continue
            for _ln in open(os.path.join(BASE, _dir, _fn), encoding="utf-8").read().splitlines():
                _s = _ln.strip()
                if not _s or _s.startswith("//") or _s.startswith("/*") or _s.startswith("*"): continue
                assert _s[0] not in ("'", '"', "+", "<"), f"T32 Stray literal at top of {_dir}/{_fn}: {_s[:60]}"
                break
    _ds_only = jad[jad.index("function renderDashboardScreen"):jad.index("function showSkullKickOverlay")]
    assert "dash-header" in _ds_only and "dash-action-dock" in _ds_only, "T32 dash-header not inside renderDashboardScreen!"
    # T33: V13.0-P1 (Stage 1: 3 Chests + 1 Royal Key + Transparent % VIP Drop Tables + Strict 1-Time Ghost Defer)
    b05b = open(os.path.join(BASE, "backend/05B_Chest_Combo_Engine.gs"), encoding="utf-8").read()
    jch = open(os.path.join(BASE, "frontend/js_chest_ui.js"), encoding="utf-8").read()
    assert "KEY_ROYAL_COST" in b04 and "CHEST_VIP2_COST" in b04 and "CHEST_VIP3_COST" in b04, "T33 New Chest/Key rules missing!"
    assert "getProbTables" in b05b and "openQuestChest" in b05b and "openVipChest" in b05b and "deferGhostOnce" in b05b, "T33 05B_Chest_Combo_Engine missing!"
    assert "openChestProbModal" in jch and "runNewChestAnimStage_" in jch and "lotto-stub" in jch and "XIN KHẤT 1 LẦN DUY NHẤT" in jch, "T33 js_chest_ui missing!"
    # T34: V13.1-PREVIEW (Stage 1: Flashcard-Only PREVIEW Mode + Hide All Numbers + Keep ❤️ Memory & 🐞 Bug Open + Stealth Bypass T1 & T2)
    jpm = open(os.path.join(BASE, "frontend/js_preview_mode.js"), encoding="utf-8").read()
    jas2 = open(os.path.join(BASE, "frontend/js_admin_suite.js"), encoding="utf-8").read()
    assert "isPreviewLocked" in b00 and "isStealthTestId" in b00 and "seedTestPair" in b07, "T34 Backend PREVIEW / T1-T2 missing!"
    assert "PREVIEW_FLASHCARD" in b03 and "previewLocked: true" in b02, "T34 Backend PREVIEW_FLASHCARD or POST gate missing!"
    assert "isStudentPreviewMode" in jpm and "renderPreviewHeroHtml" in jpm and "KHỞI ĐỘNG (CHỈ FLASHCARD)" in jas2, "T34 Frontend Preview UI or Admin switch missing!"
    # T35: V13.2-COMBO (Stage 2: 3 Diamond Combos + Balo/L1/Blackbook Missing-Piece Nudge + Full A-Z Guide)
    jcg = open(os.path.join(BASE, "frontend/js_combo_guide.js"), encoding="utf-8").read()
    jps = open(os.path.join(BASE, "frontend/js_parent_social.js"), encoding="utf-8").read()
    assert "evalTestL1Combo" in b05b and "evalRevengeCombo" in b05b and "onPvpReflectCombo" in b05b, "T35 Backend 3 Diamond Combo evaluators missing!"
    assert "evalTestL1Combo" in b03 and "evalRevengeCombo" in b03 and "onPvpReflectCombo" in b04b and "onPvpReflectCombo" in b04c, "T35 Backend combo hooks missing!"
    assert "COMBO_SETS_S16" in jcg and "renderComboNudgeHtml" in jcg and "renderFullGuideAtoZHtml" in jcg and "renderFullGuideAtoZHtml" in jps, "T35 Frontend Combo Nudge or A-Z Guide missing!"
    # T36: V13.3-SAFE (Sandbox-URL Safe Student Onboarding: Hide SANDBOX btn from students, Lock T1/T2 behind Admin Password, Clean Login Screen, Skip Empty Gate in PREVIEW)
    _lg_blk2 = jad[jad.index("function renderLoginScreen"):jad.index("function openApiUrlModal")]
    assert "renderPreviewHeroHtml" not in _lg_blk2 and "toggleSbBtn" in _lg_blk2, "T36 Login screen leaked Preview Hero or missing toggleSbBtn!"
    assert "needTeacherPass" not in b02 and "promptTeacherTestPass_" not in jpm and "verifyTestPass" not in jrt, "T36 R2 T1/T2 passwordless policy violated!"
    # T37: V14.0-CLEAN-P1 (07E_Sheet_Beautifier: Smart Old-Sheet Parser dropping Col E Grammar, Auto Dedup, Auto P1/P2, Beautify 6 Tabs, PIN 123 + Auto PREVIEW + Smart Prep/WF Flashcard)
    b07e = open(os.path.join(BASE, "backend/07E_Sheet_Beautifier.gs"), encoding="utf-8").read()
    b07c = open(os.path.join(BASE, "backend/07C_Migration_Sandbox.gs"), encoding="utf-8").read()
    assert "parseOldSheetSmart" in b07e and "beautifyAllGradeTabs" in b07e and "beautifyAll5GradesUI" in b07e, "T37 07E_Sheet_Beautifier missing!"
    assert "parseOldSheetSmart" in b07c and "setValue('PREVIEW')" in b07c and "'123'" not in b07c, "T37 R2 Migration no-PIN-123 / Auto PREVIEW missing!"
    assert "hasGap" in jse and "compactWf" in jse, "T37 Smart Prep gap & compact WF Flashcard missing!"
    # T38: V14.1-CLEAN-FINAL (Stage 2: Auto-fix WF `;`->`|`, WF mismatch highlight, Auto stealth T1/T2 per migrated grade, Clean Memory/Dict prep/WF formatting, Zero-Gold-Leak PREVIEW Unit Picker)
    assert "wfMismatch" in b07e and "mSemi.join(' | ')" in b07e, "T38 WF auto-fix or mismatch highlight missing!"
    assert "cmd: 'seedTestPair'" in b07c, "T38 Auto stealth T1/T2 on migrated grades missing!"
    assert "formatCardEntryForList_" in jps and "CHẾ ĐỘ KHỞI ĐỘNG:" in jse and "g.status === 'PREVIEW'" in jas2, "T38 Clean Memory/Dict, Preview Unit Picker or Admin PREVIEW badge missing!"
    # T39: V14.2-FIX (Fix iEn matching 'tieng', Drive Duplicate Purge, Zero-Gold-Leak scrubPreviewGold_, Friendly Couplets, Educate Card & Tab 1 Beautify Button)
    assert "skipIdx" in b07e and "purgeOldLiveDuplicates" in b07e, "T39 Fixed column parser or Drive purge missing!"
    assert "scrubPreviewGold_" in jpm and "renderPreviewEducateCardHtml" in jpm, "T39 Gold Scrubber or Preview Educate Card missing!"
    assert "NO PAIN" not in jhk2 and "STUDY" in jhk2 and "admBeautifyG" in jas2, "T39 Clean Couplets or Tab 1 Beautify button missing!"
    # T40: Bug Report Custom 'Lỗi khác' Input + Big-Picture Thái Phó Note + 6-Group Full A-Z Guide
    jbg = open(os.path.join(BASE, "frontend/js_beta_bug_ui.js"), encoding="utf-8").read()
    assert "s16BugCatOther" in jbg and "bugCatSel" in jbg and 'value="OTHER"' in jbg, "T40 Custom Bug Category missing!"
    assert "KHÁM PHÁ 5 NÂNG CẤP SIÊU HOT" in jpm and 'data-act="openBaoBai"' in jpm, "T40 Big-Picture Thái Phó Note or CTA missing!"
    assert "6. 🎓 CỔNG PHỤ HUYNH" in jcg and "3. ⚖️ HÌNH BỘ" in jcg, "T40 6-Group Full A-Z Guide missing!"
    # T41: V14.3-STRICT (Remove free reviewedAll no-loss in Hình Bộ -> enforce -300V penalty & gold burn + Accordion GHI CHÚ TỪ THÁI PHÓ)
    assert "!!params.reviewedAll" not in b03 and "|| reviewedAll" not in jmk, "T41 Free reviewedAll no-loss still present!"
    assert "equipComboRev: equipComboRev" in jmk, "T41 equipComboRev not passed to startExamEngine!"
    assert '<details class="note-acc-item"' in jpm and '<details class="neo-card"' in jad, "T41 Accordion GHI CHÚ TỪ THÁI PHÓ missing!"
    # T42: Rich VIP & Item Encyclopedia (zero awkward gold scrub) + 5-Title Ranked Thái Phó Accordion + Wide PC Smart Wings
    jen = open(os.path.join(BASE, "frontend/js_item_encyclopedia.js"), encoding="utf-8").read()
    jpw = open(os.path.join(BASE, "frontend/js_pc_wings.js"), encoding="utf-8").read()
    assert "ITEM_ENCYC_S16" in jen and "openRichItemDemoModal" in jen and "DANH SÁCH TOÀN BỘ QUYỀN LỢI" in jen, "T42 Rich Item/VIP Encyclopedia missing!"
    assert "renderTallCoupletCol_" in jpw and "s16DashFsClock" in jpw and "s16ArtImg" in jpw, "T42 Tall Couplets & Art helper missing!"
    assert "note-acc-item" in jpm and "▼ XEM THÊM" in jpm and "Vàng (công bố ngày Khai Trương)" not in jpm, "T42 Ranked 5-Title Note or Clean Scrubber missing!"
    # T43: Full-Height 5-Col PC Imperial Stage (100vh Tall Liễn + 100vh Balanced Left/Right Wings) + Sleek Mobile Polish
    css_txt = open(os.path.join(BASE, "frontend/css_theme.css"), encoding="utf-8").read()
    assert "pc-dash-stage" in jad and "dash-wide" in jad and "ielts-bars" in jpw and "station-grid-2" in jpw, "T43 6-Tier Stage / Compact Mobile classes missing!"
    assert "position: fixed; top: 10px; bottom: 10px;" in css_txt and ".mob-hide-prev" in css_txt and ".tier-tab-shell" in css_txt, "T43 100vh Sticky Liễn or 2-Tab Shell CSS missing!"
    # T44: True Sticky Sidebars (overflow-x: clip fixes sticky scrolling!) + 1-Click Direct All-Tools Sidebars + scrollTop
    assert "overflow-x: clip;" in css_txt and "overflow-x: hidden;" not in css_txt, "T44 html,body must use overflow-x: clip so position:sticky scrolls smoothly!"
    assert 'data-act="pickArenaChoice"' in jpw and 'data-act="scrollTop"' in jad and "renderFlashSaleTickerHtml_" in jpw, "T44 1-Click Study Station or Flash Ticker missing!"
    assert "act === 'scrollTop'" in jrt and "goScreen('arena')" in jrt, "T44 Direct Dashboard pickArenaChoice or scrollTop missing!"
    # T45: V15.0-NEO-PRO (Phương Án B: 6-Tier 0%-Duplicate Dashboard + 21 Custom Neo-Brutalism WebP Assets + Atomic 1-Click .bat)
    assets_dir = os.path.join(BASE, "assets")
    req_assets = [
        "mai.webp", "dao.webp", "lantern.webp", "pot.webp", "chest_daily.webp", "chest_quest.webp", "chest_vip.webp",
        "ic_ph.webp", "ic_balo.webp", "ic_mail.webp", "ic_bug.webp", "ic_lite.webp", "ic_exit.webp",
        "ic_mem.webp", "ic_bb.webp", "ic_market.webp", "ic_chest.webp", "ic_volam.webp", "ic_lb.webp", "ic_vaiphu.webp", "ic_guide.webp"
    ]
    for ra in req_assets:
        assert os.path.isfile(os.path.join(assets_dir, ra)) and os.path.getsize(os.path.join(assets_dir, ra)) > 500, f"T45 missing asset: {ra}"
    bat_txt = open(os.path.join(BASE, "2_CAP_NHAT_1_CLICK.bat"), encoding="utf-8").read()
    vj_txt = open(os.path.join(BASE, "vercel.json"), encoding="utf-8").read()
    assert "auto_deployer.py" in bat_txt and "git','commit" in uploader and "/assets/(.*)" in vj_txt, "T45 review uploader or asset cache missing!"
    assert "renderTier1AssetsAndTodoHtml_" in jpw and "renderTier2StudyStationHtml_" in jpw and "renderTier3EightTilesHtml_" in jpw and "renderTier4EventCardHtml_" in jpw and "renderTier4RoyalBoardHtml_" in jpw, "T45 6-Tier renderers missing!"
    assert "chest_daily" in jch and "chest_quest" in jch and "chest_vip" in jch and "pot-art-img" in jhk2 and "lbTab" in jps, "T45 Custom WebP integration or Merged Phong Thần/Thị Phi missing!"
    # T46: V15.1-FIX (Fix Lite Mode 112px squish, Fixed Full-Height Liễn never clipping at bottom, Full QUÂN TÌNH CẤP BÁO with live 1s countdown)
    assert "grid-template-columns: 112px" not in css_txt and ".pc-couplet-left" in css_txt and ".qt-card" in css_txt, "T46 Fixed Liễn / Lite Mode width / Quân Tình CSS missing!"
    assert "renderQuanTinhCapBaoHtml_" in jpw and "data-dl-ms=" in jpw and "QUÂN TÌNH CẤP BÁO!" in jpw and "qtHtml" in jad, "T46 Full Quân Tình Cấp Báo live countdown missing!"
    # T47: V15.2-PURE (26 Five-Element Item WebP Assets = 47/47 total + Balo 2-Tab VLTK + Hái Lộc keepOpen + 0 Legacy Dead Code)
    req_26 = [
        "it_itm1.webp", "it_itm2.webp", "it_itm3.webp", "it_itm4.webp", "it_itm5.webp", "it_loupe.webp", "it_streak.webp", "it_key_royal.webp",
        "it_sp_kim1.webp", "it_sp_kim2.webp", "it_sp_kim3.webp", "it_sp_moc1.webp", "it_sp_moc2.webp", "it_sp_moc3.webp",
        "it_sp_thuy1.webp", "it_sp_thuy2.webp", "it_sp_thuy3.webp", "it_sp_hoa1.webp", "it_sp_hoa2.webp", "it_sp_hoa3.webp",
        "it_sp_tho1.webp", "it_sp_tho2.webp", "it_sp_tho3.webp", "it_peace_shield.webp", "it_vip_royal.webp", "it_sp_break.webp"
    ]
    for r26 in req_26:
        assert os.path.isfile(os.path.join(assets_dir, r26)) and os.path.getsize(os.path.join(assets_dir, r26)) > 500, f"T47 missing item asset: {r26}"
    jbl = open(os.path.join(BASE, "frontend/js_balo_vltk.js"), encoding="utf-8").read()
    assert "openBaloVltkModal" in jbl and "ITEM_ICON_MAP_S16" in jbl and "s16ItemIconHtml" in jbl and "NGĂN 2: RƯƠNG" in jbl, "T47 Balo 2-Tab VLTK missing!"
    assert "keepOpen: true" in b04c and "rSL.keepOpen" in jpbt, "T47 Hái Lộc keepOpen fix missing!"
    for _d in ["backend", "frontend"]:
        for _f in os.listdir(os.path.join(BASE, _d)):
            if not _f.endswith((".gs", ".js")) or _f == "08E_Error_Telemetry.gs": continue
            _t = open(os.path.join(BASE, _d, _f), encoding="utf-8").read()
            for _dead in ["spinChest", "buyMysteryBox", "MYSTERY_BOX_COST", "openChestWithAnim_", "reviewedAll"]:
                assert _dead not in _t, f"T47 Legacy dead symbol '{_dead}' leaked in {_d}/{_f}!"
    # T48: Error Telemetry Black-Box (ACK-Purge + Fixed Bug Date Registry + 01:00 AM Cron + Admin Push Banner)
    b08e = open(os.path.join(BASE, "backend/08E_Error_Telemetry.gs"), encoding="utf-8").read()
    jtel = open(os.path.join(BASE, "frontend/js_telemetry_ui.js"), encoding="utf-8").read()
    assert "acceptedBatchId" in b08e and "BUILTIN_FIXES" in b08e and "buildDailyErrorDigest" in b08e and "S16_FIXED_BUGS_JSON" in b08e, "T48 Backend ErrorTelemetryS16 missing!"
    assert "cronBuildDailyErrorDigest1am" in b07b and "mode === 'telemetryAction'" in b02, "T48 01:00 AM Cron or Router telemetryAction missing!"
    assert "S16_ERR_QUEUE_V1" in jfl and "acceptedBatchId" in jfl and "flushErrorsNow" in jfl, "T48 Frontend ACK-Purge missing!"
    assert "renderErrorDigestBannerHtml" in jtel and "renderErrorDigestBannerHtml" in jas2 and "teleMarkFixed" in jtel, "T48 Admin Push Banner missing!"
    # T49: V15.3-PURE Smart Multi-Grade Gold Lookup + Ambiguity Guard + Suggest Seed T1/T2 + Instant Telemetry Preview
    b07 = open(os.path.join(BASE, "backend/07_Admin_Cockpit.gs"), encoding="utf-8").read()
    assert "scanStudentAcrossGrades_" in b07 and "lookupStudentAllGrades" in b07 and "ambiguous: true" in b07 and "suggestSeedTest" in b07, "T49 Backend Smart Multi-Grade Gold missing!"
    assert "admGoldGrade" in jas2 and "admGoldLookup" in jtel and "admGoldPick" in jtel and "openErrorDigestModal_()" in jtel, "T49 Frontend Smart Gold / Instant Telemetry missing!"
    # T50: V15.4-RPG (Shop->Balo 100% MUA, Universal USE + Situational Guide, 4 Chests in Balo, Transparent Icons, 0 ID leaks)
    b04d = open(os.path.join(BASE, "backend/04D_Balo_Buy_Use.gs"), encoding="utf-8").read()
    jba = open(os.path.join(BASE, "frontend/js_balo_actions.js"), encoding="utf-8").read()
    css_add = open(os.path.join(BASE, "frontend/css_v15_addons.css"), encoding="utf-8").read()
    assert "buyIntoBalo" in b04d and "consumeOrCharge" in b04d and "buyQuestChest" in b05b and "buyVipChest" in b05b, "T50 Backend RPG Shop/Chest-to-Balo missing!"
    assert "buyShopToBalo" in jba and "useBaloAnyItem" in jba and "SITUATIONAL_GUIDES_S16" in jba and "openSituationalGuide_" in jba, "T50 Frontend Universal Balo USE missing!"
    assert "renderMiniBaloStripHtml_" in jbl and "vip2Bag" in jbl and "vip3Bag" in jbl, "T50 Mini-Balo & 4 Chests in Balo missing!"
    assert "background: transparent !important" in css_add and "balo-pulse" in css_add, "T50 Transparent Icon CSS missing!"
    assert "(' + escapeHtml(t.id) + ')" not in jmk and "(' + escapeHtml(t.id) + ')" not in jpbt and "s.id + ' — '" not in jeco and "s.id + ' — '" not in jpbt, "T50 Student ID leak still present!"
    # T51: V15.5-VLTK Full 110 Transparent VLTK WebP Asset Suite + Zero Duplicate Item Icons + 24 VLTK Pets
    webp_files = [f for f in os.listdir(assets_dir) if f.endswith(".webp") and os.path.getsize(os.path.join(assets_dir, f)) > 500]
    assert len(webp_files) >= 395, f"T51 Expected >=395 WebP assets (149 base + 2 couplets + 120 full + 120 ava + 4 grade), got {len(webp_files)}"
    for idx_p in range(1, 25):
        assert f"pet_{idx_p:02d}.webp" in webp_files, f"T51 missing pet_{idx_p:02d}.webp"
    for req_u in ["it_peace_1d.webp", "it_peace_3d.webp", "it_peace_7d.webp", "it_peace_14d.webp", "it_sp_reflect7d.webp", "it_sp_spy_check.webp", "it_sp_daixa.webp", "it_vip1.webp", "it_vip2.webp", "it_vip3.webp", "chest_vip2.webp", "it_auction.webp", "it_perk_nick.webp", "it_perk_seat.webp", "it_perk_half.webp", "it_perk_ally.webp", "it_tet_pa.webp", "it_tet_fw.webp", "it_tet_lx.webp", "prank_01.webp", "prank_05.webp", "it_upsale_time.webp", "it_upsale_combo.webp", "it_upsale_shield.webp", "ev_hailoc.webp", "ev_rain.webp", "ev_sos.webp", "ev_ghost.webp", "ev_flash.webp", "ev_lotto.webp", "st_tangkinh.webp", "st_loidai.webp"]:
        assert req_u in webp_files, f"T51 missing VLTK unique asset: {req_u}"
    jbl_imgs = re.findall(r"img:\s*'([^']+)'", jbl.split("function s16ItemIconHtml")[0])
    assert len(jbl_imgs) == len(set(jbl_imgs)), f"T51 Duplicate item icon detected in ITEM_ICON_MAP_S16!"
    jpc = open(os.path.join(BASE, "frontend/js_pc_wings.js"), encoding="utf-8").read()
    assert "?v=308" in jpc and "s16PetAvatarHtml" in jpc and "st_tangkinh" in jpc and "st_loidai" in jpc, "T51 VLTK cache-buster / Pet avatar / Study station art missing!"
    # T52: V15.6-VLTK-WOW (Banner Thánh Chỉ, 4 Grade Beasts, 2x2 Mega Chests, Unobstructed Balo, VLTK Buff Pills, Semver Guard)
    for w_req in ["banner_thanhchi.webp", "grade_6.webp", "grade_7.webp", "grade_8.webp", "grade_9.webp", "sub_vocab.webp", "sub_wf.webp", "sub_prep.webp", "sub_grammar.webp", "bxh_1_hocba.webp", "bxh_4_chualanh.webp", "res_gold.webp", "res_silver.webp", "res_retry.webp", "ic_bongloc.webp", "ic_ielts_tower.webp", "ev_boss_raid.webp", "buff_hard_protect.webp", "ic_gift_box.webp", "ic_note_mentor.webp", "ev_quantinh.webp", "ic_tuhuyet.webp", "ic_ai_penalty.webp", "ic_loa_phuong.webp", "ic_dict_b2c1.webp", "ic_dict_phrasal.webp", "ic_parent_report.webp", "ic_streak_fire.webp", "ev_amnesty.webp"]:
        assert w_req in webp_files, f"T52 missing V15.6-WOW asset: {w_req}"
    jad = open(os.path.join(BASE, "frontend/js_auth_dash.js"), encoding="utf-8").read()
    jch = open(os.path.join(BASE, "frontend/js_chest_ui.js"), encoding="utf-8").read()
    jhk = open(os.path.join(BASE, "frontend/js_ui_hk2.js"), encoding="utf-8").read()
    assert "banner_thanhchi" in jad and "dock-chest-dot" in jad and "buff-pill-vltk" in jad and "s16-cd" in jad, "T52 Thánh Chỉ / Clean Balo / VLTK Buff Pills missing!"
    assert "chest-grid-4" in jch and "chest-vip2-card" in jch and "chest-vip3-card" in jch and "lotto-wheel-img" in jch, "T52 2x2 Mega VIP Chests & Lotto Wheel missing!"
    assert "querySelector('.s16-cd')" in jhk, "T52 Buff clock img-preservation fix missing!"
    # T53: V15.7-VLTK-WIDE (Pixel-Centered Thánh Chỉ top:35.5% bottom:23.0% + 940px Login 4-Col Grades 92px + 8x3 Pets 84px + 1120px Dash)
    assert "top: 35.5%; bottom: 23.0%" in css_add and "max-width: 940px" in css_add and "max-width: 1120px" in css_add and "grade-grid-4" in css_add, "T53 Wide Layout / Centered Thánh Chỉ missing!"
    assert "grade-grid-4" in jad and "login-submit-row" in jad, "T53 Login 4-col grade grid / submit row missing!"
    # T54: V15.8-HOANG-CUNG (3 Super Fused Combo 3 Items + 5-Tier Giant Pot + 48/48 Kid Guides + 0 VLTK UI + Rich Use Stage + Tab 5 Chest Footer)
    for req_v158 in ["it_combo_ten.webp", "it_combo_rev.webp", "it_combo_pvp.webp", "pot_lv1.webp", "pot_lv2.webp", "pot_lv3.webp", "pot_lv4.webp", "pot_lv5.webp"]:
        assert req_v158 in webp_files, f"T54 missing V15.8 asset: {req_v158}"
    jg158 = open(os.path.join(BASE, "frontend/js_item_guides_v158.js"), encoding="utf-8").read()
    assert "KID_GUIDES_S16" in jg158 and "openRichUseConfirmModal_" in jg158 and "openCraftSuperComboStage_" in jg158, "T54 Kid Guides / Rich Use / Craft Stage missing!"
    assert "function craftComboItem" in b04d and "function useSuperComboPvp" in b04d, "T54 Backend craftComboItem / useSuperComboPvp missing!"
    assert "pot_lv" in jhk and "tbb-pot-stage" in jhk and "tbb-grow-fill" in jhk, "T54 5-Tier Giant Tu Bao Bon missing!"
    assert 'data-act="openMarketTab" data-tab="lottery"' in jbl, "T54 Balo Chest Tab5 jump missing!"
    assert "BALO VLTK" not in sb and "Võ Lâm Truyền Kỳ" not in sb and "VLTK-WIDE" not in sb, "T54 forbidden VLTK UI text leaked!"
    # T55-T60: Final Hardening + Full Interaction Matrix + Pha A (Zero-Lag) + Pha B (UI Pro) + Pha C (TS10 Pro) + Pha D (7 Bats & Handover)
    rd = lambda rel: open(os.path.join(BASE, rel), encoding="utf-8").read()
    assert hashlib.sha256(open(os.path.join(BASE, "frontend/css_v15_addons.css"), "rb").read()).hexdigest() == "bf042676eb0df91173b56b876e429039981cb2555be78a0d0169b695a2549088", "T55 CSS_ADDONS LOCK FAILED!"
    assert hashlib.sha256(open(os.path.join(BASE, "frontend/css_v16_pro.css"), "rb").read()).hexdigest() == "a7290e2e5468e9f1c7856facbfb2339f6aec914af6433c4ca1cf247806095584", "T58 CSS16 LOCK FAILED!"
    b08f, b01a, b04e, b00a, b00c_t, b10 = rd("backend/08F_Checkpoint_Integrity.gs"), rd("backend/01A_Schema_Manager.gs"), rd("backend/04E_BossWorld_And_ChestBag.gs"), rd("backend/00A_Audit_Security.gs"), rd("backend/00C_Audit_Gateway.gs"), rd("backend/10_TS10_Exam_Engine.gs")
    b_py, ad_py, dr_py, dp_t = rd("scripts/build_s16_html.py"), rd("scripts/auto_deployer.py"), rd("scripts/deployer_remote.py"), rd("scripts/deployer_pack.py")
    japi_t, jpb, jtsp = rd("frontend/js_api_secure.js"), rd("frontend/js_ui_pha_b.js"), rd("frontend/js_ts10_pro.js")
    ir_cjs, t1_cjs, pv_cjs = rd("tests/interactions_runtime.cjs"), rd("scripts/tier1_interactions_api.cjs"), rd("pov_scenarios_full.cjs")
    assert "S16_GLOBAL_RULES_V1" in b08f and "S16_RULES_V1" not in b08f and "S16_COCKPIT_V1" in b04 and "S16_INIT_" in b04, "T55 cache parity!"
    assert "onerror=" not in jpc and "data-s16-fb" in jpc and "window.__s16ImgErrBound" in jpc and "AKfycb" not in b_py, "T55 CSP/URL guard!"
    assert "EXTRA_GRADE_TABS" in b01a and "upsertGradeConfigBatch" in b01a and "upsertGradeConfigBatch" in b04e and "PROTECTED_LOCAL_FILES" in ad_py and "FORBIDDEN_BRANCHES" in dr_py, "T55 schema/deployer!"
    assert set(json.loads(rd("BUILD_MANIFEST.json")).keys()).issubset(set(json.loads(rd("DEPLOY_FILES.json")))), "T55 manifest vs deploy!"
    assert "s16LoginCode" not in jad and "s16LoginCode" not in sb and "loginCode" not in b00a and "idOnly: true" in b00a, "T55 ID-only login!"
    assert "INT-16:" in ir_cjs and "assertZeroDrift" in ir_cjs and "T1-16:" in t1_cjs and "G7_12_BOSS_COOP_AND_LEDGER_0V" in pv_cjs and "G1_02_BLOCK_G6_AND_INVALID_ID" in pv_cjs, "T56 interaction matrix!"
    assert "function safeCachePut(" in b00 and "if (hasSosAlert) curTab = 'live'" not in jpc and "S16_TLOG_" in b04c and "trSt.recentLogs" in b04b and "buildTreasuryModalHtml_" in jpbt, "T57 zero-lag!"
    assert "refreshGlobalContentBg_" in jps and "S16SwrCache" in japi_t and "s16-btn-busy" in css_add and "s16_idb_lru" in jc and "getFleetMap(false)[grade]" in b00c_t, "T57 SWR/LRU!"
    assert "renderBxh5TabAndIeltsHtml_" in jpb and "renderChestGrid30Html_" in jpb and "openFreeChestGuideModal_" in jpb and "openSettings" in jad and "TÚI ĐỒ" in jad, "T58 Pha B UI!"
    assert "TS10_EXAM_DATE_ISO" in b04 and "2027-06-01" in b10 and "weakestTwo" in b10 and "renderDashTs10HeroHtml_" in jtsp and "renderTs10FormulaFeedbackHtml_" in jtsp, "T59 TS10 Pro!"
    root_bats = sorted(f for f in os.listdir(BASE) if f.endswith(".bat"))
    assert root_bats == ["0_GOM_CODE_GUI_AI.bat", "1_CAI_DAT_LAN_DAU.bat", "2_CAP_NHAT_1_CLICK.bat", "3_KHOI_PHUC_BACKUP.bat", "4_TEST_NGAM_A_Z.bat", "5_TEST_2_CUA_SO_POV.bat", "6_NAP_DE_OCR_TS10.bat"], f"T60 bats: {root_bats}"
    assert "GUI_AI_CHAT_MOI" in dp_t and "01_HO_SO_BAN_GIAO_TUC_THI.md" in dp_t and "00_SUPER_PROMPT_CHAT_MOI.txt" in dp_t and os.path.isfile(os.path.join(BASE, "HUONG_DAN_1_CLICK_S16_FINAL.txt")), "T60 handover!"
    # T61: Anti-self-trigger SECRET_RX across 100% DEPLOY_FILES + cache-busting reloadApp + v1.00 semantic policy
    import importlib.util as _ilu
    _sp = _ilu.spec_from_file_location("_dr_t61", os.path.join(BASE, "scripts/deployer_remote.py")); _dm = _ilu.module_from_spec(_sp); _sp.loader.exec_module(_dm)
    for _rel in json.loads(rd("DEPLOY_FILES.json")):
        if not _rel.endswith((".webp", ".png", ".jpg", ".ico")):
            assert not _dm.SECRET_RX.search(rd(_rel)), f"T61 SECRET_RX self-triggered on {_rel}!"
    assert "searchParams.set('_v'" in rd("frontend/js_router_events.js") and "importlib.reload(deployer_remote)" in ad_py, "T61 reloadApp/auto_deployer fix missing!"
    # T62+T63: Dot 1 Design System (4 CSS SHA-256) + Dot 2 Multi-Layer Study Navigation, Draft Persistence & Question Navigator
    assert hashlib.sha256(open(os.path.join(BASE, "frontend/css_v2_design_system.css"), "rb").read()).hexdigest() == "170ff2db6f16cea3e55a42c754217b13489d8cb12b6b143ed7643f2e46bdb188", "T62 DS CSS LOCK FAILED!"
    ds_css, jfnd, jsn = rd("frontend/css_v2_design_system.css"), rd("frontend/js_ui_foundation.js"), rd("frontend/js_study_nav.js")
    assert "--ds-canvas:" in ds_css and "100dvh" in ds_css and "safe-area-inset-bottom" in ds_css and "ModalStackMgr" in jfnd and "s16ModalBackBtn" in sb, "T62 missing!"
    assert "Ts10DraftMgr" in jsn and "renderStudyBreadcrumbHtml_" in jsn and "renderTs10NavSidebarHtml_" in jsn and "openTs10NavSheet_" in jsn and "renderFcNavStripHtml_" in jsn, "T63 Study Nav missing!"
    # T64+T65: Dot 3 Market Showcase + Dot 4 Smart Balo, 30-Slot Chest Split-View & 100% Lazy Images
    assert hashlib.sha256(open(os.path.join(BASE, "frontend/css_v2_market_chest.css"), "rb").read()).hexdigest() == "92ab0bbd55d6a49e7e878dced89d907521769ea1cc4d0d0e0a5f25fe28b64248", "T64/65 Market+Chest CSS LOCK FAILED!"
    jmsc, jbcp = rd("frontend/js_market_showcase.js"), rd("frontend/js_balo_chest_pro.js")
    assert "renderMarketShowcaseTab_" in jmsc and "openMobileItemShowcaseSheet_" in jmsc and "mkt-inspector-panel" in jmsc, "T64 Market Showcase missing!"
    assert "renderBaloItemsProHtml_" in jbcp and "renderChestVaultProHtml_" in jbcp and "s16BaloSearch" in jbcp and "buildChestProbMiniHtml_" in jbcp, "T65 Balo/Chest Pro missing!"
    # T66: Dot 5 Big Update v2.00 (WOW Micro-Interactions, Mobile Top-3 BXH Toggle & Dock Pop)
    assert "s16AnsOk" in ds_css and "s16AnsBad" in ds_css and "bxh-mob-extra" in ds_css and "bxhToggleMore" in jpb and "balo-pop" in rd("frontend/js_economy_ui.js"), "T66 Big Update v2.00 polish missing!"
    # T67-T69: N-Pass Dot 1-3 (Royal Ink Tokens, Dashboard Anti-Clip, Study/TS10 1-Bar Mobile & 6 CSS SHA-256)
    assert hashlib.sha256(open(os.path.join(BASE, "frontend/css_v2_study_pro.css"), "rb").read()).hexdigest() == "3cbef36e4eb61367ae4c98759b42a77ec1b4cc31fbffa0a6f14082202d822e66", "T69 Study CSS LOCK FAILED!"
    cs_st = rd("frontend/css_v2_study_pro.css")
    assert "#F2EDE2" in ds_css and "#141210" in ds_css and "repeat(5, minmax(0, 1fr))" in ds_css and "repeat(2, minmax(0, 1fr)) !important" in ds_css and "scroll-snap-type: x mandatory" in ds_css, "T67/68 missing!"
    assert "ts10-stat-grid" in cs_st and "ts10-formula-chip" in cs_st and "ts10-prompt-txt" in cs_st and "ts10-mob-back-btn" in jsn and "ts10-topic-card" in jtsp, "T69 Study Pro missing!"
    # T70+T71: N-Pass Dot 4-5 (Market/Chest Sleek + Compact Mobile Login + Global Anti-Clip + 7 CSS SHA-256 Lock)
    assert hashlib.sha256(open(os.path.join(BASE, "frontend/css_v2_polish_global.css"), "rb").read()).hexdigest() == "6c9a8996e42c21a74b237cb6d73b72e1e6ff16d9e8a681c3a787a1752dfc1e31", "T71 Global Polish CSS LOCK FAILED!"
    cm_css, cp_css = rd("frontend/css_v2_market_chest.css"), rd("frontend/css_v2_polish_global.css")
    assert hashlib.sha256(open(os.path.join(BASE, "frontend/css_v2_tbb_chest_pro.css"), "rb").read()).hexdigest() == "fa723856a92f1275ac53b8aad43be5fbc97bcf4a7efb51c7283c77ec33d5104c" and "renderDashThienCoCardHtml_" in rd("frontend/js_ui_hk2.js") and "getChestBagInfoFE_" in jbcp and "BAGALL_" in b04e and "PERSONAL_LOG" in rd("backend/04D_Balo_Buy_Use.gs") and hashlib.sha256(open(os.path.join(BASE, "frontend/css_v2_dot4_study_parent.css"), "rb").read()).hexdigest() == "c9354538332e1ca27f453655695ddfb4c0b55d31654b872f6fd755e4798f967b" and "ts10-para-pair" in rd("frontend/js_ts10_student.js") and hashlib.sha256(open(os.path.join(BASE, "frontend/css_v3_pet_sanctuary.css"), "rb").read()).hexdigest() == "97a373ffb3100cb51a67f6de3692814ea42d605b51a3a3654576390da8630753" and "PetSanctuaryS16" in rd("backend/03E_Pet_Sanctuary.gs") and "assets.length<149" in rd("scripts/build_public.cjs") and "T1-17:" in t1_cjs, "T71+v3.07 missing!"
    print(f"  [GATE 9 REGRESSION] py_compile={py_cnt}/{py_cnt} | 7 CSS SHA-256 LOCKED | 149/149 HOANG-CUNG WEBP ASSETS | 7 CLEAN BATS | 71/71 Static Regression Groups PASS (not runtime)!")
    return 0


if __name__ == "__main__":
    sys.exit(main())
