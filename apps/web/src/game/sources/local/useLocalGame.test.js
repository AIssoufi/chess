import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { isGameId } from '../../game-id/utils.js';
import { SAVED_GAME_KEY } from '../../saved-game/constants.js';
import { serializeSavedGame } from '../../saved-game/utils.js';
import { BEFORE_CASTLING, BEFORE_PROMOTION, FOOLS_MATE } from '../../test-utils.js';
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
      isOfflineCapable: true,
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
    localStorage.setItem(SAVED_GAME_KEY, serializeSavedGame({ moves: BEFORE_PROMOTION }));
    const { result } = renderHook(() => useLocalGame());

    act(() => {
      result.current.play({ from: 'b7', to: 'b8', promotion: 'rook' });
    });

    expect(result.current.view.pieces.b8).toEqual({ type: 'rook', color: 'white' });
    expect(readKeptMoves().at(-1)).toBe('b7b8r');
  });

  it('finds the game in progress after a reload', () => {
    localStorage.setItem(SAVED_GAME_KEY, serializeSavedGame({ moves: ['e2e4', 'e7e5'] }));

    const { result } = renderHook(() => useLocalGame());

    expect(result.current.view.moves.map(({ notation }) => notation)).toEqual(['e4', 'e5']);
    expect(result.current.playableColor).toBe('white');
  });

  it('finds a finished game with its result, and no side may move', () => {
    localStorage.setItem(SAVED_GAME_KEY, serializeSavedGame({ moves: FOOLS_MATE }));

    const { result } = renderHook(() => useLocalGame());

    expect(result.current.ending).toMatchObject({ title: 'Les noirs gagnent', isWin: true });
    expect(result.current.status).toEqual({ title: 'Les noirs gagnent', detail: null });
    expect(result.current.playableColor).toBeNull();
  });

  it.each([
    ['an unreadable text', 'not json'],
    ['illegal moves', serializeSavedGame({ moves: ['e2e5'] })],
  ])('starts a new game over %s', (_case, text) => {
    localStorage.setItem(SAVED_GAME_KEY, text);

    const { result } = renderHook(() => useLocalGame());

    expect(result.current.view.moves).toEqual([]);
  });

  it('starts a new game and forgets the one kept', () => {
    localStorage.setItem(SAVED_GAME_KEY, serializeSavedGame({ moves: ['e2e4'] }));
    const { result } = renderHook(() => useLocalGame());

    act(() => {
      result.current.startNewGame();
    });

    expect(result.current.view.moves).toEqual([]);
    expect(result.current.playableColor).toBe('white');
    expect(localStorage.getItem(SAVED_GAME_KEY)).toBeNull();
  });

  it('offers no undo before the first move, and a draw at once', () => {
    const { result } = renderHook(() => useLocalGame());

    expect(result.current).toMatchObject({ canUndo: false, canDeclareDraw: true });

    let isUndone;
    act(() => {
      isUndone = result.current.undo();
    });

    expect(isUndone).toBe(false);
    expect(readKeptMoves()).toBeNull();
  });

  it('takes back the last move, hands the turn back and keeps the game', () => {
    localStorage.setItem(SAVED_GAME_KEY, serializeSavedGame({ moves: ['e2e4', 'e7e5'] }));
    const { result } = renderHook(() => useLocalGame());
    expect(result.current.canUndo).toBe(true);

    let isUndone;
    act(() => {
      isUndone = result.current.undo();
    });

    expect(isUndone).toBe(true);
    expect(result.current.view.moves.map(({ notation }) => notation)).toEqual(['e4']);
    expect(result.current.view.pieces.e7).toEqual({ type: 'pawn', color: 'black' });
    expect(result.current.playableColor).toBe('black');
    expect(readKeptMoves()).toEqual(['e2e4']);
  });

  it('takes back every move down to the starting position, then plays on', () => {
    localStorage.setItem(SAVED_GAME_KEY, serializeSavedGame({ moves: ['e2e4'] }));
    const { result } = renderHook(() => useLocalGame());

    act(() => {
      result.current.undo();
    });

    expect(result.current.view.moves).toEqual([]);
    expect(result.current.canUndo).toBe(false);
    expect(readKeptMoves()).toEqual([]);

    act(() => {
      result.current.play({ from: 'd2', to: 'd4' });
    });

    expect(result.current.view.lastMove).toMatchObject({ ply: 1, notation: 'd4' });
    expect(readKeptMoves()).toEqual(['d2d4']);
  });

  it('takes back a promotion: the pawn comes back and the piece it took too', () => {
    localStorage.setItem(SAVED_GAME_KEY, serializeSavedGame({ moves: BEFORE_PROMOTION }));
    const { result } = renderHook(() => useLocalGame());
    act(() => {
      result.current.play({ from: 'b7', to: 'a8', promotion: 'queen' });
    });

    act(() => {
      result.current.undo();
    });

    expect(result.current.view.pieces.b7).toEqual({ type: 'pawn', color: 'white' });
    expect(result.current.view.pieces.a8).toEqual({ type: 'rook', color: 'black' });
    expect(result.current.playableColor).toBe('white');
    expect(readKeptMoves()).toEqual(BEFORE_PROMOTION);
  });

  it('takes back a castling: the king and the rook come back, and may castle again', () => {
    localStorage.setItem(SAVED_GAME_KEY, serializeSavedGame({ moves: BEFORE_CASTLING }));
    const { result } = renderHook(() => useLocalGame());
    act(() => {
      result.current.play({ from: 'e1', to: 'g1' });
    });

    act(() => {
      result.current.undo();
    });

    const { pieces, legalMoves } = result.current.view;
    expect(pieces.e1).toEqual({ type: 'king', color: 'white' });
    expect(pieces.h1).toEqual({ type: 'rook', color: 'white' });
    expect(pieces.g1).toBeUndefined();
    expect(pieces.f1).toBeUndefined();
    expect(legalMoves.e1).toEqual(expect.arrayContaining(['g1', 'c1']));
  });

  it('takes back no move of a finished game', () => {
    localStorage.setItem(SAVED_GAME_KEY, serializeSavedGame({ moves: FOOLS_MATE }));
    const { result } = renderHook(() => useLocalGame());
    expect(result.current).toMatchObject({ canUndo: false, canDeclareDraw: false });

    let isUndone;
    act(() => {
      isUndone = result.current.undo();
    });

    expect(isUndone).toBe(false);
    expect(result.current.view.moves).toHaveLength(FOOLS_MATE.length);
  });

  it('ends the game on a draw that the players agree to, and keeps it', () => {
    localStorage.setItem(SAVED_GAME_KEY, serializeSavedGame({ moves: ['e2e4'] }));
    const { result } = renderHook(() => useLocalGame());

    let isDeclared;
    act(() => {
      isDeclared = result.current.declareDraw();
    });

    expect(isDeclared).toBe(true);
    expect(result.current).toMatchObject({
      ending: { title: 'Nulle', subtitle: 'Partie nulle d’un commun accord.', isWin: false },
      status: { title: 'Nulle', detail: null },
      playableColor: null,
      canUndo: false,
      canDeclareDraw: false,
    });
    expect(result.current.view.outcome).toMatchObject({ outcome: 'draw', drawReason: 'agreement' });
    expect(JSON.parse(localStorage.getItem(SAVED_GAME_KEY))).toEqual({
      version: 1,
      id: result.current.id,
      moves: ['e2e4'],
      isDrawAgreed: true,
    });
  });

  it('plays no move and declares no other draw once the draw is agreed', () => {
    const { result } = renderHook(() => useLocalGame());
    act(() => {
      result.current.declareDraw();
    });

    let isPlayed;
    let isDeclared;
    act(() => {
      isPlayed = result.current.play({ from: 'e2', to: 'e4' });
      isDeclared = result.current.declareDraw();
    });

    expect(isPlayed).toBe(false);
    expect(isDeclared).toBe(false);
    expect(result.current.view.moves).toEqual([]);
    expect(readKeptMoves()).toEqual([]);
  });

  it('finds an agreed draw after a reload', () => {
    localStorage.setItem(
      SAVED_GAME_KEY,
      serializeSavedGame({ moves: ['e2e4', 'e7e5'], isDrawAgreed: true })
    );

    const { result } = renderHook(() => useLocalGame());

    expect(result.current.ending).toMatchObject({ title: 'Nulle', isWin: false });
    expect(result.current.playableColor).toBeNull();
    expect(result.current.view.moves).toHaveLength(2);
  });

  it('keeps the result of a game that the rules ended, even with a draw kept', () => {
    localStorage.setItem(
      SAVED_GAME_KEY,
      serializeSavedGame({ moves: FOOLS_MATE, isDrawAgreed: true })
    );

    const { result } = renderHook(() => useLocalGame());

    expect(result.current.ending).toMatchObject({ title: 'Les noirs gagnent', isWin: true });
  });

  it('starts a new game after an agreed draw, and forgets the draw', () => {
    const { result } = renderHook(() => useLocalGame());
    act(() => {
      result.current.declareDraw();
    });

    act(() => {
      result.current.startNewGame();
    });

    expect(result.current).toMatchObject({ ending: null, playableColor: 'white' });
    expect(localStorage.getItem(SAVED_GAME_KEY)).toBeNull();
  });

  it('offers the resignation of the side to play, with who gives up and who wins', () => {
    const { result } = renderHook(() => useLocalGame());

    expect(result.current.canResign).toBe(true);
    expect(result.current.resignationText).toBe(
      'Les blancs abandonnent et les noirs gagnent la partie.'
    );

    act(() => {
      result.current.play({ from: 'e2', to: 'e4' });
    });

    expect(result.current.resignationText).toBe(
      'Les noirs abandonnent et les blancs gagnent la partie.'
    );
  });

  it('ends the game on the resignation of white, before its first move, and keeps it', () => {
    const { result } = renderHook(() => useLocalGame());

    let isResigned;
    act(() => {
      isResigned = result.current.resign();
    });

    expect(isResigned).toBe(true);
    expect(result.current).toMatchObject({
      ending: {
        title: 'Les noirs gagnent',
        subtitle: 'Les blancs abandonnent au 1er coup.',
        isWin: true,
      },
      status: { title: 'Les noirs gagnent', detail: null },
      playableColor: null,
      canUndo: false,
      canDeclareDraw: false,
      canResign: false,
    });
    expect(result.current.view.outcome).toMatchObject({
      outcome: 'resignation',
      winner: 'black',
    });
    expect(JSON.parse(localStorage.getItem(SAVED_GAME_KEY))).toEqual({
      version: 1,
      id: result.current.id,
      moves: [],
      isResigned: true,
    });
  });

  it.each([
    ['white, at its 8th move', BEFORE_CASTLING, 'Les noirs gagnent', 'Les blancs abandonnent'],
    [
      'black, at its 8th move',
      [...BEFORE_CASTLING, 'e1g1'],
      'Les blancs gagnent',
      'Les noirs abandonnent',
    ],
  ])('ends the game on the resignation of %s', (_case, moves, title, resigning) => {
    localStorage.setItem(SAVED_GAME_KEY, serializeSavedGame({ moves }));
    const { result } = renderHook(() => useLocalGame());

    act(() => {
      result.current.resign();
    });

    expect(result.current.ending).toEqual({
      title,
      subtitle: `${resigning} au 8e coup.`,
      isWin: true,
    });
    expect(readKeptMoves()).toEqual([...moves]);
  });

  it('plays no move, declares no draw and takes no other resignation once resigned', () => {
    const { result } = renderHook(() => useLocalGame());
    act(() => {
      result.current.resign();
    });

    let isPlayed;
    let isDeclared;
    let isResigned;
    act(() => {
      isPlayed = result.current.play({ from: 'e2', to: 'e4' });
      isDeclared = result.current.declareDraw();
      isResigned = result.current.resign();
    });

    expect([isPlayed, isDeclared, isResigned]).toEqual([false, false, false]);
    expect(result.current.ending.title).toBe('Les noirs gagnent');
    expect(result.current.view.moves).toEqual([]);
  });

  it('takes no resignation in a game already over, by the rules or by a draw', () => {
    localStorage.setItem(SAVED_GAME_KEY, serializeSavedGame({ moves: FOOLS_MATE }));
    const { result } = renderHook(() => useLocalGame());

    let isResigned;
    act(() => {
      isResigned = result.current.resign();
    });

    expect(isResigned).toBe(false);
    expect(result.current.ending.subtitle).toBe('Échec et mat en 2 coups.');

    act(() => {
      result.current.startNewGame();
    });
    act(() => {
      result.current.declareDraw();
    });
    act(() => {
      isResigned = result.current.resign();
    });

    expect(isResigned).toBe(false);
    expect(result.current.ending.title).toBe('Nulle');
  });

  it('finds a resignation after a reload, and the side that gave up', () => {
    localStorage.setItem(
      SAVED_GAME_KEY,
      serializeSavedGame({ moves: ['e2e4', 'e7e5', 'g1f3'], isResigned: true })
    );

    const { result } = renderHook(() => useLocalGame());

    expect(result.current.ending).toEqual({
      title: 'Les blancs gagnent',
      subtitle: 'Les noirs abandonnent au 2e coup.',
      isWin: true,
    });
    expect(result.current.playableColor).toBeNull();
  });

  it('keeps the result of a game that the rules ended, even with a resignation kept', () => {
    localStorage.setItem(
      SAVED_GAME_KEY,
      serializeSavedGame({ moves: FOOLS_MATE, isResigned: true })
    );

    const { result } = renderHook(() => useLocalGame());

    expect(result.current.ending).toMatchObject({ subtitle: 'Échec et mat en 2 coups.' });
  });

  it('reads a kept game with a draw and a resignation as the draw', () => {
    localStorage.setItem(
      SAVED_GAME_KEY,
      serializeSavedGame({ moves: ['e2e4'], isDrawAgreed: true, isResigned: true })
    );

    const { result } = renderHook(() => useLocalGame());

    expect(result.current.ending.title).toBe('Nulle');
  });

  it('starts a new game after a resignation, and forgets it', () => {
    const { result } = renderHook(() => useLocalGame());
    act(() => {
      result.current.resign();
    });

    act(() => {
      result.current.startNewGame();
    });

    expect(result.current).toMatchObject({ ending: null, playableColor: 'white', canResign: true });
    expect(localStorage.getItem(SAVED_GAME_KEY)).toBeNull();
  });

  it('keeps the id of the game from its first move to its end, a reload included', () => {
    const { result, unmount } = renderHook(() => useLocalGame());
    const { id } = result.current;
    act(() => {
      result.current.play({ from: 'e2', to: 'e4' });
    });
    act(() => {
      result.current.play({ from: 'e7', to: 'e5' });
    });
    act(() => {
      result.current.undo();
    });
    expect(result.current.id).toBe(id);
    unmount();

    const { result: reloaded } = renderHook(() => useLocalGame());
    expect(reloaded.current.id).toBe(id);
    act(() => {
      reloaded.current.resign();
    });

    expect(reloaded.current.id).toBe(id);
    expect(JSON.parse(localStorage.getItem(SAVED_GAME_KEY)).id).toBe(id);
  });

  it('gives a new game another id', () => {
    const { result } = renderHook(() => useLocalGame());
    const { id } = result.current;

    act(() => {
      result.current.startNewGame();
    });

    expect(result.current.id).not.toBe(id);
  });

  it('gives an id to a game kept before the games had one', () => {
    localStorage.setItem(SAVED_GAME_KEY, '{"version":1,"moves":["e2e4"]}');

    const { result } = renderHook(() => useLocalGame());

    expect(isGameId(result.current.id)).toBe(true);
    expect(result.current.view.moves).toHaveLength(1);
  });
});
