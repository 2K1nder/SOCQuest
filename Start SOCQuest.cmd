@echo off
cd /d "%~dp0"
docker info >nul 2>&1 || docker desktop start
docker compose up -d --build
if errorlevel 1 (
  pause
  exit /b 1
)
if not defined SOC_PORT set "SOC_PORT=8787"
for /L %%i in (1,1,30) do (
  curl.exe -fsS http://127.0.0.1:%SOC_PORT%/api/state >nul 2>&1 && goto ready
  timeout /t 1 /nobreak >nul
)
docker compose logs --tail 15 app
pause
exit /b 1
:ready
start "" "http://127.0.0.1:%SOC_PORT%/"
