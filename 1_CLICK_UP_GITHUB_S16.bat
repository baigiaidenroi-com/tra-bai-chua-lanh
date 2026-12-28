@echo off
chcp 65001 >nul
cd /d "%~dp0"
where py >nul 2>&1
if errorlevel 1 (
  python "scripts/push_review.py"
) else (
  py -3 "scripts/push_review.py"
)
set "S16_EXIT=%ERRORLEVEL%"
echo.
if not "%S16_EXIT%"=="0" echo Có lỗi. Không tiếp tục triển khai.
pause
exit /b %S16_EXIT%
