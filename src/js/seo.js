/**
 * SEO dinámico para las vistas con URL propia (?mezcla=, ?ficha=).
 *
 * Al abrir una vista dedicated se actualizan title, description, canonical y
 * Open Graph/Twitter; al volver al landing se restauran los valores por defecto.
 *
 * Nota: al ser una SPA dentro de index.html, esto mejora la coherencia y el
 * compartido en clientes que ejecutan JS. El SEO "duro" (HTML server-side por
 * producto) queda para una fase posterior, como se decidió.
 */

let defaults = null;

const STRUCTURED_DATA_ID = 'page-structured-data';

function getMeta(attr, key) {
  const el = document.querySelector(`meta[${attr}="${key}"]`);
  return el ? el.getAttribute('content') : '';
}

function setMeta(attr, key, value) {
  if (value == null || value === '') return;
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', value);
}

function setCanonical(url) {
  let link = document.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

function captureDefaults() {
  if (defaults) return;
  const canonical = document.querySelector('link[rel="canonical"]');
  defaults = {
    title: document.title,
    description: getMeta('name', 'description'),
    ogTitle: getMeta('property', 'og:title'),
    ogDescription: getMeta('property', 'og:description'),
    ogImage: getMeta('property', 'og:image'),
    ogUrl: getMeta('property', 'og:url'),
    twitterTitle: getMeta('name', 'twitter:title'),
    twitterDescription: getMeta('name', 'twitter:description'),
    twitterImage: getMeta('name', 'twitter:image'),
    canonical: canonical ? canonical.getAttribute('href') : ''
  };
}

/** URL absoluta de un asset (respeta si ya es absoluta). */
export function absoluteUrl(path) {
  if (!path) return '';
  try {
    return new URL(path, window.location.href).href;
  } catch (error) {
    return path;
  }
}

/** URL canónica de una vista de contenido. */
export function contentUrl(param, id) {
  return `${window.location.origin}${window.location.pathname}?${param}=${encodeURIComponent(id)}`;
}

export function setPageMeta({ title, description, image, url }) {
  captureDefaults();
  if (title) {
    document.title = title;
    setMeta('property', 'og:title', title);
    setMeta('name', 'twitter:title', title);
  }
  if (description) {
    setMeta('name', 'description', description);
    setMeta('property', 'og:description', description);
    setMeta('name', 'twitter:description', description);
  }
  if (image) {
    setMeta('property', 'og:image', image);
    setMeta('name', 'twitter:image', image);
  }
  if (url) {
    setMeta('property', 'og:url', url);
    setCanonical(url);
  }
}

/** Inyecta/actualiza los datos estructurados (JSON-LD) de la vista actual. */
export function setStructuredData(data) {
  if (!data) return;
  let script = document.getElementById(STRUCTURED_DATA_ID);
  if (!script) {
    script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = STRUCTURED_DATA_ID;
    document.head.appendChild(script);
  }
  // Evita cerrar el <script> si algún texto contiene "</script>".
  script.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
}

export function clearStructuredData() {
  const script = document.getElementById(STRUCTURED_DATA_ID);
  if (script) script.remove();
}

export function restoreDefaultMeta() {
  if (!defaults) return;
  clearStructuredData();
  document.title = defaults.title;
  setMeta('name', 'description', defaults.description);
  setMeta('property', 'og:title', defaults.ogTitle);
  setMeta('property', 'og:description', defaults.ogDescription);
  setMeta('property', 'og:image', defaults.ogImage);
  setMeta('property', 'og:url', defaults.ogUrl);
  setMeta('name', 'twitter:title', defaults.twitterTitle);
  setMeta('name', 'twitter:description', defaults.twitterDescription);
  setMeta('name', 'twitter:image', defaults.twitterImage);
  if (defaults.canonical) setCanonical(defaults.canonical);
}
