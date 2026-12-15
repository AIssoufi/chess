import { describe, expect, it } from 'vitest';
import { getSecondsLeft } from './utils.js';

describe('getSecondsLeft', () => {
  it.each([
    [60_000, 0, 60],
    [60_000, 500, 60],
    [60_000, 59_001, 1],
    [60_000, 59_999, 1],
  ])('rounds up the time until %i from %i to %i seconds', (endsAt, now, seconds) => {
    expect(getSecondsLeft({ endsAt, now })).toBe(seconds);
  });

  it.each([
    [60_000, 60_000],
    [60_000, 70_000],
    [null, 0],
    [Number.NaN, 0],
    [60_000, Number.NaN],
    [undefined, undefined],
  ])('gives 0 once it is over or before it starts, for %j and %j', (endsAt, now) => {
    expect(getSecondsLeft({ endsAt, now })).toBe(0);
  });
});
