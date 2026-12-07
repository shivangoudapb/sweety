import { describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { setTodayForTests } from '../src/utils/dates.js';
import { authHeader, createReading, registerUser } from './helpers.js';

const TODAY = '2026-10-15';

function reading(overrides = {}) {
  return { date: TODAY, slot: 'morning', value: 95, ...overrides };
}

describe('Readings', () => {
  it('creates and lists readings for the authenticated user', async () => {
    setTodayForTests(TODAY);
    const { token } = await registerUser();

    const create = await createReading(token, reading());
    expect(create.status).toBe(201);
    expect(create.body.data).toMatchObject({
      date: TODAY,
      slot: 'morning',
      slotLabel: 'Morning (fasting)',
      value: 95,
    });

    const list = await request(app).get(`/api/readings?date=${TODAY}`).set(authHeader(token));
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.pagination).toEqual({
      page: 1,
      limit: 20,
      total: 1,
      totalPages: 1,
    });
  });

  it('enforces exact validation messages', async () => {
    setTodayForTests(TODAY);
    const { token } = await registerUser();

    const missing = await createReading(token, reading({ value: '' }));
    expect(missing.body.error.message).toBe('Please enter a glucose value.');

    const low = await createReading(token, reading({ value: 39 }));
    expect(low.body.error.message).toBe('Value must be between 40 and 600 mg/dl.');

    const high = await createReading(token, reading({ value: 601 }));
    expect(high.body.error.message).toBe('Value must be between 40 and 600 mg/dl.');

    const float = await createReading(token, reading({ value: 100.5 }));
    expect(float.body.error.message).toBe('Value must be between 40 and 600 mg/dl.');

    await createReading(token, reading({ slot: 'morning' }));
    const dup = await createReading(token, reading({ slot: 'morning', value: 98 }));
    expect(dup.body.error.message).toBe(
      'You already have a Morning (fasting) reading for this date.',
    );

    await createReading(token, reading({ slot: 'after_lunch', value: 120 }));
    const dupLunch = await createReading(token, reading({ slot: 'after_lunch', value: 121 }));
    expect(dupLunch.body.error.message).toBe(
      'You already have an After lunch reading for this date.',
    );

    await createReading(token, reading({ slot: 'after_breakfast', value: 110 }));
    await createReading(token, reading({ slot: 'after_dinner', value: 115 }));
    const fifth = await createReading(token, reading({ slot: 'morning', value: 90 }));
    expect(fifth.body.error.message).toBe('You can add only 4 readings per day.');

    const future = await createReading(token, reading({ date: '2026-10-16' }));
    expect(future.body.error.message).toBe('Date cannot be in the future.');
  });

  it('accepts boundary values and today', async () => {
    setTodayForTests(TODAY);
    const { token } = await registerUser();

    expect((await createReading(token, reading({ value: 40 }))).status).toBe(201);
    expect(
      (await createReading(token, reading({ slot: 'after_breakfast', value: 600 }))).status,
    ).toBe(201);
  });

  it('updates, avoids self-duplicate, and enforces slot conflicts', async () => {
    setTodayForTests(TODAY);
    const { token } = await registerUser();

    const created = await createReading(token, reading());
    const id = created.body.data.id;

    const same = await request(app)
      .put(`/api/readings/${id}`)
      .set(authHeader(token))
      .send(reading({ value: 99 }));
    expect(same.status).toBe(200);
    expect(same.body.data.value).toBe(99);

    await createReading(token, reading({ slot: 'after_lunch', value: 130 }));
    const conflict = await request(app)
      .put(`/api/readings/${id}`)
      .set(authHeader(token))
      .send(reading({ slot: 'after_lunch', value: 95 }));
    expect(conflict.status).toBe(409);
    expect(conflict.body.error.code).toBe('DUPLICATE_SLOT');
  });

  it('rejects edit onto a date that already has 4 readings', async () => {
    setTodayForTests(TODAY);
    const otherDay = '2026-10-14';
    const { token } = await registerUser();

    const lone = await createReading(token, reading({ date: otherDay }));
    const slots = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'];
    for (const slot of slots) {
      await createReading(token, reading({ slot, value: 100 }));
    }

    const move = await request(app)
      .put(`/api/readings/${lone.body.data.id}`)
      .set(authHeader(token))
      .send(reading({ date: TODAY, slot: 'morning', value: 90 }));
    expect(move.status).toBe(409);
    expect(move.body.error.message).toBe('You can add only 4 readings per day.');
  });

  it('deletes and allows re-adding the same slot', async () => {
    setTodayForTests(TODAY);
    const { token } = await registerUser();
    const created = await createReading(token, reading());
    const id = created.body.data.id;

    const del = await request(app).delete(`/api/readings/${id}`).set(authHeader(token));
    expect(del.status).toBe(204);

    const again = await createReading(token, reading());
    expect(again.status).toBe(201);
  });

  it('isolates users with 404 on other users readings', async () => {
    setTodayForTests(TODAY);
    const a = await registerUser();
    const b = await registerUser();
    const created = await createReading(a.token, reading());

    expect(
      (await request(app).get(`/api/readings/${created.body.data.id}`).set(authHeader(b.token)))
        .status,
    ).toBe(404);

    expect(
      (
        await request(app)
          .put(`/api/readings/${created.body.data.id}`)
          .set(authHeader(b.token))
          .send(reading())
      ).status,
    ).toBe(404);

    expect(
      (await request(app).delete(`/api/readings/${created.body.data.id}`).set(authHeader(b.token)))
        .status,
    ).toBe(404);
  });
});
