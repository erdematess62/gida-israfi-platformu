@echo off
chcp 65001 >nul
title Gida Paylasim Platformu - Sunucu (tek port)
cd /d "%~dp0"

if not exist "backend\.venv\Scripts\python.exe" (
  echo  HATA: backend\.venv bulunamadi.
  pause
  exit /b 1
)

echo  Frontend derleniyor...
pushd frontend
call npm run build
popd

echo.
echo  Sunucu: http://127.0.0.1:8000  (frontend + API ayni porttan)
echo  Kapatmak icin: Ctrl+C
echo.
cd backend
.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000
pause
