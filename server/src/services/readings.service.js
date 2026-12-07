import { invalidateUserReports } from '../cache/reportCache.js';
import { getPool } from '../db/pool.js';
import {
  countReadingsForDate,
  countUserReadings,
  deleteReading,
  findReadingByIdForUser,
  findReadingByUserDateSlot,
  insertReading,
  listReadingsForUserPaginated,
  updateReading,
} from '../queries/readings.js';
import { getSlotLabel, isValidSlot } from '../utils/slots.js';
import { isAfterToday, isValidDateString } from '../utils/dates.js';
import { AppError, isPgUniqueViolation } from '../utils/errors.js';

function duplicateSlotMessage(slot) {
  const label = getSlotLabel(slot);
  const article = /^[aeiou]/i.test(label) ? 'an' : 'a';
  return `You already have ${article} ${label} reading for this date.`;
}

function parseValue(raw) {
  if (raw === undefined || raw === null || raw === '') {
    throw new AppError('Please enter a glucose value.', {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      field: 'value',
    });
  }
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isInteger(num) || num < 40 || num > 600) {
    throw new AppError('Value must be between 40 and 600 mg/dl.', {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      field: 'value',
    });
  }
  return num;
}

function parseDateAndSlot(date, slot) {
  if (!isValidDateString(date) || !isValidSlot(slot)) {
    throw new AppError('Please provide a valid date and time slot.', {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      field: !isValidDateString(date) ? 'date' : 'slot',
    });
  }
}

function assertNotFuture(date) {
  if (isAfterToday(date)) {
    throw new AppError('Date cannot be in the future.', {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      field: 'date',
    });
  }
}

async function assertDailyLimit(userId, date, { excludeId } = {}) {
  const count = await countReadingsForDate(userId, date, { excludeId });
  if (count >= 4) {
    throw new AppError('You can add only 4 readings per day.', {
      statusCode: 409,
      code: 'DAILY_LIMIT',
      field: 'date',
    });
  }
}

async function assertNoDuplicateSlot(userId, date, slot, { excludeId } = {}) {
  const existing = await findReadingByUserDateSlot(userId, date, slot, { excludeId });
  if (existing) {
    throw new AppError(duplicateSlotMessage(slot), {
      statusCode: 409,
      code: 'DUPLICATE_SLOT',
      field: 'slot',
    });
  }
}

function toApiReading(row) {
  return {
    id: row.id,
    date: row.reading_date,
    slot: row.slot,
    slotLabel: getSlotLabel(row.slot),
    value: row.value,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

function mapPgConflict(err, slot) {
  if (isPgUniqueViolation(err)) {
    throw new AppError(duplicateSlotMessage(slot), {
      statusCode: 409,
      code: 'DUPLICATE_SLOT',
      field: 'slot',
    });
  }
  throw err;
}

export async function createReading(userId, body) {
  const value = parseValue(body.value);
  parseDateAndSlot(body.date, body.slot);
  assertNotFuture(body.date);

  await assertDailyLimit(userId, body.date);
  await assertNoDuplicateSlot(userId, body.date, body.slot);

  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const count = await countReadingsForDate(userId, body.date);
    if (count >= 4) {
      throw new AppError('You can add only 4 readings per day.', {
        statusCode: 409,
        code: 'DAILY_LIMIT',
        field: 'date',
      });
    }
    const duplicate = await findReadingByUserDateSlot(userId, body.date, body.slot);
    if (duplicate) {
      throw new AppError(duplicateSlotMessage(body.slot), {
        statusCode: 409,
        code: 'DUPLICATE_SLOT',
        field: 'slot',
      });
    }
    const row = await insertReading(client, {
      userId,
      date: body.date,
      slot: body.slot,
      value,
    });
    await client.query('COMMIT');
    await invalidateUserReports(userId);
    return toApiReading(row);
  } catch (err) {
    await client.query('ROLLBACK');
    if (err instanceof AppError) {
      throw err;
    }
    mapPgConflict(err, body.slot);
  } finally {
    client.release();
  }
}

export async function listReadings(userId, query) {
  const { date, from, to } = query;
  if (date && (from || to)) {
    throw new AppError('Use either date or from/to, not both.', {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
    });
  }
  if ((from && !to) || (!from && to)) {
    throw new AppError('Both from and to are required for a range.', {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
    });
  }
  if (date && !isValidDateString(date)) {
    throw new AppError('Please provide a valid date.', {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      field: 'date',
    });
  }
  if (from && (!isValidDateString(from) || !isValidDateString(to))) {
    throw new AppError('Please provide valid from and to dates.', {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      field: 'from',
    });
  }

  const page = parsePaginationInt(query.page, 'page', { defaultValue: 1, min: 1 });
  const limit = parsePaginationInt(query.limit, 'limit', {
    defaultValue: 20,
    min: 1,
    max: 200,
  });

  const filters = { date, from, to };
  const total = await countUserReadings(userId, filters);
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  const rows = await listReadingsForUserPaginated(userId, filters, { page, limit });

  return {
    readings: rows.map(toApiReading),
    pagination: { page, limit, total, totalPages },
  };
}

function parsePaginationInt(raw, field, { defaultValue, min, max }) {
  const value = raw === undefined || raw === '' ? String(defaultValue) : String(raw).trim();
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || (max !== undefined && n > max)) {
    throw new AppError(`Invalid ${field}.`, {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      field,
    });
  }
  return n;
}

export async function updateReadingForUser(userId, id, body) {
  const existing = await findReadingByIdForUser(id, userId);
  if (!existing) {
    throw new AppError('Not found.', { statusCode: 404, code: 'NOT_FOUND' });
  }

  const value = parseValue(body.value);
  parseDateAndSlot(body.date, body.slot);
  assertNotFuture(body.date);

  const dateChanged = body.date !== existing.reading_date;
  if (dateChanged) {
    await assertDailyLimit(userId, body.date, { excludeId: id });
  }
  await assertNoDuplicateSlot(userId, body.date, body.slot, { excludeId: id });

  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    if (dateChanged) {
      const count = await countReadingsForDate(userId, body.date, { excludeId: id });
      if (count >= 4) {
        throw new AppError('You can add only 4 readings per day.', {
          statusCode: 409,
          code: 'DAILY_LIMIT',
          field: 'date',
        });
      }
    }
    const duplicate = await findReadingByUserDateSlot(userId, body.date, body.slot, {
      excludeId: id,
    });
    if (duplicate) {
      throw new AppError(duplicateSlotMessage(body.slot), {
        statusCode: 409,
        code: 'DUPLICATE_SLOT',
        field: 'slot',
      });
    }
    const row = await updateReading(client, id, {
      date: body.date,
      slot: body.slot,
      value,
    });
    await client.query('COMMIT');
    await invalidateUserReports(userId);
    return toApiReading(row);
  } catch (err) {
    await client.query('ROLLBACK');
    if (err instanceof AppError) {
      throw err;
    }
    mapPgConflict(err, body.slot);
  } finally {
    client.release();
  }
}

export async function deleteReadingForUser(userId, id) {
  const deleted = await deleteReading(id, userId);
  if (!deleted) {
    throw new AppError('Not found.', { statusCode: 404, code: 'NOT_FOUND' });
  }
  await invalidateUserReports(userId);
}
