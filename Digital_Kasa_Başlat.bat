@echo off
chcp 65001 >nul
title Ally Cafe - POS Sistemi

cd /d "%~dp0"

echo ======================================================
echo           Ally Cafe - POS Sistemi
echo ======================================================
echo.
echo  Uygulama baslatiliyor...
echo  Tarayici otomatik olarak acilacak.
echo  Bu pencereyi kapatmak uygulamayi durdurur.
echo.
echo ======================================================
echo.

REM Node.js kontrolu
where node >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo [HATA] Node.js bulunamadi! Lutfen Node.js yukleyin: https://nodejs.org
    pause
    exit /b 1
)

REM Root bagimliliklari kontrol et
if not exist "node_modules" (
    echo [*] Frontend bagimliliklari kuruluyor...
    call npm install
)

REM Sunucu bagimliliklarini kontrol et
if not exist "server\node_modules" (
    echo [*] Sunucu bagimliliklari kuruluyor...
    pushd server
    call npm install
    popd
)

REM Arka plan sunucusunu baslat (Port 3001)
echo [*] Yazici ve Veritabani sunucusu baslatiliyor...
pushd server
start "AllyCafe-Server" /MIN cmd /c "node index.js"
popd

REM Sunucunun ayaga kalkmasi icin kisa bekleme
ping 127.0.0.1 -n 3 >nul
echo [OK] Yazici ve Veritabani sunucusu hazir (port 3001).
echo.

REM Web arayuzunu baslat (Port 5173 - Tarayici otomatik acilir)
echo [*] Web arayuzu baslatiliyor...
call npm run dev

REM Kapatilirken arka plan sunucusunu da temizle
taskkill /FI "WINDOWTITLE eq AllyCafe-Server*" /T /F >nul 2>&1
