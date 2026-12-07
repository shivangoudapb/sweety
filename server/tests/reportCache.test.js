import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import {
  createMemoryReportCacheBackend,
  resetReportCacheBackendForTests,
  setReportCacheBackendForTests,
} from '../src/cache/reportCache.js';
import { setTodayForTests } from '../src/utils/dates.js';
import { authHeader, createReading, registerUser } from './helpers.js';

const SELECTED = '2026-10-20';

describe('Report cache', () => {
  beforeEach(() => {
    setReportCacheBackendForTests(createMemoryReportCacheBackend());
  });

  afterEach(() => {
    resetReportCacheBackendForTests();
  });

  it('returns MISS then HIT on repeated report requests', async () => {
    setTodayForTests(SELECTED);
    const { token } = await registerUser();
    const url = `/api/reports/month-to-date?date=${SELECTED}`;

    const first = await request(app).get(url).set(authHeader(token));
    const second = await request(app).get(url).set(authHeader(token));

    expect(first.status).toBe(200);
    expect(first.headers['x-cache']).toBe('MISS');
    expect(second.headers['x-cache']).toBe('HIT');
    expect(second.body.data).toEqual(first.body.data);
  });

  it('invalidates cache after a reading is created', async () => {
    setTodayForTests(SELECTED);
    const { token } = await registerUser();
    const url = `/api/reports/daily?date=${SELECTED}`;

    await request(app).get(url).set(authHeader(token));
    const afterHit = await request(app).get(url).set(authHeader(token));
    expect(afterHit.headers['x-cache']).toBe('HIT');

    await createReading(token, { date: SELECTED, slot: 'morning', value: 105 });

    const afterWrite = await request(app).get(url).set(authHeader(token));
    expect(afterWrite.headers['x-cache']).toBe('MISS');
    expect(afterWrite.body.data.stats.count).toBe(1);
  });

  it('serves reports when the cache backend throws', async () => {
    setTodayForTests(SELECTED);
    setReportCacheBackendForTests({
      async getOrSet() {
        throw new Error('redis unreachable');
      },
      async invalidateUser() {},
    });

    const { token } = await registerUser();
    const res = await request(app)
      .get(`/api/reports/daily?date=${SELECTED}`)
      .set(authHeader(token));

    expect(res.status).toBe(200);
    expect(res.headers['x-cache']).toBeUndefined();
    expect(res.body.data.type).toBe('daily');
  });

  it('works with cache disabled (no REDIS_URL, no test backend)', async () => {
    resetReportCacheBackendForTests();
    setTodayForTests(SELECTED);
    const { token } = await registerUser();

    const res = await request(app)
      .get(`/api/reports/daily?date=${SELECTED}`)
      .set(authHeader(token));

    expect(res.status).toBe(200);
    expect(res.headers['x-cache']).toBeUndefined();
  });
});
