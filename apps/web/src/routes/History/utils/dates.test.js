import { describe, expect, it } from 'vitest';
import { formatDay } from './dates.js';

/** The present moment of the tests: 26 December 2026 at 09:00, in the time zone of the device. */
const NOW = new Date(2026, 11, 26, 9).getTime();

/** Words the day of a moment given in the time zone of the device. */
function format({ end, now = NOW }) {
  return formatDay({ endedAt: end.toISOString(), now });
}

describe('formatDay', () => {
  it.each([
    ['the first minute of today', new Date(2026, 11, 26, 0, 0), 'Aujourd’hui'],
    ['later today, as with a clock behind', new Date(2026, 11, 26, 23, 59), 'Aujourd’hui'],
    ['the last minute of yesterday', new Date(2026, 11, 25, 23, 59), 'Hier'],
    ['the first minute of yesterday', new Date(2026, 11, 25, 0, 0), 'Hier'],
    ['the day before', new Date(2026, 11, 24, 23, 59), '24 déc.'],
    ['the first day of the year', new Date(2026, 0, 1, 12), '1 janv.'],
    ['the same day of another year', new Date(2025, 11, 26, 9), '26 déc. 2025'],
    ['tomorrow, as with a clock behind', new Date(2026, 11, 27, 0, 0), '27 déc.'],
  ])('words %s', (_case, end, day) => {
    expect(format({ end })).toBe(day);
  });

  it('finds yesterday across a change of year', () => {
    const now = new Date(2027, 0, 1, 8).getTime();

    expect(format({ end: new Date(2026, 11, 31, 22), now })).toBe('Hier');
    expect(format({ end: new Date(2026, 11, 30, 22), now })).toBe('30 déc. 2026');
  });

  it.each([['hier'], [''], [undefined], [Number.NaN], [{}]])(
    'gives nothing for %o, which is no date',
    (endedAt) => {
      expect(formatDay({ endedAt, now: NOW })).toBe('');
    }
  );
});
