@echo off
chcp 65001 >nul
set "PYTHONUTF8=1"
set "PYTHONIOENCODING=utf-8"
cd /d "%~dp0"
echo ============================================================
echo   S16 HYBRID 5-STAGE OCR STUDIO (v3.16)
echo ============================================================
if not exist "keys.txt" if exist "keys.example.txt" copy /y "keys.example.txt" "keys.txt" >nul
if not exist ".venv\Scripts\python.exe" (
    call CAI_DAT_1_CLICK.bat --no-pause
    if errorlevel 1 (
        pause
        exit /b 1
    )
)
".venv\Scripts\python.exe" main.py --menu
pause
exit /b 0
