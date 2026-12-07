import pg from 'pg';
import env from '../config/env.js';

const { types, Pool } = pg;

// Return DATE columns as YYYY-MM-DD strings, not JS Date objects.
types.setTypeParser(1082, (value) => value);

let pool = null;

export function getPool() {
  if (!pool) {
    const connectionString = env.isTest ? env.testDatabaseUrl : env.databaseUrl;

    if (env.isTest && !connectionString.includes('test')) {
      throw new Error('Refusing to run tests: TEST_DATABASE_URL must contain "test"');
    }

    pool = new Pool({
      connectionString,
      max: 5,
      connectionTimeoutMillis: 10_000,
    });

    pool.on('error', (err) => {
      console.error('Unexpected error on idle database client', err);
    });
  }

  return pool;
}

export async function closePool() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
