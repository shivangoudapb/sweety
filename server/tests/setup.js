import { afterAll, beforeEach } from 'vitest';
import { closePool, getPool } from '../src/db/pool.js';

beforeEach(async () => {
  const pool = getPool();
  await pool.query('TRUNCATE users, readings RESTART IDENTITY CASCADE');
});

afterAll(async () => {
  await closePool();
});