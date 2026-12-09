import { describe, expect, it } from 'vitest';
import { isPlainObject } from '../../src/utils/objects.js';

describe('isPlainObject', () => {
  it.each([[{}], [{ pseudo: 'Ada' }], [Object.create(null)]])('accepts %j', (value) => {
    expect(isPlainObject(value)).toBe(true);
  });

  it.each([[null], [undefined], [[]], [['Ada']], ['Ada'], [42], [true], [Number.NaN]])(
    'refuses %j',
    (value) => {
      expect(isPlainObject(value)).toBe(false);
    }
  );
});
