@echo off
echo ====================================================================
echo   AI Property Jakarta - Fullstack Multi-Service Launcher
echo   (1) AI Service (FastAPI) -> http://127.0.0.1:8001
echo   (2) Backend API (Laravel) -> http://127.0.0.1:8000
echo   (3) Frontend SPA (Vite React) -> http://localhost:5175
echo ====================================================================

echo Starting AI Service (Python FastAPI on port 8001)...
start "AI Service (FastAPI)" cmd /k "cd /d %~dp0ai-service && python -m uvicorn app.main:app --host 127.0.0.1 --port 8001 --reload"

timeout /t 2 /nobreak >nul

echo Starting Backend API (Laravel on port 8000)...
start "Backend API (Laravel)" cmd /k "cd /d %~dp0backend && php artisan serve --host=127.0.0.1 --port=8000"

timeout /t 2 /nobreak >nul

echo Starting Frontend SPA (Vite on port 5175)...
start "Frontend SPA (React)" cmd /k "cd /d %~dp0frontend && npm run dev -- --port 5175 --strictPort"

echo.
echo All services launched!
echo Open your browser at: http://localhost:5175
echo.
pause
