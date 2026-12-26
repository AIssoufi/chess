import { describe, expect, it } from 'vitest';
import { BEFORE_CASTLING, BEFORE_PROMOTION } from '../test-utils.js';
import { isGameId } from '../game-id/utils.js';
import { createSession, replaySession } from './utils.js';

const GAME_ID = '3f0c8a52-6d1b-4e7f-9a34-0b5d2c7e8f16';

describe('createSession', () => {
  it('starts a new game at the starting position, white to play', () => {
    const { game, view } = createSession();

    expect(game.currentColor).toBe('white');
    expect(view).toMatchObject({ turn: 'white', moves: [], lastMove: null, isOver: false });
    expect(view.pieces.e1).toEqual({ type: 'king', color: 'white' });
  });

  it('gives each session a game and an id of its own', () => {
    const [first, second] = [createSession(), createSession()];

    expect(first.game).not.toBe(second.game);
    expect(isGameId(first.id)).toBe(true);
    expect(first.id).not.toBe(second.id);
  });
});

describe('replaySession', () => {
  it('replays moves in UCI, with their notation and the side to play', () => {
    const { game, view } = replaySession({ moves: ['e2e4', 'e7e5', 'g1f3'] });

    expect(game.currentColor).toBe('black');
    expect(view.moves.map(({ notation }) => notation)).toEqual(['e4', 'e5', 'Cf3']);
    expect(view.lastMove).toMatchObject({ ply: 3, uci: 'g1f3' });
  });

  it('replays a promotion and a castling', () => {
    const promoted = replaySession({ moves: [...BEFORE_PROMOTION, 'b7a8q'] });
    const castled = replaySession({ moves: [...BEFORE_CASTLING, 'e1c1'] });

    expect(promoted.view.pieces.a8).toEqual({ type: 'queen', color: 'white' });
    expect(castled.view.pieces.c1).toEqual({ type: 'king', color: 'white' });
    expect(castled.view.pieces.d1).toEqual({ type: 'rook', color: 'white' });
  });

  it('starts at the starting position on no move', () => {
    expect(replaySession({ moves: [] }).view).toMatchObject({ turn: 'white', moves: [] });
  });

  it('keeps the id of the game, and draws one for a game without any', () => {
    expect(replaySession({ id: GAME_ID, moves: ['e2e4'] }).id).toBe(GAME_ID);
    expect(isGameId(replaySession({ moves: ['e2e4'] }).id)).toBe(true);
  });

  it.each([
    ['an illegal move', ['e2e5']],
    ['a move that is not UCI', ['Nf3']],
    ['a legal move after an illegal one', ['e2e5', 'e2e4']],
    ['a list with a value that is not text', [42]],
    ['a text', 'e2e4'],
    ['null', null],
    ['undefined', undefined],
    ['an object', { moves: ['e2e4'] }],
  ])('refuses %s', (_case, moves) => {
    expect(replaySession({ moves })).toBeNull();
  });
});
