import { getPool } from '../db/pool.js';
import { slotOrderIndex } from '../utils/slots.js';

function sortReadings(rows) {
  return [...rows].sort((a, b) => {
    const byDate = b.reading_date.localeCompare(a.reading_date);
    if (byDate !== 0) return byDate;
    return slotOrderIndex(a.slot) - slotOrderIndex(b.slot);
  });
}

export async function countReadingsForDate(userId, date, { excludeId } = {}) {
  const params = [userId, date];
  let sql = `SELECT COUNT(*)::int AS count FROM readings WHERE user_id = $1 AND reading_date = $2`;
  if (excludeId) {
    params.push(excludeId);
    sql += ` AND id <> $3`;
  }
  const { rows } = await getPool().query(sql, params);
  return rows[0].count;
}

export async function findReadingByUserDateSlot(userId, date, slot, { excludeId } = {}) {
  const params = [userId, date, slot];
  let sql = `SELECT * FROM readings WHERE user_id = $1 AND reading_date = $2 AND slot = $3`;
  if (excludeId) {
    params.push(excludeId);
    sql += ` AND id <> $4`;
  }
  const { rows } = await getPool().query(sql, params);
  return rows[0] ?? null;
}

export async function findReadingByIdForUser(id, userId) {
  const { rows } = await getPool().query(`SELECT * FROM readings WHERE id = $1 AND user_id = $2`, [
    id,
    userId,
  ]);
  return rows[0] ?? null;
}

const SLOT_ORDER_SQL = `CASE slot
  WHEN 'morning' THEN 1
  WHEN 'after_breakfast' THEN 2
  WHEN 'after_lunch' THEN 3
  WHEN 'after_dinner' THEN 4
  ELSE 5
END`;

function buildUserReadingsFilter(userId, { date, from, to } = {}) {
  const params = [userId];
  let where = 'WHERE user_id = $1';

  if (date) {
    params.push(date);
    where += ` AND reading_date = $2`;
  } else if (from && to) {
    params.push(from, to);
    where += ` AND reading_date BETWEEN $2 AND $3`;
  }

  return { where, params };
}

export async function listReadingsForUser(userId, { date, from, to } = {}) {
  const { where, params } = buildUserReadingsFilter(userId, { date, from, to });
  const sql = `SELECT * FROM readings ${where}`;
  const { rows } = await getPool().query(sql, params);
  return sortReadings(rows);
}

export async function countUserReadings(userId, filters) {
  const { where, params } = buildUserReadingsFilter(userId, filters);
  const { rows } = await getPool().query(
    `SELECT COUNT(*)::int AS count FROM readings ${where}`,
    params,
  );
  return rows[0].count;
}

export async function listReadingsForUserPaginated(userId, filters, { page, limit }) {
  const { where, params } = buildUserReadingsFilter(userId, filters);
  const offset = (page - 1) * limit;
  params.push(limit, offset);
  const limitIdx = params.length - 1;
  const offsetIdx = params.length;
  const sql = `
    SELECT * FROM readings
    ${where}
    ORDER BY reading_date DESC, ${SLOT_ORDER_SQL} ASC
    LIMIT $${limitIdx} OFFSET $${offsetIdx}`;
  const { rows } = await getPool().query(sql, params);
  return rows;
}

export async function insertReading(client, { userId, date, slot, value }) {
  const db = client ?? getPool();
  const { rows } = await db.query(
    `INSERT INTO readings (user_id, reading_date, slot, value)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [userId, date, slot, value],
  );
  return rows[0];
}

export async function updateReading(client, id, { date, slot, value }) {
  const db = client ?? getPool();
  const { rows } = await db.query(
    `UPDATE readings
     SET reading_date = $2, slot = $3, value = $4, updated_at = now()
     WHERE id = $1
     RETURNING *`,
    [id, date, slot, value],
  );
  return rows[0];
}

export async function deleteReading(id, userId) {
  const result = await getPool().query(`DELETE FROM readings WHERE id = $1 AND user_id = $2`, [
    id,
    userId,
  ]);
  return result.rowCount > 0;
}

export async function listReadingsInRange(userId, from, to) {
  const { rows } = await getPool().query(
    `SELECT * FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
    [userId, from, to],
  );
  return sortReadings(rows);
}
