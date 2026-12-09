/**
 * Accesibilidad no invasiva para los modales existentes.
 *
 * No reemplaza la lógica de abrir/cerrar: observa los modales actuales y les
 * agrega rol de diálogo, bloqueo de scroll, foco inicial, trampa de foco,
 * cierre con Escape y restauración del foco.
 */

const MODAL_IDS = ['generic-modal', 'cart-modal', 'gramos-modal'];
const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

let observer = null;
let currentModal = null;
let lastFocused = null;

function isVisible(element) {
  return Boolean(element) && element.style.display !== 'none' && !element.hasAttribute('hidden');
}

function getFocusable(modal) {
  const root = modal.querySelector('.modal-content') || modal;
  return Array.from(root.querySelectorAll(FOCUSABLE)).filter(
    (element) => element.getClientRects().length > 0
  );
}

function closeControlFor(modal) {
  return modal.querySelector(
    '[data-modal-close], #close-modal, #close-cart-modal, #close-gramos-modal'
  );
}

function openModal(modal) {
  if (modal === currentModal) return;

  currentModal = modal;
  lastFocused = document.activeElement;
  modal.setAttribute('aria-hidden', 'false');

  const content = modal.querySelector('.modal-content') || modal;
  content.setAttribute('role', 'dialog');
  content.setAttribute('aria-modal', 'true');

  document.body.classList.add('modal-open');

  const target = getFocusable(modal)[0] || content;
  if (target && typeof target.focus === 'function') {
    window.setTimeout(() => target.focus({ preventScroll: true }), 0);
  }
}

function closeModal(modal) {
  if (!modal) return;

  modal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('modal-open');

  if (currentModal !== modal) return;

  currentModal = null;
  const target = lastFocused;
  lastFocused = null;

  if (target && typeof target.focus === 'function' && document.contains(target)) {
    window.setTimeout(() => target.focus({ preventScroll: true }), 0);
  }
}

function sync() {
  const visibleModal =
    MODAL_IDS.map((id) => document.getElementById(id)).find(isVisible) || null;

  if (visibleModal) openModal(visibleModal);
  else if (currentModal) closeModal(currentModal);

  MODAL_IDS.forEach((id) => {
    const modal = document.getElementById(id);
    if (modal && modal !== visibleModal) modal.setAttribute('aria-hidden', 'true');
  });
}

function onKeydown(event) {
  if (!currentModal) return;

  if (event.key === 'Escape') {
    const closeControl = closeControlFor(currentModal);
    if (closeControl) {
      event.preventDefault();
      closeControl.click();
    }
    return;
  }

  if (
    (event.key === 'Enter' || event.key === ' ') &&
    event.target instanceof Element &&
    event.target.matches('[data-modal-close]')
  ) {
    event.preventDefault();
    event.target.click();
    return;
  }

  if (event.key !== 'Tab') return;

  const focusable = getFocusable(currentModal);
  if (!focusable.length) {
    event.preventDefault();
    return;
  }

  const first = focusable[0];
  const last = focusable[focusable.length - 1];

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

export function initModalA11y() {
  if (observer) return;

  MODAL_IDS.forEach((id) => {
    const modal = document.getElementById(id);
    if (!modal) return;

    modal.setAttribute('aria-hidden', isVisible(modal) ? 'false' : 'true');
    const content = modal.querySelector('.modal-content');
    if (content) {
      content.setAttribute('role', 'dialog');
      content.setAttribute('aria-modal', 'true');
    }
  });

  observer = new MutationObserver(sync);
  MODAL_IDS.forEach((id) => {
    const modal = document.getElementById(id);
    if (modal) {
      observer.observe(modal, {
        attributes: true,
        attributeFilter: ['style', 'class', 'hidden']
      });
    }
  });

  document.addEventListener('keydown', onKeydown);
  sync();
}
