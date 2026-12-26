import { afterEach, describe, expect, it } from 'vitest';
import { SAVED_COMPUTER_GAME_KEY } from '../../saved-computer-game/constants.js';
import { saveComputerGame } from '../../saved-computer-game/storage.js';
import { FOOLS_MATE, STALEMATE } from '../../test-utils.js';
import { isComputerGameInProgress, restoreComputerGame } from './restore.js';

/** Keeps a game at level 6, the player with black. */
function keepGame({ moves = [], isResigned = false } = {}) {
  saveComputerGame({ level: 6, playerColor: 'black', moves: [...moves], isResigned });
}

describe('kept computer game', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('gives back the id of the game', () => {
    const id = '3f0c8a52-6d1b-4e7f-9a34-0b5d2c7e8f16';
    saveComputerGame({ id, level: 6, playerColor: 'black', moves: ['e2e4'] });

    expect(restoreComputerGame().session.id).toBe(id);
  });

  it('gives back the level, the side and the position, still going on', () => {
    keepGame({ moves: ['e2e4', 'e7e5'] });

    const { level, playerColor, session } = restoreComputerGame();

    expect({ level, playerColor }).toEqual({ level: 6, playerColor: 'black' });
    expect(session.view.moves.map(({ uci }) => uci)).toEqual(['e2e4', 'e7e5']);
    expect(session.view.turn).toBe('white');
    expect(isComputerGameInProgress()).toBe(true);
  });

  it('gives back a game without a move, in progress too', () => {
    keepGame();

    expect(restoreComputerGame().session.view.moves).toEqual([]);
    expect(isComputerGameInProgress()).toBe(true);
  });

  it('gives back the resignation of the player, whoever was to play', () => {
    keepGame({ moves: [], isResigned: true });

    const { view } = restoreComputerGame().session;

    expect(view.isOver).toBe(true);
    expect(view.outcome).toMatchObject({ outcome: 'resignation', winner: 'white' });
    expect(isComputerGameInProgress()).toBe(false);
  });

  it.each([
    ['checkmate', FOOLS_MATE],
    ['stalemate', STALEMATE],
  ])('keeps the %s of a game also said resigned', (outcome, moves) => {
    keepGame({ moves, isResigned: true });

    expect(restoreComputerGame().session.view.outcome.outcome).toBe(outcome);
    expect(isComputerGameInProgress()).toBe(false);
  });

  it('finds nothing when nothing is kept', () => {
    expect(restoreComputerGame()).toBeNull();
    expect(isComputerGameInProgress()).toBe(false);
  });

  it.each([
    ['an illegal move', { moves: ['e2e5'] }],
    ['a legal move, then an illegal one', { moves: ['e2e4', 'e2e4'] }],
    ['a level that does not exist', { level: 9 }],
  ])('gives back nothing from %s', (_case, change) => {
    const kept = { version: 1, level: 6, playerColor: 'black', moves: [], ...change };
    localStorage.setItem(SAVED_COMPUTER_GAME_KEY, JSON.stringify(kept));

    expect(restoreComputerGame()).toBeNull();
    expect(isComputerGameInProgress()).toBe(false);
  });
});
