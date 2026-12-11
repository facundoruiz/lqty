# Deploy y CSP

Guía para compilar y publicar la tienda, el panel y las reglas de Firestore,
más el estado de la política de seguridad de contenido (CSP).

## Sitios y proyecto

| Sitio | URL | Target en `firebase.json` |
| --- | --- | --- |
| Tienda | https://laquetomoyo.web.app | `tienda` → carpeta `public/` |
| Panel | https://infusionary.web.app | `panel` → carpeta `admin/` |

Proyecto de Firebase: **infusionary**.

## Antes de publicar

- Node y npm instalados (`npm.cmd install` la primera vez).
- Firebase CLI disponible y sesión iniciada:

```powershell
firebase.cmd login
```

> **Ojo:** `firebase.json` y `.firebaserc` están en `.gitignore`, así que no se
> versionan. Si cambiás de máquina, pedí una copia de `firebase.json` o
> recreá las cabeceras según esta guía.

## Camino rápido (recomendado)

1. Doble clic en **`compilar.bat`**: compila tienda y panel, y guarda errores en `logs\`.
2. Doble clic en **`publicar.bat`** (solo desde la rama `dev` y con todo commiteado):
   - compila tienda y panel,
   - pregunta si subir a Firebase,
   - publica con `firebase.cmd deploy --only hosting --project infusionary`.

Las cabeceras de `firebase.json` se aplican en ese deploy sin pasos extra.

## Deploy manual

```powershell
# Compilar tienda y panel
npm.cmd run build
npm.cmd run adminen

# Hosting (ambos targets)
firebase.cmd deploy --only hosting --project infusionary

# O por separado
firebase.cmd deploy --only hosting:tienda --project infusionary
firebase.cmd deploy --only hosting:panel --project infusionary

# Reglas de Firestore (cuando cambie firestore.rules)
firebase.cmd deploy --only firestore:rules --project infusionary
```

## Verificación después del deploy

```powershell
# Cabeceras de la tienda
curl.exe -sI https://laquetomoyo.web.app/ | Select-String "content-security|cache-control|x-content-type|referrer-policy|strict-transport"

# La home (URL /) debe responder no-cache, igual que /index.html
curl.exe -sI https://laquetomoyo.web.app/ | Select-String "cache-control"

# Archivos nuevos
curl.exe -sI https://laquetomoyo.web.app/service-worker.js
curl.exe -s https://laquetomoyo.web.app/robots.txt
```

Checklist:

1. La home carga y el tema estacional se aplica sin parpadeo.
2. `?mezcla=<id>` y `?ficha=<id>` abren sus vistas; `<title>` y canonical cambian.
3. Canasto: agregar, abrir modal y cerrar con Escape.
4. DevTools → Application → Manifest: nombre e iconos.
5. DevTools → Application → Service Workers: activo (solo HTTPS).
6. DevTools → Network → Offline + recargar: aparece "Sin conexión".
7. Panel: login y alta de producto funcionan.

## CSP (estado actual: solo reporte)

Hoy se sirve la cabecera **`Content-Security-Policy-Report-Only`**: el navegador
**no bloquea nada**, solo avisa en la consola si algo violaría la política. Es la
etapa segura para detectar orígenes faltantes antes de activarla de verdad.

### Política aplicada

```
default-src 'self';
script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' https://www.gstatic.com https://www.googletagmanager.com https://www.google-analytics.com;
style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net;
img-src 'self' data: blob: https:;
font-src 'self' data: https://fonts.gstatic.com https://cdn.jsdelivr.net;
connect-src 'self' https://*.googleapis.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com;
frame-src 'self' https://*.firebaseapp.com https://accounts.google.com;
object-src 'none';
base-uri 'self';
form-action 'self';
frame-ancestors 'self';
manifest-src 'self';
worker-src 'self'
```

| Directiva | Permite | Por qué |
| --- | --- | --- |
| `script-src` | propio, `gstatic.com` (Firebase SDK), GA, inline y eval | SDK de Firebase por módulos, GA4, script inline del tema y evaluación interna del SDK |
| `style-src` | propio, Google Fonts, jsDelivr, inline | Fuentes e iconos de Bootstrap |
| `img-src` | propio, `data:`, `blob:`, cualquier `https:` | Imágenes subidas por el admin y previews base64 |
| `connect-src` | Google APIs + GA | Firestore, Auth y analítica |
| `frame-src` | Firebase Auth y Google | Login con popup |
| `object-src` / `base-uri` / `form-action` / `frame-ancestors` | restringido | Endurecimiento básico |

> **Nota sobre `eval` y WebAssembly:** el SDK de Firebase evalúa cadenas
> (`long.js`) y compila WebAssembly en algunas rutas de Firestore. Por eso se
> permiten `'unsafe-eval'` y `'wasm-unsafe-eval'`. La CSP sigue bloqueando
> scripts de orígenes no autorizados, que es el vector principal de XSS.
>
> `upgrade-insecure-requests` no se incluye en report-only porque el navegador
> la ignora; se agregará al pasar la política a modo bloqueo.


### Cómo revisar violaciones

1. Abrí la tienda publicada y la consola (F12).
2. Recorré: home, una mezcla, una ficha, canasto, compartir.
3. Repetí en el panel: login, productos, temporadas, pedidos.
4. Buscá mensajes con **"Content Security Policy"** o **"[Report Only]"**.

Si aparece una violación, anotá la directiva y el origen bloqueado; casi siempre
se resuelve agregando ese origen a `script-src`, `connect-src` o `img-src`.

### Pasar a modo bloqueo (cuando no haya violaciones)

1. En `firebase.json`, cambiar la clave:

```
"Content-Security-Policy-Report-Only"  →  "Content-Security-Policy"
```

2. Volver a desplegar hosting.
3. Repetir el recorrido de prueba. Si algo se rompe, revertir la clave a
   `-Report-Only` y desplegar de nuevo.

### Endurecimiento futuro (sacar `'unsafe-inline'`)

La política actual permite inline porque el sitio lo usa:

- Script inline del tema en `src/index.html` (se genera con el calendario).
- Scripts módulo inline de Firebase en varias páginas.
- Atributos `style="..."` y estilos aplicados desde JS.
- `onclick` en `src/offline.html`.

Para quitarlo hace falta: externalizar el script del tema, mover `onclick` a un
script y revisar estilos inline. Es una fase aparte; la CSP actual ya bloquea
scripts de orígenes no autorizados, que es el vector más común.

## Rollback

- Desde la consola de Firebase: Hosting → **Historial de versiones** → elegir una
  versión anterior → **Revertir**.
- O volver a un commit anterior y ejecutar `publicar.bat` de nuevo.

## Notas

- El service worker se registra solo en HTTPS; en `localhost` no interfiere.
- Si cambiás la estrategia del service worker, subí `VERSION` en
  `src/service-worker.js` para limpiar cachés viejas.
- Los archivos con hash (bundle y CSS) se cachean 1 año; el HTML y el service
  worker van sin caché, así cada deploy se ve al recargar.
