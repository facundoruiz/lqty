@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

rem 1) Guardar la rama actual para volver al final
set "RAMA="
for /f "delims=" %%b in ('git rev-parse --abbrev-ref HEAD') do set "RAMA=%%b"
if not defined RAMA (
    echo No se ha podido leer la rama actual.
    exit /b 1
)

rem 2) Comprobar que no hay cambios sin commit
set "SUCIO="
for /f "delims=" %%s in ('git status --porcelain') do set "SUCIO=1"
if defined SUCIO (
    echo Hay cambios sin commit. Haz el commit o descartalos antes de publicar.
    git status --short
    exit /b 1
)

rem 3) Sincronizar con GitHub (solo lectura del remoto)
git fetch origin
if errorlevel 1 (
    echo No se ha podido sincronizar con GitHub. No se cambia nada.
    exit /b 1
)

rem 4) Aviso de divergencia entre origin/main y dev: aqui no se mezcla nada
set "IZQ="
set "DER="
for /f "tokens=1,2" %%c in ('git rev-list --left-right --count origin/main...dev') do (
    set "IZQ=%%c"
    set "DER=%%d"
)
if not defined IZQ set "IZQ=0"
if not defined DER set "DER=0"
if !IZQ! gtr 0 if !DER! gtr 0 (
    echo.
    echo AVISO: origin/main y dev han divergido. No se mezcla nada.
    echo   - origin/main tiene !IZQ! commits que dev no tiene.
    echo   - dev tiene !DER! commits que origin/main no tiene.
    echo La reconciliacion la tienes que hacer tu a mano.
    echo Nada se ha mezclado ni se ha subido a GitHub.
    echo.
    exit /b 0
)

rem 5) Actualizar main local a origin/main (toca solo la rama local, no el remoto)
set "ATRAS="
set "SOBRA="
for /f "tokens=1,2" %%c in ('git rev-list --left-right --count origin/main...main') do (
    set "ATRAS=%%c"
    set "SOBRA=%%d"
)
if not defined ATRAS set "ATRAS=0"
if not defined SOBRA set "SOBRA=0"
if !ATRAS! gtr 0 (
    if !SOBRA! gtr 0 (
        echo AVISO: main local y origin/main han divergido. No se toca main.
        exit /b 1
    )
    echo main local estaba !ATRAS! commits por detras de origin/main; se actualiza en local.
    if /i "!RAMA!"=="main" (
        git merge --ff-only origin/main
    ) else (
        git branch -f main origin/main
    )
)

rem 6) Subir el numero de patch de package.json (1.0.0 -^> 1.0.1)
set "VER="
for /f "tokens=2 delims=:," %%v in ('findstr /c:"version" package.json') do set "VER=%%v"
set "VER=!VER:"=!"
for /f "tokens=1" %%v in ("!VER!") do set "VER=%%v"
for /f "tokens=1-3 delims=. " %%a in ("!VER!") do (
    set "MAY=%%a"
    set "MEN=%%b"
    set "PAT=%%c"
)
if not defined PAT (
    echo No se ha podido leer la version de package.json.
    exit /b 1
)
set /a PAT+=1
set "NUEVA=!MAY!.!MEN!.!PAT!"

rem Localizar la linea de la version para reemplazar solo esa linea
set "NLINEA="
for /f "tokens=1 delims=:" %%n in ('findstr /n /c:"version" package.json') do set "NLINEA=%%n"
if not defined NLINEA (
    echo No se ha encontrado la linea de version en package.json.
    exit /b 1
)

set "TMPJSON=package.json.tmp"
set "CONT=0"
> "!TMPJSON!" (
    for /f "usebackq delims=" %%l in ("package.json") do (
        set "LINEA=%%l"
        set /a CONT+=1 >nul
        if !CONT!==!NLINEA! (
            echo(!LINEA:%VER%=%NUEVA%!
        ) else (
            echo(!LINEA!
        )
    )
)
move /y "!TMPJSON!" package.json >nul

git add package.json
git commit -m "chore: v!NUEVA!"
if errorlevel 1 (
    echo No se ha podido crear el commit de version.
    exit /b 1
)

rem 7) Tag anotado sobre dev
git tag -a "v!NUEVA!" -m "v!NUEVA!"
if errorlevel 1 (
    echo No se ha podido crear el tag v!NUEVA!.
    exit /b 1
)

rem 8) Mezclar dev en main
git checkout main
if errorlevel 1 (
    echo No se ha podido cambiar a main. Quedas en !RAMA!.
    exit /b 1
)
git merge dev
if errorlevel 1 (
    echo La mezcla en main ha fallado. Revisala a mano.
    exit /b 1
)

rem 9) Preguntar antes de push
set "RESP="
set /p RESP=Deseas subir main y el tag a GitHub ahora? (s/n): 
if /i "!RESP!"=="s" goto subir
if /i "!RESP!"=="si" goto subir
echo No se hace push. Todo queda local: main, dev y el tag v!NUEVA!.
echo Pendiente de subir cuando quieras.
goto volver

:subir
git push origin main
if errorlevel 1 (
    echo Fallo al subir main a GitHub.
    goto volver
)
git push origin "v!NUEVA!"
if errorlevel 1 (
    echo Fallo al subir el tag v!NUEVA! a GitHub.
    goto volver
)
echo Publicado en GitHub: main y el tag v!NUEVA!.

:volver
if not "!RAMA!"=="main" git checkout !RAMA!
exit /b 0
