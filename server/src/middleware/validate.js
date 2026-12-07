import { ZodError } from 'zod';
import { AppError } from '../utils/errors.js';

export function validateBody(schema) {
  return (req, _res, next) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const first = err.issues[0];
        const field = first.path[0]?.toString();
        return next(
          new AppError(first.message, {
            statusCode: 400,
            code: 'VALIDATION_ERROR',
            field,
          }),
        );
      }
      next(err);
    }
  };
}
