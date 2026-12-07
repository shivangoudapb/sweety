import { describe, expect, it } from 'vitest';
import {
  dailyRange,
  monthToDateRange,
  previousMonthRange,
} from '../src/utils/dates.js';

describe('date range helpers', () => {
  it('matches the brief example for 15 Oct 2026', () => {
    expect(dailyRange('2026-10-15')).toEqual({ from: '2026-10-15', to: '2026-10-15' });
    expect(monthToDateRange('2026-10-15')).toEqual({ from: '2026-10-01', to: '2026-10-15' });
    expect(previousMonthRange('2026-10-15')).toEqual({ from: '2026-09-01', to: '2026-09-30' });
  });

  it('handles the 1st of the month for month-to-date', () => {
    expect(monthToDateRange('2026-03-01')).toEqual({ from: '2026-03-01', to: '2026-03-01' });
  });

  it('rolls January previous month to December prior year', () => {
    expect(previousMonthRange('2026-01-15')).toEqual({ from: '2025-12-01', to: '2025-12-31' });
  });

  it('handles February in leap and non-leap years', () => {
    expect(previousMonthRange('2024-03-10')).toEqual({ from: '2024-02-01', to: '2024-02-29' });
    expect(previousMonthRange('2023-03-10')).toEqual({ from: '2023-02-01', to: '2023-02-28' });
  });

  it('handles 30- and 31-day months', () => {
    expect(previousMonthRange('2026-05-01')).toEqual({ from: '2026-04-01', to: '2026-04-30' });
    expect(previousMonthRange('2026-08-01')).toEqual({ from: '2026-07-01', to: '2026-07-31' });
  });
});