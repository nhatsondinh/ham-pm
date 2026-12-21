@echo off
cd /d "%~dp0"
echo Starting HAM PM server...
echo Open: http://localhost:3000
node server.js
pause
