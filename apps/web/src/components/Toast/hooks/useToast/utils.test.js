import { describe, expect, it } from 'vitest';
import { getToastDurationMs } from './utils.js';

describe('getToastDurationMs', () => {
  it('takes the time asked for the toast', () => {
    expect(getToastDurationMs({ requestedMs: 6000, defaultMs: 3000 })).toBe(6000);
  });

  it('takes the smallest time above 0', () => {
    expect(getToastDurationMs({ requestedMs: 0.5, defaultMs: 3000 })).toBe(0.5);
  });

  it.each([0, -1, NaN, Infinity, '6000', null, undefined])(
    'takes the time of the screen for the time %j asked for the toast',
    (requestedMs) => {
      expect(getToastDurationMs({ requestedMs, defaultMs: 3000 })).toBe(3000);
    }
  );

  it.each([0, -1, NaN, Infinity, '3000', null, undefined])(
    'takes the 4 seconds of the design system when the screen gives %j',
    (defaultMs) => {
      expect(getToastDurationMs({ requestedMs: undefined, defaultMs })).toBe(4000);
    }
  );

  it('takes the 4 seconds of the design system without params', () => {
    expect(getToastDurationMs()).toBe(4000);
  });
});
