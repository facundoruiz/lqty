import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

import {
  getArgentinaDateKey,
  getSeasonStatus,
  parseDateKey,
  resolveActiveSeason,
  resolveActiveSeasons
} from '../src/js/theme-resolver.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const defaultSchedule = JSON.parse(
  readFileSync(resolve(here, '../src/data/theme-schedule.default.json'), 'utf8')
);

const at = (iso) => new Date(iso);

test('Navidad cubre todo diciembre en hora argentina', () => {
  assert.equal(resolveActiveSeason(defaultSchedule, at('2026-12-01T15:00:00Z')).theme, 'navidad');
  assert.equal(resolveActiveSeason(defaultSchedule, at('2026-12-31T15:00:00Z')).theme, 'navidad');
  assert.equal(resolveActiveSeason(defaultSchedule, at('2027-01-01T03:30:00Z')).theme, 'default');
});

test('La medianoche argentina decide el cambio de tema, no UTC', () => {
  // 30/11 23:30 en Argentina = 01/12 02:30 UTC.
  assert.equal(getArgentinaDateKey(at('2026-12-01T02:30:00Z')), '2026-11-30');
  assert.equal(resolveActiveSeason(defaultSchedule, at('2026-12-01T02:30:00Z')).theme, 'default');

  // 01/12 00:30 en Argentina = 01/12 03:30 UTC.
  assert.equal(getArgentinaDateKey(at('2026-12-01T03:30:00Z')), '2026-12-01');
  assert.equal(resolveActiveSeason(defaultSchedule, at('2026-12-01T03:30:00Z')).theme, 'navidad');
});

test('Halloween va del 22 al 31 de octubre', () => {
  assert.equal(resolveActiveSeason(defaultSchedule, at('2026-10-21T15:00:00Z')).theme, 'default');
  assert.equal(resolveActiveSeason(defaultSchedule, at('2026-10-22T15:00:00Z')).theme, 'halloween');
  assert.equal(resolveActiveSeason(defaultSchedule, at('2026-10-31T15:00:00Z')).theme, 'halloween');
  assert.equal(resolveActiveSeason(defaultSchedule, at('2026-11-01T15:00:00Z')).theme, 'default');
});

test('Fechas patrias', () => {
  const patrios = [
    '2026-04-02T15:00:00Z',
    '2026-05-18T15:00:00Z',
    '2026-05-25T15:00:00Z',
    '2026-06-20T15:00:00Z',
    '2026-07-09T15:00:00Z'
  ];
  for (const date of patrios) {
    assert.equal(resolveActiveSeason(defaultSchedule, at(date)).theme, 'patrios', date);
  }
  assert.equal(resolveActiveSeason(defaultSchedule, at('2026-05-26T15:00:00Z')).theme, 'default');
});

test('Un rango recurrente puede cruzar el año', () => {
  const schedule = [
    {
      id: 'fin-de-ano',
      name: 'Fin de año',
      theme: 'navidad',
      start_date: '2026-12-20',
      end_date: '2027-01-06',
      recurring: true,
      priority: 50,
      intensity: 'subtle',
      active: true
    }
  ];

  assert.equal(resolveActiveSeason(schedule, at('2026-12-19T15:00:00Z')).theme, 'default');
  assert.equal(resolveActiveSeason(schedule, at('2026-12-20T15:00:00Z')).theme, 'navidad');
  assert.equal(resolveActiveSeason(schedule, at('2027-01-06T15:00:00Z')).theme, 'navidad');
  assert.equal(resolveActiveSeason(schedule, at('2027-01-07T15:00:00Z')).theme, 'default');
  assert.equal(resolveActiveSeason(schedule, at('2026-11-30T15:00:00Z')).theme, 'default');
});

test('La prioridad resuelve superposiciones', () => {
  const schedule = [
    {
      id: 'base',
      name: 'Base',
      theme: 'default',
      start_date: '2026-12-01',
      end_date: '2026-12-31',
      recurring: true,
      priority: 10,
      active: true
    },
    {
      id: 'alta',
      name: 'Alta',
      theme: 'halloween',
      start_date: '2026-12-01',
      end_date: '2026-12-31',
      recurring: true,
      priority: 90,
      active: true
    }
  ];

  const resolution = resolveActiveSeason(schedule, at('2026-12-15T15:00:00Z'));
  assert.equal(resolution.theme, 'halloween');
  assert.equal(resolution.season.id, 'alta');
});

test('A igual prioridad gana la fecha única sobre la recurrente', () => {
  const schedule = [
    {
      id: 'recurrente',
      name: 'Recurrente',
      theme: 'navidad',
      start_date: '2026-12-25',
      end_date: '2026-12-25',
      recurring: true,
      priority: 10,
      active: true
    },
    {
      id: 'unica',
      name: 'Única',
      theme: 'halloween',
      start_date: '2026-12-25',
      end_date: '2026-12-25',
      recurring: false,
      priority: 10,
      active: true
    }
  ];

  assert.equal(resolveActiveSeason(schedule, at('2026-12-25T15:00:00Z')).theme, 'halloween');
});

test('El 29 de febrero solo aplica en años bisiestos', () => {
  const schedule = [
    {
      id: 'bisiesto',
      name: 'Bisiesto',
      theme: 'patrios',
      start_date: '2024-02-29',
      end_date: '2024-02-29',
      recurring: true,
      priority: 100,
      active: true
    }
  ];

  assert.equal(resolveActiveSeason(schedule, at('2028-02-29T15:00:00Z')).theme, 'patrios');
  assert.equal(resolveActiveSeason(schedule, at('2027-02-28T15:00:00Z')).theme, 'default');
  assert.equal(resolveActiveSeason(schedule, at('2026-03-01T15:00:00Z')).theme, 'default');
});

test('Las temporadas inactivas o con fechas inválidas se ignoran', () => {
  const schedule = [
    {
      id: 'inactiva',
      name: 'Inactiva',
      theme: 'navidad',
      start_date: '2026-12-01',
      end_date: '2026-12-31',
      recurring: true,
      priority: 100,
      active: false
    },
    {
      id: 'invalida',
      name: 'Inválida',
      theme: 'halloween',
      start_date: '2026-02-30',
      end_date: '2026-03-01',
      recurring: true,
      priority: 100,
      active: true
    }
  ];

  assert.equal(resolveActiveSeason(schedule, at('2026-12-15T15:00:00Z')).theme, 'default');
  assert.equal(parseDateKey('2026-02-30'), null);
});

test('resolveActiveSeasons devuelve todas las coincidencias ordenadas', () => {
  const schedule = [
    ...defaultSchedule,
    {
      id: 'refuerzo',
      name: 'Refuerzo',
      theme: 'comerciales',
      start_date: '2026-12-01',
      end_date: '2026-12-31',
      recurring: true,
      priority: 5,
      active: true
    }
  ];

  const matches = resolveActiveSeasons(schedule, at('2026-12-15T15:00:00Z'));
  assert.equal(matches[0].theme, 'navidad');
  assert.equal(matches[1].theme, 'comerciales');
});

test('getSeasonStatus distingue activo, próximo y finalizado', () => {
  const active = defaultSchedule.find((season) => season.id === 'navidad');
  const halloween = defaultSchedule.find((season) => season.id === 'halloween');

  assert.equal(getSeasonStatus(active, defaultSchedule, at('2026-12-15T15:00:00Z')).key, 'active');
  assert.equal(getSeasonStatus(halloween, defaultSchedule, at('2026-12-15T15:00:00Z')).key, 'past');
  assert.equal(getSeasonStatus(halloween, defaultSchedule, at('2026-10-01T15:00:00Z')).key, 'upcoming');
  assert.equal(
    getSeasonStatus({ ...active, active: false }, defaultSchedule, at('2026-12-15T15:00:00Z')).key,
    'inactive'
  );
});
