@echo off
cd /d "%~dp0"
set PORT=4391
echo Open http://127.0.0.1:4391/ in your browser. Keep this window open while using Nabd.
node server.cjs
pause
