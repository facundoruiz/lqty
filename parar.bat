@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

rem Buscar el PID que escucha en el puerto 8080
set "PID="
for /f "tokens=5" %%p in ('netstat -ano ^| findstr LISTENING ^| findstr :8080') do set "PID=%%p"

if not defined PID (
    echo Ya estaba parado.
    exit /b 0
)

rem Filtro de seguridad: solo matar si la linea de comandos es de este proyecto
wmic process where processid=!PID! get commandline /value 2>nul | findstr /i "lqty webpack" >nul 2>&1
if errorlevel 1 (
    echo Aviso: el proceso !PID! que escucha en el puerto 8080 no pertenece a este proyecto.
    echo No se mata nada.
    exit /b 1
)

rem Matar solo este arbol de procesos, nunca todos los node
echo Deteniendo el servidor ^(PID !PID!^)...
taskkill /PID !PID! /T /F >nul 2>&1

rem Esperar 2 segundos y re-comprobar
ping -n 3 127.0.0.1 >nul
netstat -ano | findstr LISTENING | findstr :8080 >nul 2>&1
if errorlevel 1 (
    echo Servidor detenido. Puerto 8080 libre.
    exit /b 0
)

echo El puerto 8080 sigue ocupado. Revisa manualmente.
exit /b 1
