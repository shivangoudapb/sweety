import 'dotenv/config';
import bcrypt from 'bcryptjs';
import env from '../config/env.js';
import { closePool, getPool } from './pool.js';
import { getToday, lastDayOfMonth, previousMonthRange, startOfMonth } from '../utils/dates.js';

const DEMO_EMAIL = 'demo@example.com';
const DEMO_PASSWORD = 'Demo@1234';
const DEMO_NAME = 'Demo Patient';

const SLOTS = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'];

function parseParts(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d };
}

function toIso(year, month, day) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function daysInMonth(year, month) {
  return lastDayOfMonth(year, month);
}

function enumerateDates(from, to) {
  const dates = [];
  let { y, m, d } = parseParts(from);
  const end = parseParts(to);
  while (y < end.y || (y === end.y && m < end.m) || (y === end.y && m === end.m && d <= end.d)) {
    dates.push(toIso(y, m, d));
    d += 1;
    const dim = daysInMonth(y, m);
    if (d > dim) {
      d = 1;
      m += 1;
      if (m > 12) {
        m = 1;
        y += 1;
      }
    }
  }
  return dates;
}

function valueForSlot(slot, dayIndex) {
  const base = { morning: 92, after_breakfast: 135, after_lunch: 128, after_dinner: 118 };
  const bump = dayIndex % 5;
  return Math.min(600, base[slot] + bump + (slot === 'morning' ? 0 : 8));
}

async function ensureDemoUser(pool) {
  const hash = await bcrypt.hash(DEMO_PASSWORD, env.bcryptRounds);
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     ON CONFLICT ((lower(email))) DO UPDATE
       SET name = EXCLUDED.name
     RETURNING id`,
    [DEMO_NAME, DEMO_EMAIL.toLowerCase(), hash],
  );
  return rows[0].id;
}

async function main() {
  const pool = getPool();
  const today = getToday();
  const userId = await ensureDemoUser(pool);

  await pool.query('DELETE FROM readings WHERE user_id = $1', [userId]);

  const prev = previousMonthRange(today);
  const monthStart = startOfMonth(today);
  const dates = [...enumerateDates(prev.from, prev.to), ...enumerateDates(monthStart, today)];

  let count = 0;
  let dayIndex = 0;

  for (const date of dates) {
    const isToday = date === today;
    const fillAll = dayIndex % 4 !== 3 && !isToday;
    const slotsToUse = isToday
      ? ['morning', 'after_breakfast']
      : fillAll
        ? SLOTS
        : SLOTS.slice(0, 2 + (dayIndex % 2));

    for (const slot of slotsToUse) {
      await pool.query(
        `INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4)`,
        [userId, date, slot, valueForSlot(slot, dayIndex)],
      );
      count += 1;
    }
    dayIndex += 1;
  }

  // One higher spike for interesting stats
  await pool.query(
    `INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, 'after_dinner', 185)
     ON CONFLICT (user_id, reading_date, slot) DO NOTHING`,
    [userId, prev.from],
  );

  console.log(
    `Seed complete for ${DEMO_EMAIL} (${DEMO_NAME}): ${count}+ readings through ${today}.`,
  );
  await closePool();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
