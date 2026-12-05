@echo off
cd /d "%~dp0"
set PORT=8013
py -c "import http.server" >nul 2>&1
if not errorlevel 1 (
 start "NGT Origen" cmd /k "py -m http.server %PORT% --bind 127.0.0.1"
 goto open
)
python -c "import http.server" >nul 2>&1
if not errorlevel 1 (
 start "NGT Origen" cmd /k "python -m http.server %PORT% --bind 127.0.0.1"
 goto open
)
where npx >nul 2>&1
if not errorlevel 1 (
 start "NGT Origen" cmd /k "npx --yes http-server . -a 127.0.0.1 -p %PORT% -c-1"
 goto open
)
echo Necesitas Python o Node.js.
pause
exit /b 1
:open
timeout /t 3 /nobreak >nul
start "" "http://127.0.0.1:%PORT%/origin-preview/?motion=1"
