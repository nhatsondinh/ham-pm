@echo off
cd /d "%~dp0"
set HOST=0.0.0.0
set PORT=3000
echo Starting HAM PM server (LAN mode)...
echo Local: http://localhost:3000
echo LAN:   http://^<IP-may-chu^>:3000
start "" http://localhost:%PORT%
node server.js
pause
