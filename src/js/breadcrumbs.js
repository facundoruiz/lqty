import { escapeHtml } from './utils/sanitize.js';

/**
 * Migas de pan accesibles para las vistas dedicadas.
 * El último elemento se marca como página actual.
 */
export function buildBreadcrumbs(items) {
  const parts = items
    .map((item, index) => {
      const isLast = index === items.length - 1;
      if (isLast || !item.href) {
        return `<li><span aria-current="page">${escapeHtml(item.label)}</span></li>`;
      }
      return `<li><a href="${escapeHtml(item.href)}">${escapeHtml(item.label)}</a></li>`;
    })
    .join('');
  return `<nav class="breadcrumbs" aria-label="Ubicación"><ol>${parts}</ol></nav>`;
}

/** Enlace interno a una vista dedicada (con fallback real si no hay JS). */
export function contentLink(param, id, label) {
  const href = `?${param}=${encodeURIComponent(id)}`;
  return `<a class="related-mix-link" href="${escapeHtml(href)}" data-open-view="${escapeHtml(param)}" data-view-id="${escapeHtml(id)}">${escapeHtml(label)} <i class="bi bi-arrow-right"></i></a>`;
}
