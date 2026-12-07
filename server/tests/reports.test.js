import { describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { setTodayForTests } from '../src/utils/dates.js';
import { authHeader, createReading, registerUser } from './helpers.js';

const SELECTED = '2026-10-15';

describe('Reports', () => {
  it('returns empty stats when there are no readings', async () => {
    setTodayForTests(SELECTED);
    const { token } = await registerUser();

    const res = await request(app)
      .get(`/api/reports/month-to-date?date=${SELECTED}`)
      .set(authHeader(token));

    expect(res.status).toBe(200);
    expect(res.body.data.stats).toEqual({
      count: 0,
      highest: null,
      lowest: null,
      average: null,
    });
  });

  it('computes stats with one-decimal average and excludes other users', async () => {
    setTodayForTests(SELECTED);
    const owner = await registerUser();
    const other = await registerUser();

    await createReading(owner.token, { date: '2026-10-01', slot: 'morning', value: 90 });
    await createReading(owner.token, { date: '2026-10-10', slot: 'morning', value: 100 });
    await createReading(owner.token, { date: '2026-10-15', slot: 'morning', value: 110 });
    await createReading(other.token, { date: '2026-10-15', slot: 'morning', value: 200 });

    const res = await request(app)
      .get(`/api/reports/month-to-date?date=${SELECTED}`)
      .set(authHeader(owner.token));

    expect(res.body.data.range).toEqual({ from: '2026-10-01', to: '2026-10-15' });
    expect(res.body.data.stats).toEqual({
      count: 3,
      highest: 110,
      lowest: 90,
      average: 100,
    });
  });

  it('returns daily report readings in slot order', async () => {
    setTodayForTests(SELECTED);
    const { token } = await registerUser();

    await createReading(token, { date: SELECTED, slot: 'after_dinner', value: 140 });
    await createReading(token, { date: SELECTED, slot: 'morning', value: 95 });
    await createReading(token, { date: SELECTED, slot: 'after_lunch', value: 130 });

    const res = await request(app)
      .get(`/api/reports/daily?date=${SELECTED}`)
      .set(authHeader(token));

    expect(res.body.data.type).toBe('daily');
    expect(res.body.data.readings.map((r) => r.slot)).toEqual([
      'morning',
      'after_lunch',
      'after_dinner',
    ]);
  });

  it('returns monthly report for the previous calendar month', async () => {
    setTodayForTests(SELECTED);
    const { token } = await registerUser();

    await createReading(token, { date: '2026-09-20', slot: 'morning', value: 88 });
    await createReading(token, { date: '2026-10-05', slot: 'morning', value: 99 });

    const res = await request(app)
      .get(`/api/reports/monthly?date=${SELECTED}`)
      .set(authHeader(token));

    expect(res.body.data.range).toEqual({ from: '2026-09-01', to: '2026-09-30' });
    expect(res.body.data.stats.count).toBe(1);
    expect(res.body.data.stats.lowest).toBe(88);
  });

  it('rejects future report dates', async () => {
    setTodayForTests(SELECTED);
    const { token } = await registerUser();

    const res = await request(app)
      .get('/api/reports/daily?date=2026-10-16')
      .set(authHeader(token));

    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Date cannot be in the future.');
  });

  it('defaults to today when date is omitted', async () => {
    setTodayForTests(SELECTED);
    const { token } = await registerUser();

    const res = await request(app).get('/api/reports/daily').set(authHeader(token));

    expect(res.body.data.selectedDate).toBe(SELECTED);
  });
});