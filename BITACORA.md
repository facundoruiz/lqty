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

**Lo que pidió el usuario:** "estructura + bitácora + desechables + scripts + documentación + seguridad XSS/SQL/prompts" — ordenar el proyecto con una estructura de carpetas clara, llevar una bitácora donde quede registrado todo lo que se pide y se decide, apartar el material de usar y tirar, crear scripts, dejar la documentación en su sitio y revisar la seguridad frente a XSS, SQL y prompts.

**Lo que decidimos:**

- `README.md` se reescribe como documento raíz de negocio (se mantienen el nombre, el logo y la sección de comandos de Firebase del final, como referencia del autor).
- Se crea `BITACORA.md` en la raíz, con las secciones fijas `## Supuestos` y `## Entradas`; esta es su primera entrada.
- Se crea `CAMBIOS.md` como plantilla de "qué funciona hoy" para lectores sin conocimientos técnicos; la sección de cambios recientes se rellena cuando haya cambios reales que contar.
- `desechables/` se añade al `.gitignore`: su contenido no se versiona y la carpeta se puede borrar entera de una vez.
- Los demás pasos de esta ronda añadirán sus entradas a esta bitácora (scripts, documentación y seguridad).
