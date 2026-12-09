import { describe, expect, it } from 'vitest';
import { readResetLink, withoutLinkParams } from './utils.js';

describe('readResetLink', () => {
  it('reads the token of a valid link', () => {
    expect(readResetLink(new URLSearchParams('token=abc'))).toEqual({
      token: 'abc',
      hasFailed: false,
    });
  });

  it.each([['error=INVALID_TOKEN'], ['token=abc&error=INVALID_TOKEN'], ['error=']])(
    'reads a failed link for %j, without its token',
    (search) => {
      expect(readResetLink(new URLSearchParams(search))).toEqual({ token: null, hasFailed: true });
    }
  );

  it.each([[''], ['token='], ['onglet=inscription']])('reads no link for %j', (search) => {
    expect(readResetLink(new URLSearchParams(search))).toEqual({ token: null, hasFailed: false });
  });

  it('reads no link without parameters', () => {
    expect(readResetLink(null)).toEqual({ token: null, hasFailed: false });
    expect(readResetLink(undefined)).toEqual({ token: null, hasFailed: false });
  });
});

describe('withoutLinkParams', () => {
  it('takes out the token and the error, and keeps the tab', () => {
    const searchParams = new URLSearchParams('token=abc&error=X&onglet=inscription');

    expect(withoutLinkParams(searchParams).toString()).toBe('onglet=inscription');
    expect(searchParams.has('token')).toBe(true);
  });
});
