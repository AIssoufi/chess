import { describe, expect, it } from 'vitest';
import { GAME_OUTCOMES } from '../constants.js';
import {
  BEFORE_CASTLING,
  BEFORE_EN_PASSANT,
  BEFORE_PROMOTION,
  FOOLS_MATE,
  REPETITION,
  STALEMATE,
  playGame,
} from '../test-utils.js';
import {
  createGame,
  getGameOutcome,
  getUciMoves,
  playMove,
  playUciMove,
  replayMoves,
} from './utils.js';

describe('getGameOutcome', () => {
  it('tells an ongoing game with white to play at the start', () => {
    expect(getGameOutcome(createGame())).toEqual({
      outcome: GAME_OUTCOMES.ongoing,
      color: 'white',
      winner: null,
      isCheck: false,
      drawReason: null,
    });
  });

  it('tells a check', () => {
    const { game } = playGame(['e2e4', 'f7f6', 'd1h5']);

    expect(getGameOutcome(game)).toMatchObject({ outcome: GAME_OUTCOMES.check, isCheck: true });
  });

  it('tells a checkmate and its winner', () => {
    const { game } = playGame(FOOLS_MATE);

    expect(getGameOutcome(game)).toMatchObject({
      outcome: GAME_OUTCOMES.checkmate,
      color: 'white',
      winner: 'black',
      isCheck: true,
    });
  });

  it('tells a stalemate', () => {
    const { game } = playGame(STALEMATE);

    expect(getGameOutcome(game)).toMatchObject({
      outcome: GAME_OUTCOMES.stalemate,
      color: 'black',
      winner: null,
      isCheck: false,
    });
  });

  it('tells a draw and its reason', () => {
    const { game } = playGame(REPETITION);

    expect(getGameOutcome(game)).toMatchObject({
      outcome: GAME_OUTCOMES.draw,
      drawReason: 'threefold-repetition',
    });
  });
});

describe('playMove', () => {
  it('plays a move and describes it in French notation', () => {
    const game = createGame();

    const move = playMove({ game, from: 'g1', to: 'f3', ply: 1 });

    expect(move).toEqual({
      ply: 1,
      uci: 'g1f3',
      notation: 'Cf3',
      from: 'g1',
      to: 'f3',
      piece: { type: 'knight', color: 'white' },
      captured: null,
      capturedSquare: null,
      rook: null,
      specialMove: null,
      promotion: null,
    });
    expect(game.getPiece('f3')).toMatchObject({ type: 'knight' });
  });

  it('describes a capture with the piece taken and its square', () => {
    const { game } = playGame(['e2e4', 'd7d5']);

    const move = playMove({ game, from: 'e4', to: 'd5', ply: 3 });

    expect(move).toMatchObject({
      notation: 'exd5',
      captured: { type: 'pawn', color: 'black' },
      capturedSquare: 'd5',
    });
  });

  it('describes an en passant capture with the square of the pawn taken', () => {
    const { game } = playGame(BEFORE_EN_PASSANT);

    const move = playMove({ game, from: 'e5', to: 'd6', ply: 5 });

    expect(move).toMatchObject({
      notation: 'exd6',
      captured: { type: 'pawn', color: 'black' },
      capturedSquare: 'd5',
      specialMove: 'en-passant',
    });
    expect(game.getPiece('d5')).toBeNull();
  });

  it.each([
    ['kingside', 'g1', 'O-O', { from: 'h1', to: 'f1' }],
    ['queenside', 'c1', 'O-O-O', { from: 'a1', to: 'd1' }],
  ])('describes a %s castling with the squares of its rook', (_side, to, notation, rook) => {
    const { game } = playGame(BEFORE_CASTLING);

    expect(playMove({ game, from: 'e1', to, ply: 15 })).toMatchObject({ notation, rook });
  });

  it('plays a promotion with its new piece', () => {
    const { game } = playGame(BEFORE_PROMOTION);

    const move = playMove({ game, from: 'b7', to: 'a8', promotion: 'queen', ply: 9 });

    expect(move).toMatchObject({ uci: 'b7a8q', notation: 'bxa8=D', promotion: 'queen' });
    expect(game.getPiece('a8')).toMatchObject({ type: 'queen', color: 'white' });
  });

  it('writes the sign of a check and of a checkmate', () => {
    const check = playGame(['e2e4', 'f7f6']);
    const mate = playGame(FOOLS_MATE.slice(0, 3));

    expect(playMove({ game: check.game, from: 'd1', to: 'h5', ply: 3 }).notation).toBe('Dh5+');
    expect(playMove({ game: mate.game, from: 'd8', to: 'h4', ply: 4 }).notation).toBe('Dh4#');
  });

  it.each([
    ['an illegal move', { from: 'e2', to: 'e5' }],
    ['a move of the side that does not play', { from: 'e7', to: 'e5' }],
    ['a move from an empty square', { from: 'e4', to: 'e5' }],
    ['a value that is not a square', { from: 'z9', to: 'e4' }],
    ['the same square twice', { from: 'e2', to: 'e2' }],
    ['a promotion it does not need', { from: 'e2', to: 'e4', promotion: 'queen' }],
    ['an unknown promotion', { from: 'e2', to: 'e4', promotion: 'king' }],
  ])('returns null and leaves the game unchanged for %s', (_case, move) => {
    const game = createGame();

    expect(playMove({ game, ...move, ply: 1 })).toBeNull();
    expect(game.currentColor).toBe('white');
    expect(game.getPiece('e2')).toMatchObject({ type: 'pawn' });
  });

  it('returns null for a promotion without its new piece', () => {
    const { game } = playGame(BEFORE_PROMOTION);

    expect(playMove({ game, from: 'b7', to: 'b8', ply: 9 })).toBeNull();
    expect(game.getPiece('b7')).toMatchObject({ type: 'pawn' });
  });
});

describe('playUciMove', () => {
  it('plays a move given in UCI and describes it', () => {
    const game = createGame();

    expect(playUciMove({ game, uci: 'g1f3', ply: 1 })).toMatchObject({
      ply: 1,
      uci: 'g1f3',
      notation: 'Cf3',
      from: 'g1',
      to: 'f3',
    });
    expect(game.currentColor).toBe('black');
  });

  it('plays a promotion with its letter', () => {
    const { game } = replayMoves([...BEFORE_PROMOTION]);

    expect(playUciMove({ game, uci: 'b7a8q', ply: 9 })).toMatchObject({
      notation: 'bxa8=D',
      promotion: 'queen',
    });
  });

  it.each([
    ['an illegal move', 'e2e5'],
    ['a move that is not UCI', 'Nf3'],
    ['an empty string', ''],
    ['a value that is not a string', 42],
    ['undefined', undefined],
    ['null', null],
  ])('plays nothing for %s', (_case, uci) => {
    const game = createGame();

    expect(playUciMove({ game, uci, ply: 1 })).toBeNull();
    expect(game.currentColor).toBe('white');
  });
});

describe('replayMoves', () => {
  it('replays the moves and numbers them', () => {
    const replayed = replayMoves(['e2e4', 'e7e5', 'g1f3']);

    expect(replayed.moves.map(({ ply, notation }) => [ply, notation])).toEqual([
      [1, 'e4'],
      [2, 'e5'],
      [3, 'Cf3'],
    ]);
    expect(replayed.game.currentColor).toBe('black');
  });

  it('replays a promotion with its letter', () => {
    const replayed = replayMoves([...BEFORE_PROMOTION, 'b7b8n']);

    expect(replayed.moves.at(-1)).toMatchObject({ notation: 'b8=C', promotion: 'knight' });
  });

  it('starts a game without moves from an empty list', () => {
    const replayed = replayMoves([]);

    expect(replayed.moves).toEqual([]);
    expect(replayed.game.currentColor).toBe('white');
  });

  it.each([
    ['a value that is not a list', 'e2e4'],
    ['null', null],
    ['a move that is not UCI', ['e2e4', 'Nf6']],
    ['a value that is not a string', ['e2e4', 42]],
    ['an illegal move', ['e2e4', 'e2e4']],
    ['a promotion without its letter', [...BEFORE_PROMOTION, 'b7b8']],
  ])('returns null for %s', (_case, moves) => {
    expect(replayMoves(moves)).toBeNull();
  });
});

describe('getUciMoves', () => {
  it('lists the moves in UCI, a promotion with its letter', () => {
    const { moves } = replayMoves([...BEFORE_PROMOTION, 'b7a8q']);

    expect(getUciMoves(moves)).toEqual([...BEFORE_PROMOTION, 'b7a8q']);
  });

  it('lists nothing for a game without moves', () => {
    expect(getUciMoves([])).toEqual([]);
  });
});
