import { getPool } from '../db/pool.js';

const USER_PUBLIC_COLUMNS = 'id, name, email, created_at';

export async function findUserByEmail(email) {
  const { rows } = await getPool().query(
    `SELECT id, name, email, password_hash, created_at FROM users WHERE lower(email) = lower($1)`,
    [email],
  );
  return rows[0] ?? null;
}

export async function findUserById(id) {
  const { rows } = await getPool().query(
    `SELECT ${USER_PUBLIC_COLUMNS} FROM users WHERE id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function createUser({ name, email, passwordHash }) {
  const { rows } = await getPool().query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING ${USER_PUBLIC_COLUMNS}`,
    [name, email, passwordHash],
  );
  return rows[0];
}