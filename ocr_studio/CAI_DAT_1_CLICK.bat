@echo off
chcp 65001 >nul
set "PYTHONUTF8=1"
set "PYTHONIOENCODING=utf-8"
cd /d "%~dp0"
echo ============================================================
echo   CAI DAT 1-CLICK: S16 HYBRID 5-STAGE OCR STUDIO (v3.17)
echo   Toi uu cho Windows i5-8250U / 12GB RAM / MX130 2GB VRAM
echo ============================================================
if not exist "keys.txt" if exist "keys.example.txt" (
    copy /y "keys.example.txt" "keys.txt" >nul
    echo [0/3] Da tao san tep ocr_studio\keys.txt tu ban mau keys.example.txt.
)
set "S16_PY_CMD=python"
py -3.12 --version >nul 2>&1 && set "S16_PY_CMD=py -3.12"
if "%S16_PY_CMD%"=="python" (py -3.11 --version >nul 2>&1 && set "S16_PY_CMD=py -3.11")
if "%S16_PY_CMD%"=="python" (py -3.10 --version >nul 2>&1 && set "S16_PY_CMD=py -3.10")
if exist ".venv\Scripts\python.exe" if not "%S16_PY_CMD%"=="python" (
    ".venv\Scripts\python.exe" -c "import sys; raise SystemExit(0 if sys.version_info < (3,13) else 1)" >nul 2>&1
    if errorlevel 1 (
        echo [INFO] Phat hien Python ^<=3.12 tren may - dang tao lai .venv de ho tro RapidOCR Offline...
        rmdir /s /q ".venv"
    )
)
if not exist ".venv\Scripts\python.exe" (
    echo [1/3] Dang tao moi truong ao .venv bang %S16_PY_CMD%...
    %S16_PY_CMD% -m venv .venv
    if errorlevel 1 goto :ERR_STOP
)
echo [2/3] Dang nang pip va cai cac goi sieu nhe trong requirements.txt...
".venv\Scripts\python.exe" -m pip install --upgrade pip
".venv\Scripts\python.exe" -m pip install -r requirements.txt
if errorlevel 1 goto :ERR_STOP
".venv\Scripts\python.exe" -c "import sys; raise SystemExit(0 if sys.version_info >= (3,13) else 1)" >nul 2>&1
if not errorlevel 1 (
    echo [2B/3] Python 3.13/3.14: Dang thu cai du phong RapidOCR v2/v3...
    ".venv\Scripts\python.exe" -m pip install rapidocr onnxruntime >nul 2>&1
    if errorlevel 1 (
        echo [LUU Y] RapidOCR Offline chua co goi wheel cho Python 3.14.
        echo         Che do chinh Hybrid Gemini Flash + DOCX/PDF van hoat dong 100%%!
        echo         De bat them du phong Offline CPU, cai Python 3.12 roi chay lai buoc nay.
    )
)
echo [3/3] Kiem tra nhanh cum module Tang 1-5...
".venv\Scripts\python.exe" main.py --inspect-only
if errorlevel 1 goto :ERR_STOP
echo.
echo [HOAN TAT] San sang chay! Hay dan danh sach key vao keys.txt roi bam CHAY_1_CLICK.bat.
if /i not "%~1"=="--no-pause" pause
exit /b 0
:ERR_STOP
echo.
echo [LOI] Cai dat chua thanh cong. Kiem tra ket noi mang hoac Python 3.10-3.14.
if /i not "%~1"=="--no-pause" pause
exit /b 1
