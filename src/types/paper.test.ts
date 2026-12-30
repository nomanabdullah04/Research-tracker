import { describe, expect, it } from 'vitest';
import { todayIsoDate, todayLocalDate } from './paper';

describe('paper local date helper', () => {
  it('formats local calendar date rather than UTC date', () => {
    const fakeLocalDate = {
      getFullYear: () => 2026,
      getMonth: () => 11, // December (0-indexed)
      getDate: () => 31,
      toISOString: () => '2026-12-30T18:30:00.000Z',
    } as unknown as Date;

    expect(todayLocalDate(fakeLocalDate)).toBe('2026-12-31');
  });

  it('matches current local year/month/day in YYYY-MM-DD format', () => {
    const now = new Date();
    const expected = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    expect(todayIsoDate()).toBe(expected);
  });
});
