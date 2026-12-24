import { describe, expect, it } from 'vitest';
import { AccountRequestError } from './errors.js';
import {
  formatTooManyRequests,
  getAccountErrorMessage,
  hasErrorCode,
  isOfAnotherSession,
  isSessionMissing,
  readErrorCode,
  readJsonBody,
  readRetryAfterS,
  toAccountRequestError,
} from './utils.js';

/** The space that French typography puts between a number and its unit. */
const NO_BREAK_SPACE = String.fromCodePoint(0xa0);

describe('readErrorCode', () => {
  it('reads the code that the API gives', () => {
    expect(readErrorCode({ status: 409, body: { code: 'PSEUDO_TAKEN' } })).toBe('PSEUDO_TAKEN');
  });

  it.each([
    [429, 'TOO_MANY_REQUESTS'],
    [401, 'UNAUTHORIZED'],
    [500, 'SERVER_ERROR'],
    [503, 'SERVER_ERROR'],
    [404, 'SERVER_ERROR'],
  ])('names a status %i without a code %s', (status, code) => {
    expect(readErrorCode({ status, body: { message: 'Too many requests.' } })).toBe(code);
  });

  it.each([[null], [undefined], ['text'], [{ code: '' }], [{ code: 42 }]])(
    'ignores a body %j without a code of text',
    (body) => {
      expect(readErrorCode({ status: 500, body })).toBe('SERVER_ERROR');
    }
  );
});

describe('readRetryAfterS', () => {
  it.each([
    ['900', 900],
    ['0', 0],
    ['12.2', 13],
    [' 60 ', 60],
  ])('reads %j seconds', (text, seconds) => {
    expect(readRetryAfterS(new Headers({ 'X-Retry-After': text }))).toBe(seconds);
  });

  it.each([['-1'], ['soon'], [''], ['  '], ['Infinity']])('ignores %j', (text) => {
    expect(readRetryAfterS(new Headers({ 'X-Retry-After': text }))).toBeNull();
  });

  it('gives nothing without the header or without headers', () => {
    expect(readRetryAfterS(new Headers())).toBeNull();
    expect(readRetryAfterS(null)).toBeNull();
    expect(readRetryAfterS({})).toBeNull();
  });
});

describe('readJsonBody', () => {
  it('reads a JSON body', async () => {
    expect(await readJsonBody(new Response('{"code":"X"}'))).toEqual({ code: 'X' });
  });

  it('gives null for an empty body or a body that is not JSON', async () => {
    expect(await readJsonBody(new Response(null, { status: 204 }))).toBeNull();
    expect(await readJsonBody(new Response('<html>'))).toBeNull();
  });
});

describe('toAccountRequestError', () => {
  it('keeps the code, the status and the wait of the answer', () => {
    const response = new Response(null, { status: 429, headers: { 'X-Retry-After': '120' } });

    const error = toAccountRequestError({ response, body: null });

    expect(error).toBeInstanceOf(AccountRequestError);
    expect([error.code, error.status, error.retryAfterS]).toEqual(['TOO_MANY_REQUESTS', 429, 120]);
  });
});

describe('hasErrorCode', () => {
  it('tells whether an error of the API has a code', () => {
    const error = new AccountRequestError({ code: 'PSEUDO_TAKEN' });

    expect(hasErrorCode({ error, code: 'PSEUDO_TAKEN' })).toBe(true);
    expect(hasErrorCode({ error, code: 'INVALID_PSEUDO' })).toBe(false);
  });

  it('is false for another error or none', () => {
    const error = Object.assign(new Error('Other.'), { code: 'PSEUDO_TAKEN' });

    expect(hasErrorCode({ error, code: 'PSEUDO_TAKEN' })).toBe(false);
    expect(hasErrorCode({ error: null, code: 'PSEUDO_TAKEN' })).toBe(false);
  });
});

describe('isSessionMissing', () => {
  it.each([
    [401, true],
    [400, false],
    [403, false],
    [null, false],
  ])('for the status %s is %s', (status, expected) => {
    const error = new AccountRequestError({ code: 'UNAUTHORIZED', status });

    expect(isSessionMissing(error)).toBe(expected);
  });

  it('is false for another error or none', () => {
    const error = Object.assign(new Error('Other.'), { status: 401 });

    expect(isSessionMissing(error)).toBe(false);
    expect(isSessionMissing(undefined)).toBe(false);
  });
});

describe('isOfAnotherSession', () => {
  it.each([
    ['a session that ended', { code: 'UNAUTHORIZED', status: 401 }, true],
    ['the session of another player', { code: 'OTHER_ACCOUNT', status: 409 }, true],
    ['another conflict', { code: 'PSEUDO_TAKEN', status: 409 }, false],
    ['an API that fails', { code: 'SERVER_ERROR', status: 503 }, false],
    ['no network', { code: 'NETWORK_ERROR', status: null }, false],
  ])('for %s is %s', (_case, params, expected) => {
    expect(isOfAnotherSession(new AccountRequestError(params))).toBe(expected);
  });

  it('is false for another error or none', () => {
    const error = Object.assign(new Error('Other.'), { code: 'OTHER_ACCOUNT', status: 401 });

    expect(isOfAnotherSession(error)).toBe(false);
    expect(isOfAnotherSession(undefined)).toBe(false);
  });
});

describe('formatTooManyRequests', () => {
  it.each([
    [1, 'minute', 1],
    [60, 'minute', 1],
    [61, 'minutes', 2],
    [900, 'minutes', 15],
  ])('rounds %i seconds up to the minute', (seconds, unit, minutes) => {
    expect(formatTooManyRequests(seconds)).toBe(
      `Trop d’essais. Réessayez dans ${minutes}${NO_BREAK_SPACE}${unit}.`
    );
  });

  it.each([[0], [-5], [Number.NaN], [Number.POSITIVE_INFINITY], [null], ['60']])(
    'says « quelques minutes » without a wait it can read, for %j',
    (seconds) => {
      expect(formatTooManyRequests(seconds)).toBe(
        'Trop d’essais. Réessayez dans quelques minutes.'
      );
    }
  );
});

describe('getAccountErrorMessage', () => {
  it.each([
    ['INVALID_EMAIL_OR_PASSWORD', 'Adresse e-mail ou mot de passe incorrect.'],
    ['INVALID_TOKEN', 'Ce lien a expiré ou a déjà servi. Demandez-en un nouveau.'],
    ['TOKEN_EXPIRED', 'Ce lien a expiré ou a déjà servi. Demandez-en un nouveau.'],
    ['NETWORK_ERROR', 'Pas de connexion internet. Vérifiez le réseau, puis réessayez.'],
    ['ACCOUNTS_UNAVAILABLE', 'Le serveur ne répond pas. Réessayez dans un instant.'],
    ['SERVER_ERROR', 'Le serveur ne répond pas. Réessayez dans un instant.'],
  ])('words %s', (code, message) => {
    expect(getAccountErrorMessage(new AccountRequestError({ code }))).toBe(message);
  });

  it('words the rate limit with its wait', () => {
    const error = new AccountRequestError({ code: 'TOO_MANY_REQUESTS', retryAfterS: 900 });

    expect(getAccountErrorMessage(error)).toBe(
      `Trop d’essais. Réessayez dans 15${NO_BREAK_SPACE}minutes.`
    );
  });

  it.each([[new Error('Boom.')], [null], [undefined]])('words %s as a server error', (error) => {
    expect(getAccountErrorMessage(error)).toBe(
      'Le serveur ne répond pas. Réessayez dans un instant.'
    );
  });
});
