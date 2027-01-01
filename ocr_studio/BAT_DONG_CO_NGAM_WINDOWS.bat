@echo off
chcp 65001 >nul
set "PYTHONUTF8=1"
set "PYTHONIOENCODING=utf-8"
cd /d "%~dp0"
set "STARTUP_VBS=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\S16_Studio_Silent_Agent.vbs"
set "LOCAL_VBS=%~dp0_run_silent_agent.vbs"

echo ====================================================================
echo   S16 v3.58 - DONG CO PC CHAY NGAM CHO CHROME ADMIN DASHBOARD
echo   (Chay ngam 0 cua so den, ~30MB RAM, dieu khien 100%% trong Chrome!)
echo ====================================================================
echo   [1] Bat Dong Co Ngam NGAY BAY GIO ^& Tu Chay Moi Khi Mo May Windows
echo   [2] Chi Bat Dong Co Ngam trong phien nay (khong gan khoi dong cung Win)
echo   [3] Go khoi dong cung Windows ^& Tat Dong Co Ngam
echo.
set /p "S16_AG_OPT=Chon chuc nang (1/2/3, mac dinh 1): "
if "%S16_AG_OPT%"=="" set "S16_AG_OPT=1"
if "%S16_AG_OPT%"=="3" goto :OPT_REMOVE

set "PYW_EXE=%~dp0.venv\Scripts\pythonw.exe"
if not exist "%PYW_EXE%" set "PYW_EXE=%~dp0.venv\Scripts\python.exe"
if not exist "%PYW_EXE%" set "PYW_EXE=pythonw.exe"

(
echo Set sh = CreateObject("WScript.Shell"^)
echo sh.CurrentDirectory = "%~dp0"
echo sh.Run """%PYW_EXE%"" ""%~dp0modules\key_hub_server.py"" --no-browser", 0, False
) > "%LOCAL_VBS%"

if "%S16_AG_OPT%"=="1" (
    copy /y "%LOCAL_VBS%" "%STARTUP_VBS%" >nul
    echo [OK] Da cai tu dong chay ngam khi khoi dong Windows!
)
wscript.exe "%LOCAL_VBS%"
echo [OK] Dong co PC S16 Studio da bat ngam tai http://127.0.0.1:8765 (0 cua so den!).
echo      Bay gio thay chi can mo Chrome -^> App S16 -^> Admin T11 -^> Tab 7.4 de bam nut!
pause
exit /b 0

:OPT_REMOVE
if exist "%STARTUP_VBS%" del /f /q "%STARTUP_VBS%"
echo [OK] Da go khoi dong cung Windows!
pause
exit /b 0
