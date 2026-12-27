@echo off
setlocal

set "PROJECT_DIR=%~dp0"

if not exist "%PROJECT_DIR%backend\src\server.js" (
  echo Could not find backend\src\server.js next to this launcher.
  pause
  exit /b 1
)

if not exist "%PROJECT_DIR%frontend\package.json" (
  echo Could not find frontend\package.json next to this launcher.
  pause
  exit /b 1
)

curl.exe --silent --fail http://127.0.0.1:5000/api/health >nul 2>nul
if errorlevel 1 (
  start "Portfolio Backend" /D "%PROJECT_DIR%backend" cmd /k "node src\server.js"
)

curl.exe --silent --fail http://127.0.0.1:5173/ >nul 2>nul
if errorlevel 1 (
  start "Portfolio Frontend" /D "%PROJECT_DIR%frontend" cmd /k "npm run dev -- --host localhost --port 5173 --strictPort --open"
) else (
  start "" "http://127.0.0.1:5173/"
)

endlocal
