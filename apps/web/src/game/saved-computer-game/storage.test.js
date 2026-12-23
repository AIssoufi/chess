import { afterEach, describe, expect, it, vi } from 'vitest';
import { readSavedGame, saveGame } from '../saved-game/storage.js';
import { SAVED_COMPUTER_GAME_KEY } from './constants.js';
import {
  clearSavedComputerGame,
  hasSavedComputerGame,
  readSavedComputerGame,
  saveComputerGame,
} from './storage.js';

const GAME = Object.freeze({ level: 3, playerColor: 'black', moves: ['e2e4'], isResigned: false });

/** Refuses the access to the storage, as a browser that blocks cookies does. */
function throwSecurityError() {
  throw new DOMException('The operation is insecure.', 'SecurityError');
}

/** A storage whose every method throws. */
const BLOCKED_STORAGE = Object.freeze({
  getItem: throwSecurityError,
  setItem: throwSecurityError,
  removeItem: throwSecurityError,
});

describe('saved computer game storage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('keeps the game and reads it back, resigned or not', () => {
    saveComputerGame({ level: 3, playerColor: 'black', moves: ['e2e4'] });
    expect(readSavedComputerGame()).toEqual(GAME);

    saveComputerGame({ ...GAME, isResigned: true });
    expect(readSavedComputerGame()).toEqual({ ...GAME, isResigned: true });
    expect(hasSavedComputerGame()).toBe(true);
  });

  it('finds nothing when nothing is kept', () => {
    expect(readSavedComputerGame()).toBeNull();
    expect(hasSavedComputerGame()).toBe(false);
  });

  it('tells a text that is no game from nothing', () => {
    localStorage.setItem(SAVED_COMPUTER_GAME_KEY, '');

    expect(readSavedComputerGame()).toBeNull();
    expect(hasSavedComputerGame()).toBe(true);
  });

  it('keeps the local game and the game against the computer apart', () => {
    saveGame({ moves: ['d2d4'] });
    saveComputerGame(GAME);
    expect(readSavedGame().moves).toEqual(['d2d4']);
    expect(readSavedComputerGame().moves).toEqual(['e2e4']);

    clearSavedComputerGame();

    expect(hasSavedComputerGame()).toBe(false);
    expect(readSavedGame().moves).toEqual(['d2d4']);
  });

  it.each([
    ['refuses the access', BLOCKED_STORAGE],
    ['is missing', undefined],
  ])('goes on without keeping anything when the storage %s', (_case, storage) => {
    vi.stubGlobal('localStorage', storage);

    expect(() => saveComputerGame(GAME)).not.toThrow();
    expect(() => clearSavedComputerGame()).not.toThrow();
    expect(readSavedComputerGame()).toBeNull();
    expect(hasSavedComputerGame()).toBe(false);
  });
});
