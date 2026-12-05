@echo off
setlocal
cd /d "%~dp0"
set "PORT=8012"
echo NGT - Viaje cinematografico
echo Vista previa local. No modifica la web publicada.
py -c "import http.server" >nul 2>&1
if not errorlevel 1 (
  start "NGT - Servidor local" cmd /k "py -m http.server %PORT% --bind 127.0.0.1"
  goto open
)
python -c "import http.server" >nul 2>&1
if not errorlevel 1 (
  start "NGT - Servidor local" cmd /k "python -m http.server %PORT% --bind 127.0.0.1"
  goto open
)
where npx >nul 2>&1
if not errorlevel 1 (
  start "NGT - Servidor local" cmd /k "npx --yes http-server . -a 127.0.0.1 -p %PORT% -c-1"
  goto open
)
echo No se encontro Python ni Node.js. Instala uno y vuelve a ejecutar.
pause
exit /b 1
:open
timeout /t 3 /nobreak >nul
start "" "http://127.0.0.1:%PORT%/?motion=1"
endlocal
