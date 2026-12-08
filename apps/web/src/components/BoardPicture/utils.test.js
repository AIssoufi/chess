import { STARTING_FEN } from '@chess/rules';
import { describe, expect, it } from 'vitest';
import { buildBoardSquares, getPieceClassName, getSquareClassName } from './utils.js';

/** The number of squares of a board. */
const SQUARE_COUNT = 64;

/** A position after 1. e4 e5 2. Cf3, black to move, and the squares of its last move. */
const SAMPLE_FEN = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2';
const SAMPLE_LAST_MOVE = Object.freeze(['g1', 'f3']);

/**
 * Finds a square in a list that `buildBoardSquares` gave.
 *
 * @param {object} params
 * @param {import('./utils.js').BoardSquare[]} params.squares The squares.
 * @param {string} params.square The square to find, such as `'e4'`.
 */
function findSquare({ squares, square }) {
  return squares.find((candidate) => candidate.square === square);
}

describe('buildBoardSquares', () => {
  it('lists the 64 squares in reading order, from a8 to h1', () => {
    const squares = buildBoardSquares({ fen: STARTING_FEN });

    expect(squares).toHaveLength(SQUARE_COUNT);
    expect(squares.slice(0, 9).map(({ square }) => square)).toEqual([
      'a8',
      'b8',
      'c8',
      'd8',
      'e8',
      'f8',
      'g8',
      'h8',
      'a7',
    ]);
    expect(squares.at(-1).square).toBe('h1');
  });

  it.each([
    ['a1', false],
    ['h1', true],
    ['a8', true],
    ['h8', false],
    ['e4', true],
    ['d4', false],
  ])('colors %s as a light square: %s', (square, isLight) => {
    expect(findSquare({ squares: buildBoardSquares({ fen: STARTING_FEN }), square }).isLight).toBe(
      isLight
    );
  });

  it('puts the pieces of the position on their squares, and nothing else', () => {
    const squares = buildBoardSquares({ fen: SAMPLE_FEN });

    expect(findSquare({ squares, square: 'f3' }).piece).toEqual({
      type: 'knight',
      color: 'white',
    });
    expect(findSquare({ squares, square: 'e5' }).piece).toEqual({ type: 'pawn', color: 'black' });
    expect(findSquare({ squares, square: 'g1' }).piece).toBeNull();
    expect(squares.filter(({ piece }) => piece !== null)).toHaveLength(32);
  });

  it('highlights the squares of the last move only', () => {
    const squares = buildBoardSquares({ fen: SAMPLE_FEN, lastMove: SAMPLE_LAST_MOVE });

    expect(squares.filter(({ isLastMove }) => isLastMove).map(({ square }) => square)).toEqual([
      'f3',
      'g1',
    ]);
  });

  it('shows the ranks on the a-file and the files on rank 1', () => {
    const squares = buildBoardSquares({ fen: STARTING_FEN });

    expect(squares.filter(({ rankLabel }) => rankLabel !== '').map(({ square }) => square)).toEqual(
      ['a8', 'a7', 'a6', 'a5', 'a4', 'a3', 'a2', 'a1']
    );
    expect(findSquare({ squares, square: 'a1' })).toMatchObject({ rankLabel: '1', fileLabel: 'a' });
    expect(findSquare({ squares, square: 'h1' })).toMatchObject({ rankLabel: '', fileLabel: 'h' });
    expect(findSquare({ squares, square: 'h8' })).toMatchObject({ rankLabel: '', fileLabel: '' });
  });

  it.each([
    ['a FEN with a rank too long', 'rnbqkbnrr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -'],
    ['a FEN without its side to move', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR'],
    ['an empty string', ''],
    ['null', null],
    ['a number', 8],
  ])('gives an empty board for %s', (_case, fen) => {
    const squares = buildBoardSquares({ fen });

    expect(squares).toHaveLength(SQUARE_COUNT);
    expect(squares.every(({ piece }) => piece === null)).toBe(true);
  });

  it.each([
    ['a string', 'g1,f3'],
    ['null', null],
    ['an object', { from: 'g1', to: 'f3' }],
  ])('highlights nothing for a last move given as %s', (_case, lastMove) => {
    const squares = buildBoardSquares({ fen: SAMPLE_FEN, lastMove });

    expect(squares.some(({ isLastMove }) => isLastMove)).toBe(false);
  });

  it.each([
    ['no params', undefined],
    ['null params', null],
  ])('gives an empty board with nothing highlighted for %s', (_case, params) => {
    const squares = buildBoardSquares(params);

    expect(squares).toHaveLength(SQUARE_COUNT);
    expect(squares.some(({ piece, isLastMove }) => piece !== null || isLastMove)).toBe(false);
  });
});

describe('getSquareClassName', () => {
  it('gives a light square its color', () => {
    expect(getSquareClassName({ isLight: true, isLastMove: false })).toBe(
      'board-picture__square board-picture__square--light'
    );
  });

  it('highlights a dark square of the last move', () => {
    expect(getSquareClassName({ isLight: false, isLastMove: true })).toBe(
      'board-picture__square board-picture__square--dark board-picture__square--last-move'
    );
  });

  it.each([
    ['no square', undefined],
    ['null', null],
    ['an empty square', {}],
  ])('gives a dark square without highlight for %s', (_case, square) => {
    expect(getSquareClassName(square)).toBe('board-picture__square board-picture__square--dark');
  });
});

describe('getPieceClassName', () => {
  it.each([
    ['white', 'board-picture__piece ec-piece ec-piece--white'],
    ['black', 'board-picture__piece ec-piece ec-piece--black'],
  ])('gives a %s piece the classes of its side', (color, classNames) => {
    expect(getPieceClassName({ type: 'knight', color })).toBe(classNames);
  });

  it.each([
    ['no piece', undefined],
    ['null', null],
    ['a piece without color', { type: 'pawn' }],
    ['a color in capitals', { color: 'White' }],
    ['an unknown color', { color: 'red' }],
    ['a color that is not a string', { color: 1 }],
    ['an inherited key', { color: 'toString' }],
  ])('gives the classes of no side for %s', (_case, piece) => {
    expect(getPieceClassName(piece)).toBe('board-picture__piece ec-piece');
  });
});
