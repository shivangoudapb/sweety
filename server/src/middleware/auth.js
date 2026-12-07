import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { findUserAuthById } from '../queries/users.js';
import { AppError } from '../utils/errors.js';

export async function requireAuth(req, _res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return next(new AppError('Unauthorized.', { statusCode: 401, code: 'UNAUTHORIZED' }));
  }

  try {
    const token = header.slice('Bearer '.length);
    const payload = jwt.verify(token, env.jwtSecret);
    const userId = Number(payload.sub);
    if (!Number.isInteger(userId)) {
      throw new Error('Invalid token payload');
    }
    const user = await findUserAuthById(userId);
    if (!user) {
      return next(new AppError('Unauthorized.', { statusCode: 401, code: 'UNAUTHORIZED' }));
    }
    req.user = { id: user.id, role: user.role, name: user.name, email: user.email };
    next();
  } catch (err) {
    if (err instanceof AppError) {
      return next(err);
    }
    next(new AppError('Unauthorized.', { statusCode: 401, code: 'UNAUTHORIZED' }));
  }
}
