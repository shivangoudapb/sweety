import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { createUser, findUserByEmail, findUserById } from '../queries/users.js';
import { AppError, isPgUniqueViolation } from '../utils/errors.js';

function signToken(userId) {
  return jwt.sign({ sub: userId }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

function toPublicUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role ?? 'patient',
  };
}

export async function register({ name, email, password, role = 'patient' }) {
  const normalizedEmail = email.toLowerCase();
  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  const safeRole = role === 'doctor' ? 'doctor' : 'patient';

  try {
    const user = await createUser({
      name,
      email: normalizedEmail,
      passwordHash,
      role: safeRole,
    });
    const token = signToken(user.id);
    return { user: toPublicUser(user), token };
  } catch (err) {
    if (isPgUniqueViolation(err)) {
      throw new AppError('An account with this email already exists.', {
        statusCode: 409,
        code: 'EMAIL_TAKEN',
        field: 'email',
      });
    }
    throw err;
  }
}

export async function login({ email, password }) {
  const user = await findUserByEmail(email);
  if (!user) {
    throw new AppError('Invalid email or password.', {
      statusCode: 401,
      code: 'UNAUTHORIZED',
    });
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    throw new AppError('Invalid email or password.', {
      statusCode: 401,
      code: 'UNAUTHORIZED',
    });
  }

  const token = signToken(user.id);
  return { user: toPublicUser(user), token };
}

export async function getMe(userId) {
  const user = await findUserById(userId);
  if (!user) {
    throw new AppError('Unauthorized.', { statusCode: 401, code: 'UNAUTHORIZED' });
  }
  return toPublicUser(user);
}
