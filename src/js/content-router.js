/**
 * Router compartido para las vistas de lectura dedicada (producto y ficha/blog).
 *
 * Cada vista se registra con un parámetro de URL propio (?mezcla=, ?ficha=).
 * Solo una vista puede estar activa a la vez; al activarla se oculta el landing
 * y las demás vistas. Al cerrarla se restaura el landing y la URL base.
 */

import { restoreDefaultMeta } from './seo.js';

const LANDING_IDS = ['inicio', 'productos', 'fichas'];

const views = new Map(); // param -> { viewId, render }
let initialized = false;
let currentParam = null;

export function registerContentView(param, { viewId, render }) {
  views.set(param, { viewId, render });
}

function setLandingVisible(visible) {
  LANDING_IDS.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.hidden = !visible;
  });
}

/** Quita el estado de carga que oculta el landing en enlaces directos. */
function endRoutePending() {
  document.documentElement.classList.remove('route-pending');
}

function showOnly(viewId) {
  endRoutePending();
  setLandingVisible(false);
  views.forEach(({ viewId: id }) => {
    const el = document.getElementById(id);
    if (el) el.hidden = id !== viewId;
  });
  window.scrollTo({ top: 0, behavior: 'auto' });
  const active = document.getElementById(viewId);
  const back = active && active.querySelector('[data-action="back"]');
  if (back) back.focus({ preventScroll: true });
}

function hideAll() {
  endRoutePending();
  views.forEach(({ viewId }) => {
    const el = document.getElementById(viewId);
    if (el) el.hidden = true;
  });
  setLandingVisible(true);
  restoreDefaultMeta();
}

function clearContentParams(url) {
  views.forEach((_, param) => url.searchParams.delete(param));
}

/** Abre una vista dedicada y agrega una entrada al historial.
 *  Guarda `from` para poder volver a la vista anterior (ej. ficha abierta desde una mezcla). */
export function openContentView(param, id, { origin = null } = {}) {
  const view = views.get(param);
  if (!view) return;
  if (view.render(id, { origin }) === false) return;
  const from = currentParam;
  showOnly(view.viewId);
  currentParam = param;
  const url = new URL(window.location.href);
  clearContentParams(url);
  url.searchParams.set(param, id);
  // Guarda el scroll de la vista actual en su entrada para restaurarlo al volver.
  history.replaceState({ ...(history.state || {}), scroll: window.scrollY }, '');
  history.pushState({ param, id, from, origin }, '', url);
}

/** Cierra la vista activa y vuelve al landing sin sumar entrada al historial.
 *  Si se pasa `anchorId`, hace scroll a esa sección del landing (ej. 'fichas'). */
export function closeContentView(anchorId) {
  hideAll();
  currentParam = null;
  const url = new URL(window.location.href);
  clearContentParams(url);
  history.replaceState({}, '', url);
  if (anchorId) {
    const target = document.getElementById(anchorId);
    if (target) target.scrollIntoView({ block: 'start', behavior: 'auto' });
  }
}

/** Vuelve a la vista anterior si esta vista se abrió desde otra dedicada;
 *  si no, cierra al landing: usa la sección de origen (categoría) o `anchorId`. */
export function goBackFromContent(anchorId) {
  if (history.state && history.state.from) {
    history.back();
    return;
  }
  const origin = history.state && history.state.origin;
  closeContentView(origin || anchorId);
}

/** Sincroniza la vista con la URL actual (carga inicial y atrás/adelante). */
export function syncContentRoute() {
  const params = new URLSearchParams(window.location.search);
  const state = history.state || {};
  for (const [param, view] of views) {
    const id = params.get(param);
    if (!id) continue;
    if (view.render(id, { origin: state.origin || null }) === false) continue;
    showOnly(view.viewId);
    currentParam = param;
    if (typeof state.scroll === 'number') window.scrollTo(0, state.scroll);
    return;
  }
  hideAll();
  currentParam = null;
  if (typeof state.scroll === 'number') window.scrollTo(0, state.scroll);
}

export function initContentRouter() {
  if (initialized) return;
  initialized = true;

  window.addEventListener('popstate', syncContentRoute);

  // Si estando en una vista dedicada se navega a un ancla del catálogo,
  // volver al landing para que el destino sea visible.
  document.addEventListener('click', (e) => {
    const anchor = e.target.closest('a[href^="#"]');
    if (!anchor) return;
    if (currentParam) closeContentView();
  });

  syncContentRoute();
}
