import { parseUci } from '@chess/rules';
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { createFakeEngine } from '../../../engine/test-utils.js';
import { NBSP } from '../../labels/constants.js';
import { readSavedComputerGame } from '../../saved-computer-game/storage.js';
import { BEFORE_CASTLING, BEFORE_PROMOTION } from '../../test-utils.js';
import { replaySession } from '../utils.js';
import { useComputerGame } from './useComputerGame.js';

/**
 * Renders the source of a game against the computer on a fake engine.
 *
 * @param {object} [params]
 * @param {number} [params.level] The level of the computer.
 * @param {'white' | 'black'} [params.playerColor] The side of the player.
 * @param {readonly string[]} [params.keptMoves] The moves of a game to go on with, in UCI.
 * @returns The rendered hook, with the fake engine and its searches.
 */
function renderComputerGame({ level = 4, playerColor = 'white', keptMoves } = {}) {
  const kit = createFakeEngine();
  const rendered = renderHook((props) => useComputerGame(props), {
    initialProps: {
      level,
      playerColor,
      initialSession: keptMoves && replaySession({ moves: keptMoves }),
      startEngine: kit.startEngine,
    },
  });
  return { ...rendered, ...kit };
}

/**
 * Answers the last search of the engine with a move, and lets React show it.
 *
 * @param {object} params
 * @param {import('../../../engine/test-utils.js').FakeSearch[]} params.searches The searches.
 * @param {string | null} params.uci The move of the computer.
 */
async function answer({ searches, uci }) {
  await act(async () => {
    searches.at(-1).resolve(uci);
  });
}

/**
 * Plays a move of the player.
 *
 * @param {object} params
 * @param {{ current: import('../../types.js').GameSource }} params.result The rendered source.
 * @param {string} params.from The square of the piece.
 * @param {string} params.to Its target.
 * @param {string} [params.promotion] The type of the new piece of a pawn on its last rank.
 * @returns {boolean} Whether the move was played.
 */
function playerMoves({ result, from, to, promotion }) {
  let isPlayed = false;
  act(() => {
    isPlayed = result.current.play({ from, to, promotion });
  });
  return isPlayed;
}

/**
 * Plays moves in UCI from the position of the game: the player's own while they may move, and the
 * answers of the engine to its searches while the computer thinks.
 *
 * @param {object} params
 * @param {{ current: import('../../types.js').GameSource }} params.result The rendered source.
 * @param {import('../../../engine/test-utils.js').FakeSearch[]} params.searches The searches.
 * @param {readonly string[]} params.ucis The moves, such as `['e2e4', 'e7e5']`.
 */
async function playLine({ result, searches, ucis }) {
  for (const uci of ucis) {
    const isComputerTurn = result.current.playableColor === null;
    if (isComputerTurn) {
      await answer({ searches, uci });
      continue;
    }
    const { from, to, promotion } = parseUci(uci);
    playerMoves({ result, from, to, promotion: promotion ?? undefined });
  }
}

/**
 * Takes back moves with « Annuler le coup ».
 *
 * @param {{ current: import('../../types.js').GameSource }} result The rendered source.
 * @returns {boolean} Whether the source took back any move.
 */
function undo(result) {
  let isUndone = false;
  act(() => {
    isUndone = result.current.undo();
  });
  return isUndone;
}

/**
 * Lists the moves of the game in UCI.
 *
 * @param {{ current: import('../../types.js').GameSource }} result The rendered source.
 * @returns {string[]} The moves.
 */
function readUcis(result) {
  return result.current.view.moves.map(({ uci }) => uci);
}

describe('useComputerGame', () => {
  afterEach(() => {
    localStorage.clear();
  });

  describe('keeping the game', () => {
    it('keeps the new game, each move, a move taken back and the resignation', async () => {
      const { result, searches } = renderComputerGame();
      const { id } = result.current;
      const kept = { id, level: 4, playerColor: 'white', moves: [], isResigned: false };
      expect(readSavedComputerGame()).toEqual(kept);

      playerMoves({ result, from: 'e2', to: 'e4' });
      expect(readSavedComputerGame()).toEqual({ ...kept, moves: ['e2e4'] });

      await answer({ searches, uci: 'e7e5' });
      expect(readSavedComputerGame()).toEqual({ ...kept, moves: ['e2e4', 'e7e5'] });

      undo(result);
      expect(readSavedComputerGame()).toEqual(kept);

      act(() => {
        result.current.resign();
      });
      expect(readSavedComputerGame()).toEqual({ ...kept, isResigned: true });

      act(() => {
        result.current.startNewGame();
      });
      expect(readSavedComputerGame()).toEqual({ ...kept, id: result.current.id });
    });

    it('goes on with a kept game, whose moves may be taken back', () => {
      const { result } = renderComputerGame({ keptMoves: ['e2e4', 'e7e5'] });

      expect(readUcis(result)).toEqual(['e2e4', 'e7e5']);
      expect(result.current.wasOverAtOpening).toBe(false);
      expect(undo(result)).toBe(true);
      expect(readUcis(result)).toEqual([]);
    });

    it('tells a game found over from one that ends on the screen', async () => {
      const found = renderComputerGame({ keptMoves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'] });
      expect(found.result.current.wasOverAtOpening).toBe(true);
      expect(found.searches).toHaveLength(0);

      const ended = renderComputerGame({ keptMoves: ['f2f3', 'e7e5', 'g2g4'] });
      await answer({ searches: ended.searches, uci: 'd8h4' });
      expect(ended.result.current.ending.title).toBe('Défaite');
      expect(ended.result.current.wasOverAtOpening).toBe(false);
    });
  });

  it('starts a game where the player, with white, moves first', () => {
    const { result, searches, startEngine } = renderComputerGame();

    expect(startEngine).toHaveBeenCalledWith({ level: 4 });
    expect(result.current).toMatchObject({
      title: 'Contre l’ordinateur',
      timeControl: 'niveau 4',
      settingsPath: '/ordinateur',
      perspective: 'white',
      isOfflineCapable: false,
      players: { white: { name: 'Vous' }, black: { name: 'Ordinateur', detail: 'niveau 4' } },
      playableColor: 'white',
      status: { title: 'À vous de jouer', detail: null, isPending: false },
      ending: null,
      canFlipEachTurn: false,
    });
    expect(searches).toEqual([]);
  });

  it('asks the engine for its reply to a move, and plays it', async () => {
    const { result, searches } = renderComputerGame();

    expect(playerMoves({ result, from: 'e2', to: 'e4' })).toBe(true);

    expect(searches.map(({ moves }) => moves)).toEqual([['e2e4']]);
    expect(result.current.playableColor).toBeNull();
    expect(result.current.status).toEqual({
      title: 'L’ordinateur réfléchit…',
      detail: null,
      isPending: true,
    });

    await answer({ searches, uci: 'e7e5' });

    expect(result.current.view.moves.map(({ notation }) => notation)).toEqual(['e4', 'e5']);
    expect(result.current.playableColor).toBe('white');
    expect(result.current.status.title).toBe('À vous de jouer');
    expect(result.current.status.detail).toMatch(
      new RegExp(`^l’ordinateur a répondu en \\d+,\\d${NBSP}s$`)
    );
  });

  it('hands the engine every move of the game', async () => {
    const { result, searches } = renderComputerGame();
    playerMoves({ result, from: 'e2', to: 'e4' });
    await answer({ searches, uci: 'e7e5' });

    playerMoves({ result, from: 'g1', to: 'f3' });

    expect(searches.at(-1).moves).toEqual(['e2e4', 'e7e5', 'g1f3']);
  });

  it('lets the computer, with white, move first, and shows black at the bottom', async () => {
    const { result, searches } = renderComputerGame({ playerColor: 'black', level: 2 });

    expect(result.current.perspective).toBe('black');
    expect(result.current.players.white).toEqual({ name: 'Ordinateur', detail: 'niveau 2' });
    expect(searches.map(({ moves }) => moves)).toEqual([[]]);
    expect(result.current.playableColor).toBeNull();

    await answer({ searches, uci: 'd2d4' });

    expect(result.current.view.lastMove).toMatchObject({ uci: 'd2d4', notation: 'd4' });
    expect(result.current.playableColor).toBe('black');
  });

  it('refuses a move of the player while the computer thinks, and an illegal one', () => {
    const { result } = renderComputerGame();

    expect(playerMoves({ result, from: 'e2', to: 'e5' })).toBe(false);
    expect(playerMoves({ result, from: 'e2', to: 'e4' })).toBe(true);
    expect(playerMoves({ result, from: 'd2', to: 'd4' })).toBe(false);
    expect(result.current.view.moves).toHaveLength(1);
  });

  it('says that the computer cannot play when the engine fails', async () => {
    const { result, searches } = renderComputerGame({ playerColor: 'black' });

    await act(async () => {
      searches[0].reject(new Error('The engine worker failed'));
    });

    expect(result.current.status).toEqual({
      title: 'L’ordinateur ne répond pas',
      detail: 'rechargez la page pour réessayer',
      isPending: false,
    });
    expect(result.current.playableColor).toBeNull();
  });

  it.each([
    ['an illegal move', 'e2e5'],
    ['no move', null],
    ['a move that is not UCI', 'Nf3'],
  ])('says that the computer cannot play when the engine answers %s', async (_case, uci) => {
    const { result, searches } = renderComputerGame({ playerColor: 'black' });

    await answer({ searches, uci });

    expect(result.current.status.title).toBe('L’ordinateur ne répond pas');
    expect(result.current.view.moves).toEqual([]);
    expect(searches).toHaveLength(1);
  });

  it('gives up the search under way for a new game, and drops its late answer', async () => {
    const { result, searches, engine } = renderComputerGame();
    playerMoves({ result, from: 'e2', to: 'e4' });
    const firstSearch = searches[0];

    act(() => {
      result.current.startNewGame();
    });

    expect(engine.cancel).toHaveBeenCalled();
    await act(async () => {
      firstSearch.resolve('e7e5');
    });
    expect(result.current.view.moves).toEqual([]);
    expect(result.current.status).toEqual({
      title: 'À vous de jouer',
      detail: null,
      isPending: false,
    });
  });

  it('forgets the time of the last reply in a new game', async () => {
    const { result, searches } = renderComputerGame();
    playerMoves({ result, from: 'e2', to: 'e4' });
    await answer({ searches, uci: 'e7e5' });

    act(() => {
      result.current.startNewGame();
    });

    expect(result.current.status.detail).toBeNull();
  });

  it('keeps the id of the game through its moves, an undo and a resignation', async () => {
    const { result, searches } = renderComputerGame();
    const { id } = result.current;
    act(() => {
      result.current.play({ from: 'e2', to: 'e4' });
    });
    await answer({ searches, uci: 'e7e5' });
    act(() => {
      result.current.undo();
    });
    act(() => {
      result.current.resign();
    });

    expect(result.current.id).toBe(id);
    expect(readSavedComputerGame().id).toBe(id);
  });

  it('gives a new game another id', () => {
    const { result } = renderComputerGame();
    const { id } = result.current;

    act(() => {
      result.current.startNewGame();
    });

    expect(result.current.id).not.toBe(id);
    expect(readSavedComputerGame().id).toBe(result.current.id);
  });

  it('stops the engine when the player leaves, and drops its late answer', async () => {
    const { result, searches, engine, unmount } = renderComputerGame();
    playerMoves({ result, from: 'e2', to: 'e4' });

    unmount();

    expect(engine.terminate).toHaveBeenCalledOnce();
    await act(async () => {
      searches[0].resolve('e7e5');
    });
    expect(result.current.view.moves).toHaveLength(1);
  });

  it('starts an engine at the new level when the level changes', () => {
    const { rerender, startEngine, engine } = renderComputerGame({ level: 4 });

    rerender({ level: 6, playerColor: 'white', startEngine });

    expect(engine.terminate).toHaveBeenCalledOnce();
    expect(startEngine).toHaveBeenLastCalledWith({ level: 6 });
  });

  it('ends the game when the player mates the computer', async () => {
    const { result, searches } = renderComputerGame({ playerColor: 'black' });
    await answer({ searches, uci: 'f2f3' });
    playerMoves({ result, from: 'e7', to: 'e5' });
    await answer({ searches, uci: 'g2g4' });

    playerMoves({ result, from: 'd8', to: 'h4' });

    expect(result.current.ending).toEqual({
      title: `Victoire${NBSP}!`,
      subtitle: 'Vous battez le niveau 4 en 2 coups.',
      isWin: true,
    });
    expect(result.current.playableColor).toBeNull();
    expect(result.current.status.title).toBe(`Victoire${NBSP}!`);
    expect(searches).toHaveLength(2);
  });

  it('ends the game when the computer mates the player', async () => {
    const { result, searches } = renderComputerGame();
    playerMoves({ result, from: 'f2', to: 'f3' });
    await answer({ searches, uci: 'e7e5' });
    playerMoves({ result, from: 'g2', to: 'g4' });

    await answer({ searches, uci: 'd8h4' });

    expect(result.current.ending).toEqual({
      title: 'Défaite',
      subtitle: 'L’ordinateur gagne en 2 coups.',
      isWin: false,
    });
    expect(result.current.playableColor).toBeNull();
  });

  it('offers the player to resign, with the computer as the winner', () => {
    const { result } = renderComputerGame();

    expect(result.current.canResign).toBe(true);
    expect(result.current.resignationText).toBe('L’ordinateur gagne la partie.');
  });

  it('ends the game on the resignation of the player, on their turn', async () => {
    const { result, searches } = renderComputerGame();
    playerMoves({ result, from: 'e2', to: 'e4' });
    await answer({ searches, uci: 'e7e5' });

    let isResigned;
    act(() => {
      isResigned = result.current.resign();
    });

    expect(isResigned).toBe(true);
    expect(result.current).toMatchObject({
      ending: { title: 'Défaite', subtitle: 'Vous abandonnez au 2e coup.', isWin: false },
      status: { title: 'Défaite', detail: null, isPending: false },
      playableColor: null,
      canResign: false,
    });
    expect(result.current.view.outcome).toMatchObject({ outcome: 'resignation', winner: 'black' });
    expect(searches).toHaveLength(1);
  });

  it('gives up the search when the player resigns while the computer thinks', async () => {
    const { result, searches, engine } = renderComputerGame({ playerColor: 'black' });
    const search = searches[0];

    act(() => {
      result.current.resign();
    });

    expect(engine.cancel).toHaveBeenCalled();
    expect(result.current.ending).toEqual({
      title: 'Défaite',
      subtitle: 'Vous abandonnez au 1er coup.',
      isWin: false,
    });
    expect(result.current.view.outcome).toMatchObject({ color: 'white', winner: 'white' });
    await act(async () => {
      search.resolve('e2e4');
    });
    expect(result.current.view.moves).toEqual([]);
    expect(searches).toHaveLength(1);
  });

  it('takes no resignation once the game is over, and a new one after a new game', async () => {
    const { result, searches } = renderComputerGame();
    playerMoves({ result, from: 'f2', to: 'f3' });
    await answer({ searches, uci: 'e7e5' });
    playerMoves({ result, from: 'g2', to: 'g4' });
    await answer({ searches, uci: 'd8h4' });

    let isResigned;
    act(() => {
      isResigned = result.current.resign();
    });

    expect(isResigned).toBe(false);
    expect(result.current.ending.subtitle).toBe('L’ordinateur gagne en 2 coups.');

    act(() => {
      result.current.startNewGame();
    });

    expect(result.current).toMatchObject({ ending: null, canResign: true });
  });

  describe('« Annuler le coup »', () => {
    it('takes back nothing before the first move of the player with white', () => {
      const { result } = renderComputerGame();

      expect(result.current.canUndo).toBe(false);
      expect(undo(result)).toBe(false);
      expect(result.current.view.moves).toEqual([]);
    });

    it('takes back nothing after the opening move of the computer, the player with black', async () => {
      const { result, searches } = renderComputerGame({ playerColor: 'black' });
      expect(result.current.canUndo).toBe(false);
      expect(undo(result)).toBe(false);
      expect(searches).toHaveLength(1);
      await answer({ searches, uci: 'e2e4' });

      expect(result.current.canUndo).toBe(false);
      expect(undo(result)).toBe(false);
      expect(readUcis(result)).toEqual(['e2e4']);
      expect(searches).toHaveLength(1);
    });

    it('takes back the reply of the computer with the move of the player with white', async () => {
      const { result, searches } = renderComputerGame();
      await playLine({ result, searches, ucis: ['e2e4', 'e7e5', 'g1f3', 'b8c6'] });
      expect(result.current.canUndo).toBe(true);

      expect(undo(result)).toBe(true);

      expect(readUcis(result)).toEqual(['e2e4', 'e7e5']);
      expect(result.current.view.pieces.g1).toEqual({ type: 'knight', color: 'white' });
      expect(result.current.view.pieces.b8).toEqual({ type: 'knight', color: 'black' });
      expect(result.current).toMatchObject({ playableColor: 'white', canUndo: true });
      // The time of the reply taken back goes with it.
      expect(result.current.status).toEqual({
        title: 'À vous de jouer',
        detail: null,
        isPending: false,
      });
      expect(searches).toHaveLength(2);
    });

    it('takes back moves without limit, down to the start of the game', async () => {
      const { result, searches } = renderComputerGame();
      await playLine({ result, searches, ucis: ['e2e4', 'e7e5', 'g1f3', 'b8c6'] });

      expect(undo(result)).toBe(true);
      expect(undo(result)).toBe(true);

      expect(result.current.view.moves).toEqual([]);
      expect(result.current).toMatchObject({ playableColor: 'white', canUndo: false });
      expect(undo(result)).toBe(false);
    });

    it('takes back the move of the player with black and the reply, down to the opening move', async () => {
      const { result, searches } = renderComputerGame({ playerColor: 'black' });
      await playLine({ result, searches, ucis: ['e2e4', 'e7e5', 'g1f3'] });

      expect(undo(result)).toBe(true);

      expect(readUcis(result)).toEqual(['e2e4']);
      expect(result.current).toMatchObject({ playableColor: 'black', canUndo: false });
      expect(result.current.view.pieces.e7).toEqual({ type: 'pawn', color: 'black' });
      expect(searches).toHaveLength(2);
    });

    it.each([
      ['white', [], ['e2e4'], []],
      ['black', ['e2e4'], ['e7e5'], ['e2e4']],
    ])(
      'stops the search and takes back the move of the player with %s alone, without the late reply',
      async (playerColor, before, playerMove, after) => {
        const { result, searches, engine } = renderComputerGame({ playerColor });
        await playLine({ result, searches, ucis: [...before, ...playerMove] });
        const search = searches.at(-1);
        expect(result.current).toMatchObject({ playableColor: null, canUndo: true });

        expect(undo(result)).toBe(true);

        expect(engine.cancel).toHaveBeenCalled();
        expect(readUcis(result)).toEqual(after);
        expect(result.current).toMatchObject({ playableColor: playerColor, canUndo: false });
        expect(result.current.status.isPending).toBe(false);
        await act(async () => {
          search.resolve('d7d5');
        });
        expect(readUcis(result)).toEqual(after);
        expect(result.current.playableColor).toBe(playerColor);
      }
    );

    it('hands the engine the moves left once the player plays again', async () => {
      const { result, searches } = renderComputerGame();
      await playLine({ result, searches, ucis: ['e2e4', 'e7e5', 'g1f3'] });
      undo(result);

      playerMoves({ result, from: 'd2', to: 'd4' });

      expect(searches.at(-1).moves).toEqual(['e2e4', 'e7e5', 'd2d4']);
      await answer({ searches, uci: 'd7d5' });
      expect(readUcis(result)).toEqual(['e2e4', 'e7e5', 'd2d4', 'd7d5']);
    });

    it('takes back a promotion of the player with the reply of the computer', async () => {
      const { result, searches } = renderComputerGame();
      await playLine({ result, searches, ucis: [...BEFORE_PROMOTION, 'b7a8q', 'c6d4'] });
      expect(result.current.view.pieces.a8).toEqual({ type: 'queen', color: 'white' });

      undo(result);

      expect(readUcis(result)).toEqual(BEFORE_PROMOTION);
      expect(result.current.view.pieces.a8).toEqual({ type: 'rook', color: 'black' });
      expect(result.current.view.pieces.b7).toEqual({ type: 'pawn', color: 'white' });
      expect(result.current.view.pieces.d4).toBeUndefined();
    });

    it('takes back a promotion of the player while the computer thinks', async () => {
      const { result, searches } = renderComputerGame();
      await playLine({ result, searches, ucis: [...BEFORE_PROMOTION, 'b7b8n'] });
      expect(result.current.view.pieces.b8).toEqual({ type: 'knight', color: 'white' });

      undo(result);

      expect(readUcis(result)).toEqual(BEFORE_PROMOTION);
      expect(result.current.view.pieces.b8).toBeUndefined();
      expect(result.current.view.pieces.b7).toEqual({ type: 'pawn', color: 'white' });
    });

    it('takes back the castlings of the player and of the computer', async () => {
      const { result, searches } = renderComputerGame();
      await playLine({ result, searches, ucis: [...BEFORE_CASTLING, 'e1g1', 'e8c8'] });
      expect(result.current.view.pieces.g1).toEqual({ type: 'king', color: 'white' });
      expect(result.current.view.pieces.c8).toEqual({ type: 'king', color: 'black' });

      undo(result);

      const { pieces } = result.current.view;
      expect(pieces.e1).toEqual({ type: 'king', color: 'white' });
      expect(pieces.h1).toEqual({ type: 'rook', color: 'white' });
      expect(pieces.e8).toEqual({ type: 'king', color: 'black' });
      expect(pieces.a8).toEqual({ type: 'rook', color: 'black' });
      expect([pieces.f1, pieces.g1, pieces.b8, pieces.c8, pieces.d8]).toEqual([
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
      ]);
      // The castling is legal again, with every move of the king.
      expect(result.current.view.legalMoves.e1).toEqual(expect.arrayContaining(['f1', 'g1']));
    });

    it('takes back the castling of the computer, the player with black', async () => {
      const { result, searches } = renderComputerGame({ playerColor: 'black' });
      await playLine({ result, searches, ucis: [...BEFORE_CASTLING, 'e1c1'] });
      expect(result.current.view.pieces.c1).toEqual({ type: 'king', color: 'white' });
      playerMoves({ result, from: 'h7', to: 'h6' });
      await answer({ searches, uci: 'd1e1' });

      undo(result);

      expect(readUcis(result)).toEqual([...BEFORE_CASTLING, 'e1c1']);
      undo(result);

      expect(readUcis(result)).toEqual(BEFORE_CASTLING.slice(0, -1));
      expect(result.current.view.pieces.e1).toEqual({ type: 'king', color: 'white' });
      expect(result.current.view.pieces.a1).toEqual({ type: 'rook', color: 'white' });
      expect(result.current.view.pieces.e7).toBeUndefined();
      expect(result.current.playableColor).toBe('black');
    });

    it('takes back nothing once the game is over', async () => {
      const { result, searches } = renderComputerGame();
      await playLine({ result, searches, ucis: ['f2f3', 'e7e5', 'g2g4', 'd8h4'] });

      expect(result.current.canUndo).toBe(false);
      expect(undo(result)).toBe(false);
      expect(result.current.ending.title).toBe('Défaite');
    });

    it('takes back nothing once the player resigned', async () => {
      const { result, searches } = renderComputerGame();
      await playLine({ result, searches, ucis: ['e2e4', 'e7e5'] });
      act(() => {
        result.current.resign();
      });

      expect(result.current.canUndo).toBe(false);
      expect(undo(result)).toBe(false);
      expect(result.current.view.outcome.outcome).toBe('resignation');
    });

    it('takes back the move of the player when the engine failed on its reply', async () => {
      const { result, searches } = renderComputerGame();
      await playLine({ result, searches, ucis: ['e2e4'] });
      await answer({ searches, uci: 'e2e5' });
      expect(result.current.status.title).toBe('L’ordinateur ne répond pas');

      expect(undo(result)).toBe(true);

      expect(result.current.view.moves).toEqual([]);
      expect(result.current.playableColor).toBe('white');
    });
  });
});
