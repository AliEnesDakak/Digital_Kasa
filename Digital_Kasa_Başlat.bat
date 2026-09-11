@echo off
chcp 65001 >nul
title Ally Cafe - POS Sistemi

echo ══════════════════════════════════════════
echo        Ally Cafe - POS Sistemi
echo ══════════════════════════════════════════
echo.
echo  Uygulama baslatiliyor...
echo  Tarayici otomatik olarak acilacak.
echo  Bu pencereyi kapatmak uygulamayi durdurur.
echo.
echo ══════════════════════════════════════════

cd /d "%~dp0"

:: Yazici ve veritabani sunucusu bagimliliklar varsa yukle ve arka planda baslat
echo  [*] Yazici ve Veritabani sunucusu baslatiliyor...
pushd server
if not exist node_modules (
    echo  [*] Sunucu bagimliliklari kuruluyor...
    npm install --silent 2>nul
)
start "AllyCafe-Server" /MIN cmd /c "node index.js"
popd

:: Kisa bekleme — sunucunun ayaga kalkmasi icin
timeout /t 2 /nobreak >nul
echo  [OK] Yazici ve Veritabani sunucusu hazir (port 3001)

:: Dev server'ı başlat (tarayıcı Vite tarafından otomatik açılır)
echo  [*] Web arayuzu baslatiliyor...
npm run dev
