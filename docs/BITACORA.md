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
8. **El Content-Security-Policy queda diferido.** Refuerza contra XSS, pero exige `firebase.json`, que hoy no existe. Se puede añadir en un bloque posterior si quieres. **(superado — ver entrada «2026-12-04 — `publicar.bat` conecta a Firebase»: `firebase.json` ya existe; el CSP sigue pendiente de decisión.)**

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

### 2026-12-01 — Scripts arrancar, parar y publicar

**Lo que pidió el usuario:**

> Si hay que arrancar algo, quiero dos scripts que se llamen arrancar y parar y que lo hagan de un modo seguro: que no fallen si ya estaba arrancado o parado, que no dejen procesos colgados y que al arrancar me digan dónde queda la aplicación. tengamos un script para git para crear un tag versionado y mezclar a produccion.

**Lo que decidimos:**

- Los tres scripts son `.bat` en la raíz para poder hacer doble clic: los `.ps1` no se pueden ejecutar porque la política de PowerShell está en Restricted.
- Todos los comandos de npm se escriben `npm.cmd`: en PowerShell, `npm` resuelve a `npm.ps1`, que está bloqueado. Se aprovecha y se corrige el `npm install` del `README.md` por `npm.cmd install` en este mismo commit.
- Puerto **8080**, el mismo que indica el README, y los logs del servidor en `logs/servidor.log` (carpeta ya ignorada por git).
- `arrancar.bat` es idempotente: si ya hay algo escuchando en 8080 imprime *"Ya estaba arrancado"* con la URL y sale con código 0; si no, lanza el servidor en segundo plano, espera hasta 60 segundos y, si no levanta, dice dónde está el log. Al acabar imprime `http://localhost:8080` y `http://localhost:8080/admin.html`.
- `parar.bat` solo mata el árbol de procesos del PID que escucha en el puerto 8080 y solo si su línea de comandos contiene `lqty` o `webpack`; si el proceso es de otro programa, avisa y no mata nada. Nunca se mata todo `node`, para no tumbar trabajo ajeno de la máquina. Si ya estaba parado, sale con código 0.
- `publicar.bat` sube el número de patch de `package.json` (1.0.0 → 1.0.1), crea el tag anotado `vX.Y.Z`, mezcla `dev` en `main` y pide confirmación antes del push: si se responde que no, todo queda local (main, dev y el tag) pendiente de subir.
- Antes de tocar nada, `publicar.bat` sincroniza con GitHub (`git fetch`) y comprueba la divergencia entre `origin/main` y `dev`. Si ambos lados tienen commits propios, imprime el aviso en español y sale sin mezclar ni subir nada: la reconciliación la hace el usuario a mano.
- El script nunca hace push sin preguntar, no escribe claves ni contraseñas y no borra nada.

### 2026-12-04 — Revisión del fichero `.env`

**Lo que pidió el usuario:**

> controla el .env tiene las claves pero al parecer no lo esta leyendo

**Lo que decidimos:**

- **El `.env` sí se estaba leyendo.** Se comprobó descargando los bundles reales del servidor de desarrollo y de la web publicada: las claves de Firebase están dentro, correctas, y no queda ningún `process.env` sin resolver.
- **La causa del síntoma era el formato.** Un fichero `.env` lleva **una sola línea por clave**, con la forma `CLAVE=VALOR`. No admite separadores `;` ni `,` entre claves: si se ponen, `dotenv` deja de leerlas. El usuario ya lo había corregido por su cuenta.
- **Google Analytics no se inyectaba** porque el código busca la variable `GA_MEASUREMENT_ID` y el `.env` la llamaba `FIREBASE_MEASUREMENT_ID`. Nombres distintos = no se inyecta. Se renombró y se puso el mismo identificador que ya tiene la web publicada, para no perder el historial de visitas. Verificado: el HTML compilado ya incluye el script de medición con ese identificador, en la tienda y en el panel.
- **`dotenv` no estaba declarado en `package.json`**: llegaba de rebote como dependencia de otra librería. Se declara para que una futura actualización no rompa todas las lecturas del `.env` sin aviso.
- **La carpeta `public/` estaba sin bundles**: tenía los HTML pero cero ficheros `.js`, así que desplegar tal cual habría publicado una web muerta. Se compiló y ahora tiene sus bundles. Se comprobó que **no se pierde ninguna imagen**: las 28 fotos de `src/uploads/` siguen completas (1 imagen, 13 fichas, 14 productos).
- **Hallazgo sin tocar (decisión previa del usuario de no meterse con el historial):** el fichero `env` (sin punto) está trackeado en git. Su contenido actual está vacío, pero el commit `d134eea` de 2025-05-09 sí contiene claves con valor, y el repositorio de GitHub es público. El `.env` en cambio **nunca** estuvo en git.
- **Ojo con `public/index.html`:** está trackeado en git a pesar de que `public/` está en el `.gitignore` (git ignora lo nuevo, no lo ya trackeado). Al compilar se modifica, y hay que incluirlo en el commit para no dejar el repositorio con cambios pendientes. **(superado — ver entrada del 2026-12-07: el usuario decidió sacarlo de git en `343ad89`.)**

### 2026-12-04 — `publicar.bat` conecta a Firebase

**Lo que pidió el usuario:**

> publicar debe hacer conexion a firebase

**Lo que decidimos:**

- **Se creó `firebase.json` y `.firebaserc`**, que faltaban: sin ellos Firebase responde *"Not in a Firebase app directory"* y no deja desplegar. Se quedan **fuera de git**, como ya estaban en el `.gitignore` (decisión del usuario). Consecuencia: en otro ordenador habría que volver a crearlos a mano.
- **Dos webs, dos orígenes**, comprobado contra lo que está publicado ahora mismo: `laquetomoyo.web.app` sirve el build de la tienda (`public/`) y `infusionary.web.app` el del panel (`admin/`), porque este último solo genera `admin.html` y `login.html`, que es justo lo que responde ese dominio.
- **Se reprodujo el comportamiento actual para no cambiar nada:** la tienda tiene *rewrite* catch-all (cualquier ruta inexistente devuelve el `index`), el panel no lo tiene (devuelve 404), y no se inventa ninguna cabecera de caché — se mantiene la de por defecto de Firebase.
- **Orden del script, según lo elegido por el usuario:** compilar → preguntar → desplegar → git. Se pregunta siempre antes de subir, por la regla de no publicar nada fuera de la carpeta sin confirmar.
- **Firebase sí, git se para:** si las ramas están desalineadas, el despliegue se hace igualmente y la parte de git avisa y para sin mezclar.
- **La versión ya no se reescribe troceando líneas.** El método anterior podía escribir un número equivocado en silencio si `package.json` cambiaba de forma (una línea en blanco antes de la versión bastaba). Ahora se hace con `node`, que relee el JSON y comprueba que la versión escrita es la que tocaba; si no coincide, no crea ni tag ni commit.
- **Si la mezcla falla a mitad**, el script ya no se despista: dice en qué rama estás y da las tres órdenes para recuperarte (`git merge --abort`, `git merge --continue`, `git checkout <rama>`). Antes te dejaba en `main` sin avisar.
- **Si `wmic` no existe**, `parar.bat` ahora distingue *"no encuentro la herramienta"* de *"esto no es de este proyecto"*. Antes las dos cosas daban el mismo mensaje y acusaban a un proceso ajeno.
- **Si falla el push**, el script devuelve código de error. Antes devolvía éxito.
- **Los `.bat` se guardan con fin de línea CRLF**, que es lo que necesita `cmd.exe`; se comprueba tras cada escritura.

**Comprobaciones hechas (con salida real):**

- `firebase deploy --dry-run` → *"Dry run complete"* y reconoce las dos URLs. **No se subió nada.**
- `publicar.bat` respondiendo "n" → compila tienda y panel, salta el despliegue, detecta la divergencia (27 y 40 commits), **avisa y para**. Rama, commits, tags y versión **idénticos antes y después**.
- `parar.bat` en los cuatro casos (parado, arrancado, dos veces seguidas) → correcto, sin procesos colgados.
- Ruta de mezcla fallida, en un repositorio temporal → devuelve error, te dice la rama, y `git merge --abort` funciona.
- Ruta de `wmic` ausente, con un proceso ajeno escuchando en 8080 → **no lo mata** y da el mensaje correcto.
- Reescalador de versión, sobre una copia → 1.0.0 → 1.0.1 cambiando solo esa línea.

**No comprobado:** el despliegue real a Firebase y el tramo de `publicar.bat` hasta el push. Ambos exigen publicar fuera de la carpeta, que es lo que está prohibido sin confirmación. El despliegue en particular solo se puede probar subiendo a las dos webs reales.

### 2026-12-04 — Módulo de saneado (`sanitize.js`) y notificaciones

**Lo que pidió el usuario:**

> Proteger la aplicación contra Inyección SQL, XSS y Inyección de Prompts (IA), siguiendo las mejores prácticas OWASP 2026.

**Lo que decidimos:**

- Se crea `src/js/utils/sanitize.js` con las dos funciones que usará el resto de la ronda de seguridad: `escapeHtml` (escapa `&`, `<`, `>`, `"`, `'`, sin dependencias) y `sanitizeRichHtml` (devuelve HTML seguro para meterlo en el DOM).
- **DOMPurify no funciona dentro de Node** (comprobado en esta máquina: `isSupported` es `false` y `sanitize` ni siquiera es función), así que `sanitizeRichHtml` lleva **respaldo seguro**: si no hay navegador —o si DOMPurify lanzara una excepción— devuelve `escapeHtml(html)`. En Node el HTML hostil se queda como texto y no puede ejecutarse; en el navegador, donde está el peligro real, sanitiza de verdad con DOMPurify. En los dos caminos `null`/`undefined` dan `''` y la función nunca lanza excepción.
- **No se instala `jsdom`** para poder sanear dentro de Node: instalar programas en el ordenador exige preguntar primero, y el respaldo por escapado ya es seguro (decisión del usuario de no instalar nada más).
- Se crea `src/js/utils/package.json` con `{ "type": "module" }`: sin él, Node 22 leería los `.js` como CommonJS y no se podría importar el módulo desde el test de `desechables/`. Webpack lo ignora (los ficheros ya son ESM).
- En `notifications.js` se escapa `message` con `escapeHtml` antes de meterlo en el `innerHTML`: es el punto único por el que pasan avisos como *"Nuevo pedido de nombre del cliente"*, que puede escribir cualquier visitante.
- El test vive en `desechables/sanitize.test.mjs`, sin versionar (la carpeta se puede borrar entera); su resultado queda en esta bitácora, no en git.

**Comprobaciones hechas (con salida real):**

- `node --test desechables/sanitize.test.mjs` **antes de crear el módulo** → FALLA: `ERR_MODULE_NOT_FOUND: Cannot find module ...\src\js\utils\sanitize.js` (1 test, 1 fail, código de salida 1).
- `node --test desechables/sanitize.test.mjs` **después de implementarlo** → PASA: 12 tests, 12 ok, 0 fail (código de salida 0).
- Importando dompurify en Node → `isSupported: false` y `typeof sanitize: undefined` (por eso el módulo comprueba las dos cosas antes de llamar).
- `npm.cmd run build` → *compiled successfully* (salida 0).
- `npm.cmd run adminen` → *compiled successfully* (salida 0). El panel es obligatorio: ahí vive `notifications.js`.

**No comprobado (aquí no se puede):** que en el navegador se **conservan** `<p>`, `<b>` y los enlaces `https://` al sanear con DOMPurify. Se revisará a mano en el navegador (paso 7 de la tarea 6 del plan de seguridad); si no llega a hacerse, queda anotado como no comprobado.

**Tras la revisión independiente (aprobada, sin fallos importantes):**

- Se corrigió el comentario de `sanitize.js` para que diga la **consecuencia**, no solo el mecanismo: si alguien "normaliza" el `&` a entidad literal, la herramienta de escritura de esta sesión la decodifica al guardar, el mapa de entidades sale corrupto en silencio y `escapeHtml` deja de escapar **con las pruebas en verde**. El porqué vivía solo en `desechables/`, que es borrable.
- Se limpió un `catch (error)` sin usar y un `?? ''` muerto tras la guardia de `null`.
- **Hallazgo fuera del inventario:** `src/products.js:1244` tenía su **propia** `showNotification` con el mismo patrón sin escapar, duplicada respecto a la de `notifications.js`. No estaba en la lista de 30 puntos. Sus cuatro llamadas pasan hoy texto fijo, así que no era explotable, pero era una trampa del mismo tipo que las que se están cerrando: se escapó `message` con `escapeHtml` y se añadió el `import`. (`type` no se escapa porque va a `.className`, que es una propiedad y no se parsea como HTML, y `getNotificationIcon` usa una lista blanca.)
- `package-lock.json` cambió `dotenv` de *dev* a dependencia normal: es la sincronización correcta con `package.json`, que ya lo tenía en `dependencies`. No tiene relación con dompurify.

### 2026-12-04 — Reseñas escapadas en la vista pública y en el panel (XSS almacenado)

**El problema (tarea 4 del plan de seguridad):**

> Cualquier visitante podía publicar una reseña sin registrarse, y su texto se volcaba como HTML crudo en dos sitios: la ficha del producto (navegador de cualquier visitante) y el panel de administración (navegador del administrador). Un comentario con `<img src=x onerror=...>` se ejecutaba al abrir cualquiera de las dos vistas. Era la cadena de XSS almacenado más grave del proyecto.

**Lo que decidimos:**

- **En el texto de las reseñas se usa `escapeHtml`, no `sanitizeRichHtml`.** Un comentario con `<b>negrita</b>` tiene que verse como **texto literal**, no en negrita: sanear dejaría pasar etiquetas "seguras" y convertiría lo que escribe un visitante en HTML con formato. `sanitizeRichHtml` se queda para el HTML que el editor produce a propósito.
- **Se escapan los cuatro interpolados de `createRatingsList`**: `userInitial`, `formattedDate`, `rating.comment` y `rating.name`. `starsDisplay` no se toca: lo genera `createStarDisplay` con números.
- **`stripHtml` dejó de parsear con `div.innerHTML`.** Ese `innerHTML` era un sink de parseo: con un `<img onerror>` dentro, el navegador lo ejecutaba al insertarlo en la página. Ahora analiza con `DOMParser` y lee `body.textContent`, que no inserta nada en el documento vivo.
- **En `admin-ratings.js` se escapan `productId`, `comment` y `name`** al montar la fila de la tabla, más el `import` de `escapeHtml`. Es el mismo agujero, pero disparado en la sesión del administrador.
- El test de la reseña vive en `desechables/sanitize.test.mjs`, sin versionar como el resto de la carpeta: su resultado queda en esta bitácora, no en git.

**Comprobaciones hechas (con salida real):**

- `node --test desechables/sanitize.test.mjs` — **PASA**: 13 tests, 13 ok, 0 fail (salida 0). El caso nuevo reproduce el payload real de una reseña (`<img src=x onerror=alert(document.cookie)>`) y comprueba que `escapeHtml` no deja ninguna etiqueta.
- `npm.cmd run build` — *compiled successfully* (salida 0).
- `npm.cmd run adminen` — *compiled successfully* (salida 0). El panel es obligatorio aquí: `admin-ratings.js` solo vive en él.
- En el navegador (servidor de desarrollo), ficha del producto "La que tomo Yo!": las **5 reseñas reales** se ven normales, con tildes y emojis intactos y **sin códigos de entidad en pantalla**.
- **Caso `<b>negrita</b>` (paso 7):** se cargó en la lista una reseña de prueba con `<b>negrita</b>` y un `<img src=x onerror=...>`, metiendo los datos en memoria con `getDocs` parcheado en consola — **sin tocar la base de datos real**. Resultado: el comentario se ve como **texto literal, no en negrita**; en el HTML no existe ningún elemento `<b>` ni `<img>` dentro del listado; las banderas `onerror` quedaron **sin disparar**. Después se restauró `getDocs` y la lista volvió a mostrar las 5 reseñas reales.
- `http://localhost:8080/admin.html` — redirige a `login.html` sin errores de consola: el bundle del panel carga. Se cerró el navegador y se paró el servidor con `parar.bat` (puerto 8080 libre).

**No comprobado:** la tabla de reseñas del panel **con sesión de administrador abierta** (exige credenciales, que no se leen). Queda cubierto por la compilación de `adminen` y porque el patrón es exactamente el mismo que el ya verificado en la ficha pública.

**Pendiente fuera del alcance de esta tarea (ya resuelto):** en `admin-ratings.js` quedaban sin escapar `rating.rating`, `formatDate(rating.timestamp)` y el `data-id="${rating.id}"` de la columna de borrado. **Se cerraron en el commit `a50aae7`** (mismo día, tras la revisión). El `data-id` sí era alcanzable: las reglas de Firestore no restringen el `{ratingId}`, así que cualquiera puede crear un documento con un ID inventado y romper el atributo. Escaparlo no rompe el borrado, porque el navegador decodifica las entidades al leer `button.dataset.id`.

### 2026-12-04 — Pedidos escapados en el panel de administración (XSS almacenado)

**El problema (tarea 5 del plan de seguridad):**

> Cualquiera puede crear un documento en la colección `orders` sin registrarse (el checkout de invitado lo permite a propósito), y el panel de administración volcaba esos datos como HTML crudo: nombre y apellido del cliente, teléfono, domicilio, notas, estado y el resumen de ítems. Un visitante podía dejar instrucciones ocultas en las "notas" o en el nombre del pedido, y se ejecutaban **en el navegador del administrador** al abrir la ficha del pedido o la tabla de pedidos.

**Lo que decidimos:**

- **Se usa `escapeHtml`, no `sanitizeRichHtml`.** Los datos de un pedido son texto plano (nombres, teléfonos, direcciones, notas): tienen que verse **literalmente**. `sanitizeRichHtml` dejaría pasar etiquetas "seguras" y convertiría lo que escribe un visitante en HTML con formato.
- **Ficha del pedido (`body.innerHTML`)**: escapados `fecha`, `cliente`, `telefono`, `domicilio`, `notas`, `status`, y dentro del listado de ítems el `label` (`title - gramosgr`) **y también `item.quantity`**, que es dato del pedido y el brief no lo mencionaba: en Firestore `quantity` puede ser cualquier tipo, así que un `<img src=x onerror=...>` colado ahí habría pasado igual. **Hallazgo añadido fuera del inventario.**
- **Tabla de pedidos (`row.innerHTML`)**: escapados `fecha`, `cliente`, `telefono`, `entrega` (que incrusta `domicilio`) y `detalle`. El reemplazo manual de comillas del atributo `title=` se sustituyó por `escapeHtml(detalle)`, que ya escapa comillas; el valor se lee con `getAttribute` y el navegador decodifica las entidades, así que el tooltip sigue mostrando el texto original.
- **`fecha` también se escapó en la ficha**, aunque el brief solo lo pedía en la tabla: es el mismo dato y el mismo patrón; escaparlo es inocuo y mantiene los dos sitios iguales.
- El resto de interpolaciones de `admin-orders.js` que meten datos del pedido en cadena (`notifyNewOrder`, los `errorMessages` con `item.title`, los avisos de stock bajo) pasan por `showNotification` de `utils/notifications.js`, que **ya escapa `message` con `escapeHtml`** en el único punto por el que se inserta en el DOM: no había nada que tocar. La notificación del navegador (`new Notification`) es texto plano por diseño de la API, no se parsea como HTML.

**Comprobaciones hechas (con salida real):**

- `npm.cmd run build` → *webpack 5.99.6 compiled successfully* (salida 0).
- `npm.cmd run adminen` → *webpack 5.99.6 compiled successfully* (salida 0). El panel es obligatorio: `admin-orders.js` solo vive en él.
- Inventario línea por línea de los 28 interpolados de `admin-orders.js`: **12 líneas** llevan datos de pedido hacia `innerHTML` y están todas escapadas (son **14 llamadas** a `escapeHtml`, porque dos líneas llevan dos cada una: la del listado de ítems, con `label` y `quantity`, y la de la columna `detalle`, en el atributo `title=` y en el texto). El resto o son literales fijos, números de índice, o salen por notificaciones (ya escapadas) o por `console.log`.

**No comprobado (aquí no se puede):** la ficha y la tabla de pedidos **con sesión de administrador abierta** (exige credenciales, que no se leen). Queda cubierto por la compilación de `adminen` y por el repaso línea por línea: el patrón es exactamente el mismo que el ya verificado en las reseñas.

### 2026-12-04 — Contenido rico del WYSIWYG saneado en blogs y productos (XSS almacenado)

**El problema (tarea 6 del plan de seguridad):**

> El editor WYSIWYG del panel guardaba `innerHTML` crudo en Firestore (`blog.content` y `product.description`), y ese HTML volvía a insertarse en tres sitios: la ficha pública del blog, la ficha pública del producto y el propio editor al reabrirlo. Un editor comprometido —o cualquiera que pudiera escribir en esos campos— persistía HTML que se ejecutaba en cada visitante.

**Lo que decidimos:**

- **`sanitizeRichHtml` para el HTML a propósito.** `blog.content`, `product.description` y el bloque `relatedBlog.excerpt || relatedBlog.content` son HTML intencional (negritas, enlaces, imágenes): DOMPurify conserva las etiquetas seguras y quita `<script>`, los manejadores `on*` y las URL `javascript:`.
- **`escapeHtml` para el texto plano de alrededor.** Títulos, extractos, `image_path`, `alt` y los ids en atributos (`data-id`, `data-blog-id`, `data-product-id`) tienen que mostrarse literalmente.
- **Editor (`admin-wysiwyg.js`).** Al guardar, `syncEditorValue` pasa `bodyEl.innerHTML` por `sanitizeRichHtml` antes de escribir el valor oculto que va a Firestore; al cargar, `setEditorContent` sanea el cuerpo visible y el valor por igual. El botón de enlace rechaza cualquier URL que no empiece por `http://` o `https://` y avisa con `window.alert('Solo se permiten enlaces http o https.')`: ya no se pueden persistir enlaces `javascript:`.
- **Ficha pública del blog (`blogs.js`).** `blog.content` con `sanitizeRichHtml`; `title`, `excerpt`, `image_path` y `alt` con `escapeHtml`. Además se escapó la **lista de blogs** (las tarjetas), que el brief no mencionaba: mismos campos, mismo ataque.
- **Fichas de producto (`products.js`).** `description` con `sanitizeRichHtml`; `title`, `image_path`, `alt` y los ids con `escapeHtml`. Los dos bloques de blogs relacionados usan `sanitizeRichHtml` para el par extracto/contenido y `escapeHtml` para el título.
- **Hallazgos fuera del inventario (mismos campos, mismo ataque):**
  - Lista de productos de la portada (grilla y carrusel): `title`, `image_path`, `alt`, `categoryLabel`, `tags`, `id` y la descripción del carrusel (texto plano salido de `stripHtml`).
  - Canasto (`index.js`): `item.title`, `item.image_path` e `item.productId` en las dos vistas del carrito.
  - Tablas del panel (`admin-blogs.js` y `admin-products.js`): `title`, `status`, `category_name` e ids, al estilo de lo que hicieron las tareas 4 y 5 con sus tablas; también `articulo_nombre` y `cantidad` en la tabla de receta de `admin-products.js`.
  - Lista "Info de las Hierbas" del modal de producto: `blogTitle` y `blogId`.
  - `data-product-id` de la sección de estrellas y el `value` del input oculto de compartir.
- **Desviación respecto del brief (paso 1).** El caso de prueba del brief incluía la aserción de que sobrevive `<b>ok</b>`; en Node eso **no puede pasar**: sin DOM, `sanitizeRichHtml` degrada a `escapeHtml` y las etiquetas vuelven escapadas (es el comportamiento correcto). Se conservó la entrada exacta del brief y se comprobó aquí lo que sí toca en Node: que no quede ninguna etiqueta sin escapar. La conservación del formato se verificó en el navegador (abajo). El fichero de pruebas vive en `desechables/`, que está en `.gitignore`: no se versiona, su resultado queda en esta bitácora.

**Comprobaciones hechas (con salida real):**

- `node --test desechables/sanitize.test.mjs` → **PASA**: 14 tests, 14 ok, 0 fail (salida 0).
- `npm.cmd run build` → *webpack 5.99.6 compiled successfully* (salida 0).
- `npm.cmd run adminen` → *webpack 5.99.6 compiled successfully* (salida 0). El panel es obligatorio: `admin-wysiwyg.js` solo vive en él.
- **Navegador, con datos reales de Firestore (paso 7):** las **4 fichas de blog** abiertas una por una conservan su formato (8, 10, 6 y 6 elementos en negrita) y el contenido no contiene ningún `<script>`; título y extracto se ven con tildes y emojis intactos y sin códigos de entidad en pantalla. Ficha de producto: título y descripción se ven naturales y sin entidades dobles.
- **DOMPurify con DOM real** (misma librería, 3.5.1, importada en la página): con la entrada exacta del brief, la salida conserva `<p>`, `<b>ok</b>` y el enlace `https://x.com`, y elimina `<script>`, el `onerror` y el href `javascript:`; insertada en el DOM vivo se ve el formato y **no se ejecuta nada** (`window.__pwned` sigue sin definirse). Esto es lo que en Node no se puede comprobar.
- **Editor real del panel** (`admin/admin.html`, con las redirecciones de autenticación bloqueadas por un init script del navegador, sin tocar credenciales): `syncEditorValue` del bundle guardó en el valor oculto `<p><b>ok</b> <a href="https://x.com">enlace</a></p><img src="x"><a>mal</a>` — formato conservado, sin `<script>`, sin `onerror`, sin href `javascript:`.
- **Botón de enlace real del editor:** con `javascript:alert(1)` no se crea ningún enlace y salta el aviso exacto «Solo se permiten enlaces http o https.»; con `https://example.com/x` el enlace se crea con ese href.
- El código modificado quedó en los dos bundles: el del panel contiene el aviso de enlaces y la llamada a `sanitizeRichHtml` en `syncEditorValue` y en `setEditorContent`; el principal contiene las llamadas nuevas de blogs y productos.

**No comprobado:** el ciclo completo **autenticado** de guardar en Firestore y recargar (exige credenciales, que no se leen, y escribiría en la base real). Queda cubierto por la prueba dinámica de `syncEditorValue` y del botón de enlace con el bundle real, por la comprobación estática de `setEditorContent` en ese mismo bundle y por la verificación del render público con datos reales.

**Fuera de alcance de esta tarea (sin tocar):** siguen sin escapar `article.title` en `admin-stock-alerts.js`, `item.name` e `item.description` en `admin-images.js`, los campos de `admin-categories.js` y `mixName`/`mixDescription` en `dashboard/mixes.js`: son entidades distintas de blogs y productos.

### 2026-12-04 — Hierbas del dashboard escapadas en el selector de mezclas (XSS almacenado)

**El problema (tarea 7 del plan de seguridad):**

> El selector de hierbas del dashboard construía `herbItem.innerHTML` en `src/js/dashboard/mixes.js` con tres variables de Firestore sin escapar: `imageUrl` en `src=`, `herbName` en `alt=` y en el texto del `<label>`, e `herb.id` en `id=`, `value=` y `for=`. Una comilla en la ruta de la imagen o en el nombre cerraba el atributo y permitía inyectar `onerror`, que se ejecutaba en cada usuario con sesión abierta. Es el mismo patrón que las tareas 3 a 6 fueron cerrando en el resto del sitio.

**Lo que decidimos:**

- **`escapeHtml` (tarea 3), no `sanitizeRichHtml`.** Son valores de atributo y una etiqueta de texto: tienen que mostrarse literalmente y ahí no hay HTML permitido.
- Las seis interpolaciones de variables del bloque pasan por `escapeHtml`: `herb.id` (en `id=`, `value=` y `for=`), `imageUrl` (en `src=`) y `herbName` (en `alt=` y en el `<label>`). El literal `onerror="this.src='./asset/img/logo.png';"` es código fijo inerte y **no se tocó**: el riesgo eran las variables, no ese literal.
- **El escapado redondea y no rompe nada:** el navegador decodifica las entidades al leer el atributo, así que la imagen, el `value` del checkbox (de donde salen los `selectedHerbs` al guardar la mezcla) y el emparejamiento `label[for]`/`input.id` siguen exactamente igual. Comprobado con datos hostiles en el navegador (abajo).
- `herb.id` se escapó igual, por defensa en profundidad: los IDs automáticos de Firestore son `[A-Za-z0-9_-]` y no pueden romper el atributo, pero no cuesta nada.
- El `title=` de la imagen contiene el literal fijo «Click para ver detalles», no una variable: no había nada que escapar ahí.
- Los pasos 1 y 2 del brief (tarjetas de blog y secciones de la landing) estaban ya hechos por la tarea 6; esta tarea solo ejecutó el paso 3, sin rehacerlos.

**Comprobaciones hechas (con salida real):**

- `npm.cmd run build` → *webpack 5.99.6 compiled successfully* (salida 0).
- `npm.cmd run adminen` → *webpack 5.99.6 compiled successfully* (salida 0).
- `node --test desechables/sanitize.test.mjs` → **PASA**: 14 tests, 14 ok, 0 fail (el `escapeHtml` que consume la tarea 3 sigue intacto).
- **Bundle del dashboard:** `dashboard.html` carga el runtime, que resuelve el trozo perezoso de `mixes.js` (`bundle.2d426020a504aff80cc5.js`); ahí las seis interpolaciones aparecen envueltas en la función de escape (minificada `(0,a.Z)`), con el literal `onerror` intacto.
- **Navegador, con el `escapeHtml` real y datos hostiles:** una página generada por `desechables/task7-verif.mjs` reproduce la plantilla literal del fuente (el generador compara su copia con `mixes.js` y falla si difieren) usando la función real importada de `src/js/utils/sanitize.js`, y se sirvió en `http://localhost:8080/task7-harness.html`. Las **18 comprobaciones dan TODO CORRECTO**: `src`, `alt`, el texto del `label` y el `value` con comillas, ampersands y una etiqueta `<b>` pegada vuelven exactamente iguales al dato de origen; el `label[for]` sigue emparejando con el `input.id`; el `onerror` sigue siendo el literal fijo; ni una etiqueta ni un atributo de más (7 en la imagen, 4 en el checkbox, 1 en el `label`); `window.__pwned` sin definir; la imagen termina cargada de verdad (`naturalWidth > 0`); y con `imageUrl` vacío no se genera ningún `<img>`.
- **Control negativo** (misma página, plantilla de *antes* de la corrección, mismos datos hostiles): se quedan 5 atributos en la imagen en vez de 7, el `src` se trunca en `?x=`, se crea un `<b>` de más dentro del `label` y el `value` queda `fld` en lugar de `fld"X_1`. El conjunto de comprobaciones detecta el fallo: no es un test que pasa siempre.
- El generador de la comprobación vive en `desechables/` y la página en `dist/`, ambos en `.gitignore`: no se versiona ninguno de los dos, su resultado queda en esta bitácora. El servidor se detuvo con `parar.bat` al terminar.

**No comprobado (aquí no se puede):** el dashboard real **con sesión de usuario abierta**, mostrando la lista de hierbas desde Firestore (exige credenciales, que no se leen): `mixes.js` solo se importa después de que `getUserData` confirme al usuario, así que sin iniciar sesión el bloque no se ejecuta. Queda cubierto por los dos bundles compilados, por la comprobación del trozo perezoso del dashboard y por la prueba en navegador de la plantilla real con datos hostiles.

**Fuera de alcance de esta tarea (sin tocar):** en el mismo `dashboard/mixes.js` siguen sin escapar `${mix.mixName}` (línea 449), `${mix.mixDescription}` (línea 463), el `<li>${herbName}</li>` de la lista de mezclas (línea 471) y los `${error.message}` (líneas 314 y 388): son datos de mezclas y mensajes de error, que corresponden a la tarea 9.

### 2026-12-04 — Categorías, alertas de stock e imágenes escapadas en el panel (XSS almacenado)

**El problema (tarea 8 del plan de seguridad):**

> Tres tablas del panel de administración construían su `innerHTML` con datos de Firestore sin escapar: la de categorías (`category_name`, `category_id`, `category_description` y el `data-id` de cada fila), la de alertas de stock (`title`, `stock_unit` —texto libre—, `stock`, `cantidad_minima`, la lista `productsText` con los títulos de los productos que usan el artículo, y el `data-article-id`) y la de imágenes (`name`/`id` y `description`). Además, en `admin-images.js` el propio nombre del documento (`item.id`) iba sin escapar en la celda. La colección `images_metadata` no tiene ningún escritor en el repositorio, así que su procedencia es dudosa y se trató como no confiable. Es el mismo patrón XSS almacenado que las tareas 3 a 7 fueron cerrando en el resto del sitio.

**Lo que decidimos:**

- **`escapeHtml` (tarea 3), no `sanitizeRichHtml`.** Son celdas de tabla y valores de atributo: tienen que mostrarse literalmente y ahí no hay HTML permitido.
- **Solo los pasos 3, 4 y 5 del brief.** Los pasos 1 y 2 (`admin-products.js` y `admin-blogs.js`) ya los había adelantado la tarea 6 y no se tocaron.
- Se escaparon también los puntos que el inventario clasificó como ambiguos —los IDs de documento (`category.id`, `article.id`) y los campos numéricos (`article.stock`, `article.cantidad_minima`)—: en la práctica son inocuos, pero escaparlos es gratis y evita depender de una suposición. En `admin-images.js` la celda `item.name || item.id` se escapó entera, de modo que cubre los dos campos con una sola llamada.
- **No se tocó nada que no fuera un sink:** `layoutLabel(...)` (literales fijos «Grilla»/«Carrusel»), el booleano `article.disponible ? '✓' : '✗'`, `formatDate(...)` (fecha o `-`), el `prompt(...)` (diálogo nativo, no un sink HTML), las cabeceras y estados vacíos de las tres tablas (literales) y las notificaciones (ya escapan en `notifications.js`).
- Recuento completo de las tres plantillas: **19 interpolaciones, 12 escapadas y 7 clasificadas como no sink** (1 literales de `layoutLabel`, 1 booleano, 1 `formatDate`, 2 notificaciones, 1 `prompt` y 1 construcción de `productsText` en JavaScript, cuyo único destino HTML —la celda de la tabla— sí queda escapado). No apareció ningún sink imprevisto fuera del inventario del brief.

**Comprobaciones hechas (con salida real):**

- `npm.cmd run build` → *webpack 5.99.6 compiled successfully* (salida 0).
- `npm.cmd run adminen` → *webpack 5.99.6 compiled successfully* (salida 0). Obligatorio: estos tres ficheros solo viven en el panel de administración.
- **Revisión línea por línea** de los tres ficheros: cada interpolación de las plantillas queda envuelta en `escapeHtml`, y los únicos puntos sin escapar son los clasificados arriba como no sink.
- **Bundle del panel:** en `admin/bundle.ef9f22625a968f9bed87.js` las tres tablas aparecen con cada interpolación envuelta en la función de escape (minificada `d`, definida en el módulo 714 con el mapa de entidades construido con `String.fromCharCode(38)`), por ejemplo `${d(t.category_name||"-")}`, `${d(e.stock_unit||"gramos")}`, `${d(a)}` (el `productsText`), `${d(t.name||t.id||"-")}` y `${d(t.id)}` / `${d(e.id)}` en los `data-id`. El booleano de «Disponible», `layoutLabel` (inlinado como `"grid"===a?"Grilla":"Carrusel"`) y `formatDate` (`D(...)`) siguen intactos.

**No comprobado (aquí no se puede):** el panel real **con sesión de administrador abierta**, recorriendo categorías, alertas de stock e imágenes con datos de Firestore (exige credenciales, que no se leen): las tres tablas solo se pintan tras iniciar sesión. Queda cubierto por los dos bundles compilados, por la comprobación estática del bundle del panel y por la revisión línea por línea de las plantillas.

**Fuera de alcance de esta tarea (sin tocar):** `admin-products.js` y `admin-blogs.js`, que ya escapó la tarea 6. Dentro de los tres ficheros de esta tarea no queda ningún sink sin escapar; el resto de puntos pendientes del plan de seguridad pertenecen a otras tareas.

### 2026-12-04 — Carrito, errores y mezclas escapados (última tarea de código del plan de seguridad)

**El problema (tarea 9 del plan de seguridad):**

> El carrito y el checkout de `src/index.js` pintaban `item.quantity` sin escapar en el modal del canasto y en el resumen del pedido, y `quantity` llega de `localStorage` (`cart.js`) con un `JSON.parse` sin validar: un registro manipulado puede guardar un string con etiquetas y se inyecta en el modal y en el resumen, que son **públicos**. Lo mismo con el `message` del estado de error del checkout (sale de `err.message` de Firestore). Además, `dashboard/mixes.js` pintaba sin escapar el nombre y la descripción de la mezcla (texto que escribe el usuario), el nombre de la hierba en la lista de la tarjeta (dato de Firestore visible para todos) y los dos `${error.message}`.

**Lo que decidimos:**

- **`escapeHtml` (tarea 3), no `sanitizeRichHtml`.** Son texto plano en atributos y etiquetas de texto: tienen que mostrarse literalmente y ahí no hay HTML permitido.
- **Paso 1 (`index.js`):** las tres interpolaciones del brief — `× ${item.quantity}` en las dos vistas del carrito y `${message}` en el estado de error — pasan por `escapeHtml`. El resto de campos del carrito (`label`, `image_path`, `productId`) ya los había escapado la tarea 6 y no se tocaron.
- **Paso 3 (`mixes.js`):** los cinco puntos del brief — `mix.mixName`, `mix.mixDescription || 'Sin descripción'`, el `<li>${herbName}</li>` de la lista de hierbas y los dos `${error.message}` — pasan por `escapeHtml`. El bloque de hierbas del selector (`:223-231`) lo había escapado la tarea 7 y no se repitió.
- **Paso 2 (`products.js`):** solo un comentario junto a `modalBody.innerHTML = originalContent`, indicando que es seguro tal como está (el contenido ya viene saneado de la tarea 6) y que "arreglarlo" rompería la ficha. Ni una línea de código cambiada en ese punto.
- **Auditoría de cierre (paso 5):** con el comando exacto del brief, el árbol actual daba **136 líneas** antes de esta tarea y **128 después** (bajan exactamente las 8 que se escaparon). El "88 iniciales" del brief no se reproduce con ese comando en este árbol: se midió de otro modo al planificar. Lo que importa es el resultado de revisar una por una esas 128: **queda cero sink HTML sin escapar**. Se clasificaron así:
  - **Literales fijos y booleanos:** ternarios como `blog.featured ? 'Sí' : 'No'`, `layoutLabel(...)` («Grilla»/«Carrusel»), `buttonText`, `disabled`, los `<option ... selected>`, los iconos de `notifications.js` (`type` interno).
  - **Índices y números:** `i`, `index + 1`, `data-rating="${i}"`, el promedio y el contador de estrellas (`parseFloat`/`length`), `numStock` (`parseInt`), los tamaños del recortador de imágenes.
  - **Fechas:** los tres `formatDate(...)` y el `createdDate` de las tarjetas de mezcla (`toLocaleDateString`).
  - **CSSOM y propiedades de DOM:** `style.transform`, `style.backgroundImage = \`url(...)\``, `className`, `textContent`, `.value`, `history.pushState`, `setAttribute('aria-label', ...)`.
  - **`console` / `prompt` / `confirm` / `throw` / `textContent`:** los `console.error` de `blogs.js`, `stockService.js` y `admin-orders.js`, el `prompt` de «Nuevo stock», el `confirm` de eliminar mezcla, los `throw new Error(...)`, los contadores de caracteres y las cifras de reseñas.
  - **Datos que pasan por `notifications.js` (que escapa con `escapeHtml`):** todos los `show*Notification(...)` con variables — mensajes de pedido nuevo, errores de stock (`stockService.js` devuelve `message` y `admin-orders.js` los junta en `errorMessages` y los muestra por ahí), alertas críticas y notificaciones de mezclas.
  - **No son sinks HTML:** URLs con `encodeURIComponent` (WhatsApp, redes, `placehold.co`), selectores de `querySelector`, el texto de Web Share, el `body`/`tag` de la `Notification` nativa del navegador, la construcción de `imageUrl` (su punto de render ya está escapado por la tarea 7), el `label` de `index.js`/`admin-orders.js` (se construye ahí y se escapa donde se pinta) y `disclaimerText`, que es el marcado **fijo** de `index.html` leído y devuelto tal cual.
  - **HTML preconstruido ya escapado:** los `${cards}`, `${items}`, `${itemsHtml}`, `${relatedBlogsHtml}`, `${productsText}`, `${createRatingSection(...)}` y los `.map(...)` estructurales: el `${` que engancha el patrón es el del propio `map`, y cada variable de dentro está envuelta en `escapeHtml`.
- **Fuera del patrón del comando (búsqueda adicional de concatenaciones y `insertAdjacentHTML`):** el único `insertAdjacentHTML` del proyecto mete `newBlogsHTML`, construido con `escapeHtml` en todos sus campos, y todas las llamadas a notificaciones usan literales o mensajes que `notifications.js` escapa. Ningún sink imprevisto esta vez.
- **Observación durante la verificación (sin tocar):** el contador del carrito (`cart-badge`) suma `quantity` y lo escribe con `textContent`, así que con un `quantity` hostil se ve el texto crudo en pantalla en lugar de ejecutarse: es el comportamiento seguro de `textContent`, está fuera de los puntos del brief y no se modificó.

**Comprobaciones hechas (con salida real):**

- `npm.cmd run build` → *webpack 5.99.6 compiled successfully* (salida 0).
- `npm.cmd run adminen` → *webpack 5.99.6 compiled successfully* (salida 0).
- `node --test desechables/sanitize.test.mjs` → **PASA**: 14 tests, 14 pass, 0 fail (el `escapeHtml` que consume esta tarea sigue intacto).
- **Auditoría de cierre (paso 5):** `Select-String -Path src\*.js,src\js\*.js,src\js\*\*.js -Pattern '\$\{(?!escapeHtml|sanitizeRichHtml|parseFloat|parseInt)' | Measure-Object` → **128** (antes de los cambios: 136). Las 128 revisadas una a una quedan clasificadas arriba; **cero sinks HTML sin escapar**.
- **Bundle principal:** en `public/bundle.f5d3bacdeb1f25174bb7.js` el resumen del checkout queda `<span class="cart-item-qty-readonly">× ${(0,m.Z)(e.quantity)}</span>` y el estado de error `<p class="order-state-sub">${(0,m.Z)(u)}</p>`, con la función de escape minificada.
- **Bundle del dashboard:** el trozo perezoso `public/bundle.335a4bd4f6c02d16832e.js` (donde vive `mixes.js`) contiene `${(0,a.Z)(e.mixName)}`, `${(0,a.Z)(e.mixDescription||"Sin descripción")}`, `<li>${(0,a.Z)(i)}</li>` y los dos `Detalles: ${(0,a.Z)(e.message)}`.
- **Navegador, flujo normal (paso «añadir un artículo y ver que el carrito se pinta bien»):** con el servidor de `arrancar.bat`, se abrió `http://localhost:8080`, se agregó «La que toma mi Tía! - 50gr» al canasto y el modal lo pintó normal: título, imagen, `× 1` y el badge en `1`.
- **Navegador, carrito hostil (el punto más grave):** se sobrescribió `localStorage.lqty_cart` con `{"productId":"p\"1","title":"<b>BOLD</b> Titulo \"hostil\"","quantity":"<img src=x onerror=window.__pwned=1>",...}`. En el **modal del carrito** y en el **resumen del checkout** el quantity sale como `× &lt;img src=x onerror=window.__pwned=1&gt;`, el título como `&lt;b&gt;BOLD&lt;/b&gt; ...`, el `data-id` como `p&quot;1`; cero `<b>` y cero `<img>` inyectados (el único `img` es el logo de respaldo) y `window.__pwned` **sin definirse**.
- **Navegador, estado de error del checkout:** se parcheó `window.firebase.firestore.addDoc` para rechazar con `new Error('Falla <img src=x onerror=window.__pwned=1> <b>BOLD</b>')` (sin escribir nada en Firestore) y se envió el formulario: el estado «No se pudo enviar» muestra `Falla &lt;img ...&gt; &lt;b&gt;BOLD&lt;/b&gt;` como texto, sin elementos inyectados y con `window.__pwned` sin definirse.
- El servidor se detuvo con `parar.bat` (puerto 8080 libre) y el navegador se cerró al terminar.

**No comprobado (aquí no se puede):** el dashboard real **con sesión de usuario abierta**, pintando la lista de mezclas y los errores de carga desde Firestore (exige credenciales, que no se leen): `mixes.js` solo se importa tras confirmar al usuario. Queda cubierto por los dos bundles compilados, por la comprobación del trozo perezoso del dashboard y por la revisión línea por línea. Tampoco se envió un pedido real a Firestore a propósito: se verificó el estado de error con la llamada parcheada para no escribir en la base.

**Fuera de alcance de esta tarea (sin tocar):** nada quedó pendiente dentro del plan de seguridad: los puntos que el brief marcaba como hechos (casi todo `products.js`, el bloque de hierbas de `mixes.js` y los campos ya escapados del carrito) no se tocaron, y `firestore.rules` sigue sin modificarse.

### 2026-12-07 — Documentación de negocio (cierre de la ronda)

**Lo que pidió el usuario:**

> La tercera, documentar, actualiza la documentación del proyecto con lo que ya funciona, redactada para que una persona de negocio entienda los cambios.

**Lo que decidimos:**

- **`CAMBIOS.md` se rellena con la ronda de seguridad, en lenguaje de negocio y sin tecnicismos.** La sección «Qué ha cambiado recientemente» explica: qué es el ataque (con la analogía del cuaderno de un restaurante donde, al escribir una instrucción en una nota, el camarero la cumple en vez de leerla); los dos ataques reales que había (reseñas y pedidos sin registro con instrucciones escondidas, cumplidas **en el navegador del administrador**); lo que se hizo (todo el texto de fuera se muestra ahora siempre como texto, nunca como parte de la página; el editor de blog y las descripciones de producto conservan su formato tras una limpieza); y lo que **no** se arregló, con el porqué: inyección de SQL (no hay base de datos propia; los datos viven en Firebase), inyección de prompts (la web no usa inteligencia artificial) y las reglas de Firebase que permiten pedidos y reseñas sin registro (decisión de negocio, pendiente del usuario).
- **También se cuenta lo que no se ha podido comprobar**, sin adornarlo: el panel y el área privada no se probaron con una sesión real abierta (exige credenciales, que no se leen) y se cubrió compilando y revisando línea a línea; y que **nada está publicado**, todo el trabajo está en commits locales de este ordenador.
- **La sección «Qué queda pendiente» de `CAMBIOS.md` se actualiza** (decisión no pedida — revisar): decía que faltaban los scripts de doble clic y ordenar el índice de la documentación, y ambos ya existen. Ahora lista lo que sigue pendiente de verdad: publicar los cambios, decidir sobre el registro para pedidos y reseñas, probar el panel con sesión abierta y la capa extra de protección del navegador (Content-Security-Policy).
- **`DOCUMENTATION-INDEX.md` se corrige:** se elimina el enlace a `/memories/session/`, que no existe; «0 errores» y «Production Ready» se sustituyen por el estado real (compila sin errores, no probado con sesión abierta, nada publicado); «¡LISTO PARA PRODUCCIÓN!» del flujo recomendado pasa a «LEE CAMBIOS.md Y BITACORA.md»; «Próximos pasos» y la fecha del pie se actualizan; y se añaden los enlaces a `BITACORA.md`, `CAMBIOS.md`, `arrancar.bat` (más `README.md`, `parar.bat` y `publicar.bat`, por coherencia).
- **Esta entrada** es la última de la ronda en la bitácora. **(superado — ver entrada del 2026-12-07.)**
- **Fuera de alcance, sin tocar (anotado en vez de corregido):** `IMPLEMENTATION-COMPLETE.md` sigue diciendo «0 errores de sintaxis» (línea 12) y apuntando a `/memories/session/` (línea 392). El encargo de esta tarea eran tres ficheros; se deja constancia aquí para que se decida aparte. **(superado — se corrigió en `5407afa`; ver entrada del 2026-12-07.)**

**Comprobaciones hechas:**

- **Prueba de lectura de negocio (paso 4):** `CAMBIOS.md` leído de principio a fin y buscado con `Select-String -Pattern 'innerHTML|escapeHtml|DOMPurify|sink|payload|[A-Za-z0-9_-]+\.js\b'` → **0 coincidencias**. Tampoco aparece la palabra «script»: los guiones de doble clic se citan como «programa de publicación (`publicar.bat`, doble clic)», explicando qué hace.
- Búsqueda de las afirmaciones ya no válidas en `DOCUMENTATION-INDEX.md` (`Production`, `0 errores`, `memories`, `100%`) → **0 coincidencias**.
- `git status --short` tras los cambios → **solo** `CAMBIOS.md`, `DOCUMENTATION-INDEX.md` y `BITACORA.md`. Nada bajo `desechables/`, nada bajo `src/`, ningún push, ningún borrado.

### 2026-12-07 — Revisión final de la rama dev y ola de correcciones

**Lo que pidió el usuario:**

> Revisión integral de toda la rama `dev` antes de darla por terminada, aplicando todos los hallazgos de una vez (ola única de correcciones), y dejando constancia en la bitácora de los commits que faltaban por registrar.

**Lo que decidimos:**

- **`343ad89` — `public/index.html` sale de git (decisión del usuario).** El fichero apuntaba a hashes de bundle que ya no existían (cada compilación los cambia), así que el usuario decidió sacarlo del repositorio: ahora es salida de compilar sin trackear, igual que el resto de `public/`. Con esto queda **superada** la instrucción de la entrada del 2026-12-04 que decía que había que incluirlo en el commit (anotada ahí con el marcador correspondiente).
- **`5407afa` — se corrige `IMPLEMENTATION-COMPLETE.md`.** Se le quitó el «PRODUCTION READY» (falso: nada está publicado) y se arregló el enlace roto a `/memories/session/`. Con esto queda superada la anotación de la entrada de documentación que decía que seguía sin tocar.
- **`d6571d5` — puntero del índice y frase sobre Firebase.** Se ajusta `DOCUMENTATION-INDEX.md` y se suaviza la redacción sobre Firebase para que no prometa más de lo que hay.
- **Ola de correcciones de la revisión final (esta entrada):**
  - **`parar.bat` (hallazgo I2):** el filtro de seguridad identifica este proyecto **por su propia ruta** (`%~dp0`, la carpeta del script) y ya no por `lqty` **o** `webpack`: esa condición en OR mataba el proyecto de webpack ajeno que ocupara el 8080. Si la línea de comandos no se puede leer o no contiene esa ruta, **no mata nada** y sale con código 1. Detalle verificado en vivo: `findstr` exige escribir la barra final duplicada (`"%~dp0\"`), porque con una sola barra interpreta `\"` como una comilla y no encuentra nada.
  - **`arrancar.bat` (M1):** si el puerto 8080 ya está ocupado, comprueba de quién es antes de hablar: es nuestro servidor → «Ya estaba arrancado» + URL y código 0 (idempotencia real); es de otro programa → avisa de que el puerto lo ocupa otro programa, dice que **este proyecto no se ha arrancado** y sale con código 1. Nunca se da por arrancado con un proceso ajeno.
  - **`publicar.bat` (I3):** nuevo aviso antes de la parte de git (después de Firebase y antes de `git fetch`): «Preparar version, tag y mezcla local en main? (s/n)». Con «n» no se toca git en absoluto —sin versión, sin commit, sin tag, sin mezcla y sin push— y sale con código 0.
  - **`publicar.bat` (M2):** si la rama actual no es `dev`, avisa y sale con código 1 **antes de cambiar nada**: desde otra rama el commit de versión y el tag aterrizarían ahí y `main` no los recibiría.
  - **`publicar.bat` (M3):** corregido el comentario de `git add -u public`, que decía «hoy es un no-op» y no lo es: los ficheros trackeados bajo `public\` que hayan cambiado se incluyen en el commit de versión junto con `package.json`.
  - **Plan `desechables/2026-12-01-plan-estructura-scripts-seguridad.md` (sin versionar, en `.gitignore`):** «tercera columna» → **«quinta columna»** (M5, era la que trae el PID); tarea 9: eliminado el **«Step 6: Commit» duplicado** y corregida la línea base de la auditoría de cierre a los **números reales 136 → 128** con la nota de que es la revisión manual la que prueba que no queda ningún sink sin escapar (M6); y resuelta la **contradicción que causó el I2** (foco de revisión 4 vs. paso 4 de la tarea 2): ahora ambos dicen identificar el proyecto por su propia ruta y nunca por la palabra `webpack`.

**Comprobaciones hechas (con salida real):**

- `node --test desechables/sanitize.test.mjs` → **PASA: 14 tests, 14 pass, 0 fail** (salida 0).
- `npm.cmd run build` → *webpack 5.99.6 compiled successfully* (salida 0).
- `npm.cmd run adminen` → *webpack 5.99.6 compiled successfully* (salida 0).
- `arrancar.bat` dos veces → 1ª: «Servidor arrancado correctamente» + URL (0); 2ª: «Ya estaba arrancado» + URL (0). **Un solo servidor**: un único `LISTENING` en el 8080 (PID 36512).
- `parar.bat` con el servidor corriendo → lee la línea de comandos real del proceso (`wmic process where processid=36512 get commandline` → contiene `C:\dev\lqty\node_modules\...`), la ruta coincide, mata y confirma: «Servidor detenido. Puerto 8080 libre» (0). Segunda vez: «Ya estaba parado» (0). Tras parar: **cero procesos `node`** y ningún `LISTENING` en el 8080.
- **Proceso ajeno en el 8080 (prueba en las dos direcciones):** con un `TcpListener` ajeno (PID 10740) escuchando en el 8080, `parar.bat` **no lo mata**: «el proceso 10740 … no pertenece a este proyecto. Es de otro programa: NO se mata nada» (código 1), y el proceso **sobrevive** (sigue en `LISTENING`). `arrancar.bat` en la misma situación avisa «El puerto 8080 esta ocupado por OTRO programa … Este proyecto NO se ha arrancado» (código 1). Después se limpió el proceso ajeno.
- **`publicar.bat` respondiendo «n» al aviso nuevo de git:** sale con código 0 sin tocar git — verificación antes/después con `git log -1`, `git tag`, `git status` y la versión de `package.json` (sin cambios). *Salida completa en el informe de cierre de la revisión.*
- **Rama distinta de `dev` (M2):** comprobado en una clonación temporal con una rama de característica: el script avisa «hay que ejecutar este script desde la rama dev» y sale con código 1 sin cambiar nada. *Salida completa en el informe de cierre.*
- Los tres `.bat` siguen en **ASCII puro con fin de línea CRLF** (comprobado byte a byte tras cada escritura).

**No comprobado:** el tramo de `publicar.bat` que sí toca git (versión, tag, mezcla y push) y el despliegue real a Firebase: exigen confirmación explícita y publicar fuera de la carpeta, prohibido sin ella. Ninguno de los commits de esta ronda se ha subido: todo queda local.

### 2026-12-07 — La compilacion fallaba al llamarla

**Lo que pidió el usuario:**

> llegado el momento para built, algo fallo

**Lo que decidimos:**

- **No había nada roto en el proyecto.** `npm.cmd run build` compilaba bien: los tres bundles que referencia `public/index.html` existen, hay 8 `.js` en `public/` y 4 en `admin/`, y las claves de Firebase están inyectadas en el bundle.
- **La causa era cómo se llamaba al build.** En este ordenador PowerShell tiene la ejecución de scripts en `Restricted`, así que `npm` resuelve a `npm.ps1` y se queda con un error de seguridad (`SecurityError: PSSecurityException`). Con `npm.cmd` funciona. Es el mismo motivo por el que todos los scripts del proyecto ya usan `npm.cmd` y por el que existe `arrancar.bat`.
- **`npm test` también falla, pero a propósito:** es un volcado que pone *"Error: no test specified"* y devuelve código 1. **Estaba antes de este trabajo** y no tiene relación con la seguridad. Los tests reales son `node --test desechables/sanitize.test.mjs` (14 en verde).
- **Se crea `compilar.bat`** en la raíz, con el mismo patrón que `arrancar.bat` y `parar.bat`: doble clic, compila tienda y panel con `npm.cmd`, y dice si fue bien. Cada compilación guarda su salida en `logs\build-tienda.log` y `logs\build-panel.log`; si falla, imprime solo las líneas de error (el log completo está ahí) en vez de las 45 líneas de avisos de Browserslist.
- **`compilar.bat` no llama a ningún test**, para no crear una dependencia de `desechables/`: si esa carpeta se borra, el script sigue funcionando.
- Se documenta en `README.md` (sección *Cómo se compila*) y en `DOCUMENTATION-INDEX.md`.

**Comprobaciones hechas (con salida real):**

- `npm.cmd run build` → *compiled successfully*, salida 0. `npm.cmd run adminen` → igual.
- `npm run build` en PowerShell → `SecurityError` (`npm.ps1` bloqueado). Confirmado como la causa.
- `compilar.bat` en la ruta de éxito → resumen limpio, **código de salida 0**.
- `compilar.bat` en la ruta de fallo (código roto a propósito en `src/index.js`) → aviso claro, muestra `ERROR in ./src/index.js 487:7` y la línea rota, **código de salida 1**. Después se revirtió con `git checkout` y se recompiló: salida 0, 8 bundles, árbol limpio.
- Ficheros `.bat` en **ASCII puro con CRLF** (67 CRLF, 0 LF suelto, sin BOM).

**No comprobado:** nada de este apartado se ha publicado; sigue sin salir de este ordenador.
