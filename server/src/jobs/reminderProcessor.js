import { getPool } from '../db/pool.js';
import { listUsersWithIncompleteReadingsForDate } from '../queries/reminders.js';
import { getToday } from '../utils/dates.js';

/**
 * Finds users with fewer than four readings for `date` and logs one JSON line each.
 * @returns {Promise<number>} count of users logged
 */
export async function runDailyReminderScan({
  date = getToday(),
  pool = getPool(),
  log = (line) => console.log(line),
} = {}) {
  const users = await listUsersWithIncompleteReadingsForDate(date, pool);

  for (const { user_id: userId, reading_count: count } of users) {
    log(
      JSON.stringify({
        event: 'reminder_log',
        userId,
        date,
        readings: `${count}/4`,
      }),
    );
  }

  return users.length;
}
