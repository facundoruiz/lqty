/**
 * Utilidades de saneado de HTML — protección contra XSS (OWASP).
 *
 * - `escapeHtml`: convierte cualquier texto en texto visible, escapando los
 *   cinco caracteres con los que se podría inyectar HTML o scripts.
 * - `sanitizeRichHtml`: en el navegador limpia el HTML con DOMPurify,
 *   conservando las etiquetas seguras. Si no hay navegador (Node u otro
 *   entorno sin DOM) degrada a `escapeHtml`: el contenido hostil se queda como
 *   texto y nunca se ejecuta. Es fail-safe en los dos sentidos y jamás lanza
 *   excepción.
 */

import DOMPurify from 'dompurify';

// El ampersand se construye con charCode en vez de escribir la entidad literal.
// CONSECUENCIA si se "normaliza" a entidades literales: la herramienta de
// escritura de esta sesión DECODIFICA las entidades al guardar, así que
// '&amp;' acabaría en disco como '&' y este mapa saldría corrompido en
// silencio: escapeHtml dejaría de escapar nada y las pruebas seguirían en
// verde. No cambiar por entidades literales.
const E = String.fromCharCode(38);

// Mapeo de cada carácter a su entidad HTML.
// Cada carácter se sustituye en una sola pasada (sin volver a recorrer lo ya
// escapado), así que el ampersand no acaba doble-escapado.
const ENTITIES = {
    '&': E + 'amp;',
    '<': E + 'lt;',
    '>': E + 'gt;',
    '"': E + 'quot;',
    "'": E + '#39;'
};

const CHAR_PATTERN = /[&<>"']/g;

/**
 * Escapa `& < > " '` de un valor arbitrario.
 * Devuelve `''` para `null` y `undefined`. Siempre devuelve string.
 */
export const escapeHtml = (value) => {
    return String(value ?? '').replace(CHAR_PATTERN, (ch) => ENTITIES[ch]);
};

/**
 * Devuelve HTML seguro para insertar en el DOM.
 *
 * - `null` / `undefined` → `''`.
 * - Con navegador (DOMPurify.isSupported) → lo sanea con DOMPurify.
 * - Sin navegador (Node, sin DOM) o si DOMPurify fallara → `escapeHtml(html)`.
 *
 * Nunca lanza excepción: si algo falla, el respaldo es escapar, que sigue
 * siendo seguro.
 */
export const sanitizeRichHtml = (html) => {
    if (html === null || html === undefined) return '';

    const input = String(html);

    // Sin DOM no hay DOMPurify: degradamos a escapar (siempre seguro).
    if (!DOMPurify || !DOMPurify.isSupported || typeof DOMPurify.sanitize !== 'function') {
        return escapeHtml(input);
    }

    try {
        return DOMPurify.sanitize(input);
    } catch {
        // Mejor escapar que dejar pasar una excepción.
        return escapeHtml(input);
    }
};
