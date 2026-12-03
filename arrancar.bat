@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

rem Carpeta de logs (para el registro del servidor)
if not exist logs mkdir logs

rem ?Ya hay algo escuchando en el puerto 8080?
netstat -ano | findstr LISTENING | findstr :8080 >nul 2>&1
if not errorlevel 1 (
    echo Ya estaba arrancado.
    echo La aplicacion queda en: http://localhost:8080
    echo Panel de administracion: http://localhost:8080/admin.html
    exit /b 0
)

rem Arrancar el servidor de desarrollo en segundo plano
start "" /b cmd /c "npm.cmd start > logs\servidor.log 2>&1"

rem Esperar a que levante: hasta 60 intentos de 1 segundo
set /a intentos=0
:esperar
ping -n 2 127.0.0.1 >nul
netstat -ano | findstr LISTENING | findstr :8080 >nul 2>&1
if not errorlevel 1 goto levantado
set /a intentos+=1
if %intentos% lss 60 goto esperar

echo El servidor no ha levantado en 60 segundos.
echo Revisa el registro: logs\servidor.log
exit /b 1

:levantado
echo Servidor arrancado correctamente.
echo La aplicacion queda en: http://localhost:8080
echo Panel de administracion: http://localhost:8080/admin.html
exit /b 0
