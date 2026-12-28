@echo off
cd /d "%~dp0"
echo === Pushing ssalmeok-radar to https://github.com/irotomokor-jpg/ssalmeok-radar ===
echo.
git push -u origin main
if %ERRORLEVEL% EQU 0 (
  echo.
  echo [SUCCESS] Push complete! Opening GitHub Pages settings...
  start "" "https://github.com/irotomokor-jpg/ssalmeok-radar/settings/pages"
) else (
  echo.
  echo [ERROR] Push failed. Please copy the error lines above and paste them in chat.
)
echo.
pause
