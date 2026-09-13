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

REM Onceki oturumlardan kalan port cakismasini temizle
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3001" ^| findstr "LISTENING"') do taskkill /f /pid %%a >nul 2>&1

REM Sunucu (Port 3001) ve Web Arayuzu (Port 5173) tek pencerede baslatiliyor
echo [*] Sunucu ve Web arayuzu baslatiliyor...
echo.
call npm run dev
