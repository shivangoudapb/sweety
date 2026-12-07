import env from '../config/env.js';
import { createMemoryReportCacheBackend } from './reportCacheMemory.js';
import { createNoopReportCacheBackend } from './reportCacheNoop.js';
import { createRedisReportCacheBackend } from './reportCacheRedis.js';

let testBackend = null;
let redisBackend = null;

function resolveBackend() {
  if (testBackend) {
    return testBackend;
  }
  if (!env.redisUrl) {
    return createNoopReportCacheBackend();
  }
  if (!redisBackend) {
    redisBackend = createRedisReportCacheBackend(env.redisUrl);
  }
  return redisBackend;
}

/** @internal Vitest only */
export function setReportCacheBackendForTests(backend) {
  if (!env.isTest) {
    throw new Error('setReportCacheBackendForTests is only available in test');
  }
  testBackend = backend;
}

/** @internal Vitest only */
export function resetReportCacheBackendForTests() {
  testBackend = null;
}

export { createMemoryReportCacheBackend };

export async function getOrSetReport(userId, reportType, selectedDate, factory) {
  const backend = resolveBackend();
  try {
    return await backend.getOrSet(userId, reportType, selectedDate, factory);
  } catch (err) {
    console.warn('[report-cache] getOrSet failed:', err.message);
    const value = await factory();
    return { value, cacheStatus: 'SKIP' };
  }
}

export async function invalidateUserReports(userId) {
  try {
    await resolveBackend().invalidateUser(userId);
  } catch (err) {
    console.warn('[report-cache] invalidate failed:', err.message);
  }
}
