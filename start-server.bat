@echo off
setlocal EnableExtensions
chcp 65001 >nul
cd /d "%~dp0"

set "PORT=3000"
set "HOST=127.0.0.1"

where node >nul 2>nul
if errorlevel 1 (
  echo [HAM PM] Khong tim thay Node.js trong PATH.
  echo.
  echo Cai Node.js LTS (khuyen dung): https://nodejs.org/
  echo Sau khi cai xong, dong cua so nay va chay lai file.
  echo.
  pause
  exit /b 1
)

echo ==========================================
echo   HAM PM - Chay noi bo tren Windows
echo ==========================================
echo URL: http://localhost:%PORT%
echo Thu muc du lieu: %~dp0data
echo Nhan Ctrl+C de dung server.
echo.

start "" "http://localhost:%PORT%"
node "%~dp0server.js"
set "EXIT_CODE=%ERRORLEVEL%"
echo.
if not "%EXIT_CODE%"=="0" (
  echo [HAM PM] Server da dung (ma loi: %EXIT_CODE%).
  echo Kiem tra: port 3000 co bi chiem, hoac Node.js loi.
  echo.
  pause
)
endlocal
