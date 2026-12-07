import { isDoctor } from '../constants/roles.js';
import { AppError } from '../utils/errors.js';

export function blockDoctors(req, _res, next) {
  if (isDoctor(req.user?.role)) {
    return next(new AppError('Forbidden.', { statusCode: 403, code: 'FORBIDDEN' }));
  }
  next();
}
