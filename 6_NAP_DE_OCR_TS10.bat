@echo off
chcp 65001 >nul
set "PYTHONUTF8=1"
set "PYTHONIOENCODING=utf-8"
cd /d "%~dp0"
echo =============================================================
echo   S16 v3.61 - XUONG OCR HYBRID 5 TANG ^& AI KEY HUB PRO
echo =============================================================
if not exist "RAW_OCR_TS10\01_CHO_XU_LY" mkdir "RAW_OCR_TS10\01_CHO_XU_LY"
if not exist "RAW_OCR_TS10\02_DA_NHAP_APP" mkdir "RAW_OCR_TS10\02_DA_NHAP_APP"
if not exist "RAW_OCR_TS10\03_LOI_CAN_XEM" mkdir "RAW_OCR_TS10\03_LOI_CAN_XEM"
if not exist "ocr_studio\benchmark_input" mkdir "ocr_studio\benchmark_input"
if not exist "ocr_studio\checkpoints_vault" mkdir "ocr_studio\checkpoints_vault"
echo   [0] MO WEB AI KEY HUB PRO (Quan ly Gmail + Key AQ./AIza + Soi LIVE + Chay OCR 1-Click)
echo   [1] Chay Xuong OCR Hybrid 5 Tang (5x Song Song + Double-Check + Phanh Mem [Q] + Drive CP)
echo   [2] Chay 100%% Offline CPU (RapidOCR ONNX + Xuat Prompt Duong Ray 2)
echo   [3] Chi nap JSON trong RAW_OCR_TS10\01_CHO_XU_LY vao App + Rebuild HTML
echo   [4] Cai dat moi truong .venv cho ocr_studio (1-Click tu dong)
echo   [5] Chay Benchmark tu dong 5 mau de kho nhat (Word, 2-cot, Scan, Anh, Sach 52tr)
echo   [6] Dong bo trang thai Xuong OCR ^& Manifest TS10 len Google Drive / Web Admin
echo   [7] Soi nhanh trang thai Checkpoint hien co (xem file nao DA XONG / DEGRADED / RESUME)
echo   [8] Xoa kho Checkpoint (checkpoints_vault) de ep chay lai 100%% tu dau (co hoi Y/N)
echo   [9] Xa hang doi Checkpoint (outbox) len Google Drive Vault ngay lap tuc
echo   (Dang chay muon dung an toan + luu Drive: bam phim [Q] hoac Ctrl+C 1 lan!)
echo.
set /p "S16_OCR_OPT=Chon chuc nang (0/1/2/3/4/5/6/7/8/9, mac dinh 0 - Mo Web Key Hub): "
if "%S16_OCR_OPT%"=="" set "S16_OCR_OPT=0"
if "%S16_OCR_OPT%"=="0" goto :OPT_WEB
if "%S16_OCR_OPT%"=="1" goto :OPT_HYBRID
if "%S16_OCR_OPT%"=="2" goto :OPT_OFFLINE
if "%S16_OCR_OPT%"=="3" goto :STEP_TS10
if "%S16_OCR_OPT%"=="4" goto :OPT_INSTALL
if "%S16_OCR_OPT%"=="5" goto :OPT_BENCH
if "%S16_OCR_OPT%"=="6" goto :OPT_SYNC
if "%S16_OCR_OPT%"=="7" goto :OPT_INSPECT_CP
if "%S16_OCR_OPT%"=="8" goto :OPT_CLEAR_CP
if "%S16_OCR_OPT%"=="9" goto :OPT_SYNC_CP
echo [CANH BAO] Lua chon '%S16_OCR_OPT%' khong hop le! Mac dinh mo Web Key Hub [0]...
goto :OPT_WEB

:OPT_WEB
if exist "ocr_studio\.venv\Scripts\python.exe" (
    "ocr_studio\.venv\Scripts\python.exe" "ocr_studio\modules\key_hub_server.py"
) else (
    python "ocr_studio\modules\key_hub_server.py"
)
pause
exit /b 0

:OPT_INSTALL
call "ocr_studio\CAI_DAT_1_CLICK.bat"
exit /b %errorlevel%

:OPT_BENCH
if not exist "ocr_studio\.venv\Scripts\python.exe" (
    call "ocr_studio\CAI_DAT_1_CLICK.bat" --no-pause
    if errorlevel 1 goto :ERR_STOP
)
"ocr_studio\.venv\Scripts\python.exe" "ocr_studio\main.py" --benchmark
if errorlevel 1 goto :ERR_STOP
pause
exit /b 0

:OPT_SYNC
python "ocr_studio\modules\stage7_s16_sync.py" --sync-only
if errorlevel 1 goto :ERR_STOP
pause
exit /b 0

:OPT_SYNC_CP
if exist "ocr_studio\.venv\Scripts\python.exe" (
    "ocr_studio\.venv\Scripts\python.exe" "ocr_studio\main.py" --sync-cp-only
) else (
    python "ocr_studio\main.py" --sync-cp-only
)
pause
exit /b 0

:OPT_INSPECT_CP
if exist "ocr_studio\.venv\Scripts\python.exe" (
    "ocr_studio\.venv\Scripts\python.exe" "ocr_studio\main.py" --inspect-checkpoints
) else (
    python "ocr_studio\main.py" --inspect-checkpoints
)
pause
exit /b 0

:OPT_CLEAR_CP
echo.
echo [CANH BAO] Thao tac nay se XOA SACH kho Checkpoint trong ocr_studio\checkpoints_vault\.
set /p "S16_CP_CONFIRM=Ban chac chan muon xoa de chay lai 100%% tu dau? Go Y roi Enter (mac dinh N - Huy): "
if /i not "%S16_CP_CONFIRM%"=="Y" (
    echo [DA HUY] Khong xoa Checkpoint nao ca. Kho checkpoints_vault van nguyen ven!
    pause
    exit /b 0
)
if exist "ocr_studio\checkpoints_vault" rmdir /s /q "ocr_studio\checkpoints_vault"
mkdir "ocr_studio\checkpoints_vault"
echo [OK] Da xoa sach kho Checkpoint! Lan chay [1] tiep theo se quet moi 100%% tu dau.
pause
exit /b 0

:OPT_HYBRID
if not exist "ocr_studio\.venv\Scripts\python.exe" (
    call "ocr_studio\CAI_DAT_1_CLICK.bat" --no-pause
    if errorlevel 1 goto :ERR_STOP
)
"ocr_studio\.venv\Scripts\python.exe" "ocr_studio\main.py" --sync-gas --open-log-folder
if errorlevel 1 goto :ERR_STOP
goto :STEP_TS10

:OPT_OFFLINE
if not exist "ocr_studio\.venv\Scripts\python.exe" (
    call "ocr_studio\CAI_DAT_1_CLICK.bat" --no-pause
    if errorlevel 1 goto :ERR_STOP
)
"ocr_studio\.venv\Scripts\python.exe" "ocr_studio\main.py" --offline --open-log-folder
if errorlevel 1 goto :ERR_STOP
goto :STEP_TS10

:STEP_TS10
echo [BUOC 1] Dang quet SHA-256, kiem dinh Reading va gop JSON TS10...
python scripts\ts10_ocr_pipeline.py
if errorlevel 1 goto :ERR_STOP
echo [BUOC 2] Dang dong bo BUILD_MANIFEST.json va HTML...
python scripts\build_s16_html.py
if errorlevel 1 goto :ERR_STOP
if "%S16_OCR_OPT%"=="1" (
    echo [BUOC 3] Dang dong bo Manifest TS10 moi nhat len Google Drive / Web Admin...
    python "ocr_studio\modules\stage7_s16_sync.py" --sync-only
)
echo.
set "OCR_ERR_FILE="
if exist "_LOGS_HE_THONG\LATEST_OCR_ERROR.txt" set /p OCR_ERR_FILE=<"_LOGS_HE_THONG\LATEST_OCR_ERROR.txt"
if not "%OCR_ERR_FILE%"=="" if exist "%OCR_ERR_FILE%" (
    echo.
    echo [CANH BAO] Co loi/canh bao trong me OCR - Dang TU DONG MO NOTEPAD CHUA FULL LOG!
    start "" notepad "%OCR_ERR_FILE%"
)
set "LAST_OPENED="
if exist "_LOGS_HE_THONG\.last_opened_stamp" set /p LAST_OPENED=<"_LOGS_HE_THONG\.last_opened_stamp"
if "%LAST_OPENED%"=="" if exist "_LOGS_HE_THONG" start "" explorer "_LOGS_HE_THONG"
echo HOAN TAT! Thu muc _LOGS_HE_THONG\ chua FULL log hanh vi ^& loi da duoc tu dong mo!
echo Bam 2_CAP_NHAT_1_CLICK.bat de day kho TS10 moi len GitHub/Vercel.
pause
exit /b 0

:ERR_STOP
echo.
echo CO LOI XAY RA! Dang kiem tra ^& tu dong mo thu muc _LOGS_HE_THONG\ ^& file FULL LOG LOI...
if not exist "_LOGS_HE_THONG" mkdir "_LOGS_HE_THONG"
set "OCR_ERR_FILE="
if exist "_LOGS_HE_THONG\LATEST_OCR_ERROR.txt" set /p OCR_ERR_FILE=<"_LOGS_HE_THONG\LATEST_OCR_ERROR.txt"
if not "%OCR_ERR_FILE%"=="" if exist "%OCR_ERR_FILE%" start "" notepad "%OCR_ERR_FILE%"
start "" explorer "_LOGS_HE_THONG"
pause
exit /b 1
