@echo off
chcp 65001 >nul
set "PYTHONUTF8=1"
set "PYTHONIOENCODING=utf-8"
cd /d "%~dp0"
title 2. CAP NHAT 1-CLICK S16 - QA 9 CONG + GIT + VERCEL + GAS

set PYCMD=
where py >nul 2>&1 && set PYCMD=py -3
if "%PYCMD%"=="" where python >nul 2>&1 && set PYCMD=python
if "%PYCMD%"=="" where python3 >nul 2>&1 && set PYCMD=python3
if "%PYCMD%"=="" goto NO_PY

%PYCMD% scripts\auto_deployer.py deploy
set RC=%ERRORLEVEL%
echo.
if "%RC%"=="0" (
  echo [TRANG THAI] THANH CONG 100%% (Ma: 0)
) else (
  echo [TRANG THAI] CO LOI - DUNG AN TOAN (Ma: %RC%)
)
pause
exit /b %RC%

:NO_PY
echo [LOI] May chua cai Python 3! Hay cai Python 3 roi chay lai.
pause
exit /b 1
