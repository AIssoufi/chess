// @vitest-environment happy-dom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { SAVED_GAME_KEY } from '../app/js/saved-game/constants.js';
import { clearSavedMoves, readSavedMoves, saveMoves } from '../app/js/saved-game/storage.js';

/** The error of a page whose storage the browser refuses, as with blocked cookies. */
const SECURITY_ERROR = new DOMException('The operation is insecure.', 'SecurityError');

/** The error of a storage that has no room left. */
const QUOTA_ERROR = new DOMException('The quota has been exceeded.', 'QuotaExceededError');

/**
 * Replaces `localStorage` with a storage whose every method throws. A whole fake, rather than a
 * spy on `Storage.prototype`, since happy-dom binds the methods of `localStorage` once used.
 *
 * @param {DOMException} error The error that each method throws.
 * @returns {{ getItem: Function, setItem: Function, removeItem: Function }} The fake storage.
 */
function useFailingStorage(error) {
  const fail = () => {
    throw error;
  };
  const failingStorage = { getItem: vi.fn(fail), setItem: vi.fn(fail), removeItem: vi.fn(fail) };
  vi.spyOn(globalThis, 'localStorage', 'get').mockReturnValue(failingStorage);
  return failingStorage;
}

/** Makes reading `localStorage` itself throw, as a browser that refuses the storage does. */
function refuseStorage() {
  vi.spyOn(globalThis, 'localStorage', 'get').mockImplementation(() => {
    throw SECURITY_ERROR;
  });
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('saveMoves', () => {
  it('keeps the moves under the key of the saved game', () => {
    saveMoves(['e2e4', 'e7e5']);

    expect(localStorage.getItem(SAVED_GAME_KEY)).toBe('{"version":1,"moves":["e2e4","e7e5"]}');
  });

  it('replaces the moves kept before', () => {
    saveMoves(['e2e4']);

    saveMoves(['d2d4']);

    expect(readSavedMoves()).toEqual(['d2d4']);
  });

  it('keeps a value that is not a list of moves as a game without moves', () => {
    saveMoves(undefined);

    expect(readSavedMoves()).toEqual([]);
  });

  it('does not throw when the storage is full', () => {
    const failingStorage = useFailingStorage(QUOTA_ERROR);

    expect(() => saveMoves(['e2e4'])).not.toThrow();
    expect(failingStorage.setItem).toHaveBeenCalledOnce();
  });

  it('does not throw when the storage is refused', () => {
    refuseStorage();

    expect(() => saveMoves(['e2e4'])).not.toThrow();
  });
});

describe('readSavedMoves', () => {
  it('returns null when no game is kept', () => {
    expect(readSavedMoves()).toBeNull();
  });

  it('reads the moves that saveMoves kept', () => {
    saveMoves(['e2e4', 'e7e5']);

    expect(readSavedMoves()).toEqual(['e2e4', 'e7e5']);
  });

  it('returns null for an unreadable value', () => {
    localStorage.setItem(SAVED_GAME_KEY, '{"version":1,"moves":');

    expect(readSavedMoves()).toBeNull();
  });

  it('returns null when reading the storage throws', () => {
    useFailingStorage(SECURITY_ERROR);

    expect(readSavedMoves()).toBeNull();
  });

  it('returns null when the storage is refused', () => {
    refuseStorage();

    expect(readSavedMoves()).toBeNull();
  });
});

describe('clearSavedMoves', () => {
  it('forgets the saved game', () => {
    saveMoves(['e2e4']);

    clearSavedMoves();

    expect(localStorage.getItem(SAVED_GAME_KEY)).toBeNull();
  });

  it('leaves the other keys of the storage alone', () => {
    localStorage.setItem('ec-theme', 'light');
    saveMoves(['e2e4']);

    clearSavedMoves();

    expect(localStorage.getItem('ec-theme')).toBe('light');
  });

  it('does nothing when no game is kept', () => {
    expect(() => clearSavedMoves()).not.toThrow();
    expect(localStorage).toHaveLength(0);
  });

  it('does not throw when removing the game throws', () => {
    const failingStorage = useFailingStorage(SECURITY_ERROR);

    expect(() => clearSavedMoves()).not.toThrow();
    expect(failingStorage.removeItem).toHaveBeenCalledOnce();
  });

  it('does not throw when the storage is refused', () => {
    refuseStorage();

    expect(() => clearSavedMoves()).not.toThrow();
  });
});
