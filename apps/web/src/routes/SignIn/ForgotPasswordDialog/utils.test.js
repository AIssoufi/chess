import { describe, expect, it } from 'vitest';
import { formatResendWait } from './utils.js';

/** The space that French typography puts between a number and its unit. */
const NO_BREAK_SPACE = String.fromCodePoint(0xa0);

describe('formatResendWait', () => {
  it.each([[60], [1]])('says the wait of %i s', (seconds) => {
    expect(formatResendWait(seconds)).toBe(` (possible dans ${seconds}${NO_BREAK_SPACE}s)`);
  });

  it.each([[0], [-1], [1.5], [Number.NaN], [null], ['60']])('says nothing for %j', (seconds) => {
    expect(formatResendWait(seconds)).toBe('');
  });
});
