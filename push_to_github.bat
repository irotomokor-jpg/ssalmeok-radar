@echo off
cd /d "%~dp0"
echo === Syncing with remote GitHub Actions commits ===
git pull -X ours --no-edit origin main
echo.
echo === Pushing v2.0 ssalmeok-radar to https://github.com/irotomokor-jpg/ssalmeok-radar ===
git push -u origin main
if %ERRORLEVEL% EQU 0 (
  echo.
  echo [SUCCESS] Push complete! Live URL: https://irotomokor-jpg.github.io/ssalmeok-radar/
  start "" "https://irotomokor-jpg.github.io/ssalmeok-radar/"
) else (
  echo.
  echo [ERROR] Push failed. Please copy the error lines above and paste them in chat.
)
echo.
pause
