import { getDb } from '../firebase-config';
import defaultSchedule from '../data/theme-schedule.default.json';
import {
  ARGENTINA_TZ,
  DEFAULT_THEME,
  INTENSITY_IDS,
  THEME_CACHE_KEY,
  THEME_IDS,
  THEME_SCHEDULE_COLLECTION
} from './theme-constants.mjs';
import { resolveActiveSeason } from './theme-resolver.mjs';
import { applyTheme } from './theme-switcher';

const THEME_TRANSITION_MS = 320;

let initialized = false;
let currentSchedule = null;
let refreshPromise = null;
let midnightTimer = null;

/**
 * Normaliza el calendario para que el caché, Firestore y el JSON por defecto
 * tengan exactamente la misma forma y se puedan comparar sin falsos cambios.
 */
export function normalizeSchedule(list) {
  return (Array.isArray(list) ? list : [])
    .filter((season) => season && typeof season === 'object')
    .map((season) => ({
      id: String(season.id || season.season_id || season.name || ''),
      name: String(season.name || ''),
      theme: String(season.theme || ''),
      start_date: String(season.start_date || ''),
      end_date: String(season.end_date || ''),
      recurring: season.recurring !== false,
      priority: Number.isFinite(Number(season.priority)) ? Number(season.priority) : 0,
      intensity: INTENSITY_IDS.includes(season.intensity) ? season.intensity : 'subtle',
      active: season.active !== false
    }))
    .filter((season) => season.id && THEME_IDS.includes(season.theme) && season.start_date && season.end_date)
    .sort((a, b) => a.id.localeCompare(b.id));
}

export function readCachedSchedule() {
  try {
    const raw = localStorage.getItem(THEME_CACHE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : parsed?.schedule;
    const normalized = normalizeSchedule(list);
    return normalized.length ? normalized : null;
  } catch (error) {
    return null;
  }
}

export function writeCachedSchedule(list) {
  try {
    localStorage.setItem(
      THEME_CACHE_KEY,
      JSON.stringify({ schedule: normalizeSchedule(list), savedAt: Date.now() })
    );
  } catch (error) {
    // Modo privado o cuota llena: el fallback por defecto sigue funcionando.
  }
}

export async function fetchSchedule() {
  const db = await getDb();
  const { collection, getDocs } = window.firebase.firestore;
  const snapshot = await getDocs(collection(db, THEME_SCHEDULE_COLLECTION));
  return normalizeSchedule(
    snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
  );
}

function applyResolved(schedule, options = {}) {
  const resolution = resolveActiveSeason(schedule || defaultSchedule, new Date());
  const root = document.documentElement;
  const previousTheme = root.getAttribute('data-theme');

  if (options.animate && previousTheme && previousTheme !== resolution.theme) {
    root.classList.add('theme-transition');
    window.setTimeout(() => root.classList.remove('theme-transition'), THEME_TRANSITION_MS);
  }

  applyTheme(resolution.theme, { intensity: resolution.intensity });
  return resolution;
}

async function refreshSchedule() {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const fresh = await fetchSchedule();
      if (!fresh.length) return;

      const changed = JSON.stringify(fresh) !== JSON.stringify(currentSchedule);
      currentSchedule = fresh;
      writeCachedSchedule(fresh);

      if (changed) applyResolved(fresh, { animate: true });
    } catch (error) {
      // Sin red o reglas nuevas sin deployar: seguimos con caché/default.
      // Si el CDN de Firebase todavía no cargó, reintentamos al terminar la carga.
      if (!window.firebase) {
        window.addEventListener('load', refreshSchedule, { once: true });
      }
      console.warn('No se pudo actualizar el calendario de temporadas:', error);
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

function msUntilNextArgentinaMidnight() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: ARGENTINA_TZ,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).formatToParts(new Date());

  const values = {};
  for (const part of parts) {
    if (part.type !== 'literal') values[part.type] = Number(part.value);
  }

  const hour = values.hour % 24;
  const minute = values.minute;
  const second = values.second;
  const remaining = ((23 - hour) * 60 * 60 + (59 - minute) * 60 + (59 - second)) * 1000;
  return remaining + 1000;
}

function scheduleMidnightRefresh() {
  if (midnightTimer) window.clearTimeout(midnightTimer);

  midnightTimer = window.setTimeout(() => {
    applyResolved(currentSchedule, { animate: true });
    refreshSchedule();
    scheduleMidnightRefresh();
  }, msUntilNextArgentinaMidnight());
}

/**
 * Arranca el tema automático:
 * 1. Aplica ya el tema resuelto con el caché o el calendario por defecto.
 * 2. Refresca el calendario desde Firestore en segundo plano.
 * 3. Recalcula al cambiar el día argentino o al volver a la pestaña.
 */
export function initThemeSchedule() {
  if (initialized) return;
  initialized = true;

  const params = new URLSearchParams(window.location.search);
  const preview = params.get('preview_theme');
  if (preview && THEME_IDS.includes(preview)) {
    const intensity = params.get('preview_intensity') === 'festive' ? 'festive' : 'subtle';
    applyTheme(preview, { intensity });
    document.documentElement.setAttribute('data-theme-preview', 'true');
    return;
  }

  currentSchedule = readCachedSchedule() || normalizeSchedule(defaultSchedule);
  applyResolved(currentSchedule);
  refreshSchedule();
  scheduleMidnightRefresh();

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    applyResolved(currentSchedule, { animate: true });
    refreshSchedule();
  });

  // Útil para probar desde la consola o desde el admin.
  window.themeSchedule = {
    refresh: refreshSchedule,
    resolve: (now = new Date()) => resolveActiveSeason(currentSchedule, now),
    get schedule() {
      return currentSchedule;
    }
  };
}

export function getCurrentTheme() {
  return document.documentElement.getAttribute('data-theme') || DEFAULT_THEME;
}
