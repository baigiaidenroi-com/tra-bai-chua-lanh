@echo off
chcp 65001 >nul
set "PYTHONUTF8=1"
set "PYTHONIOENCODING=utf-8"
cd /d "%~dp0"
title 0. GOM FULL CODE S16 GUI AI (SACH RAC + COPY CLIPBOARD)

set PYCMD=
where py >nul 2>&1 && set PYCMD=py -3
if "%PYCMD%"=="" where python >nul 2>&1 && set PYCMD=python
if "%PYCMD%"=="" where python3 >nul 2>&1 && set PYCMD=python3
if "%PYCMD%"=="" goto NO_PY

%PYCMD% scripts\deployer_pack.py
set RC=%ERRORLEVEL%
echo.
if "%RC%"=="0" (
  echo [TRANG THAI] THANH CONG 100%% - Ma: 0
) else (
  echo [TRANG THAI] CO LOI - DUNG AN TOAN - Ma: %RC%
)
pause
exit /b %RC%

:NO_PY
echo [LOI] May chua cai Python 3! Hay cai Python 3 roi chay lai.
pause
exit /b 1
