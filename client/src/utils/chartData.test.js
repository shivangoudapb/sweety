/**
 * @vitest-environment node
 */
import { describe, expect, it } from 'vitest';
import { eachIsoDate, hasAnyChartValue, readingsToChartPoints } from './chartData.js';

describe('readingsToChartPoints', () => {
  it('fills every day in the range with nulls for missing slots', () => {
    const points = readingsToChartPoints([{ date: '2025-12-02', slot: 'morning', value: 110 }], {
      from: '2025-12-01',
      to: '2025-12-03',
    });
    expect(points).toHaveLength(3);
    expect(points[0].iso).toBe('2025-12-01');
    expect(points[0].morning).toBeNull();
    expect(points[1].morning).toBe(110);
    expect(points[1].after_breakfast).toBeNull();
    expect(points[2].iso).toBe('2025-12-03');
  });

  it('keeps separate values per slot on the same day', () => {
    const points = readingsToChartPoints(
      [
        { date: '2025-12-05', slot: 'morning', value: 95 },
        { date: '2025-12-05', slot: 'after_dinner', value: 140 },
      ],
      { from: '2025-12-05', to: '2025-12-05' },
    );
    expect(points).toHaveLength(1);
    expect(points[0].morning).toBe(95);
    expect(points[0].after_dinner).toBe(140);
    expect(points[0].after_lunch).toBeNull();
  });

  it('does not break when a day in the middle has no readings', () => {
    const from = '2025-12-01';
    const to = '2025-12-05';
    const points = readingsToChartPoints(
      [
        { date: '2025-12-01', slot: 'morning', value: 100 },
        { date: '2025-12-05', slot: 'morning', value: 102 },
      ],
      { from, to },
    );
    expect(eachIsoDate(from, to)).toHaveLength(5);
    expect(points[3].iso).toBe('2025-12-04');
    expect(points[3].morning).toBeNull();
    expect(hasAnyChartValue(points)).toBe(true);
  });

  it('reports no values when readings array is empty', () => {
    const points = readingsToChartPoints([], { from: '2025-12-01', to: '2025-12-02' });
    expect(hasAnyChartValue(points)).toBe(false);
  });
});
