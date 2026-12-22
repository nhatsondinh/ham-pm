@echo off
setlocal EnableExtensions
chcp 65001 >nul
cd /d "%~dp0"

set "HOST=0.0.0.0"
set "PORT=3000"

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
echo   HAM PM - Chay che do LAN tren Windows
echo ==========================================
echo Local : http://localhost:%PORT%
echo LAN   : http://^<IP-may-chu^>:%PORT%
echo.
echo Goi y lay IP may chu:
echo   ipconfig ^| findstr /i "IPv4"
echo.
echo Thu muc du lieu: %~dp0data
echo Nhan Ctrl+C de dung server.
echo.

start "" "http://localhost:%PORT%"
node "%~dp0server.js"
set "EXIT_CODE=%ERRORLEVEL%"
echo.
if not "%EXIT_CODE%"=="0" (
  echo [HAM PM] Server da dung (ma loi: %EXIT_CODE%).
  echo Kiem tra: port 3000 co bi chiem, hoac Firewall chan port %PORT%.
  echo.
  pause
)
endlocal
