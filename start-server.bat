@echo off
cd /d "%~dp0"
set PORT=3000
set HOST=127.0.0.1
echo Starting HAM PM server...
echo Open: http://localhost:%PORT%
start "" http://localhost:%PORT%
node server.js
pause
