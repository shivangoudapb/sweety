import { describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { setTodayForTests } from '../src/utils/dates.js';
import { authHeader, createReading, registerUser } from './helpers.js';

const SLOTS = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'];

async function seedManyReadings(token, count) {
  setTodayForTests('2026-12-31');
  let created = 0;
  let day = 1;
  while (created < count) {
    const date = `2026-10-${String(day).padStart(2, '0')}`;
    for (const slot of SLOTS) {
      if (created >= count) break;
      await createReading(token, { date, slot, value: 90 + (created % 10) });
      created += 1;
    }
    day += 1;
  }
}

describe('GET /api/readings pagination', () => {
  it('defaults to page 1 and limit 20 with pagination metadata', async () => {
    const { token } = await registerUser();
    await seedManyReadings(token, 25);

    const res = await request(app).get('/api/readings').set(authHeader(token));
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(20);
    expect(res.body.pagination).toEqual({
      page: 1,
      limit: 20,
      total: 25,
      totalPages: 2,
    });
  });

  it('returns the second page in stable order', async () => {
    const { token } = await registerUser();
    await seedManyReadings(token, 25);

    const page2 = await request(app).get('/api/readings?page=2&limit=20').set(authHeader(token));
    expect(page2.body.data).toHaveLength(5);
    expect(page2.body.pagination.page).toBe(2);

    const page1 = await request(app).get('/api/readings?page=1&limit=20').set(authHeader(token));
    const page1Ids = page1.body.data.map((r) => r.id);
    const page2Ids = page2.body.data.map((r) => r.id);
    expect(page1Ids.some((id) => page2Ids.includes(id))).toBe(false);

    const dates = page1.body.data.map((r) => r.date);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it('returns empty data for an out-of-range page', async () => {
    const { token } = await registerUser();
    await seedManyReadings(token, 3);

    const res = await request(app).get('/api/readings?page=5&limit=20').set(authHeader(token));
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(res.body.pagination).toEqual({
      page: 5,
      limit: 20,
      total: 3,
      totalPages: 1,
    });
  });

  it('rejects invalid pagination params', async () => {
    const { token } = await registerUser();

    const badPage = await request(app).get('/api/readings?page=0').set(authHeader(token));
    expect(badPage.status).toBe(400);
    expect(badPage.body.error.field).toBe('page');

    const badLimit = await request(app).get('/api/readings?limit=201').set(authHeader(token));
    expect(badLimit.status).toBe(400);
    expect(badLimit.body.error.field).toBe('limit');
  });

  it('does not include another users readings in paginated totals', async () => {
    const a = await registerUser();
    const b = await registerUser();
    await seedManyReadings(a.token, 6);
    await seedManyReadings(b.token, 2);

    const res = await request(app).get('/api/readings').set(authHeader(a.token));
    expect(res.body.pagination.total).toBe(6);
    expect(res.body.data).toHaveLength(6);
  });
});
