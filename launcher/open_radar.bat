@echo off
rem Start auto-sync (skipped by auto_sync.mjs if already running) and open the live site
start "Ssalmeok Radar" /min cmd /c ""%~dp0..\auto_sync_github.bat""
start "" "https://irotomokor-jpg.github.io/ssalmeok-radar/"
