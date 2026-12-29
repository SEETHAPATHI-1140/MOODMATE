@echo off
title MoodMate Launcher
set "ROOT=%~dp0"

echo Starting MoodMate Backend (FastAPI + Text & Audio ML on port 8000)...
start "MoodMate Backend" /D "%ROOT%backend" cmd /k ".venv\Scripts\python.exe -m uvicorn app.main:app --reload --reload-dir app --port 8000"

echo Starting MoodMate Frontend (React + Vite exposed to Wi-Fi on port 5173)...
start "MoodMate Frontend" /D "%ROOT%frontend" cmd /k "npm.cmd run dev -- --host"

echo Waiting 6 seconds for servers to start...
timeout /t 6 /nobreak >nul

echo Opening http://localhost:5173 in your default browser...
start "" "http://localhost:5173"
