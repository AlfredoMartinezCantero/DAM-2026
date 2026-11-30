@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 goto python
py -3 servidor.py --abrir %*
if errorlevel 1 pause
exit /b

:python
python servidor.py --abrir %*
if errorlevel 1 pause
