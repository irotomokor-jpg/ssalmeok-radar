@echo off
title Ssalmeok Radar Auto-Sync (Every 10 min)
cd /d "%~dp0"
set INTERVAL_MIN=10
:loop
node src\auto_sync.mjs
if %errorlevel%==75 goto loop
if %errorlevel%==76 exit /b 0
echo Auto-sync stopped. Restarting in 60 seconds. Close this window to quit.
timeout /t 60
goto loop
