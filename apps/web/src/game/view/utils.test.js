import { describe, expect, it } from 'vitest';
import { createGame, playMove } from '../moves/utils.js';
import { BEFORE_EN_PASSANT, FOOLS_MATE, playGame } from '../test-utils.js';
import { readAgreedDrawView, readGameView, readResignationView, readReviewView } from './utils.js';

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

describe('readResignationView', () => {
  it('ends a game going on on the resignation of the side to play, won by the other side', () => {
    const { view } = playGame(['e2e4', 'e7e5']);

    const resigned = readResignationView({ view, color: 'white' });

    expect(resigned.isOver).toBe(true);
    expect(resigned.legalMoves).toEqual({});
    expect(resigned.outcome).toEqual({
      outcome: 'resignation',
      color: 'white',
      winner: 'black',
      isCheck: false,
      drawReason: null,
    });
    expect(resigned.turn).toBe('white');
    expect(resigned.pieces).toBe(view.pieces);
    expect(resigned.moves).toBe(view.moves);
    expect(view.isOver).toBe(false);
  });

  it('lets the side that waits resign, as a player while the computer thinks', () => {
    const { view } = playGame(['e2e4']);

    const resigned = readResignationView({ view, color: 'white' });

    expect(resigned.outcome).toMatchObject({ color: 'black', winner: 'black' });
  });

  it('keeps the king in check of a side that resigns in check', () => {
    const { view } = playGame(['e2e4', 'f7f6', 'd1h5']);

    const resigned = readResignationView({ view, color: 'black' });

    expect(resigned.checkSquare).toBe('e8');
    expect(resigned.outcome).toMatchObject({ isCheck: true, winner: 'white' });
  });

  it('ends the starting position before any move', () => {
    const view = readGameView({ game: createGame(), moves: [] });

    expect(readResignationView({ view, color: 'white' })).toMatchObject({
      isOver: true,
      lastMove: null,
      outcome: { winner: 'black' },
    });
  });

  it('keeps the result of a game already over, a draw agreed included', () => {
    const { view } = playGame(FOOLS_MATE);
    const drawn = readAgreedDrawView(playGame(['e2e4']).view);

    expect(readResignationView({ view, color: 'white' })).toBe(view);
    expect(readResignationView({ view: drawn, color: 'black' })).toBe(drawn);
  });
});

describe('readReviewView', () => {
  const { moves } = playGame(FOOLS_MATE);

  it('reads the position after a move, that move as the last one, with no legal move', () => {
    const view = readReviewView({ moves, ply: 2 });

    expect(view.pieces.e5).toEqual({ type: 'pawn', color: 'black' });
    expect(view.pieces.g2).toEqual({ type: 'pawn', color: 'white' });
    expect(view.pieces.h4).toBeUndefined();
    expect(view.turn).toBe('white');
    expect(view.lastMove.notation).toBe('e5');
    expect(view.moves.map(({ notation }) => notation)).toEqual(['f3', 'e5']);
    expect(view.legalMoves).toEqual({});
    expect(view.checkSquare).toBeNull();
    expect(view.isOver).toBe(false);
  });

  it('reads the king in check and the end of the game at the last move', () => {
    const view = readReviewView({ moves, ply: moves.length });

    expect(view.lastMove.notation).toBe('Dh4#');
    expect(view.checkSquare).toBe('e1');
    expect(view.isOver).toBe(true);
    expect(view.legalMoves).toEqual({});
  });

  it('reads the starting position before the first move', () => {
    const view = readReviewView({ moves, ply: 0 });

    expect(Object.keys(view.pieces)).toHaveLength(32);
    expect(view.lastMove).toBeNull();
    expect(view.moves).toEqual([]);
  });

  it('reads an en passant capture, without the pawn taken beside the target', () => {
    const game = playGame([...BEFORE_EN_PASSANT, 'e5d6']);

    const view = readReviewView({ moves: game.moves, ply: 5 });

    expect(view.pieces.d6).toEqual({ type: 'pawn', color: 'white' });
    expect(view.pieces.d5).toBeUndefined();
    expect(view.lastMove.capturedSquare).toBe('d5');
  });

  it('reads nothing for a number that is not one of a move of the game', () => {
    expect(readReviewView({ moves, ply: moves.length + 1 })).toBeNull();
    expect(readReviewView({ moves, ply: -1 })).toBeNull();
    expect(readReviewView({ moves, ply: 1.5 })).toBeNull();
    expect(readReviewView({ moves, ply: Number.NaN })).toBeNull();
    expect(readReviewView({ moves, ply: '2' })).toBeNull();
    expect(readReviewView({ moves, ply: undefined })).toBeNull();
  });

  it('reads nothing for moves that are not a list of legal moves', () => {
    expect(readReviewView({ moves: undefined, ply: 0 })).toBeNull();
    expect(readReviewView({ moves: 'e2e4', ply: 1 })).toBeNull();
    expect(readReviewView({ moves: [{ uci: 'e2e5' }], ply: 1 })).toBeNull();
  });
});
