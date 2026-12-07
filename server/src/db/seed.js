import '../config/loadEnv.js';
import bcrypt from 'bcryptjs';
import env from '../config/env.js';
import { closePool, getPool } from './pool.js';
import { getToday, lastDayOfMonth, previousMonthRange, startOfMonth } from '../utils/dates.js';

const DEMO_EMAIL = 'demo@example.com';
const DEMO_PASSWORD = 'Demo@1234';
const DEMO_NAME = 'Demo Patient';
const DEMO_DOCTOR_EMAIL = 'doctor@example.com';
const DEMO_DOCTOR_PASSWORD = 'Doctor@1234';
const DEMO_DOCTOR_NAME = 'Demo Doctor';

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

async function ensureUser(pool, { name, email, password, role }) {
  const hash = await bcrypt.hash(password, env.bcryptRounds);
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT ((lower(email))) DO UPDATE
       SET name = EXCLUDED.name, role = EXCLUDED.role
     RETURNING id`,
    [name, email.toLowerCase(), hash, role],
  );
  return rows[0].id;
}

async function main() {
  const pool = getPool();
  const today = getToday();
  const userId = await ensureUser(pool, {
    name: DEMO_NAME,
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
    role: 'patient',
  });
  const doctorId = await ensureUser(pool, {
    name: DEMO_DOCTOR_NAME,
    email: DEMO_DOCTOR_EMAIL,
    password: DEMO_DOCTOR_PASSWORD,
    role: 'doctor',
  });
  await pool.query(
    `INSERT INTO doctor_patients (doctor_id, patient_id) VALUES ($1, $2)
     ON CONFLICT (patient_id) DO UPDATE SET doctor_id = EXCLUDED.doctor_id`,
    [doctorId, userId],
  );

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
    `Seed complete: patient ${DEMO_EMAIL}, doctor ${DEMO_DOCTOR_EMAIL}, ${count}+ readings through ${today}.`,
  );
  await closePool();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
