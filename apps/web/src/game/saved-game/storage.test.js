import { afterEach, describe, expect, it, vi } from 'vitest';
import { SAVED_GAME_KEY } from './constants.js';
import { clearSavedMoves, readSavedMoves, saveMoves } from './storage.js';

/** Refuses the access to the storage, as a browser that blocks cookies does. */
function throwSecurityError() {
  throw new DOMException('The operation is insecure.', 'SecurityError');
}

/** Replaces `localStorage` with a storage whose every method throws. */
function blockStorage() {
  vi.stubGlobal('localStorage', {
    getItem: throwSecurityError,
    setItem: throwSecurityError,
    removeItem: throwSecurityError,
  });
}

describe('saved game storage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('keeps the moves under the key of the current page and reads them back', () => {
    saveMoves(['e2e4', 'e7e5']);

    expect(localStorage.getItem(SAVED_GAME_KEY)).toBe('{"version":1,"moves":["e2e4","e7e5"]}');
    expect(readSavedMoves()).toEqual(['e2e4', 'e7e5']);
  });

  it('reads nothing when nothing is kept, or something unreadable is', () => {
    expect(readSavedMoves()).toBeNull();

    localStorage.setItem(SAVED_GAME_KEY, 'not json');

    expect(readSavedMoves()).toBeNull();
  });

  it('forgets the game', () => {
    saveMoves(['e2e4']);

    clearSavedMoves();

    expect(localStorage.getItem(SAVED_GAME_KEY)).toBeNull();
  });

  it('reads nothing from a storage that refuses the access, even with a game kept', () => {
    saveMoves(['e2e4']);
    blockStorage();

    expect(readSavedMoves()).toBeNull();
  });

  it('goes on without saving when the storage is full or refused', () => {
    blockStorage();

    expect(() => saveMoves(['e2e4'])).not.toThrow();
    expect(() => clearSavedMoves()).not.toThrow();
  });

  it('reads, saves and forgets nothing without a storage', () => {
    vi.stubGlobal('localStorage', undefined);

    expect(readSavedMoves()).toBeNull();
    expect(() => saveMoves(['e2e4'])).not.toThrow();
    expect(() => clearSavedMoves()).not.toThrow();
  });
});
