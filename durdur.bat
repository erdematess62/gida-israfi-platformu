@echo off
chcp 65001 >nul
title Gida Paylasim Platformu - Durdur
echo.
echo  8000 ve 5173 portlarindaki sunucular durduruluyor...
for /f "tokens=5" %%p in ('netstat -ano ^| findstr /r /c:":8000 .*LISTENING" /c:":5173 .*LISTENING"') do (
  taskkill /f /pid %%p >nul 2>&1 && echo  Durduruldu: PID %%p
)
echo  Bitti.
ping -n 4 127.0.0.1 >nul
