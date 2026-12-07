import { getPool } from '../db/pool.js';

const USER_PUBLIC_COLUMNS = 'id, name, email, role, created_at';

export async function findUserByEmail(email) {
  const { rows } = await getPool().query(
    `SELECT id, name, email, password_hash, role, created_at FROM users WHERE lower(email) = lower($1)`,
    [email],
  );
  return rows[0] ?? null;
}

export async function findUserById(id) {
  const { rows } = await getPool().query(`SELECT ${USER_PUBLIC_COLUMNS} FROM users WHERE id = $1`, [
    id,
  ]);
  return rows[0] ?? null;
}

export async function createUser({ name, email, passwordHash, role = 'patient' }) {
  const { rows } = await getPool().query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING ${USER_PUBLIC_COLUMNS}`,
    [name, email, passwordHash, role],
  );
  return rows[0];
}

export async function findUserAuthById(id) {
  const { rows } = await getPool().query(`SELECT id, name, email, role FROM users WHERE id = $1`, [
    id,
  ]);
  return rows[0] ?? null;
}
