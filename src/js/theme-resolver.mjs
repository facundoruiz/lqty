/**
 * Resolución pura de temporadas.
 *
 * Se mantiene sin dependencias del DOM ni de Firebase para poder testearla
 * con `node --test` y para reutilizarla desde el admin.
 */

import {
  ARGENTINA_TZ,
  DEFAULT_INTENSITY,
  DEFAULT_THEME,
  INTENSITY_IDS,
  THEME_IDS
} from './theme-constants.mjs';

const DATE_KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

const argentinaDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: ARGENTINA_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
});

/**
 * Devuelve la fecha de `now` en America/Argentina/Buenos_Aires como YYYY-MM-DD.
 * Se usa Intl para que no dependa de la zona horaria del visitante.
 */
export function getArgentinaDateKey(now = new Date()) {
  const parts = argentinaDateFormatter.formatToParts(now);
  const values = {};
  for (const part of parts) {
    if (part.type !== 'literal') values[part.type] = part.value;
  }
  return `${values.year}-${values.month}-${values.day}`;
}

/**
 * Parsea una fecha ISO corta (YYYY-MM-DD) sin construir un Date.
 * Devuelve null si el formato o el día no existen (por ejemplo 2026-02-31).
 */
export function parseDateKey(value) {
  const match = DATE_KEY_RE.exec(String(value || ''));
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day, key: `${match[1]}-${match[2]}-${match[3]}` };
}

function monthDayKey(month, day) {
  return month * 100 + day;
}

function isRecurringActive(season, today, start, end) {
  const current = monthDayKey(Number(today.slice(5, 7)), Number(today.slice(8, 10)));
  const startKey = monthDayKey(start.month, start.day);
  const endKey = monthDayKey(end.month, end.day);

  // Los rangos pueden cruzar el año: 20/12 al 6/1.
  return startKey <= endKey
    ? current >= startKey && current <= endKey
    : current >= startKey || current <= endKey;
}

/**
 * Indica si una temporada cubre una fecha YYYY-MM-DD concreta.
 * No valida el tema; eso lo hace `resolveActiveSeasons`.
 */
export function isSeasonActiveOn(season, dateKey) {
  if (!season || season.active === false) return false;
  const start = parseDateKey(season.start_date);
  const end = parseDateKey(season.end_date);
  if (!start || !end) return false;

  if (season.recurring) return isRecurringActive(season, dateKey, start, end);
  return dateKey >= start.key && dateKey <= end.key;
}

/** Identificador estable de una temporada (Firestore usa `id`). */
export function seasonKey(season) {
  if (!season) return '';
  return String(season.id || season.season_id || season.name || '');
}

function priorityOf(season) {
  const value = Number(season?.priority);
  return Number.isFinite(value) ? value : 0;
}

/**
 * Devuelve todas las temporadas activas para `now`, ordenadas por prioridad.
 * En caso de empate gana la fecha única sobre la recurrente.
 */
export function resolveActiveSeasons(schedule, now = new Date()) {
  const today = getArgentinaDateKey(now);
  const list = Array.isArray(schedule) ? schedule : [];

  return list
    .filter((season) => season && season.active !== false)
    .filter((season) => THEME_IDS.includes(season.theme))
    .filter((season) => isSeasonActiveOn(season, today))
    .sort((a, b) => {
      const byPriority = priorityOf(b) - priorityOf(a);
      if (byPriority !== 0) return byPriority;
      const oneOffA = a.recurring ? 0 : 1;
      const oneOffB = b.recurring ? 0 : 1;
      return oneOffB - oneOffA;
    });
}

/**
 * Resuelve el tema final.
 * @returns {{theme: string, intensity: string, season: object|null, matches: object[]}}
 */
export function resolveActiveSeason(schedule, now = new Date()) {
  const matches = resolveActiveSeasons(schedule, now);
  const season = matches[0] || null;

  if (!season) {
    return { theme: DEFAULT_THEME, intensity: DEFAULT_INTENSITY, season: null, matches };
  }

  return {
    theme: season.theme,
    intensity: INTENSITY_IDS.includes(season.intensity) ? season.intensity : DEFAULT_INTENSITY,
    season,
    matches
  };
}

/**
 * Estado legible para el admin: activo, próximo, finalizado, superpuesto o inactivo.
 */
export function getSeasonStatus(season, schedule = [], now = new Date()) {
  if (!season || season.active === false) {
    return { key: 'inactive', label: 'Inactivo' };
  }

  const today = getArgentinaDateKey(now);
  const start = parseDateKey(season.start_date);
  const end = parseDateKey(season.end_date);
  if (!start || !end) return { key: 'inactive', label: 'Incompleto' };

  if (!isSeasonActiveOn(season, today)) {
    let upcoming;
    if (season.recurring) {
      const current = monthDayKey(Number(today.slice(5, 7)), Number(today.slice(8, 10)));
      const startKey = monthDayKey(start.month, start.day);
      const endKey = monthDayKey(end.month, end.day);
      if (startKey > endKey) {
        // Rango que cruza el año: fuera de la ventana siempre es "próximo".
        upcoming = true;
      } else {
        upcoming = current < startKey;
      }
    } else {
      upcoming = today < start.key;
    }
    return upcoming
      ? { key: 'upcoming', label: 'Próximo' }
      : { key: 'past', label: 'Finalizado' };
  }

  const winner = resolveActiveSeason(schedule, now).season;
  if (winner && seasonKey(winner) !== seasonKey(season)) {
    return { key: 'overlap', label: 'Superpuesto' };
  }

  return { key: 'active', label: 'Activo ahora' };
}
