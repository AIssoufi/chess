import { describe, expect, it } from 'vitest';
import { readConfirmationResult, withoutConfirmationParams } from './utils.js';

describe('readConfirmationResult', () => {
  it('reads a confirmed address', () => {
    expect(readConfirmationResult(new URLSearchParams('adresse=confirmee'))).toBe('confirmed');
  });

  it.each([['adresse=confirmee&error=TOKEN_EXPIRED'], ['adresse=confirmee&error=']])(
    'reads a failed link for %j',
    (search) => {
      expect(readConfirmationResult(new URLSearchParams(search))).toBe('failed');
    }
  );

  it.each([[''], ['adresse=autre'], ['error=TOKEN_EXPIRED'], ['adresse=CONFIRMEE']])(
    'reads no link for %j',
    (search) => {
      expect(readConfirmationResult(new URLSearchParams(search))).toBe('none');
    }
  );

  it('reads no link without parameters', () => {
    expect(readConfirmationResult(null)).toBe('none');
    expect(readConfirmationResult(undefined)).toBe('none');
  });
});

describe('withoutConfirmationParams', () => {
  it('takes out the parameters of the link and keeps the others', () => {
    const searchParams = new URLSearchParams('adresse=confirmee&error=X&depuis=courriel');

    expect(withoutConfirmationParams(searchParams).toString()).toBe('depuis=courriel');
    expect(searchParams.has('adresse')).toBe(true);
  });
});
