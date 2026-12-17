@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion
title Ally Cafe - Otomatik Guncelleme

set "PROJECT_DIR=%~dp0"
if "!PROJECT_DIR:~-1!"=="\" set "PROJECT_DIR=!PROJECT_DIR:~0,-1!"

if not exist "!PROJECT_DIR!\scripts\update.ps1" (
    echo [HATA] scripts\update.ps1 bulunamadi!
    pause
    exit /b 1
)

REM PowerShell scriptini gecici klasore kopyalayip calistir (guncelleme sirasinda kendini ezebilmesi icin)
set "TMP_PS=%TEMP%\digital_kasa_update_%RANDOM%.ps1"
copy /y "!PROJECT_DIR!\scripts\update.ps1" "!TMP_PS!" >nul

(
    powershell.exe -NoProfile -ExecutionPolicy Bypass -File "!TMP_PS!" -ProjectDir "!PROJECT_DIR!"
    set "UPD_ERR=!ERRORLEVEL!"
    del /f /q "!TMP_PS!" >nul 2>&1

    if "!UPD_ERR!" neq "0" (
        echo.
        echo Guncelleme tamamlanamadi. Yukaridaki hata mesajini kontrol edin.
        pause
        exit /b !UPD_ERR!
    )

    echo.
    set "START_NOW="
    set /p "START_NOW=Uygulama simdi baslatilsin mi? (E/H) [E]: "
    if "!START_NOW!"=="" set "START_NOW=E"
    if /i "!START_NOW!"=="E" (
        call "!PROJECT_DIR!\Digital_Kasa_Başlat.bat"
    ) else (
        echo Kapatmak icin bir tusa basin...
        pause >nul
    )
    exit /b 0
)
