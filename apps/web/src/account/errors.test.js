import { describe, expect, it } from 'vitest';
import { AccountRequestError } from './errors.js';

describe('AccountRequestError', () => {
  it('keeps the code, the status and the wait of the rate limit', () => {
    const error = new AccountRequestError({ code: 'PSEUDO_TAKEN', status: 409, retryAfterS: 30 });

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('AccountRequestError');
    expect(error.message).toBe('The request of the accounts failed: PSEUDO_TAKEN.');
    expect([error.code, error.status, error.retryAfterS]).toEqual(['PSEUDO_TAKEN', 409, 30]);
  });

  it('has no status and no wait when the request never got an answer', () => {
    const error = new AccountRequestError({ code: 'NETWORK_ERROR' });

    expect([error.status, error.retryAfterS]).toEqual([null, null]);
  });
});
