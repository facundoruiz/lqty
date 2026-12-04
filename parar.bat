@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

rem Buscar el PID que escucha en el puerto 8080.
rem Se queda con el PRIMERO por si hubiera mas de uno (normalmente solo hay
rem uno escuchando en IPv4 e IPv6 con el mismo PID).
set "PID="
for /f "tokens=5" %%p in ('netstat -ano ^| findstr LISTENING ^| findstr :8080') do if not defined PID set "PID=%%p"

if not defined PID (
    echo Ya estaba parado.
    exit /b 0
)

rem Sin wmic no se puede comprobar de quien es el proceso.
rem Se avisa y NO se mata nada: mejor no tocar que adivinar.
where wmic >nul 2>&1
if errorlevel 1 (
    echo Aviso: no se encuentra la herramienta wmic en este equipo.
    echo No se puede comprobar si el proceso !PID! del puerto 8080 es de este proyecto,
    echo asi que NO se mata nada.
    echo Si el servidor sigue corriendo, detenelo a mano.
    exit /b 1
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
