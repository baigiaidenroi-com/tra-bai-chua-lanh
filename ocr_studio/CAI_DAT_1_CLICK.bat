@echo off
chcp 65001 >nul
set "PYTHONUTF8=1"
set "PYTHONIOENCODING=utf-8"
cd /d "%~dp0"
echo ============================================================
echo   CAI DAT 1-CLICK TU DONG: S16 HYBRID 5-STAGE OCR (v3.62)
echo   Toi uu cho Windows i5-8250U / 12GB RAM / MX130 2GB VRAM
echo ============================================================
if not exist "keys.txt" if exist "keys.example.txt" (
    copy /y "keys.example.txt" "keys.txt" >nul
    echo [0/4] Da tao san tep ocr_studio\keys.txt tu ban mau keys.example.txt.
)

call :FIND_PY312_OR_DEFAULT
if exist ".venv\Scripts\python.exe" if not "%S16_PY_IS_312%"=="0" (
    ".venv\Scripts\python.exe" -c "import sys; raise SystemExit(0 if sys.version_info < (3,13) else 1)" >nul 2>&1
    if errorlevel 1 (
        echo [INFO] Phat hien Python 3.10-3.12 tren may - tu tao lai .venv cho RapidOCR Offline...
        rmdir /s /q ".venv"
    )
)
if not exist ".venv\Scripts\python.exe" (
    echo [1/4] Dang tao moi truong ao .venv bang %S16_PY_CMD%...
    %S16_PY_CMD% -m venv .venv
    if errorlevel 1 goto :ERR_STOP
)

echo [2/4] Dang nang pip va cai cac goi sieu nhe trong requirements.txt...
".venv\Scripts\python.exe" -m pip install --upgrade pip
".venv\Scripts\python.exe" -m pip install -r requirements.txt
if errorlevel 1 goto :ERR_STOP

echo [3/4] Dang kiem tra/tu dong bat RapidOCR Offline CPU...
call :CHECK_RAPIDOCR
if not errorlevel 1 goto :STEP_VERIFY

echo   - Dang tu cai dat rapidocr + onnxruntime (ban moi cho Python 3.13/3.14)...
".venv\Scripts\python.exe" -m pip install rapidocr onnxruntime
call :CHECK_RAPIDOCR
if not errorlevel 1 goto :STEP_VERIFY

echo   - RapidOCR chua co ban wheel cho Python hien tai -> Tu dong cai them Python 3.12 (1-Click)...
where winget >nul 2>&1
if errorlevel 1 goto :WARN_NO_OFFLINE
winget install --id Python.Python.3.12 -e --silent --accept-package-agreements --accept-source-agreements
call :FIND_PY312_OR_DEFAULT
if "%S16_PY_IS_312%"=="0" goto :WARN_NO_OFFLINE
echo   - Da cai xong Python 3.12! Dang tu dong chuyen .venv sang Python 3.12...
rmdir /s /q ".venv"
%S16_PY_CMD% -m venv .venv
if errorlevel 1 goto :ERR_STOP
".venv\Scripts\python.exe" -m pip install --upgrade pip
".venv\Scripts\python.exe" -m pip install -r requirements.txt
if errorlevel 1 goto :ERR_STOP
goto :STEP_VERIFY

:WARN_NO_OFFLINE
echo [LUU Y] Chua bat duoc RapidOCR Offline (che do chinh Hybrid Gemini Flash + DOCX/PDF van chay 100%%!).

:STEP_VERIFY
echo [3B/4] Kiem tra playwright (cho tinh nang 1-Click Drive Folder Tong dung Edge co san)...
".venv\Scripts\python.exe" -c "import playwright" >nul 2>&1 || ".venv\Scripts\python.exe" -m pip install --quiet playwright
echo [4/4] Kiem tra nhanh cum module Tang 1-5...
".venv\Scripts\python.exe" main.py --inspect-only
if errorlevel 1 goto :ERR_STOP
echo.
echo [HOAN TAT 100%%] San sang chay! Bam CHAY_1_CLICK.bat (hoac 6_NAP_DE_OCR_TS10.bat chon 0) de mo Web AI Key Hub Pro!
if /i not "%~1"=="--no-pause" pause
exit /b 0

:FIND_PY312_OR_DEFAULT
set "S16_PY_CMD=python"
set "S16_PY_IS_312=0"
py -3.12 --version >nul 2>&1 && (set "S16_PY_CMD=py -3.12" & set "S16_PY_IS_312=1" & exit /b 0)
if exist "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" (
    set S16_PY_CMD="%LOCALAPPDATA%\Programs\Python\Python312\python.exe"
    set "S16_PY_IS_312=1"
    exit /b 0
)
py -3.11 --version >nul 2>&1 && (set "S16_PY_CMD=py -3.11" & set "S16_PY_IS_312=1" & exit /b 0)
py -3.10 --version >nul 2>&1 && (set "S16_PY_CMD=py -3.10" & set "S16_PY_IS_312=1" & exit /b 0)
exit /b 0

:CHECK_RAPIDOCR
".venv\Scripts\python.exe" -c "import importlib.util as u; raise SystemExit(0 if (u.find_spec('rapidocr_onnxruntime') or u.find_spec('rapidocr')) else 1)" >nul 2>&1
exit /b %errorlevel%

:ERR_STOP
echo.
echo [LOI] Cai dat chua thanh cong. Kiem tra ket noi mang hoac Python 3.10-3.14.
if /i not "%~1"=="--no-pause" pause
exit /b 1
