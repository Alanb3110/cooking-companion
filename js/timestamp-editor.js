import { latestObservationForStep } from './observations.js';
import { plannedDurationMin } from './planner.js';

function toLocalInputValue(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = number => String(number).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function localInputToDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error('Heure invalide.');
  return date;
}

function ensureStyles() {
  if (document.getElementById('timestampEditorStyles')) return;
  const style = document.createElement('style');
  style.id = 'timestampEditorStyles';
  style.textContent = `
    .actual-time-editor{margin-top:14px;padding-top:14px;border-top:1px solid var(--border);display:grid;gap:10px}
    .actual-time-editor-heading{display:flex;align-items:center;justify-content:space-between;gap:12px}
    .actual-time-editor-heading strong{font-size:.86rem;text-transform:uppercase;letter-spacing:.08em;color:var(--accent-text-soft)}
    .actual-time-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
    .actual-time-field{display:grid;gap:5px;font-size:.82rem;color:var(--muted)}
    .actual-time-field input{min-width:0;width:100%;border:1px solid var(--border);border-radius:12px;background:#111113;color:var(--text);padding:10px 11px;font:inherit;color-scheme:dark}
    .actual-time-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
    .actual-time-message{font-size:.82rem;color:var(--muted)}
    .actual-time-message.error{color:var(--danger)}
    .observation-time-note{grid-column:1/-1;font-size:.8rem;color:var(--muted);line-height:1.35}
    @media(max-width:620px){.actual-time-fields{grid-template-columns:1fr}}
  `;
  document.head.appendChild(style);
}

function createField(labelText, value, enabled = true) {
  const label = document.createElement('label');
  label.className = 'actual-time-field';
  const text = document.createElement('span');
  text.textContent = labelText;
  const input = document.createElement('input');
  input.type = 'datetime-local';
  input.step = '60';
  input.value = toLocalInputValue(value);
  input.defaultValue = input.value;
  input.disabled = !enabled;
  label.append(text, input);
  return { label, input };
}

export function renderTimestampEditor(detail, step, state, onSave) {
  const stepId = step.id;
  const startedAt = state.started?.[stepId] || null;
  const completedAt = state.completed?.[stepId] || null;
  const latestObservation = latestObservationForStep(state.observations || [], stepId);
  if (!startedAt && !completedAt && !latestObservation) return;

  ensureStyles();
  const instantObservationCheckpoint = Boolean(latestObservation && step && plannedDurationMin(step) === 0);

  const editor = document.createElement('section');
  editor.className = 'actual-time-editor';

  const heading = document.createElement('div');
  heading.className = 'actual-time-editor-heading';
  const title = document.createElement('strong');
  title.textContent = 'Heures réelles';
  const hint = document.createElement('span');
  hint.className = 'actual-time-message';
  hint.textContent = 'À corriger si une validation ou un contrôle a été saisi en retard.';
  heading.append(title, hint);

  const fields = document.createElement('div');
  fields.className = 'actual-time-fields';
  const startField = startedAt && !instantObservationCheckpoint ? createField('Début de l’étape', startedAt, true) : null;
  const endField = completedAt && !instantObservationCheckpoint ? createField('Fin réelle', completedAt, true) : null;
  const observationField = latestObservation
    ? createField(instantObservationCheckpoint ? 'Heure du contrôle / observation' : 'Dernier contrôle / observation', latestObservation.timestamp, true)
    : null;

  if (startField) fields.appendChild(startField.label);
  if (endField) fields.appendChild(endField.label);
  if (observationField) {
    fields.appendChild(observationField.label);
    const note = document.createElement('div');
    note.className = 'observation-time-note';
    note.textContent = latestObservation.recheckDueAt
      ? 'Modifier cette heure décale aussi le recontrôle associé et le planning aval si le buffer disponible est dépassé.'
      : 'Cette heure correspond à l’observation enregistrée pour cette étape.';
    fields.appendChild(note);
  }

  const actions = document.createElement('div');
  actions.className = 'actual-time-actions';
  const save = document.createElement('button');
  save.type = 'button';
  save.className = 'secondary-btn';
  save.textContent = 'Enregistrer les heures';
  const message = document.createElement('span');
  message.className = 'actual-time-message';
  actions.append(save, message);

  save.addEventListener('click', () => {
    try {
      const changedTime = field => {
        if (!field || field.input.value === field.input.defaultValue) return undefined;
        return localInputToDate(field.input.value);
      };
      onSave({
        startedAt: changedTime(startField),
        completedAt: changedTime(endField),
        observedAt: changedTime(observationField)
      });
    } catch (error) {
      message.classList.add('error');
      message.textContent = error.message || 'Impossible d’enregistrer ces heures.';
    }
  });

  editor.append(heading, fields, actions);
  detail.appendChild(editor);
}
