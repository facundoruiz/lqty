@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

rem Carpeta de logs (para el registro del servidor)
if not exist logs mkdir logs

rem ?Ya hay algo escuchando en el puerto 8080?
netstat -ano | findstr LISTENING | findstr :8080 >nul 2>&1
if not errorlevel 1 goto ocupado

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

:ocupado
rem El puerto 8080 ya esta ocupado: hay que ver si es NUESTRO servidor o el
rem de otro programa. Nunca se dice "Ya estaba arrancado" sin comprobarlo.
set "PID="
for /f "tokens=5" %%p in ('netstat -ano ^| findstr LISTENING ^| findstr :8080') do if not defined PID set "PID=%%p"
if not defined PID (
    echo El puerto 8080 esta ocupado, pero no se ha podido identificar al proceso.
    echo Este proyecto NO se ha arrancado.
    exit /b 1
)

rem Sin wmic no se puede comprobar de quien es el proceso.
rem Se avisa y NO se da por arrancado: mejor no tocar que adivinar.
where wmic >nul 2>&1
if errorlevel 1 (
    echo El puerto 8080 esta ocupado por el proceso !PID!, pero no se puede
    echo comprobar de quien es porque falta la herramienta wmic.
    echo Este proyecto NO se ha arrancado.
    exit /b 1
)

rem Es el servidor DE ESTE PROYECTO? Se comprueba por la propia ruta del
rem proyecto (%~dp0), nunca por la palabra "webpack", que es generica.
rem Ojo con la barra final: %~dp0 ya termina en \ y hay que escribir la
rem ultima barra DOBLE ("%~dp0\") porque findstr, al leer sus argumentos,
rem interpretaria \" como una comilla y no encontraria nada.
wmic process where processid=!PID! get commandline /value 2>nul | findstr /l /b /c:"CommandLine" >nul 2>&1
if errorlevel 1 (
    echo El puerto 8080 esta ocupado por el proceso !PID!, pero no se ha podido
    echo leer su linea de comandos para saber de quien es.
    echo Este proyecto NO se ha arrancado.
    exit /b 1
)

wmic process where processid=!PID! get commandline /value 2>nul | findstr /i /l /c:"%~dp0\" >nul 2>&1
if errorlevel 1 (
    echo El puerto 8080 esta ocupado por OTRO programa ^(proceso !PID!^).
    echo Este proyecto NO se ha arrancado.
    echo Detenelo a mano o cambia su puerto y vuelve a ejecutar arrancar.bat.
    exit /b 1
)

echo Ya estaba arrancado.
echo La aplicacion queda en: http://localhost:8080
echo Panel de administracion: http://localhost:8080/admin.html
exit /b 0
