import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/apiFetch.js';
import { SLOTS } from '../utils/slots.js';
import { ReadingForm } from './ReadingForm.jsx';

const FIXED_TODAY = '2025-12-07';

vi.mock('../utils/dates.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    todayIso: () => '2025-12-07',
  };
});

function getForm() {
  const form = document.querySelector('form.form-grid');
  if (!form) {
    throw new Error('Reading form not found');
  }
  return form;
}

function renderForm(overrides = {}) {
  const onSaved = vi.fn().mockResolvedValue(undefined);
  const onCancelEdit = vi.fn();
  const props = {
    selectedDate: FIXED_TODAY,
    editing: null,
    onSaved,
    onCancelEdit,
    ...overrides,
  };
  render(<ReadingForm {...props} />);
  const user = userEvent.setup();
  return { user, onSaved, onCancelEdit, props };
}

describe('ReadingForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders all fields and the four time slots with correct labels', () => {
    renderForm();
    expect(screen.getByRole('heading', { name: /add reading/i })).toBeInTheDocument();
    const form = getForm();
    expect(within(form).getByLabelText(/^date$/i)).toBeInTheDocument();
    expect(within(form).getByLabelText(/time slot/i)).toBeInTheDocument();
    expect(within(form).getByLabelText(/glucose/i)).toBeInTheDocument();

    const select = within(form).getByLabelText(/time slot/i);
    for (const slot of SLOTS) {
      expect(within(select).getByRole('option', { name: slot.label })).toBeInTheDocument();
    }
  });

  it('shows the glucose required message when submitted empty', async () => {
    const { user } = renderForm();
    await user.click(within(getForm()).getByRole('button', { name: /^add reading$/i }));
    expect(screen.getByText('Please enter a glucose value.')).toBeInTheDocument();
  });

  it.each([
    ['39', '39'],
    ['601', '601'],
    ['99.5', '99.5'],
  ])('rejects invalid glucose value %s', async (_label, raw) => {
    const { user } = renderForm();
    const valueInput = within(getForm()).getByLabelText(/glucose/i);
    await user.clear(valueInput);
    await user.type(valueInput, raw);
    await user.click(within(getForm()).getByRole('button', { name: /^add reading$/i }));
    expect(screen.getByText('Value must be between 40 and 600 mg/dl.')).toBeInTheDocument();
  });

  it.each(['40', '600'])('accepts boundary glucose value %s on submit', async (raw) => {
    const { user, onSaved } = renderForm();
    const valueInput = within(getForm()).getByLabelText(/glucose/i);
    await user.clear(valueInput);
    await user.type(valueInput, raw);
    await user.click(within(getForm()).getByRole('button', { name: /^add reading$/i }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
    expect(onSaved).toHaveBeenCalledWith(
      { date: FIXED_TODAY, slot: 'morning', value: Number(raw) },
      undefined,
    );
  });

  it('shows the future date message', async () => {
    const { user, onSaved } = renderForm();
    const form = getForm();
    const dateInput = within(form).getByLabelText(/^date$/i);
    fireEvent.change(dateInput, { target: { value: '2025-12-08' } });
    const valueInput = within(form).getByLabelText(/glucose/i);
    await user.clear(valueInput);
    await user.type(valueInput, '120');
    await user.click(within(getForm()).getByRole('button', { name: /^add reading$/i }));
    expect(screen.getByText('Date cannot be in the future.')).toBeInTheDocument();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('shows a server field error from the save handler', async () => {
    const onSaved = vi
      .fn()
      .mockRejectedValue(
        new ApiError('A reading for this time slot already exists.', { field: 'slot' }),
      );
    const user = userEvent.setup();
    render(
      <ReadingForm
        selectedDate={FIXED_TODAY}
        editing={null}
        onSaved={onSaved}
        onCancelEdit={() => {}}
      />,
    );
    const valueInput = within(getForm()).getByLabelText(/glucose/i);
    await user.type(valueInput, '110');
    await user.click(within(getForm()).getByRole('button', { name: /^add reading$/i }));
    await waitFor(() =>
      expect(screen.getByText('A reading for this time slot already exists.')).toBeInTheDocument(),
    );
  });

  it('shows a general server error when no field is provided', async () => {
    const onSaved = vi.fn().mockRejectedValue(new ApiError('Server is busy.', {}));
    const user = userEvent.setup();
    render(
      <ReadingForm
        selectedDate={FIXED_TODAY}
        editing={null}
        onSaved={onSaved}
        onCancelEdit={() => {}}
      />,
    );
    await user.type(within(getForm()).getByLabelText(/glucose/i), '110');
    await user.click(within(getForm()).getByRole('button', { name: /^add reading$/i }));
    await waitFor(() => expect(screen.getByText('Server is busy.')).toBeInTheDocument());
  });

  it('submits the correct payload, disables while saving, and resets after success', async () => {
    let resolveSave;
    const onSaved = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveSave = resolve;
        }),
    );
    const user = userEvent.setup();
    render(
      <ReadingForm
        selectedDate={FIXED_TODAY}
        editing={null}
        onSaved={onSaved}
        onCancelEdit={() => {}}
      />,
    );

    const form = getForm();
    const slotSelect = within(form).getByLabelText(/time slot/i);
    await user.selectOptions(slotSelect, 'after_lunch');
    const valueInput = within(form).getByLabelText(/glucose/i);
    await user.clear(valueInput);
    await user.type(valueInput, '142');

    const submit = within(form).getByRole('button', { name: /^add reading$/i });
    await user.click(submit);

    expect(onSaved).toHaveBeenCalledWith(
      { date: FIXED_TODAY, slot: 'after_lunch', value: 142 },
      undefined,
    );
    expect(submit).toBeDisabled();
    expect(submit).toHaveTextContent(/saving/i);

    resolveSave();
    await waitFor(() => expect(submit).not.toBeDisabled());
    expect(valueInput.value).toBe('');
    expect(slotSelect).toHaveValue('morning');
  });

  it('pre-fills fields in edit mode and passes the reading id on save', async () => {
    const editing = {
      id: 42,
      date: '2025-12-01',
      slot: 'after_dinner',
      value: 155,
      slotLabel: 'After dinner',
    };
    const { user, onSaved } = renderForm({ editing });

    expect(screen.getByRole('heading', { name: /edit reading/i })).toBeInTheDocument();
    const form = getForm();
    expect(within(form).getByLabelText(/^date$/i)).toHaveValue('2025-12-01');
    expect(within(form).getByLabelText(/time slot/i)).toHaveValue('after_dinner');
    expect(within(form).getByLabelText(/glucose/i)).toHaveValue(155);

    const valueInput = within(form).getByLabelText(/glucose/i);
    await user.clear(valueInput);
    await user.type(valueInput, '160');
    await user.click(within(form).getByRole('button', { name: /save changes/i }));

    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
    expect(onSaved).toHaveBeenCalledWith(
      { date: '2025-12-01', slot: 'after_dinner', value: 160 },
      42,
    );
  });
});
