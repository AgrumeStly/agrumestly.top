@echo off
setlocal
chcp 65001 >nul
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Install Node.js or add it to PATH.
  pause
  exit /b 1
)
node "%~dp0scripts\push.cjs" %*
set "push_exit=%errorlevel%"
echo.
pause
exit /b %push_exit%
