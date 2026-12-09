import { describe, expect, it } from 'vitest';
import { getInputClassName } from './utils.js';

describe('getInputClassName', () => {
  it('gives the error class to an invalid input', () => {
    expect(getInputClassName({ isInvalid: true })).toBe(
      'ec-input ec-input--error text-field__input'
    );
  });

  it.each([[{ isInvalid: false }], [{ isInvalid: 'true' }], [{}], [undefined]])(
    'gives the plain input for %j',
    (params) => {
      expect(getInputClassName(params)).toBe('ec-input text-field__input');
    }
  );
});
