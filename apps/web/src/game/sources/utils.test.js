import { describe, expect, it } from 'vitest';
import { BEFORE_CASTLING, BEFORE_PROMOTION } from '../test-utils.js';
import { createSession, replaySession } from './utils.js';

describe('createSession', () => {
  it('starts a new game at the starting position, white to play', () => {
    const { game, view } = createSession();

    expect(game.currentColor).toBe('white');
    expect(view).toMatchObject({ turn: 'white', moves: [], lastMove: null, isOver: false });
    expect(view.pieces.e1).toEqual({ type: 'king', color: 'white' });
  });

  it('gives each session a game of its own', () => {
    expect(createSession().game).not.toBe(createSession().game);
  });
});

describe('replaySession', () => {
  it('replays moves in UCI, with their notation and the side to play', () => {
    const { game, view } = replaySession(['e2e4', 'e7e5', 'g1f3']);

    expect(game.currentColor).toBe('black');
    expect(view.moves.map(({ notation }) => notation)).toEqual(['e4', 'e5', 'Cf3']);
    expect(view.lastMove).toMatchObject({ ply: 3, uci: 'g1f3' });
  });

  it('replays a promotion and a castling', () => {
    const promoted = replaySession([...BEFORE_PROMOTION, 'b7a8q']);
    const castled = replaySession([...BEFORE_CASTLING, 'e1c1']);

    expect(promoted.view.pieces.a8).toEqual({ type: 'queen', color: 'white' });
    expect(castled.view.pieces.c1).toEqual({ type: 'king', color: 'white' });
    expect(castled.view.pieces.d1).toEqual({ type: 'rook', color: 'white' });
  });

  it('starts at the starting position on no move', () => {
    expect(replaySession([]).view).toMatchObject({ turn: 'white', moves: [] });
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
    expect(replaySession(moves)).toBeNull();
  });
});
