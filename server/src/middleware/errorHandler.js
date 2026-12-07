import { AppError } from '../utils/errors.js';

export function notFoundHandler(_req, res) {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'Not found.',
    },
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    const body = {
      error: {
        code: err.code,
        message: err.message,
      },
    };
    if (err.field) {
      body.error.field = err.field;
    }
    return res.status(err.statusCode).json(body);
  }

  console.error(err);
  res.status(500).json({
    error: {
      code: 'INTERNAL',
      message: 'Something went wrong. Please try again.',
    },
  });
}
