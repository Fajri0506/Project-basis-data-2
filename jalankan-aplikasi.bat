@echo off
cd /d "%~dp0"
title Menjalankan BusTrip Polinela
echo ============================================================
echo   Menjalankan Sistem Informasi BusTrip Polinela
echo ============================================================
echo.
echo 0. Memeriksa database MySQL (Port 3306)...
netstat -ano | findstr ":3306 " | findstr "LISTENING" > nul
if errorlevel 1 (
    if exist "D:\xampp\mysql\bin\mysqld.exe" (
        echo    MySQL belum aktif. Menjalankan MySQL XAMPP...
        start "MySQL XAMPP (Port 3306)" "D:\xampp\mysql\bin\mysqld.exe" --defaults-file=D:\xampp\mysql\bin\my.ini --standalone
        timeout /t 4 /nobreak > nul
    ) else (
        echo    [PERINGATAN] MySQL belum aktif. Nyalakan MySQL di XAMPP Control Panel terlebih dahulu.
    )
) else (
    echo    MySQL sudah aktif.
)

echo.
echo 1. Membuka Backend Server (Port 3000)...
start "BusTrip Backend (Port 3000)" /D "%~dp0" cmd /k npm run dev:backend

timeout /t 4 /nobreak > nul

echo 2. Membuka Frontend Vite (Port 5173)...
start "BusTrip Frontend (Port 5173)" /D "%~dp0" cmd /k npm run dev:frontend

timeout /t 4 /nobreak > nul

echo 3. Membuka browser ke http://localhost:5173 ...
start "" http://localhost:5173

echo.
echo ============================================================
echo   Aplikasi berhasil dijalankan!
echo   Website (Frontend) : http://localhost:5173
echo   API Health Check   : http://localhost:3000/api/v1/health
echo   (Jangan tutup jendela Backend dan Frontend saat memakai web)
echo ============================================================
pause
