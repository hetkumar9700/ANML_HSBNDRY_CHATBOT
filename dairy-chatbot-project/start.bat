@echo off
title KisanMitra AI — Dairy Farmer Assistant
color 0A

echo.
echo  ============================================
echo   KisanMitra AI — Dairy Farmer Assistant
echo  ============================================
echo.

REM ── Check Python ──────────────────────────────
python --version >nul 2>&1
if errorlevel 1 (
    echo  [ERROR] Python not found. Install from python.org
    pause & exit /b 1
)

REM ── Check .env ────────────────────────────────
if not exist "backend\.env" (
    echo  [ERROR] backend\.env not found!
    echo.
    echo  Steps:
    echo  1. Open backend\.env
    echo  2. Set GEMINI_API_KEY=your-key-here
    echo  3. Get key from: https://aistudio.google.com/app/apikey
    echo.
    pause & exit /b 1
)

REM ── Virtual environment ───────────────────────
if not exist "backend\venv\" (
    echo  [1/3] Creating virtual environment...
    python -m venv backend\venv
)

REM ── Install dependencies ──────────────────────
echo  [2/3] Checking dependencies...
backend\venv\Scripts\pip install -q -r backend\requirements.txt

REM ── Start Flask server ────────────────────────
echo  [3/3] Starting KisanMitra AI server...
echo.
start "KisanMitra AI" cmd /k "backend\venv\Scripts\activate && cd backend && python app.py"

REM ── Wait then open browser ────────────────────
timeout /t 4 /nobreak >nul

echo  ============================================
echo   Server running at: http://localhost:5000
echo  ============================================
echo.
start http://localhost:5000

echo  Press any key to STOP the server...
pause >nul

taskkill /FI "WindowTitle eq KisanMitra AI*" /T /F >nul 2>&1
echo  Server stopped. Goodbye!
timeout /t 2 /nobreak >nul
