# La que tomo Yo!
<p align="center">
   <img src="src/img/logo.png" alt="La que tomo Yo! Logo" width="200">
</p>

**La que tomo Yo!** es una web de hierbas y mezclas naturales. Su propósito es ofrecer un catálogo con información educativa sobre cada hierba y mezcla, para mejorar el bienestar natural de quien la visita.

## Qué es y para qué sirve

- **Catálogo público:** una variedad de mezclas y hierbas naturales que se muestran de forma dinámica desde Firebase.
- **Fichas informativas:** información detallada sobre cada hierba o mezcla, con contenido que se puede desplegar para leer más.
- **Blog:** artículos para complementar el catálogo.
- **Panel de administración:** zona privada para gestionar los productos, el contenido y los pedidos.
- **Interfaz moderna y responsiva**, diseñada con HTML, CSS y JavaScript.

## Tecnologías utilizadas

- **Frontend:** HTML, CSS (con Bootstrap Icons) y JavaScript.
- **Datos y usuarios:** Firebase (Firestore guarda los datos y Firebase Auth protege el panel de administración).
- **Construcción:** Webpack, que empaqueta y optimiza los archivos del sitio.

## Cómo se arranca

Haz doble clic en **`arrancar.bat`** (está en la raíz del proyecto) y espera a que abra la web en el navegador en `http://localhost:8080`.

La primera vez que se trabaja en el proyecto hay que instalar las dependencias con `npm.cmd install`.

## Documentación

- **[BITACORA.md](BITACORA.md)** — registro de las peticiones hechas y de las decisiones tomadas, con sus motivos.
- **[CAMBIOS.md](CAMBIOS.md)** — qué es la web, qué se puede hacer hoy y qué queda pendiente, en lenguaje llano.
- **[DOCUMENTATION-INDEX.md](DOCUMENTATION-INDEX.md)** — índice del resto de documentos del proyecto.

## Contribuir

1. Haz un fork del repositorio.
2. Crea una rama para tu función: `git checkout -b feature/nueva-funcionalidad`.
3. Haz commit de tus cambios: `git commit -m 'Agrega nueva funcionalidad'`.
4. Haz push a la rama: `git push origin feature/nueva-funcionalidad`.
5. Abre un pull request.

## Licencia

Este proyecto está licenciado bajo la MIT License. Consulta el archivo `LICENSE` para más detalles.

## Contacto

- **Instagram:** [@laquetomoyo](https://www.instagram.com/laquetomoyo)
- **Facebook:** [La que tomo Yo!](https://www.facebook.com/laquetomoyo)



firebase projects:list
$ firebase deploy --only hosting --project infusionary

firebase deploy --only hosting:infusionary --project infusionary
