@echo off
title Ssalmeok Radar Auto-Sync (Every 10 min)
cd /d "%~dp0"
set INTERVAL_MIN=10
node src\auto_sync.mjs
pause
