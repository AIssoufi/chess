import { describe, it, expect, beforeEach } from 'vitest';
import {
  Chessboard,
  DRAW_REASONS,
  FIFTY_MOVE_RULE_HALF_MOVES,
  getRivalSquares,
} from '@chess/rules';
import { getGameOutcome } from '../app/js/game-over/utils.js';
import { getMoveNotation, getMoveTurns } from '../app/js/notation/utils.js';

const WHITE_PAWN = Object.freeze({ type: 'pawn', color: 'white' });
const BLACK_PAWN = Object.freeze({ type: 'pawn', color: 'black' });
const WHITE_KNIGHT = Object.freeze({ type: 'knight', color: 'white' });
const WHITE_ROOK = Object.freeze({ type: 'rook', color: 'white' });
const WHITE_KING = Object.freeze({ type: 'king', color: 'white' });
const BLACK_QUEEN = Object.freeze({ type: 'queen', color: 'black' });

let game;

beforeEach(() => {
  game = new Chessboard();
  game.initialize();
});

/**
 * Plays moves on the game and writes each one as the move list would, promoting to the type
 * given as third item of a move.
 */
function playMoves(moves) {
  return moves.map(([from, to, promotedType]) => {
    const rivalSquares = getRivalSquares({ game, from, to });
    const move = game.move({ from, to });
    if (promotedType) game.promote({ position: to, type: promotedType });
    const { outcome, isCheck } = getGameOutcome({ game });
    return getMoveNotation({ move, promotedType, outcome, isCheck, rivalSquares });
  });
}

describe('getMoveNotation', () => {
  it('writes a pawn move with its target square alone', () => {
    const move = { from: 'e2', to: 'e4', piece: WHITE_PAWN, captured: null };
    expect(getMoveNotation({ move })).toBe('e4');
  });

  it.each([
    ['king', 'R'],
    ['queen', 'D'],
    ['rook', 'T'],
    ['bishop', 'F'],
    ['knight', 'C'],
  ])('writes a %s with the French letter %s', (type, letter) => {
    const move = { from: 'd1', to: 'd3', piece: { type, color: 'white' }, captured: null };
    expect(getMoveNotation({ move })).toBe(`${letter}d3`);
  });

  it('writes a capture with x, and the file of a capturing pawn', () => {
    const knightMove = { from: 'f3', to: 'e5', piece: WHITE_KNIGHT, captured: BLACK_PAWN };
    const pawnMove = { from: 'e4', to: 'd5', piece: WHITE_PAWN, captured: BLACK_PAWN };
    expect(getMoveNotation({ move: knightMove })).toBe('Cxe5');
    expect(getMoveNotation({ move: pawnMove })).toBe('exd5');
  });

  it('writes an en passant capture as a pawn capture, though the target square is empty', () => {
    const move = {
      from: 'e5',
      to: 'd6',
      piece: WHITE_PAWN,
      captured: null,
      specialMove: 'en-passant',
    };
    expect(getMoveNotation({ move })).toBe('exd6');
  });

  it.each([
    ['kingside-castling', 'g1', 'O-O'],
    ['queenside-castling', 'c1', 'O-O-O'],
  ])('writes %s as %s', (specialMove, to, notation) => {
    const move = { from: 'e1', to, piece: WHITE_KING, captured: null, specialMove };
    expect(getMoveNotation({ move })).toBe(notation);
    expect(getMoveNotation({ move, outcome: 'check' })).toBe(`${notation}+`);
  });

  it.each([
    ['queen', 'e8=D'],
    ['rook', 'e8=T'],
    ['bishop', 'e8=F'],
    ['knight', 'e8=C'],
  ])('writes a promotion to a %s as %s', (promotedType, notation) => {
    const move = { from: 'e7', to: 'e8', piece: WHITE_PAWN, captured: null, promotion: true };
    expect(getMoveNotation({ move, promotedType })).toBe(notation);
  });

  it('writes a capture that promotes and mates, with every sign in order', () => {
    const move = {
      from: 'e7',
      to: 'd8',
      piece: WHITE_PAWN,
      captured: BLACK_QUEEN,
      promotion: true,
    };
    expect(getMoveNotation({ move, promotedType: 'queen', outcome: 'checkmate' })).toBe('exd8=D#');
  });

  it('adds + for a check and # for a checkmate, and nothing for another outcome', () => {
    const move = { from: 'd1', to: 'h5', piece: { type: 'queen', color: 'white' }, captured: null };
    expect(getMoveNotation({ move, outcome: 'check' })).toBe('Dh5+');
    expect(getMoveNotation({ move, outcome: 'checkmate' })).toBe('Dh5#');
    expect(getMoveNotation({ move, outcome: 'stalemate' })).toBe('Dh5');
    expect(getMoveNotation({ move, outcome: 'draw' })).toBe('Dh5');
    expect(getMoveNotation({ move, outcome: 'ongoing' })).toBe('Dh5');
    expect(getMoveNotation({ move, outcome: 'toString' })).toBe('Dh5');
    expect(getMoveNotation({ move, outcome: 42 })).toBe('Dh5');
  });

  it('adds + for a check that also ends the game in a draw, and keeps # for a checkmate', () => {
    const move = { from: 'd1', to: 'h5', piece: { type: 'queen', color: 'white' }, captured: null };
    expect(getMoveNotation({ move, outcome: 'draw', isCheck: true })).toBe('Dh5+');
    expect(getMoveNotation({ move, outcome: 'check', isCheck: true })).toBe('Dh5+');
    expect(getMoveNotation({ move, outcome: 'checkmate', isCheck: true })).toBe('Dh5#');
    expect(getMoveNotation({ move, outcome: 'draw', isCheck: false })).toBe('Dh5');
    expect(getMoveNotation({ move, outcome: 'draw', isCheck: 'true' })).toBe('Dh5');
    expect(getMoveNotation({ move, outcome: 'draw', isCheck: null })).toBe('Dh5');
    expect(getMoveNotation({ move, isCheck: true })).toBe('Dh5+');
  });

  it('adds + to a castling that gives check and ends the game in a draw', () => {
    const move = {
      from: 'e1',
      to: 'g1',
      piece: WHITE_KING,
      captured: null,
      specialMove: 'kingside-castling',
    };
    expect(getMoveNotation({ move, outcome: 'draw', isCheck: true })).toBe('O-O+');
  });

  it('tells a piece apart from its rivals, as the SAN writer of the rules does', () => {
    const move = { from: 'b1', to: 'd2', piece: WHITE_KNIGHT, captured: BLACK_PAWN };
    const rookMove = { from: 'a1', to: 'a4', piece: WHITE_ROOK, captured: null };
    expect(getMoveNotation({ move, rivalSquares: ['f3'] })).toBe('Cbxd2');
    expect(getMoveNotation({ move: rookMove, rivalSquares: ['a8'] })).toBe('T1a4');
  });

  it.each([
    ['a promotion without its new piece', undefined],
    ['a promotion to a king', 'king'],
  ])('returns null for %s', (_label, promotedType) => {
    const move = { from: 'e7', to: 'e8', piece: WHITE_PAWN, captured: null, promotion: true };
    expect(getMoveNotation({ move, promotedType })).toBeNull();
  });

  it.each([
    ['missing params', undefined],
    ['null params', null],
    ['empty params', {}],
    ['a null move', { move: null }],
    ['an unknown piece type', { move: { from: 'e2', to: 'e4', piece: { type: 'dragon' } } }],
    ['a target off the board', { move: { from: 'e2', to: 'e9', piece: WHITE_PAWN } }],
  ])('returns null for %s', (_label, params) => {
    expect(getMoveNotation(params)).toBeNull();
  });
});

describe('the notation of a game played on the board', () => {
  it('writes the fool’s mate with its final #', () => {
    const notations = playMoves([
      ['f2', 'f3'],
      ['e7', 'e5'],
      ['g2', 'g4'],
      ['d8', 'h4'],
    ]);
    expect(notations).toEqual(['f3', 'e5', 'g4', 'Dh4#']);
  });

  it('writes a kingside castling and the captures before it', () => {
    const notations = playMoves([
      ['e2', 'e4'],
      ['e7', 'e5'],
      ['g1', 'f3'],
      ['b8', 'c6'],
      ['f1', 'c4'],
      ['g8', 'f6'],
      ['e1', 'g1'],
      ['f6', 'e4'],
    ]);
    expect(notations).toEqual(['e4', 'e5', 'Cf3', 'Cc6', 'Fc4', 'Cf6', 'O-O', 'Cxe4']);
  });

  it('writes an en passant capture', () => {
    const notations = playMoves([
      ['e2', 'e4'],
      ['a7', 'a6'],
      ['e4', 'e5'],
      ['d7', 'd5'],
      ['e5', 'd6'],
    ]);
    expect(notations.at(-1)).toBe('exd6');
  });

  it('writes a capture that promotes the pawn', () => {
    const notations = playMoves([
      ['e2', 'e4'],
      ['f7', 'f5'],
      ['e4', 'f5'],
      ['g7', 'g6'],
      ['f5', 'g6'],
      ['a7', 'a6'],
      ['g6', 'h7'],
      ['a6', 'a5'],
      ['h7', 'g8', 'queen'],
    ]);
    expect(notations.at(-1)).toBe('hxg8=D');
  });

  it('tells apart the knight that moves when both could reach the square', () => {
    const notations = playMoves([
      ['g1', 'f3'],
      ['e7', 'e5'],
      ['d2', 'd3'],
      ['e5', 'e4'],
      ['b1', 'd2'],
    ]);
    expect(notations.at(-1)).toBe('Cbd2');
  });
});

describe('the notation of a checking move that ends the game in a draw', () => {
  it('writes Fxd5+ for a capture of the last rook with check', () => {
    game.board.clear();
    game.board.set('e1', { ...WHITE_KING, hasMoved: true });
    game.board.set('b3', { type: 'bishop', color: 'white', hasMoved: true });
    game.board.set('a8', { type: 'king', color: 'black', hasMoved: true });
    game.board.set('d5', { type: 'rook', color: 'black', hasMoved: true });

    expect(playMoves([['b3', 'd5']])).toEqual(['Fxd5+']);
  });

  it('writes the + of the last check of a perpetual check that repeats the position', () => {
    const cycle = [
      ['f2', 'e3'],
      ['h4', 'e7'],
      ['e3', 'f2'],
      ['e7', 'h4'],
    ];
    const notations = playMoves([
      ['f2', 'f3'],
      ['e7', 'e5'],
      ['e1', 'f2'],
      ['d8', 'h4'],
      ...cycle,
      ...cycle,
    ]);

    expect(notations.at(-1)).toBe('Dh4+');
    expect(getGameOutcome({ game }).drawReason).toBe(DRAW_REASONS.threefoldRepetition);
  });

  it('writes the + of a check that reaches the fifty-move limit', () => {
    game.board.clear();
    game.board.set('e1', { ...WHITE_KING, hasMoved: true });
    game.board.set('a1', { ...WHITE_ROOK, hasMoved: true });
    game.board.set('h8', { type: 'king', color: 'black', hasMoved: true });
    game.board.set('b7', { type: 'rook', color: 'black', hasMoved: true });
    game.halfMoveClock = FIFTY_MOVE_RULE_HALF_MOVES - 1;

    expect(playMoves([['a1', 'a8']])).toEqual(['Ta8+']);
    expect(getGameOutcome({ game }).drawReason).toBe(DRAW_REASONS.fiftyMoveRule);
  });

  it('writes no sign for a draw that gives no check', () => {
    const roundTrip = [
      ['g1', 'f3'],
      ['g8', 'f6'],
      ['f3', 'g1'],
      ['f6', 'g8'],
    ];

    expect(playMoves([...roundTrip, ...roundTrip]).at(-1)).toBe('Cg8');
  });
});

describe('getMoveTurns', () => {
  it('numbers the turns and pairs the moves, white first', () => {
    expect(getMoveTurns(['e4', 'e5', 'Cf3', 'Cc6'])).toEqual([
      { number: 1, white: 'e4', black: 'e5' },
      { number: 2, white: 'Cf3', black: 'Cc6' },
    ]);
  });

  it('leaves black empty while black has not answered', () => {
    expect(getMoveTurns(['e4'])).toEqual([{ number: 1, white: 'e4', black: null }]);
    expect(getMoveTurns(['e4', 'e5', 'Cf3'])).toEqual([
      { number: 1, white: 'e4', black: 'e5' },
      { number: 2, white: 'Cf3', black: null },
    ]);
  });

  it('reads an entry that is not a string as an empty move', () => {
    expect(getMoveTurns([null, 42])).toEqual([{ number: 1, white: null, black: null }]);
  });

  it.each([
    ['an empty list', []],
    ['missing notations', undefined],
    ['null', null],
    ['a string', 'e4 e5'],
    ['an object', { 0: 'e4', length: 1 }],
  ])('gives no turn for %s', (_label, notations) => {
    expect(getMoveTurns(notations)).toEqual([]);
  });
});
