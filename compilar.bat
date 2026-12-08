@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

echo ====================================================
echo  compilar - La que tomo Yo!
echo ====================================================
echo.
echo Compilando la tienda...
echo.

if not exist logs mkdir logs

rem Cada compilacion guarda su salida en un log. Si va bien no hace falta
rem leer nada; si falla, el error entero queda ahi y se imprime aqui.
call npm.cmd run build > logs\build-tienda.log 2>&1
if errorlevel 1 (
    echo.
    echo ======================================================
    echo  FALLO la compilacion de la TIENDA
    echo ======================================================
    echo  El error completo esta en: logs\build-tienda.log
    echo.
    echo  Errores encontrados:
    echo  ------------------------------------------------------
    findstr /i /c:"error" logs\build-tienda.log
    if errorlevel 1 type logs\build-tienda.log
    echo  ------------------------------------------------------
    echo.
    exit /b 1
)
echo   Tienda: bien.

echo.
echo Compilando el panel de administracion...
echo.
call npm.cmd run adminen > logs\build-panel.log 2>&1
if errorlevel 1 (
    echo.
    echo ======================================================
    echo  FALLO la compilacion del PANEL
    echo ======================================================
    echo  El error completo esta en: logs\build-panel.log
    echo.
    echo  Errores encontrados:
    echo  ------------------------------------------------------
    findstr /i /c:"error" logs\build-panel.log
    if errorlevel 1 type logs\build-panel.log
    echo  ------------------------------------------------------
    echo.
    exit /b 1
)
echo   Panel: bien.

echo.
echo ====================================================
echo  Compilacion correcta
echo ====================================================
echo.
echo  Tienda:  public\  (abre public\index.html en el navegador)
echo  Panel:   admin\   (abre admin\admin.html en el navegador)
echo.
echo  Ojo: esto solo prepara los ficheros en este ordenador.
echo  Para subirlos a internet hay que usar publicar.bat,
echo  que siempre pregunta antes de subir nada.
echo.
exit /b 0
