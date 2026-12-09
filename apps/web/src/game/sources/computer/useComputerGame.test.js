import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createFakeEngine } from '../../../engine/test-utils.js';
import { NBSP } from '../../labels/constants.js';
import { useComputerGame } from './useComputerGame.js';

/**
 * Renders the source of a game against the computer on a fake engine.
 *
 * @param {object} [params]
 * @param {number} [params.level] The level of the computer.
 * @param {'white' | 'black'} [params.playerColor] The side of the player.
 * @returns The rendered hook, with the fake engine and its searches.
 */
function renderComputerGame({ level = 4, playerColor = 'white' } = {}) {
  const kit = createFakeEngine();
  const rendered = renderHook((props) => useComputerGame(props), {
    initialProps: { level, playerColor, startEngine: kit.startEngine },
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
 * @returns {boolean} Whether the move was played.
 */
function playerMoves({ result, from, to }) {
  let isPlayed = false;
  act(() => {
    isPlayed = result.current.play({ from, to });
  });
  return isPlayed;
}

describe('useComputerGame', () => {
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
});
