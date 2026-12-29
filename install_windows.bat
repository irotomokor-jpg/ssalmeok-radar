@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0launcher\install.ps1" %*
if not "%1"=="-Quiet" pause
