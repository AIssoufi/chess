import { describe, expect, it } from 'vitest';
import { createGame, playMove } from '../moves/utils.js';
import { FOOLS_MATE, playGame } from '../test-utils.js';
import { readAgreedDrawView, readGameView } from './utils.js';

describe('readGameView', () => {
  it('reads the starting position, white to play, with the moves of every piece that can move', () => {
    const view = readGameView({ game: createGame(), moves: [] });

    expect(Object.keys(view.pieces)).toHaveLength(32);
    expect(view.pieces.e1).toEqual({ type: 'king', color: 'white' });
    expect(view.turn).toBe('white');
    expect(Object.keys(view.legalMoves).sort()).toEqual(
      ['a2', 'b1', 'b2', 'c2', 'd2', 'e2', 'f2', 'g1', 'g2', 'h2'].sort()
    );
    expect([...view.legalMoves.g1].sort()).toEqual(['f3', 'h3']);
    expect(view.checkSquare).toBeNull();
    expect(view.isOver).toBe(false);
    expect(view.moves).toEqual([]);
    expect(view.lastMove).toBeNull();
  });

  it('gives the square of the king in check and the last move', () => {
    const { view } = playGame(['e2e4', 'f7f6', 'd1h5']);

    expect(view.checkSquare).toBe('e8');
    expect(view.lastMove).toMatchObject({ ply: 3, notation: 'Dh5+' });
    expect(Object.keys(view.legalMoves)).toEqual(['g7']);
  });

  it('gives no legal move once the game is over', () => {
    const { view } = playGame(FOOLS_MATE);

    expect(view.isOver).toBe(true);
    expect(view.legalMoves).toEqual({});
    expect(view.checkSquare).toBe('e1');
  });

  it('copies the pieces and the moves, which later moves leave unchanged', () => {
    const game = createGame();
    const moves = [];
    const view = readGameView({ game, moves });

    moves.push(playMove({ game, from: 'e2', to: 'e4', ply: 1 }));

    expect(view.pieces.e2).toEqual({ type: 'pawn', color: 'white' });
    expect(view.moves).toEqual([]);
  });
});

describe('readAgreedDrawView', () => {
  it('ends a game going on in a draw by agreement, with no legal move', () => {
    const { view } = playGame(['e2e4', 'e7e5']);

    const drawn = readAgreedDrawView(view);

    expect(drawn.isOver).toBe(true);
    expect(drawn.legalMoves).toEqual({});
    expect(drawn.outcome).toEqual({
      outcome: 'draw',
      color: 'white',
      winner: null,
      isCheck: false,
      drawReason: 'agreement',
    });
    expect(drawn.pieces).toBe(view.pieces);
    expect(drawn.moves).toBe(view.moves);
    expect(view.isOver).toBe(false);
  });

  it('keeps the king in check of a game drawn in check', () => {
    const { view } = playGame(['e2e4', 'f7f6', 'd1h5']);

    const drawn = readAgreedDrawView(view);

    expect(drawn.checkSquare).toBe('e8');
    expect(drawn.outcome).toMatchObject({ outcome: 'draw', isCheck: true });
  });

  it('draws the starting position before any move', () => {
    const view = readGameView({ game: createGame(), moves: [] });

    expect(readAgreedDrawView(view)).toMatchObject({ isOver: true, lastMove: null });
  });

  it('keeps the result of a game already over', () => {
    const { view } = playGame(FOOLS_MATE);

    expect(readAgreedDrawView(view)).toBe(view);
  });
});
