const isTest = process.env.NODE_ENV === 'test';

function requireEnv(name, { testDefault } = {}) {
  const value = process.env[name];
  if (value !== undefined && value !== '') {
    return value;
  }
  if (isTest && testDefault !== undefined) {
    return testDefault;
  }
  throw new Error(`Missing required environment variable: ${name}`);
}

function optionalEnv(name, defaultValue) {
  const value = process.env[name];
  if (value === undefined || value === '') {
    return defaultValue;
  }
  return value;
}

function parseIntEnv(name, defaultValue) {
  const raw = optionalEnv(name, String(defaultValue));
  const n = Number.parseInt(raw, 10);
  if (Number.isNaN(n)) {
    throw new Error(`Environment variable ${name} must be an integer`);
  }
  return n;
}

const env = Object.freeze({
  nodeEnv: optionalEnv('NODE_ENV', 'development'),
  isTest,
  isProduction: optionalEnv('NODE_ENV', 'development') === 'production',
  port: parseIntEnv('PORT', 4000),
  databaseUrl: requireEnv('DATABASE_URL', {
    testDefault: process.env.TEST_DATABASE_URL,
  }),
  // Only required when NODE_ENV=test; production (e.g. Render) never uses it.
  testDatabaseUrl: isTest
    ? requireEnv('TEST_DATABASE_URL', {
        testDefault: 'postgres://localhost/sweety_test',
      })
    : optionalEnv('TEST_DATABASE_URL', ''),
  jwtSecret: requireEnv('JWT_SECRET', { testDefault: 'test-jwt-secret-for-vitest-only' }),
  jwtExpiresIn: optionalEnv('JWT_EXPIRES_IN', '7d'),
  bcryptRounds: parseIntEnv('BCRYPT_ROUNDS', isTest ? 4 : 10),
  clientOrigin: optionalEnv('CLIENT_ORIGIN', 'http://localhost:5173'),
  appTimezone: optionalEnv('APP_TIMEZONE', 'Asia/Kolkata'),
  redisUrl: optionalEnv('REDIS_URL', ''),
  enableJobs: optionalEnv('ENABLE_JOBS', 'false').toLowerCase() === 'true',
  reminderCron: optionalEnv('REMINDER_CRON', '0 20 * * *'),
});

export default env;
