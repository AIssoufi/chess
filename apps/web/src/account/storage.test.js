import { afterEach, describe, expect, it, vi } from 'vitest';
import { SIGNED_IN_STORAGE_KEY } from './constants.js';
import { readSignedIn, storeSignedIn } from './storage.js';

/** A storage that refuses every read and every write, as a browser with storage turned off. */
const REFUSING_STORAGE = Object.freeze({
  getItem: () => {
    throw new DOMException('Denied.', 'SecurityError');
  },
  setItem: () => {
    throw new DOMException('Full.', 'QuotaExceededError');
  },
  removeItem: () => {
    throw new DOMException('Denied.', 'SecurityError');
  },
});

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('readSignedIn', () => {
  it('reads a session from the hint of a sign-in', () => {
    localStorage.setItem(SIGNED_IN_STORAGE_KEY, 'true');

    expect(readSignedIn()).toBe(true);
  });

  it.each([
    ['without a hint', null],
    ['for another value', 'yes'],
    ['for an empty value', ''],
    ['for a value in capitals', 'TRUE'],
  ])('reads no session %s', (_case, value) => {
    if (value !== null) localStorage.setItem(SIGNED_IN_STORAGE_KEY, value);

    expect(readSignedIn()).toBe(false);
  });

  it('reads no session from a storage that refuses it, or that is missing', () => {
    vi.stubGlobal('localStorage', REFUSING_STORAGE);
    expect(readSignedIn()).toBe(false);

    vi.stubGlobal('localStorage', undefined);
    expect(readSignedIn()).toBe(false);
  });
});

describe('storeSignedIn', () => {
  it('keeps the hint of a session, then removes it at the sign-out', () => {
    expect(storeSignedIn(true)).toBe(true);
    expect(localStorage.getItem(SIGNED_IN_STORAGE_KEY)).toBe('true');

    expect(storeSignedIn(false)).toBe(true);
    expect(localStorage.getItem(SIGNED_IN_STORAGE_KEY)).toBeNull();
  });

  it.each([['true'], [1], [null], [undefined]])(
    'removes the hint for %s, which is not true',
    (value) => {
      localStorage.setItem(SIGNED_IN_STORAGE_KEY, 'true');

      storeSignedIn(value);

      expect(localStorage.getItem(SIGNED_IN_STORAGE_KEY)).toBeNull();
    }
  );

  it('tells that a storage that refuses it kept nothing', () => {
    vi.stubGlobal('localStorage', REFUSING_STORAGE);

    expect(storeSignedIn(true)).toBe(false);
    expect(storeSignedIn(false)).toBe(false);
  });
});
