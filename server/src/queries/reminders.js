import { getPool } from '../db/pool.js';

/** Users with fewer than four readings on the given ISO date (includes zero). */
export async function listUsersWithIncompleteReadingsForDate(date, pool = getPool()) {
  const { rows } = await pool.query(
    `SELECT u.id AS user_id, COUNT(r.id)::int AS reading_count
     FROM users u
     LEFT JOIN readings r ON r.user_id = u.id AND r.reading_date = $1
     GROUP BY u.id
     HAVING COUNT(r.id) < 4
     ORDER BY u.id`,
    [date],
  );
  return rows;
}
