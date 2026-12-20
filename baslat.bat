@echo off
chcp 65001 >nul
title Gida Paylasim Platformu - Baslatici
cd /d "%~dp0"

echo.
echo  Gida Israfini Onleme Platformu baslatiliyor...
echo.

if not exist "backend\.venv\Scripts\python.exe" (
  echo  HATA: backend\.venv bulunamadi.
  echo  Once backend klasorunde sanal ortami kurun: python -m venv .venv
  pause
  exit /b 1
)
if not exist "frontend\node_modules" (
  echo  HATA: frontend\node_modules bulunamadi.
  echo  Once frontend klasorunde: npm install
  pause
  exit /b 1
)

echo  [1/2] Backend (port 8000)...
start "Gida Backend" /d "%~dp0backend" cmd /k ".venv\Scripts\python.exe -m uvicorn app.main:app --port 8000"

ping -n 5 127.0.0.1 >nul

echo  [2/2] Frontend (port 5173)...
start "Gida Frontend" /d "%~dp0frontend" cmd /k "npm run dev -- --port 5173 --host 127.0.0.1"

echo  Tarayici aciliyor...
ping -n 7 127.0.0.1 >nul
start "" "http://127.0.0.1:5173"

echo.
echo  Site hazir: http://127.0.0.1:5173
echo  Kapatmak icin: durdur.bat  (veya iki siyah pencereyi kapatin)
echo.
ping -n 6 127.0.0.1 >nul
