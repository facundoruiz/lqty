# Cambios de la web "La que tomo Yo!"

Este documento explica, en palabras sencillas y sin tecnicismos, qué es la web, qué puede hacer la gente hoy, qué ha cambiado recientemente y qué queda por hacer. No hace falta saber de informática para leerlo.

## Qué es la web

"La que tomo Yo!" es una web dedicada a las hierbas y mezclas naturales. Sirve como catálogo público: cualquier visitante puede recorrer las hierbas y mezclas, leer su ficha con información educativa y consultar el blog. Detrás, el dueño dispone de un panel de administración para gestionar los productos y el contenido.

## Qué se puede hacer hoy

- Recorrer el catálogo de hierbas y mezclas y buscar lo que interesa.
- Abrir la ficha de cada hierba o mezcla para leer su información detallada.
- Leer los artículos del blog.
- Hacer un pedido y dejar una reseña sin necesidad de registrarse (pedido de invitado).
- Crear una cuenta para guardar tus propias mezclas desde el área privada.
- Entrar en el panel de administración (con usuario y contraseña) para añadir, editar y quitar productos y entradas del blog, y ver los pedidos.

## Qué ha cambiado recientemente

### Diciembre de 2026: la web se ha protegido de un ataque llamado XSS

**Qué es el problema, con una analogía.** En varios formularios de la web —una reseña de un producto, las notas de un pedido— lo que la gente escribe debería mostrarse tal cual, como texto. Antes de este cambio no era así: la web trataba ese texto como si fuera parte de la propia página, con lo cual cumplía las instrucciones que alguien escondiera dentro. Es como si, en el cuaderno de un restaurante, al escribir en una nota «borra todo lo de la mesa anterior», el camarero se pusiera a borrar en vez de leer la nota. A ese tipo de ataque se le llama **XSS**.

**Los dos ataques reales que había:**

1. **Reseñas sin registro.** Cualquiera podía publicar una reseña en cualquier producto sin crear cuenta. Si en el texto escondía instrucciones, esas instrucciones se cumplían en el navegador de quien abriera ese producto y, sobre todo, **en el navegador del administrador** al ver las reseñas desde el panel.
2. **Pedidos sin registro.** Cualquiera podía hacer un pedido. El nombre, el teléfono, el domicilio y sobre todo las «notas» se volcaban en el panel tal cual: unas instrucciones escondidas ahí se cumplían **en el navegador del administrador** al abrir un pedido o la lista de pedidos.

Además, quien tenía cuenta podía dejar instrucciones ocultas en el nombre o la descripción de sus mezclas, que se enseñaban a los demás. Los tres caminos apuntaban al mismo sitio: la persona que administra la web, desde su propio navegador.

**Qué se ha hecho.** Todo el texto que viene de fuera de la web —lo que escribe un visitante, un cliente o un usuario con cuenta— se muestra ahora **siempre como texto, nunca como parte de la página**. En la práctica: si alguien esconde instrucciones en una reseña o en un pedido, esas instrucciones aparecen en pantalla como texto raro, pero la web ya no las cumple.

**Dónde sí se conserva el formato.** En el editor de entradas del blog y en las descripciones de producto el formato es el contenido (negrita, listas, enlaces, imágenes). Ahí el texto se limpia antes de guardarlo y cada vez que se muestra: el formato legítimo se conserva y solo se elimina todo lo que pudiera ejecutarse por su cuenta y los enlaces peligrosos.

**Qué NO se ha arreglado aquí, y por qué:**

- **Inyección de SQL:** no aplica a este proyecto. Este proyecto no tiene base de datos propia: los datos viven en Firebase, que es de Google y se encarga de la infraestructura.
- **Inyección de prompts (inteligencia artificial):** no aplica tampoco. La web no habla con ninguna inteligencia artificial, así que no hay nada que proteger.
- **Permitir pedidos y reseñas sin registro:** no se ha tocado. Es una decisión de negocio: el pedido sin registro es más cómodo para el cliente. Si prefieres exigir registro, hay que cambiar las reglas de Firebase; arriba se explica por qué no se ha hecho sin preguntarte, y queda pendiente de ti.

**Lo que no se ha podido comprobar (por honestidad):**

- **El panel de administración y el área privada del cliente no se probaron con una sesión de verdad abierta**, porque eso exigiría credenciales de acceso, que de forma deliberada nunca se han leído. Se comprobó de otras dos formas: el proceso que prepara la web para publicarla terminó sin errores, y el código se revisó línea a línea.
- **Nada de esto está publicado.** Todo el trabajo está guardado únicamente en este ordenador. La web que se ve en internet sigue exactamente como estaba.

## Qué queda pendiente

- **Publicar los cambios.** Nada de lo anterior ha salido de este ordenador todavía. El programa de publicación (`publicar.bat`, doble clic) prepara la web, guarda un marcador con el número de versión y siempre pregunta antes de subir nada a internet.
- **Decidir si se exige registro para pedidos y reseñas.** Hoy cualquiera puede dejar una reseña o hacer un pedido sin crear cuenta. Es cómodo para el cliente, pero es una decisión tuya y queda pendiente (el motivo por el que no se ha cambiado por nuestra cuenta está en el apartado anterior).
- **Probar el panel con una sesión de administrador abierta.** Puedes hacerlo tú siguiendo la lista de comprobaciones de [TESTING-CHECKLIST.md](TESTING-CHECKLIST.md).
- **Una capa extra de protección del navegador** (se llama Content-Security-Policy, «política de seguridad del contenido»): refuerza lo ya hecho, pero exige tocar la configuración de despliegue; pendiente de que decidas si la añadimos.
