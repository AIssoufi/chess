import { describe, expect, it } from 'vitest';
import { hasTarget } from './utils.js';

describe('hasTarget', () => {
  it.each(['#cookies', '#a', '#vos-droits'])('reads %s as a target', (hash) => {
    expect(hasTarget(hash)).toBe(true);
  });

  it.each([
    ['an address without a fragment', ''],
    ['a # alone', '#'],
    ['a value without its #', 'cookies'],
    ['undefined', undefined],
    ['null', null],
    ['a number', 1],
    ['an object', { hash: '#cookies' }],
  ])('reads %s as no target', (_case, hash) => {
    expect(hasTarget(hash)).toBe(false);
  });
});
