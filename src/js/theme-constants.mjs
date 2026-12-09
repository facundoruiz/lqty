/**
 * Constantes compartidas por el arranque del tema, el resolver y el admin.
 *
 * Este archivo es ESM puro para que también lo puedan importar los tests de
 * Node (`node --test`) sin pasar por webpack.
 */

export const THEME_IDS = ['default', 'patrios', 'comerciales', 'navidad', 'halloween'];

/** Alias histórico usado por el resto del código. */
export const THEMES = THEME_IDS;

export const DEFAULT_THEME = 'default';
export const DEFAULT_INTENSITY = 'subtle';
export const INTENSITY_IDS = ['subtle', 'festive'];

export const ARGENTINA_TZ = 'America/Argentina/Buenos_Aires';

/** Colección de Firestore con el calendario administrable. */
export const THEME_SCHEDULE_COLLECTION = 'theme_schedule';

/**
 * Clave de caché local del calendario (no del tema resuelto).
 * El caché guarda el calendario para que el script inline pueda resolver el
 * tema antes del primer paint.
 */
export const THEME_CACHE_KEY = 'app.themeSchedule.v1';

export const THEME_LABELS = {
  default: 'Default',
  patrios: 'Patrios',
  comerciales: 'Comerciales',
  navidad: 'Navidad',
  halloween: 'Halloween'
};

/** Color de la barra del navegador (`meta[name="theme-color"]`). */
export const THEME_META_COLORS = {
  default: '#fcf0e3',
  patrios: '#ffffff',
  comerciales: '#0b1020',
  navidad: '#fffdf7',
  halloween: '#0d0b12'
};

/** Temas oscuros para `color-scheme` y controles nativos. */
export const DARK_THEMES = ['halloween', 'comerciales'];
