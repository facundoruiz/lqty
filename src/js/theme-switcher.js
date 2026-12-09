import {
  DARK_THEMES,
  DEFAULT_INTENSITY,
  DEFAULT_THEME,
  INTENSITY_IDS,
  THEME_IDS,
  THEME_META_COLORS
} from './theme-constants.mjs';

/**
 * Alias histórico. El resto del código importa `THEMES`.
 */
export const THEMES = THEME_IDS;

/**
 * Aplica el tema visual al documento.
 *
 * No persiste una "preferencia" del visitante: el tema lo decide el calendario
 * de temporadas. La caché del calendario la maneja `theme-schedule.js`.
 */
export function applyTheme(theme, options = {}) {
  const nextTheme = THEME_IDS.includes(theme) ? theme : DEFAULT_THEME;
  const nextIntensity = INTENSITY_IDS.includes(options.intensity)
    ? options.intensity
    : DEFAULT_INTENSITY;

  const root = document.documentElement;
  root.setAttribute('data-theme', nextTheme);
  root.setAttribute('data-theme-intensity', nextIntensity);
  root.style.colorScheme = DARK_THEMES.includes(nextTheme) ? 'dark' : 'light';

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta && THEME_META_COLORS[nextTheme]) {
    meta.setAttribute('content', THEME_META_COLORS[nextTheme]);
  }

  return nextTheme;
}

/**
 * Aplica el tema que ya está marcado en el HTML o el default.
 * Se conserva por compatibilidad; el arranque real vive en theme-schedule.js.
 */
export function initTheme() {
  return applyTheme(document.documentElement.getAttribute('data-theme') || DEFAULT_THEME);
}
