@echo off
chcp 65001 >nul
set "PYTHONUTF8=1"
set "PYTHONIOENCODING=utf-8"
title S16 V9.0 - AUTO TEST NGAM FULL A-Z - DONG HO TIEN DO TRUC TIEP
color 0A
cd /d "%~dp0"
echo ================================================================================
echo   S16 V9.0 - CHE DO 2: AUTO TEST NGAM FULL A-Z - CO DONG HO TIEN DO TUNG GIAY
echo   - Tang 0 (~25-45s): QA 10 Cong + Gate 10 + ALL 23 Py Suites + OCR + Node
echo   - Tang 1 (~30-50s): API Bien V9.0 tren SANDBOX (T1-01..T1-19) - 0 MB Chrome
echo   - Tang 2 (~2-3 ph): Full 10 Nhom UI Headless G1..G10 (1 Chromium ~280MB RAM)
echo   ----------------------------------------------------------------------------
echo   [F] Mac dinh 6s: Chay FULL 3 Tang A-Z (~3-4 phut, co dong ho giay lien tuc)
echo   [Q] Nhanh ~1ph : Chi chay Tang 0 + Tang 1 - 0 Chrome (kiem tra code & API)
echo   [U] Chi UI ~2ph: Chi chay Tang 2 Headless G1..G10
echo   [P] Chi PvP+AI : Chi chay Tang 2 Headless G7 + G9 + G10 (~50s)
echo   [C] Doi Link   : Doi link Staging sandbox.html
echo   (LUU Y: Cua so CMD se GIU NGUYEN cho den khi Thay bam X - KHONG tu tat!)
echo ================================================================================
echo.
if not exist "robot_auto_silent.cjs" goto ERR_MISSING
where node >nul 2>&1
if errorlevel 1 goto ERR_NO_NODE
if exist ".pov_engine\node_modules\playwright-core\package.json" goto ENGINE_OK
echo [LAN DAU DUY NHAT] Dang cai dong co nhe playwright-core khoang 5MB...
if not exist ".pov_engine" mkdir ".pov_engine"
pushd ".pov_engine"
if not exist "package.json" echo {"name":"s16-pov-engine","private":true}> package.json
call npm install playwright-core --no-audit --no-fund
if errorlevel 1 goto ERR_NPM
popd
:ENGINE_OK
set "DEFAULT_URL=https://tra-bai-chua-lanh-git-staging-bai-giai-den-roi.vercel.app/sandbox.html?sb=1"
if exist ".s16_pov_url.txt" set /p DEFAULT_URL=<".s16_pov_url.txt"
set "S16_AUTO_MODE=FULL"
set "S16_GROUPS=G1,G2,G3,G4,G5,G6,G7,G8,G9,G10"
echo [LINK TEST] %DEFAULT_URL%
choice /c FQUPC /t 6 /d F /n /m "Chon che do ngam: [F]=Full (~3-4p) | [Q]=Nhanh (~1p) | [U]=UI (~2p) | [P]=G7+G9+G10 | [C]=Doi Link: "
if errorlevel 5 goto CHG_URL
if errorlevel 4 goto M_PVP
if errorlevel 3 goto M_UI
if errorlevel 2 goto M_QUICK
goto M_FULL
:M_FULL
set "S16_AUTO_MODE=FULL"
set "S16_GROUPS=G1,G2,G3,G4,G5,G6,G7,G8,G9,G10"
goto RUN_SILENT
:M_QUICK
set "S16_AUTO_MODE=QUICK01"
goto RUN_SILENT
:M_UI
set "S16_AUTO_MODE=UI_ONLY"
set "S16_GROUPS=G1,G2,G3,G4,G5,G6,G7,G8,G9,G10"
goto RUN_SILENT
:M_PVP
set "S16_AUTO_MODE=UI_ONLY"
set "S16_GROUPS=G7,G9,G10"
goto RUN_SILENT
:CHG_URL
set "NEW_URL="
set /p NEW_URL="Dan link Staging sandbox.html roi bam Enter: "
if not "%NEW_URL%"=="" set "DEFAULT_URL=%NEW_URL%"
if not "%NEW_URL%"=="" >".s16_pov_url.txt" echo %DEFAULT_URL%
goto M_FULL
:RUN_SILENT
set "S16_POV_URL=%DEFAULT_URL%"
echo.
echo [BAT DAU CHAY NGAM] Dong ho tien do se nhay lien tuc - Thay cu de cua so chay!
echo.
node "robot_auto_silent.cjs"
set "RC=%ERRORLEVEL%"
echo.
if "%RC%"=="0" echo [KET QUA] DAT 100 PERCENT - 0 LOI!
if not "%RC%"=="0" echo [KET QUA] CO MUC LOI (Ma thoat=%RC%) - Xem bao cao HTML hoac AI_FIX_PROMPT.txt!
set "LAST_RPT="
if exist "_BAO_CAO_ROBOT_POV\LATEST_AUTO_SILENT_REPORT.txt" set /p LAST_RPT=<"_BAO_CAO_ROBOT_POV\LATEST_AUTO_SILENT_REPORT.txt"
set "LAST_TXT="
if exist "_BAO_CAO_ROBOT_POV\LATEST_AI_FIX_PROMPT.txt" set /p LAST_TXT=<"_BAO_CAO_ROBOT_POV\LATEST_AI_FIX_PROMPT.txt"
if "%LAST_RPT%"=="" goto END_WAIT
:ASK_ACTION
echo.
choice /c OPX /n /m "Cua so giu nguyen: [O]=Mo Bao Cao HTML | [P]=Mo Prompt AI Fix | [X]=Dong cua so: "
if errorlevel 3 goto END_EXIT
if errorlevel 2 goto OPEN_TXT
start "" "%LAST_RPT%"
goto ASK_ACTION
:OPEN_TXT
if not "%LAST_TXT%"=="" start "" notepad "%LAST_TXT%"
goto ASK_ACTION
:END_WAIT
echo.
pause
:END_EXIT
exit /b %RC%
:ERR_MISSING
echo [LOI] Khong tim thay robot_auto_silent.cjs!
pause
exit /b 1
:ERR_NO_NODE
echo [LOI] May chua cai Node.js LTS!
pause
exit /b 1
:ERR_NPM
popd
echo [LOI] Khong cai duoc playwright-core!
pause
exit /b 1
