export class AppError extends Error {
  /**
   * @param {string} message
   * @param {object} opts
   * @param {number} [opts.statusCode=500]
   * @param {string} [opts.code='INTERNAL']
   * @param {string} [opts.field]
   */
  constructor(message, { statusCode = 500, code = 'INTERNAL', field } = {}) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.field = field;
  }
}

export function isPgUniqueViolation(err) {
  return err && err.code === '23505';
}
