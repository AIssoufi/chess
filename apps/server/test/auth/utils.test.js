import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import {
  clearFields,
  hasLettersAndDigits,
  isAuthPath,
  readAccountSettings,
} from '../../src/auth/utils.js';

describe('readAccountSettings', () => {
  it('reads the database, the secret, the key and the sender of Resend and the Durable Objects', () => {
    expect(readAccountSettings(env)).toEqual({
      db: env.DB,
      secret: env.BETTER_AUTH_SECRET,
      resendApiKey: env.RESEND_API_KEY,
      emailFrom: env.EMAIL_FROM,
      passwordHasher: env.PASSWORD_HASHER,
      gameReferee: env.GAME_REFEREE,
    });
  });

  it.each([
    ['DB'],
    ['BETTER_AUTH_SECRET'],
    ['RESEND_API_KEY'],
    ['EMAIL_FROM'],
    ['PASSWORD_HASHER'],
    ['GAME_REFEREE'],
  ])('gives null without %s', (binding) => {
    expect(readAccountSettings({ ...env, [binding]: undefined })).toBeNull();
  });

  it.each([[''], ['   '], [42], [null]])('gives null with the secret %j', (secret) => {
    expect(readAccountSettings({ ...env, BETTER_AUTH_SECRET: secret })).toBeNull();
  });

  it.each([[undefined], [null], [{}]])('gives null for the bindings %j', (bindings) => {
    expect(readAccountSettings(bindings)).toBeNull();
  });
});

describe('isAuthPath', () => {
  it.each([['/api/auth'], ['/api/auth/'], ['/api/auth/sign-in/email'], ['/api/auth/verify-email']])(
    '%s belongs to Better Auth',
    (pathname) => {
      expect(isAuthPath(pathname)).toBe(true);
    }
  );

  it.each([['/api/authors'], ['/api/me'], ['/auth'], ['/'], ['']])('%j does not', (pathname) => {
    expect(isAuthPath(pathname)).toBe(false);
  });
});

describe('hasLettersAndDigits', () => {
  it.each([['echecs2026'], ['2026echecs'], ['Échecs_2026'], ['a1']])('accepts %j', (password) => {
    expect(hasLettersAndDigits(password)).toBe(true);
  });

  it.each([['echecsetmat'], ['2026202620'], ['!!!!------'], ['']])('refuses %j', (password) => {
    expect(hasLettersAndDigits(password)).toBe(false);
  });
});

describe('clearFields', () => {
  it('gives null for each field', () => {
    expect(clearFields(['ipAddress', 'userAgent'])).toEqual({ ipAddress: null, userAgent: null });
  });

  it('gives an empty object for no field', () => {
    expect(clearFields([])).toEqual({});
  });
});
