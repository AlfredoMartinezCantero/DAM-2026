@echo off
setlocal
cd /d "%~dp0"
if exist ".venv\Scripts\python.exe" goto dependencias
where py >nul 2>nul
if errorlevel 1 goto python
py -3 -m venv .venv
if errorlevel 1 goto error
goto dependencias

:python
python -m venv .venv
if errorlevel 1 goto error

:dependencias
".venv\Scripts\python.exe" -c "from websockets.asyncio.client import connect; assert 'proxy' in __import__('inspect').signature(connect).parameters" >nul 2>nul
if not errorlevel 1 goto iniciar
".venv\Scripts\python.exe" -m pip install -r requirements.txt
if errorlevel 1 goto error

:iniciar
".venv\Scripts\python.exe" iniciar.py %*
if errorlevel 1 goto error
exit /b 0

:error
echo No se pudo abrir Atlas GPX. Revisa el mensaje anterior y el README.md.
pause
exit /b 1
