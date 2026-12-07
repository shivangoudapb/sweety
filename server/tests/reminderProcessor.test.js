import { afterEach, describe, expect, it } from 'vitest';
import { runDailyReminderScan } from '../src/jobs/reminderProcessor.js';
import { setTodayForTests } from '../src/utils/dates.js';
import { createReading, registerUser } from './helpers.js';

const DAY = '2026-11-10';
const OTHER_DAY = '2026-11-09';

describe('runDailyReminderScan', () => {
  afterEach(() => {
    setTodayForTests(null);
  });

  it('logs users with 0, 2, or 3 readings on the scan date', async () => {
    setTodayForTests(DAY);
    const empty = await registerUser();
    const two = await registerUser();
    const three = await registerUser();

    await createReading(two.token, { date: DAY, slot: 'morning', value: 100 });
    await createReading(two.token, { date: DAY, slot: 'after_breakfast', value: 110 });

    await createReading(three.token, { date: DAY, slot: 'morning', value: 90 });
    await createReading(three.token, { date: DAY, slot: 'after_breakfast', value: 95 });
    await createReading(three.token, { date: DAY, slot: 'after_lunch', value: 100 });

    const lines = [];
    const count = await runDailyReminderScan({
      date: DAY,
      log: (line) => lines.push(JSON.parse(line)),
    });

    expect(count).toBe(3);
    const byUser = Object.fromEntries(lines.map((l) => [l.userId, l.readings]));
    expect(byUser[empty.user.id]).toBe('0/4');
    expect(byUser[two.user.id]).toBe('2/4');
    expect(byUser[three.user.id]).toBe('3/4');
    for (const entry of lines) {
      expect(entry.event).toBe('reminder_log');
      expect(entry.date).toBe(DAY);
    }
  });

  it('skips users with four readings on the scan date', async () => {
    setTodayForTests(DAY);
    const complete = await registerUser();
    await createReading(complete.token, { date: DAY, slot: 'morning', value: 100 });
    await createReading(complete.token, { date: DAY, slot: 'after_breakfast', value: 110 });
    await createReading(complete.token, { date: DAY, slot: 'after_lunch', value: 120 });
    await createReading(complete.token, { date: DAY, slot: 'after_dinner', value: 130 });

    const incomplete = await registerUser();
    await createReading(incomplete.token, { date: DAY, slot: 'morning', value: 99 });

    const lines = [];
    const count = await runDailyReminderScan({
      date: DAY,
      log: (line) => lines.push(JSON.parse(line)),
    });

    expect(count).toBe(1);
    expect(lines[0].userId).toBe(incomplete.user.id);
    expect(lines.some((l) => l.userId === complete.user.id)).toBe(false);
  });

  it('ignores readings on other days when counting for today', async () => {
    setTodayForTests(DAY);
    const user = await registerUser();
    await createReading(user.token, { date: OTHER_DAY, slot: 'morning', value: 100 });
    await createReading(user.token, { date: OTHER_DAY, slot: 'after_breakfast', value: 110 });
    await createReading(user.token, { date: OTHER_DAY, slot: 'after_lunch', value: 120 });
    await createReading(user.token, { date: OTHER_DAY, slot: 'after_dinner', value: 130 });

    const lines = [];
    const count = await runDailyReminderScan({
      date: DAY,
      log: (line) => lines.push(JSON.parse(line)),
    });

    expect(count).toBe(1);
    expect(lines[0].userId).toBe(user.user.id);
    expect(lines[0].readings).toBe('0/4');
  });
});
