@echo off
chcp 65001 >nul
title Gida Paylasim Platformu - Cloudflare Tunnel
cd /d "%~dp0"

set "CF=C:\Program Files (x86)\cloudflared\cloudflared.exe"
if not exist "%CF" (
  echo  HATA: cloudflared bulunamadi.
  echo  Kurmak icin:  winget install --id Cloudflare.cloudflared
  pause
  exit /b 1
)

echo.
echo  Once siteyi baslatin: baslat.bat
echo  Sonra bu pencereyi acin. Asagida https://....trycloudflare.com adresi cikacak.
echo  O adresi arkadaslarinizla paylasabilirsiniz.
echo  Kapatmak icin: bu pencerede Ctrl+C
echo.

"%CF%" tunnel --url http://127.0.0.1:5173 --no-autoupdate
pause
