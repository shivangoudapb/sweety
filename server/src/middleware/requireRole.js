import { ROLES } from '../constants/roles.js';
import { AppError } from '../utils/errors.js';

export function requireRole(role) {
  return (req, _res, next) => {
    if (!req.user?.role) {
      return next(new AppError('Unauthorized.', { statusCode: 401, code: 'UNAUTHORIZED' }));
    }
    if (req.user.role !== role) {
      return next(new AppError('Forbidden.', { statusCode: 403, code: 'FORBIDDEN' }));
    }
    next();
  };
}

export const requireDoctor = requireRole(ROLES.DOCTOR);
export const requirePatient = requireRole(ROLES.PATIENT);
