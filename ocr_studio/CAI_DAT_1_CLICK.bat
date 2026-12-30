@echo off
chcp 65001 >nul
set "PYTHONUTF8=1"
set "PYTHONIOENCODING=utf-8"
cd /d "%~dp0"
echo ============================================================
echo   CAI DAT 1-CLICK: S16 HYBRID 5-STAGE OCR STUDIO (v3.16)
echo   Toi uu cho Windows i5-8250U / 12GB RAM / MX130 2GB VRAM
echo ============================================================
if not exist "keys.txt" if exist "keys.example.txt" (
    copy /y "keys.example.txt" "keys.txt" >nul
    echo [0/3] Da tao san tep ocr_studio\keys.txt tu ban mau keys.example.txt.
)
if not exist ".venv\Scripts\python.exe" (
    echo [1/3] Dang tao moi truong ao .venv...
    python -m venv .venv
    if errorlevel 1 goto :ERR_STOP
)
echo [2/3] Dang nang pip va cai dung 8 goi sieu nhe trong requirements.txt...
".venv\Scripts\python.exe" -m pip install --upgrade pip
".venv\Scripts\python.exe" -m pip install -r requirements.txt
if errorlevel 1 goto :ERR_STOP
echo [3/3] Kiem tra nhanh cum module Tang 1-5...
".venv\Scripts\python.exe" main.py --inspect-only
if errorlevel 1 goto :ERR_STOP
echo.
echo [HOAN TAT] San sang chay! Hay dan danh sach key vao keys.txt roi bam CHAY_1_CLICK.bat.
if /i not "%~1"=="--no-pause" pause
exit /b 0
:ERR_STOP
echo.
echo [LOI] Cai dat chua thanh cong. Kiem tra ket noi mang hoac Python 3.10+.
if /i not "%~1"=="--no-pause" pause
exit /b 1
