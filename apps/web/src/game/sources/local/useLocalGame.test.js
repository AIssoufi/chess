import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SAVED_GAME_KEY } from '../../saved-game/constants.js';
import { serializeSavedGame } from '../../saved-game/utils.js';
import { BEFORE_PROMOTION, FOOLS_MATE } from '../../test-utils.js';
import { useLocalGame } from './useLocalGame.js';

/** Reads the moves that `localStorage` keeps, as UCI. */
function readKeptMoves() {
  return JSON.parse(localStorage.getItem(SAVED_GAME_KEY))?.moves ?? null;
}

describe('useLocalGame', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('starts a new game for two players on one screen', () => {
    const { result } = renderHook(() => useLocalGame());

    expect(result.current).toMatchObject({
      title: 'Partie locale',
      timeControl: 'Sans limite',
      isOfflineCapable: false,
      settingsPath: null,
      perspective: 'white',
      players: { white: { name: 'Blancs' }, black: { name: 'Noirs' } },
      playableColor: 'white',
      status: { title: 'Aux blancs de jouer', detail: null },
      ending: null,
      canFlipEachTurn: true,
    });
    expect(result.current.view.moves).toEqual([]);
  });

  it('plays a legal move, hands the turn over and keeps the game', () => {
    const { result } = renderHook(() => useLocalGame());

    let isPlayed;
    act(() => {
      isPlayed = result.current.play({ from: 'e2', to: 'e4' });
    });

    expect(isPlayed).toBe(true);
    expect(result.current.view.lastMove).toMatchObject({ notation: 'e4' });
    expect(result.current.playableColor).toBe('black');
    expect(readKeptMoves()).toEqual(['e2e4']);
  });

  it('refuses an illegal move and keeps nothing', () => {
    const { result } = renderHook(() => useLocalGame());

    let isPlayed;
    act(() => {
      isPlayed = result.current.play({ from: 'e2', to: 'e5' });
    });

    expect(isPlayed).toBe(false);
    expect(result.current.view.moves).toEqual([]);
    expect(readKeptMoves()).toBeNull();
  });

  it('plays a promotion with its new piece', () => {
    localStorage.setItem(SAVED_GAME_KEY, serializeSavedGame(BEFORE_PROMOTION));
    const { result } = renderHook(() => useLocalGame());

    act(() => {
      result.current.play({ from: 'b7', to: 'b8', promotion: 'rook' });
    });

    expect(result.current.view.pieces.b8).toEqual({ type: 'rook', color: 'white' });
    expect(readKeptMoves().at(-1)).toBe('b7b8r');
  });

  it('finds the game in progress after a reload', () => {
    localStorage.setItem(SAVED_GAME_KEY, serializeSavedGame(['e2e4', 'e7e5']));

    const { result } = renderHook(() => useLocalGame());

    expect(result.current.view.moves.map(({ notation }) => notation)).toEqual(['e4', 'e5']);
    expect(result.current.playableColor).toBe('white');
  });

  it('finds a finished game with its result, and no side may move', () => {
    localStorage.setItem(SAVED_GAME_KEY, serializeSavedGame(FOOLS_MATE));

    const { result } = renderHook(() => useLocalGame());

    expect(result.current.ending).toMatchObject({ title: 'Les noirs gagnent', isWin: true });
    expect(result.current.status).toEqual({ title: 'Les noirs gagnent', detail: null });
    expect(result.current.playableColor).toBeNull();
  });

  it.each([
    ['an unreadable text', 'not json'],
    ['illegal moves', serializeSavedGame(['e2e5'])],
  ])('starts a new game over %s', (_case, text) => {
    localStorage.setItem(SAVED_GAME_KEY, text);

    const { result } = renderHook(() => useLocalGame());

    expect(result.current.view.moves).toEqual([]);
  });

  it('starts a new game and forgets the one kept', () => {
    localStorage.setItem(SAVED_GAME_KEY, serializeSavedGame(['e2e4']));
    const { result } = renderHook(() => useLocalGame());

    act(() => {
      result.current.startNewGame();
    });

    expect(result.current.view.moves).toEqual([]);
    expect(result.current.playableColor).toBe('white');
    expect(localStorage.getItem(SAVED_GAME_KEY)).toBeNull();
  });
});
