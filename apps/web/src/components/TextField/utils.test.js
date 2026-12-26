import { describe, expect, it } from 'vitest';
import { getInputClassName, isMessage } from './utils.js';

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

describe('isMessage', () => {
  it('takes a text', () => {
    expect(isMessage('Ce pseudo est déjà pris.')).toBe(true);
  });

  it.each([[''], [null], [undefined], [42], [true], [['Ce pseudo est déjà pris.']]])(
    'refuses %j, which is no text to show',
    (value) => {
      expect(isMessage(value)).toBe(false);
    }
  );
});
