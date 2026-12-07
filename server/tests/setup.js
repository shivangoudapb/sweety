import { afterAll, afterEach, beforeEach } from 'vitest';
import { closePool, getPool } from '../src/db/pool.js';
import { setTodayForTests } from '../src/utils/dates.js';

afterEach(() => {
  setTodayForTests(null);
});

beforeEach(async () => {
  const pool = getPool();
  await pool.query('TRUNCATE users, readings RESTART IDENTITY CASCADE');
});

afterAll(async () => {
  await closePool();
});
