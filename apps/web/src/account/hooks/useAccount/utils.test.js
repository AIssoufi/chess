import { describe, expect, it } from 'vitest';
import { getAccountState } from './utils.js';

/** An account as `GET /api/me` gives it. */
const ACCOUNT = Object.freeze({ id: 'user-1', email: 'adam@exemple.fr', pseudo: 'Issoufi' });

describe('getAccountState', () => {
  it('names a player signed in, with the account', () => {
    expect(getAccountState({ isSignedIn: true, data: ACCOUNT })).toEqual({
      status: 'signedIn',
      account: ACCOUNT,
    });
  });

  it('waits for the API while it has not answered', () => {
    expect(getAccountState({ isSignedIn: true, data: undefined })).toEqual({
      status: 'pending',
      account: null,
    });
  });

  it.each([
    ['a session that the API does not know', { isSignedIn: true, data: null }],
    ['a browser without a session', { isSignedIn: false, data: ACCOUNT }],
    ['a value of the session that is not true', { isSignedIn: 'true', data: ACCOUNT }],
  ])('names a visitor for %s', (_case, params) => {
    expect(getAccountState(params)).toEqual({ status: 'visitor', account: null });
  });

  it.each([['text'], [42], [true]])('keeps waiting for an answer %j that is no account', (data) => {
    expect(getAccountState({ isSignedIn: true, data }).status).toBe('pending');
  });
});
