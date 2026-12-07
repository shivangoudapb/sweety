import { getPool } from '../db/pool.js';
import { getSlotLabel, slotOrderIndex } from '../utils/slots.js';

export async function getReadingStats(userId, from, to) {
  const { rows } = await getPool().query(
    `SELECT
       COUNT(*)::int AS count,
       MAX(value) AS highest,
       MIN(value) AS lowest,
       ROUND(AVG(value), 1) AS average
     FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
    [userId, from, to],
  );
  const row = rows[0];
  const count = row.count;
  if (count === 0) {
    return { count: 0, highest: null, lowest: null, average: null };
  }
  return {
    count,
    highest: row.highest,
    lowest: row.lowest,
    average: Number(row.average),
  };
}

export async function getDailyReadings(userId, date) {
  const { rows } = await getPool().query(
    `SELECT id, reading_date, slot, value, created_at, updated_at
     FROM readings
     WHERE user_id = $1 AND reading_date = $2`,
    [userId, date],
  );
  return [...rows]
    .sort((a, b) => slotOrderIndex(a.slot) - slotOrderIndex(b.slot))
    .map((row) => ({
      id: row.id,
      date: row.reading_date,
      slot: row.slot,
      slotLabel: getSlotLabel(row.slot),
      value: row.value,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    }));
}
