@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

echo ====================================================
echo  publicar - La que tomo Yo!
echo ====================================================
echo.

rem 1) Rama actual, para volver al final
set "RAMA="
for /f "delims=" %%b in ('git rev-parse --abbrev-ref HEAD') do set "RAMA=%%b"
if not defined RAMA (
    echo No se ha podido leer la rama actual.
    exit /b 1
)
echo Rama actual: !RAMA!
echo.

rem Este script solo funciona desde dev: el commit de version y el tag se
rem crean en la rama actual, pero la mezcla siempre es dev -> main. Desde
rem otra rama el tag apuntaria a un commit que main nunca recibe.
if /i not "!RAMA!"=="dev" (
    echo ERROR: hay que ejecutar este script desde la rama dev.
    echo Ahora mismo estas en la rama !RAMA!: el commit de version y el tag
    echo aterrizarian ahi y main no los recibiria.
    echo Cambiate a dev y vuelve a ejecutar publicar.bat.
    echo No se ha cambiado nada.
    exit /b 1
)

rem 2) Comprobar que no hay cambios sin commit.
rem    Se ignora public\ porque es salida de compilar y cambia en cada build.
set "SUCIO="
for /f "delims=" %%s in ('git status --porcelain ^| findstr /v /c:"public/"') do set "SUCIO=1"
if defined SUCIO (
    echo Hay cambios sin commit fuera de public\. Haz el commit o descartalos.
    git status --short
    exit /b 1
)

rem 3) Compilar la tienda y el panel
echo Compilando la tienda...
call npm.cmd run build
if errorlevel 1 (
    echo ERROR: ha fallado la compilacion de la tienda.
    exit /b 1
)
echo Compilando el panel de administracion...
call npm.cmd run adminen
if errorlevel 1 (
    echo ERROR: ha fallado la compilacion del panel.
    exit /b 1
)
echo Compilacion correcta.
echo.

rem 4) Preguntar si se sube a Firebase
echo ----------------------------------------------------
echo  Se va a subir a Firebase:
echo    Tienda:  https://laquetomoyo.web.app
echo    Panel:   https://infusionary.web.app
echo ----------------------------------------------------
set "RESPF="
set /p RESPF=Subir a Firebase ahora? (s/n):
if /i "!RESPF!"=="s" goto desplegar
if /i "!RESPF!"=="si" goto desplegar
echo No se sube nada a Firebase.
goto gitpart

:desplegar
echo.
echo Subiendo a Firebase...
call firebase.cmd deploy --only hosting --project infusionary
if errorlevel 1 (
    echo.
    echo ERROR: ha fallado el despliegue en Firebase.
    echo Revisa los mensajes de arriba. No se toca git.
    exit /b 1
)
echo Firebase actualizado.

:gitpart
echo.
echo ------------------------------------------------------------------
echo  Parte de git
echo ------------------------------------------------------------------
echo.

rem Antes de tocar git se pregunta. Si la respuesta no es si, NO se cambia
rem nada en git: ni version, ni commit, ni tag, ni mezcla en main, ni push.
set "RESPG="
set /p RESPG=Preparar version, tag y mezcla local en main? (s/n):
if /i "!RESPG!"=="s" goto gitok
if /i "!RESPG!"=="si" goto gitok
echo.
echo No se prepara nada en git: version, tag y mezcla en main se saltan.
echo No hay commit nuevo, no hay tag nuevo, main sigue igual y no hay push.
echo No se ha cambiado nada en git.
exit /b 0

:gitok

rem 5) Sincronizar con GitHub (solo lectura del remoto)
git fetch origin
if errorlevel 1 (
    echo No se ha podido sincronizar con GitHub. No se cambia nada.
    exit /b 1
)

rem 6) Aviso de divergencia: si la hay, NO se mezcla nada
set "IZQ="
set "DER="
for /f "tokens=1,2" %%c in ('git rev-list --left-right --count origin/main...dev') do (
    set "IZQ=%%c"
    set "DER=%%d"
)
if not defined IZQ (
    echo ERROR: no se ha podido comprobar si origin/main y dev han divergido.
    echo No se mezcla nada por seguridad.
    exit /b 1
)
if not defined DER set "DER=0"
if !IZQ! gtr 0 if !DER! gtr 0 (
    echo.
    echo AVISO: origin/main y dev han divergido. No se mezcla nada.
    echo   - origin/main tiene !IZQ! commits que dev no tiene.
    echo   - dev tiene !DER! commits que origin/main no tiene.
    echo La reconciliacion la tienes que hacer tu a mano.
    echo Nada se ha mezclado ni se ha subido a GitHub.
    echo Si subiste a Firebase, eso SI se ha hecho.
    echo.
    exit /b 0
)

rem 7) Actualizar main local a origin/main (solo la rama local, no el remoto)
set "ATRAS="
set "SOBRA="
for /f "tokens=1,2" %%c in ('git rev-list --left-right --count origin/main...main') do (
    set "ATRAS=%%c"
    set "SOBRA=%%d"
)
if not defined ATRAS (
    echo ERROR: no se ha podido comparar main local con origin/main.
    exit /b 1
)
if not defined SOBRA set "SOBRA=0"
if !ATRAS! gtr 0 (
    if !SOBRA! gtr 0 (
        echo AVISO: main local y origin/main han divergido. No se toca main.
        exit /b 1
    )
    echo main local estaba !ATRAS! commits por detras; se actualiza en local.
    if /i "!RAMA!"=="main" (
        git merge --ff-only origin/main
        if errorlevel 1 (
            echo ERROR: no se ha podido actualizar main.
            exit /b 1
        )
    ) else (
        git branch -f main origin/main
        if errorlevel 1 (
            echo ERROR: no se ha podido actualizar main.
            exit /b 1
        )
    )
)

rem 8) Subir el numero de patch de package.json
rem     Se hace con node, que reescribe el JSON entero de forma segura y
rem     comprueba despues que la version escrita es la que tocaba.
echo.
echo Actualizando la version...
del logs\version.tmp >nul 2>&1
node -e "const fs=require('fs');const f='package.json';const raw=fs.readFileSync(f,'utf8');const p=JSON.parse(raw);const parts=String(p.version).split('.');const n=parseInt(parts[2],10);parts[2]=String((isNaN(n)?0:n)+1);p.version=parts.join('.');const out=JSON.stringify(p,null,2)+(raw.charCodeAt(raw.length-1)===10?String.fromCharCode(10):'');fs.writeFileSync(f,out);const back=JSON.parse(fs.readFileSync(f,'utf8')).version;if(back!==p.version){process.stderr.write('la version reescrita no coincide\n');process.exit(1);}fs.mkdirSync('logs',{recursive:true});fs.writeFileSync('logs/version.tmp',p.version);process.stdout.write('nueva version: '+p.version+String.fromCharCode(10));"
if errorlevel 1 (
    echo ERROR: no se ha podido actualizar la version de package.json.
    exit /b 1
)
set "NUEVA="
if exist logs\version.tmp set /p NUEVA=<logs\version.tmp
del logs\version.tmp >nul 2>&1
if not defined NUEVA (
    echo ERROR: no se ha podido leer la version nueva.
    exit /b 1
)
echo Nueva version: !NUEVA!

rem 9) Commit de la version
rem     La salida de compilar (public\) ya NO se trackea: el index.html con
rem     hashes de bundle se saco de git a proposito, porque cada build lo
rem     dejaba apuntando a bundles que ya no existian. Ojo: el comando
rem     git add -u public NO es un no-op: si quedara algun fichero trackeado
rem     bajo public\ modificado, se mete en el commit de version junto con
rem     package.json (hoy casi todo public\ esta sin trackear, pero los
rem     ficheros que siguen trackeados si se incluyen).
git add package.json
git add -u public
git commit -m "chore: v!NUEVA!"
if errorlevel 1 (
    echo ERROR: no se ha podido crear el commit de version.
    exit /b 1
)

rem 10) Tag anotado sobre la rama actual
git tag -a "v!NUEVA!" -m "v!NUEVA!"
if errorlevel 1 (
    echo ERROR: no se ha podido crear el tag v!NUEVA!.
    exit /b 1
)

rem 11) Cambiar a main y mezclar
git checkout main
if errorlevel 1 (
    echo No se ha podido cambiar a main. Quedas en !RAMA!.
    exit /b 1
)

git merge dev
if errorlevel 1 (
    echo.
    echo =====================================================
    echo  La mezcla en main ha fallado.
    echo =====================================================
    echo  Estas AHORA en la rama main, con la mezcla sin terminar.
    echo  No se ha hecho push. Nada se ha subido a GitHub.
    echo.
    echo  Para recuperarte, elige una:
    echo    git merge --abort     - deshace la mezcla y deja main limpio
    echo    git merge --continue  - si ya resolviste los conflictos
    echo    git checkout !RAMA!   - vuelve a tu rama original
    echo.
    exit /b 1
)

rem 12) Preguntar antes de push
echo.
set "RESP="
set /p RESP=Deseas subir main y el tag a GitHub ahora? (s/n):
if /i "!RESP!"=="s" goto subir
if /i "!RESP!"=="si" goto subir
echo No se hace push. Todo queda local: main, dev y el tag v!NUEVA!.
goto volver

:subir
set "FALLOPUSH="
git push origin main
if errorlevel 1 (
    echo Fallo al subir main a GitHub.
    set "FALLOPUSH=1"
)
git push origin "v!NUEVA!"
if errorlevel 1 (
    echo Fallo al subir el tag v!NUEVA! a GitHub.
    set "FALLOPUSH=1"
)
if defined FALLOPUSH goto fallopush
echo Publicado en GitHub: main y el tag v!NUEVA!.
goto volver

:volver
if /i not "!RAMA!"=="main" git checkout !RAMA!
exit /b 0

:fallopush
if /i not "!RAMA!"=="main" git checkout !RAMA!
echo.
echo Ojo: la publicacion en GitHub ha fallado. Revisa los mensajes de arriba.
exit /b 1
