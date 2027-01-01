@echo off
chcp 65001 >nul
set "PYTHONUTF8=1"
set "PYTHONIOENCODING=utf-8"
cd /d "%~dp0"
echo ============================================================
echo   S16 AI KEY HUB PRO ^& OCR STUDIO (v3.48) - 1-CLICK WEB UI
echo ============================================================
if not exist ".venv\Scripts\python.exe" (
    call CAI_DAT_1_CLICK.bat --no-pause
    if errorlevel 1 (
        pause
        exit /b 1
    )
)
".venv\Scripts\python.exe" "modules\key_hub_server.py"
pause
exit /b 0
