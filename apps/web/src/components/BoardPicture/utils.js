import { BOARD_FILES, BOARD_SIZE, FIRST_RANK, isColor, loadFen } from '@chess/rules';
import { SQUARE_COLOR_PERIOD } from './constants.js';

/**
 * @typedef {object} BoardSquare
 * @property {string} square The square, from `'a8'` to `'h1'`.
 * @property {boolean} isLight Whether it is a light square: a1 is dark, h1 light.
 * @property {boolean} isLastMove Whether the last move left or reached it.
 * @property {{ type: string, color: string } | null} piece The piece on it, `null` for none.
 * @property {string} rankLabel The rank it shows in its corner, on the a-file only, else `''`.
 * @property {string} fileLabel The file it shows in its corner, on rank 1 only, else `''`.
 */

/**
 * @typedef {object} BoardSquaresParams
 * @property {unknown} [fen] The position, in FEN; any value that `loadFen` refuses gives an empty
 *   board.
 * @property {unknown} [lastMove] The squares of the last move; anything else than an array
 *   highlights none.
 */

/**
 * Reads the pieces of a position, and none when the FEN is not one.
 *
 * @param {unknown} fen The position, in FEN.
 * @returns {Map<string, { type: string, color: string }>} The piece of each square that holds one.
 */
function readPieces(fen) {
  try {
    return loadFen(fen).board;
  } catch {
    return new Map();
  }
}

/**
 * Lists the 64 squares of a board seen from white, in reading order: a8 to h8, down to a1 to h1,
 * with what each one shows.
 *
 * @param {BoardSquaresParams | null} [params]
 * @returns {BoardSquare[]} The squares, rank 8 first.
 * @example
 * const squares = buildBoardSquares({ fen: STARTING_FEN, lastMove: ['g1', 'f3'] });
 * squares[0].square; // 'a8'
 * squares[0].piece; // { type: 'rook', color: 'black' }
 * squares[0].rankLabel; // '8'
 */
export function buildBoardSquares(params) {
  const { fen, lastMove } = params ?? {};
  const pieces = readPieces(fen);
  const lastMoveSquares = Array.isArray(lastMove) ? lastMove : [];
  const squares = [];

  for (let rank = BOARD_SIZE; rank >= FIRST_RANK; rank -= 1) {
    [...BOARD_FILES].forEach((file, fileIndex) => {
      const square = `${file}${rank}`;
      const piece = pieces.get(square);
      const isFirstFile = fileIndex === 0;
      const isFirstRank = rank === FIRST_RANK;

      squares.push({
        square,
        isLight: (fileIndex + rank) % SQUARE_COLOR_PERIOD === 0,
        isLastMove: lastMoveSquares.includes(square),
        piece: piece === undefined ? null : { type: piece.type, color: piece.color },
        rankLabel: isFirstFile ? String(rank) : '',
        fileLabel: isFirstRank ? file : '',
      });
    });
  }

  return squares;
}

/**
 * Builds the classes of a square of the board: its color, and the highlight of the last move.
 *
 * @param {Partial<BoardSquare> | null} [square] The square, as `buildBoardSquares` lists it.
 * @returns {string} The classes, such as `'board-picture__square board-picture__square--light'`.
 */
export function getSquareClassName(square) {
  const { isLight = false, isLastMove = false } = square ?? {};
  const classNames = [
    'board-picture__square',
    `board-picture__square--${isLight ? 'light' : 'dark'}`,
  ];
  if (isLastMove) classNames.push('board-picture__square--last-move');
  return classNames.join(' ');
}

/**
 * Builds the classes of a piece of the board: its size on the picture, and the color, outline and
 * shadow that the Board component of the design system gives each side.
 *
 * @param {Partial<{ color: unknown }> | null} [piece] The piece, as `buildBoardSquares` gives it.
 * @returns {string} The classes, such as `'board-picture__piece ec-piece ec-piece--white'`, without
 *   the class of a side for a piece of no known color.
 * @example
 * getPieceClassName({ type: 'knight', color: 'black' });
 * // 'board-picture__piece ec-piece ec-piece--black'
 */
export function getPieceClassName(piece) {
  const color = piece?.color;
  const classNames = ['board-picture__piece', 'ec-piece'];
  if (isColor(color)) classNames.push(`ec-piece--${color}`);
  return classNames.join(' ');
}
