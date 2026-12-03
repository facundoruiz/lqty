# Bitácora

**Propósito:** registro de trabajo de "La que tomo Yo!". Aquí queda cada petición que hace el usuario y cada decisión que se toma al atenderla, con su porqué, para que nada dependa de la memoria de nadie y cualquier revisión pueda reconstruir lo ocurrido. Las secciones de abajo (`## Supuestos` y `## Entradas`) son fijas: no se borran ni se reordenan; solo se añade contenido.

## Supuestos
<!-- Decisiones que tomó el asistente sin que se las pidieran. Revisar. -->

1. **`README.md` es ya el documento raíz** que pides → lo reescribo en vez de crear otro fichero con el mismo fin.
2. **La bitácora se llama `BITACORA.md`** y va en la raíz.
3. **El script de git se llama `publicar.bat`** → no me dijiste nombre.
4. **Scripts en `.bat` en la raíz** → para poder hacer doble clic; los `.ps1` están bloqueados por PowerShell.
5. **Documento de negocio nuevo: `CAMBIOS.md`** → separado de la bitácora, porque la bitácora es el diálogo contigo y `CAMBIOS.md` es para terceros.
6. **`desechables/` va en el `.gitignore`.**
7. **Los 9 `.md` existentes en la raíz no se borran** (son trabajo previo), salvo `DOCUMENTATION-INDEX.md`, que actualizo.
8. **El Content-Security-Policy queda diferido.** Refuerza contra XSS, pero exige `firebase.json`, que hoy no existe. Se puede añadir en un bloque posterior si quieres.

## Entradas
<!-- Una entrada por petición del usuario. -->

### 2026-12-01 — Estructura de carpetas, documentación y seguridad

**Lo que pidió el usuario:**

> Quiero una estructura de carpetas que tenga en la raiz un documento con lo que hace el proyecto y un cuaderno de bitácora donde vayas apuntando los cambios que te pido, con la fecha, mis palabras y lo que decidimos. Apunta ahi también, como supuesto, lo que decidas tú sin que yo lo haya pedido, para que pueda revisarlo. Si tienes que crear ficheros auxiliares o hacer pruebas de usar y tirar, no me contamines la raíz y mételo todo en una carpeta llamada desechables, que se tiene que poder borrar entera en cualquier momento sin perder nada. Asegúrate de que nada de las carpetas de trabajo enlaza o usa algo que esté en desechables. Si algo de ahí pasa a hacer falta, muévelo antes a su sitio. Si hay que arrancar algo, quiero dos scripts que se llamen arrancar y parar y que lo hagan de un modo seguro: que no fallen si ya estaba arrancado o parado, que no dejen procesos colgados y que al arrancar me digan dónde queda la aplicación. tengamos un script para git para crear un tag versionado y mezclar a produccion. La tercera, documentar, actualiza la documentación del proyecto con lo que ya funciona, redactada para que una persona de negocio entienda los cambios. Si ves que algún cambio que te pido cambia las reglas que te estoy dando ahora, pregúntame si quiero que las actualicemos. Antes de decirme que has terminado, repasa punto por punto lo que te pedi y dime qué está hecho, qué falta y qué no has podido comprobar. Cuando me pidas una decisión, explícame con palabras sencillas qué hace cada opción. Pregúntame antes de borrar algo, de instalar programas en mi ordenador o de publicar nada fuera de la carpeta del proyecto. No escribas claves ni contraseñas en el código ni en la bitácora. Proteger la aplicación contra Inyección SQL, XSS y Inyección de Prompts (IA), siguiendo las mejores prácticas OWASP 2026.

**Lo que decidimos:**

- `README.md` se reescribe como documento raíz de negocio (se mantienen el nombre, el logo y la sección de comandos de Firebase del final, como referencia del autor).
- Se crea `BITACORA.md` en la raíz, con las secciones fijas `## Supuestos` y `## Entradas`; esta es su primera entrada.
- Se crea `CAMBIOS.md` como plantilla de "qué funciona hoy" para lectores sin conocimientos técnicos; la sección de cambios recientes se rellena cuando haya cambios reales que contar.
- `desechables/` se añade al `.gitignore`: su contenido no se versiona y la carpeta se puede borrar entera de una vez.
- Los demás pasos de esta ronda añadirán sus entradas a esta bitácora (scripts, documentación y seguridad).
