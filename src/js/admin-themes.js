import {
  addCollectionDoc,
  deleteCollectionDoc,
  getCollectionDocs,
  serverTimestamp,
  setCollectionDoc,
  updateCollectionDoc
} from './admin-data.js';
import { showErrorNotification, showSuccessNotification } from './utils/notifications.js';
import { escapeHtml } from './utils/sanitize.js';
import defaultSchedule from '../data/theme-schedule.default.json';
import {
  INTENSITY_IDS,
  THEME_IDS,
  THEME_LABELS,
  THEME_SCHEDULE_COLLECTION
} from './theme-constants.mjs';
import {
  getArgentinaDateKey,
  getSeasonStatus,
  parseDateKey,
  resolveActiveSeason
} from './theme-resolver.mjs';

let cachedThemes = [];

const tableBody = () => document.querySelector('#themes-table tbody');
const formEl = () => document.getElementById('theme-form');
const formTitle = () => document.getElementById('theme-form-title');
const testDateInput = () => document.getElementById('theme-test-date');
const testResult = () => document.getElementById('theme-test-result');

const formatDate = (value) => {
  const parsed = parseDateKey(value);
  if (!parsed) return '-';
  return `${String(parsed.day).padStart(2, '0')}/${String(parsed.month).padStart(2, '0')}/${parsed.year}`;
};

const intensityLabel = (value) => (value === 'festive' ? 'Festivo' : 'Sutil');

const populateThemeSelect = () => {
  const select = formEl()?.querySelector('[name="theme"]');
  if (!select) return;
  select.innerHTML = THEME_IDS.map(
    (theme) => `<option value="${theme}">${escapeHtml(THEME_LABELS[theme] || theme)}</option>`
  ).join('');
};

const resetForm = () => {
  const form = formEl();
  if (!form) return;

  form.reset();
  form.querySelector('[name="id"]').value = '';
  form.querySelector('[name="theme"]').value = 'default';
  form.querySelector('[name="priority"]').value = '10';
  form.querySelector('[name="intensity"]').value = 'subtle';
  form.querySelector('[name="recurring"]').checked = true;
  form.querySelector('[name="active"]').checked = true;
  if (formTitle()) formTitle().textContent = 'Nueva temporada';
};

const renderTable = () => {
  const tbody = tableBody();
  if (!tbody) return;

  const now = new Date();
  tbody.innerHTML = '';

  cachedThemes.forEach((theme) => {
    const status = getSeasonStatus(theme, cachedThemes, now);
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${escapeHtml(theme.name || '-')}</td>
      <td>${escapeHtml(THEME_LABELS[theme.theme] || theme.theme || '-')}</td>
      <td>${formatDate(theme.start_date)}</td>
      <td>${formatDate(theme.end_date)}</td>
      <td>${theme.recurring ? 'Sí' : 'No'}</td>
      <td>${Number(theme.priority) || 0}</td>
      <td>${intensityLabel(theme.intensity)}</td>
      <td><span class="status-pill status-pill--${status.key}">${status.label}</span></td>
      <td>
        <div class="action-buttons">
          <button class="btn-small" data-action="edit" data-id="${escapeHtml(theme.id)}">Editar</button>
          <button class="btn-small" data-action="preview" data-id="${escapeHtml(theme.id)}">Vista previa</button>
          <button class="btn-small btn-danger" data-action="delete" data-id="${escapeHtml(theme.id)}">Eliminar</button>
        </div>
      </td>
    `;
    tbody.appendChild(row);
  });

  if (!cachedThemes.length) {
    tbody.innerHTML = '<tr><td colspan="9">No hay temporadas configuradas. Cargá las base o creá una.</td></tr>';
  }
};

const loadThemes = async () => {
  try {
    cachedThemes = await getCollectionDocs(THEME_SCHEDULE_COLLECTION, {
      orderByField: 'priority',
      orderDirection: 'desc'
    });
  } catch (error) {
    console.error('No se pudo cargar el calendario de temporadas:', error);
    cachedThemes = [];
    showErrorNotification('No se pudo cargar el calendario. Revisá las reglas de Firestore.');
  }
  renderTable();
};

const populateForm = (theme) => {
  const form = formEl();
  if (!form) return;

  form.querySelector('[name="id"]').value = theme.id;
  form.querySelector('[name="name"]').value = theme.name || '';
  form.querySelector('[name="theme"]').value = THEME_IDS.includes(theme.theme) ? theme.theme : 'default';
  form.querySelector('[name="start_date"]').value = theme.start_date || '';
  form.querySelector('[name="end_date"]').value = theme.end_date || '';
  form.querySelector('[name="recurring"]').checked = theme.recurring !== false;
  form.querySelector('[name="priority"]').value = Number(theme.priority) || 0;
  form.querySelector('[name="intensity"]').value = INTENSITY_IDS.includes(theme.intensity)
    ? theme.intensity
    : 'subtle';
  form.querySelector('[name="active"]').checked = theme.active !== false;

  if (formTitle()) formTitle().textContent = 'Editar temporada';
  form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
};

const handleTableClick = async (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const theme = cachedThemes.find((item) => item.id === button.dataset.id);
  if (!theme) return;

  if (button.dataset.action === 'edit') {
    populateForm(theme);
    return;
  }

  if (button.dataset.action === 'preview') {
    const url = new URL('../index.html', window.location.href);
    url.searchParams.set('preview_theme', theme.theme);
    url.searchParams.set('preview_intensity', theme.intensity === 'festive' ? 'festive' : 'subtle');
    window.open(url.href, '_blank', 'noopener');
    return;
  }

  if (button.dataset.action === 'delete') {
    if (!window.confirm(`¿Eliminar la temporada "${theme.name || theme.theme}"?`)) return;
    try {
      await deleteCollectionDoc(THEME_SCHEDULE_COLLECTION, theme.id);
      showSuccessNotification('Temporada eliminada.');
      resetForm();
      await loadThemes();
    } catch (error) {
      console.error('No se pudo eliminar la temporada:', error);
      showErrorNotification('No se pudo eliminar la temporada.');
    }
  }
};

const handleSubmit = async (event) => {
  event.preventDefault();
  const form = event.target;
  const id = form.querySelector('[name="id"]').value;
  const name = form.querySelector('[name="name"]').value.trim();
  const theme = form.querySelector('[name="theme"]').value;
  const start_date = form.querySelector('[name="start_date"]').value;
  const end_date = form.querySelector('[name="end_date"]').value;
  const recurring = form.querySelector('[name="recurring"]').checked;
  const priority = Number(form.querySelector('[name="priority"]').value);
  const intensity = form.querySelector('[name="intensity"]').value;
  const active = form.querySelector('[name="active"]').checked;

  if (!name) {
    showErrorNotification('El nombre es obligatorio.');
    return;
  }
  if (!THEME_IDS.includes(theme)) {
    showErrorNotification('Elegí un tema válido.');
    return;
  }
  if (!parseDateKey(start_date) || !parseDateKey(end_date)) {
    showErrorNotification('Las fechas no son válidas.');
    return;
  }
  if (!recurring && start_date > end_date) {
    showErrorNotification('La fecha "Desde" no puede ser posterior a "Hasta".');
    return;
  }
  if (!Number.isInteger(priority) || priority < 0 || priority > 999) {
    showErrorNotification('La prioridad debe ser un número entre 0 y 999.');
    return;
  }
  if (!INTENSITY_IDS.includes(intensity)) {
    showErrorNotification('Elegí una intensidad válida.');
    return;
  }

  const payload = {
    name,
    theme,
    start_date,
    end_date,
    recurring,
    priority,
    intensity,
    active,
    updated_at: serverTimestamp()
  };

  try {
    if (!id) {
      payload.created_at = serverTimestamp();
      await addCollectionDoc(THEME_SCHEDULE_COLLECTION, payload);
      showSuccessNotification('Temporada creada.');
    } else {
      await updateCollectionDoc(THEME_SCHEDULE_COLLECTION, id, payload);
      showSuccessNotification('Temporada actualizada.');
    }
  } catch (error) {
    console.error('No se pudo guardar la temporada:', error);
    showErrorNotification('No se pudo guardar la temporada.');
    return;
  }

  resetForm();
  await loadThemes();
};

const handleSeed = async () => {
  if (cachedThemes.length && !window.confirm('Ya hay temporadas configuradas. ¿Agregar igual las temporadas base?')) {
    return;
  }

  try {
    for (const season of defaultSchedule) {
      const { id, ...rest } = season;
      await setCollectionDoc(THEME_SCHEDULE_COLLECTION, id, {
        ...rest,
        updated_at: serverTimestamp()
      });
    }
  } catch (error) {
    console.error('No se pudieron cargar las temporadas base:', error);
    showErrorNotification('No se pudieron cargar las temporadas base.');
    return;
  }

  showSuccessNotification('Temporadas base cargadas.');
  await loadThemes();
};

const handleTestDate = () => {
  const input = testDateInput();
  const result = testResult();
  if (!input || !result) return;

  if (!parseDateKey(input.value)) {
    result.textContent = 'Elegí una fecha válida.';
    return;
  }

  const date = new Date(`${input.value}T12:00:00-03:00`);
  const resolution = resolveActiveSeason(cachedThemes, date);
  if (!resolution.season) {
    result.textContent = 'Ese día no hay ninguna temporada activa: se usa el tema default.';
    return;
  }

  result.innerHTML = `<strong>${escapeHtml(
    resolution.season.name || resolution.season.theme
  )}</strong> — tema <code>${escapeHtml(resolution.theme)}</code>, intensidad ${escapeHtml(
    intensityLabel(resolution.intensity)
  )}.`;
};

export const initThemesSection = async () => {
  populateThemeSelect();

  const input = testDateInput();
  if (input && !input.value) input.value = getArgentinaDateKey(new Date());

  await loadThemes();
  resetForm();

  const form = formEl();
  const table = tableBody()?.closest('table');
  const resetBtn = document.getElementById('theme-form-reset');
  const newBtn = document.getElementById('btn-new-theme');
  const seedBtn = document.getElementById('btn-seed-themes');
  const testBtn = document.getElementById('btn-test-theme-date');

  if (form) form.addEventListener('submit', handleSubmit);
  if (table) table.addEventListener('click', handleTableClick);
  if (resetBtn) resetBtn.addEventListener('click', resetForm);
  if (newBtn) {
    newBtn.addEventListener('click', () => {
      resetForm();
      form?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }
  if (seedBtn) seedBtn.addEventListener('click', handleSeed);
  if (testBtn) testBtn.addEventListener('click', handleTestDate);

  // Expuesto para depuración desde la consola del admin.
  window.adminThemeSchedule = {
    reload: loadThemes,
    resolve: (date = new Date()) => resolveActiveSeason(cachedThemes, date),
    get schedule() {
      return cachedThemes;
    }
  };
};
