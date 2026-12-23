@echo off
cd /d "%~dp0"
echo ==== Fasal Fiesta launcher ====

if not exist node_modules (
  echo Installing Node packages...
  call npm install
  if errorlevel 1 (
    echo.
    echo NPM INSTALL FAILED. Check Node.js 20 or 22 LTS is installed: node -v
    pause
    exit /b 1
  )
)

echo.
echo Starting... the browser opens in about 15 seconds at http://localhost:3000
start "" cmd /c "timeout /t 15 >nul & start http://localhost:3000"
call npm start
pause
