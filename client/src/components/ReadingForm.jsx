import { useEffect, useState } from 'react';
import { ApiError } from '../api/apiFetch.js';
import { todayIso } from '../utils/dates.js';
import { SLOTS } from '../utils/slots.js';

const emptyForm = { date: todayIso(), slot: 'morning', value: '' };

function clientValidate({ date, slot, value }, today) {
  if (value === '' || value === null || value === undefined) {
    return { field: 'value', message: 'Please enter a glucose value.' };
  }
  const num = Number(value);
  if (!Number.isInteger(num) || num < 40 || num > 600) {
    return { field: 'value', message: 'Value must be between 40 and 600 mg/dl.' };
  }
  if (date > today) {
    return { field: 'date', message: 'Date cannot be in the future.' };
  }
  if (!slot) {
    return { field: 'slot', message: 'Please select a time slot.' };
  }
  return null;
}

export function ReadingForm({ selectedDate, editing, onSaved, onCancelEdit }) {
  const today = todayIso();
  const [form, setForm] = useState({ ...emptyForm, date: selectedDate });
  const [fieldError, setFieldError] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editing) {
      setForm({
        date: editing.date,
        slot: editing.slot,
        value: String(editing.value),
      });
    } else {
      setForm({ ...emptyForm, date: selectedDate, slot: 'morning', value: '' });
    }
    setFieldError({});
    setFormError('');
  }, [editing, selectedDate]);

  async function handleSubmit(e) {
    e.preventDefault();
    setFieldError({});
    setFormError('');

    const localErr = clientValidate(form, today);
    if (localErr) {
      setFieldError({ [localErr.field]: localErr.message });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        date: form.date,
        slot: form.slot,
        value: Number(form.value),
      };
      await onSaved(payload, editing?.id);
      if (!editing) {
        setForm({ ...emptyForm, date: selectedDate, slot: 'morning', value: '' });
      }
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.field) {
          setFieldError({ [err.field]: err.message });
        } else {
          setFormError(err.message);
        }
      } else {
        setFormError('Something went wrong. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card">
      <h2>{editing ? 'Edit reading' : 'Add reading'}</h2>
      {formError ? <p className="field-error banner-inline">{formError}</p> : null}
      <form className="form-grid" onSubmit={handleSubmit} noValidate>
        <label>
          Date
          <input
            type="date"
            max={today}
            value={form.date}
            onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
            aria-invalid={Boolean(fieldError.date)}
          />
          {fieldError.date ? <span className="field-error">{fieldError.date}</span> : null}
        </label>
        <label>
          Time slot
          <select
            value={form.slot}
            onChange={(e) => setForm((f) => ({ ...f, slot: e.target.value }))}
            aria-invalid={Boolean(fieldError.slot)}
          >
            {SLOTS.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
          {fieldError.slot ? <span className="field-error">{fieldError.slot}</span> : null}
        </label>
        <label>
          Glucose (mg/dl)
          <input
            type="number"
            inputMode="numeric"
            min={40}
            max={600}
            step={1}
            value={form.value}
            onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))}
            aria-invalid={Boolean(fieldError.value)}
          />
          {fieldError.value ? <span className="field-error">{fieldError.value}</span> : null}
        </label>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Add reading'}
          </button>
          {editing ? (
            <button type="button" className="btn btn-secondary" onClick={onCancelEdit}>
              Cancel edit
            </button>
          ) : null}
        </div>
      </form>
    </section>
  );
}
