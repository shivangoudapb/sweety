import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { AppError } from '../utils/errors.js';

export function requireAuth(req, _res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return next(
      new AppError('Unauthorized.', { statusCode: 401, code: 'UNAUTHORIZED' }),
    );
  }

  try {
    const token = header.slice('Bearer '.length);
    const payload = jwt.verify(token, env.jwtSecret);
    const userId = Number(payload.sub);
    if (!Number.isInteger(userId)) {
      throw new Error('Invalid token payload');
    }
    req.user = { id: userId };
    next();
  } catch {
    next(new AppError('Unauthorized.', { statusCode: 401, code: 'UNAUTHORIZED' }));
  }
}