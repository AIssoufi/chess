import { afterEach, describe, expect, it, vi } from 'vitest';
import { SAVED_GAME_KEY } from './constants.js';
import { clearSavedGame, readSavedGame, saveGame } from './storage.js';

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
    saveGame({ moves: ['e2e4', 'e7e5'] });

    expect(localStorage.getItem(SAVED_GAME_KEY)).toBe('{"version":1,"moves":["e2e4","e7e5"]}');
    expect(readSavedGame()).toEqual({
      moves: ['e2e4', 'e7e5'],
      isDrawAgreed: false,
      isResigned: false,
    });
  });

  it('keeps the draw that the players agreed to', () => {
    saveGame({ moves: ['e2e4'], isDrawAgreed: true });

    expect(readSavedGame()).toEqual({ moves: ['e2e4'], isDrawAgreed: true, isResigned: false });
  });

  it('keeps the resignation of the side to play', () => {
    saveGame({ moves: ['e2e4'], isResigned: true });

    expect(localStorage.getItem(SAVED_GAME_KEY)).toBe(
      '{"version":1,"moves":["e2e4"],"isResigned":true}'
    );
    expect(readSavedGame()).toEqual({ moves: ['e2e4'], isDrawAgreed: false, isResigned: true });
  });

  it('reads nothing when nothing is kept, or something unreadable is', () => {
    expect(readSavedGame()).toBeNull();

    localStorage.setItem(SAVED_GAME_KEY, 'not json');

    expect(readSavedGame()).toBeNull();
  });

  it('forgets the game', () => {
    saveGame({ moves: ['e2e4'] });

    clearSavedGame();

    expect(localStorage.getItem(SAVED_GAME_KEY)).toBeNull();
  });

  it('reads nothing from a storage that refuses the access, even with a game kept', () => {
    saveGame({ moves: ['e2e4'] });
    blockStorage();

    expect(readSavedGame()).toBeNull();
  });

  it('goes on without saving when the storage is full or refused', () => {
    blockStorage();

    expect(() => saveGame({ moves: ['e2e4'] })).not.toThrow();
    expect(() => clearSavedGame()).not.toThrow();
  });

  it('reads, saves and forgets nothing without a storage', () => {
    vi.stubGlobal('localStorage', undefined);

    expect(readSavedGame()).toBeNull();
    expect(() => saveGame({ moves: ['e2e4'] })).not.toThrow();
    expect(() => clearSavedGame()).not.toThrow();
  });
});
