import Chessboard from '../Chessboard.js';
import pawn from '../pieces/pawn.js';
import { getCastlingRights } from '../castling/utils.js';
import { COLORS } from '../colors/constants.js';
import { getOpponent } from '../colors/utils.js';
import { BOARD_FILES, BOARD_SIZE } from '../squares/constants.js';
import { getEnPassantCaptureSquare, isSquare } from '../squares/utils.js';
import {
  CASTLING_PATTERN,
  CASTLING_PIECE_TYPES,
  CASTLING_RIGHT_LETTERS,
  CASTLING_RIGHTS,
  EMPTY_FIELD,
  EMPTY_SQUARE,
  EMPTY_SQUARE_RUN_PATTERN,
  EMPTY_SQUARES_PATTERN,
  EN_PASSANT_RANKS,
  FIELD_SEPARATOR,
  FIELD_SEPARATOR_PATTERN,
  MAX_FIELD_COUNT,
  MIN_FIELD_COUNT,
  MOVE_COUNTERS,
  PAWNLESS_RANKS,
  PIECE_LETTERS,
  PIECE_TYPES,
  RANK_SEPARATOR,
  SIDE_LETTERS,
  SIDES,
} from './constants.js';

/**
 * Builds the error thrown for a FEN that the loader refuses.
 *
 * @param {object} params
 * @param {unknown} params.fen The refused FEN.
 * @param {string} params.reason What is wrong with it.
 * @returns {Error} The error to throw.
 */
function invalidFen({ fen, reason }) {
  return new Error(`Invalid FEN "${fen}": ${reason}`);
}

/**
 * Tells whether the FEN shows that a piece has moved, as far as the model cares: a pawn off its
 * starting squares, and every king and rook until a castling right says otherwise. Other pieces
 * stay unmoved, as the model creates them.
 *
 * @param {object} params
 * @param {string} params.type The piece type.
 * @param {'white' | 'black'} params.color The piece color.
 * @param {string} params.square The square of the piece.
 * @returns {boolean} The `hasMoved` flag of the piece before the castling rights are read.
 */
function hasPieceMoved({ type, color, square }) {
  if (type === 'pawn') {
    const isOnStartingSquare = pawn.piece.startingSquares[color].includes(square);
    return !isOnStartingSquare;
  }
  return CASTLING_PIECE_TYPES.includes(type);
}

/**
 * Reads one rank of the placement field onto the board.
 *
 * @param {object} params
 * @param {string} params.fen The whole FEN, for the error messages.
 * @param {string} params.row The rank as the FEN writes it, such as `'r3k2r'`.
 * @param {number} params.rank The number of the rank, from 1 to 8.
 * @param {Map<string, { type: string, color: string, hasMoved: boolean }>} params.board The board,
 *   changed in place.
 */
function parseRank({ fen, row, rank, board }) {
  let fileIndex = 0;
  for (const letter of row) {
    if (EMPTY_SQUARES_PATTERN.test(letter)) {
      fileIndex += Number(letter);
      continue;
    }
    const type = PIECE_TYPES[letter.toLowerCase()];
    if (!type) throw invalidFen({ fen, reason: `unknown piece "${letter}"` });
    if (fileIndex >= BOARD_SIZE) throw invalidFen({ fen, reason: `rank ${rank} is too long` });
    const isPawnOnPawnlessRank = type === 'pawn' && PAWNLESS_RANKS.includes(rank);
    if (isPawnOnPawnlessRank) throw invalidFen({ fen, reason: `pawn on rank ${rank}` });

    const isWhite = letter === letter.toUpperCase();
    const color = isWhite ? 'white' : 'black';
    const square = `${BOARD_FILES[fileIndex]}${rank}`;
    board.set(square, { type, color, hasMoved: hasPieceMoved({ type, color, square }) });
    fileIndex += 1;
  }
  if (fileIndex !== BOARD_SIZE) {
    throw invalidFen({ fen, reason: `rank ${rank} holds ${fileIndex} squares` });
  }
}

/**
 * Checks that each color has exactly one king, which the model needs to find checks.
 *
 * @param {object} params
 * @param {string} params.fen The whole FEN, for the error messages.
 * @param {Map<string, { type: string, color: string, hasMoved: boolean }>} params.board The board.
 */
function checkKingCounts({ fen, board }) {
  for (const color of COLORS) {
    const isKingOfColor = (piece) => piece.type === 'king' && piece.color === color;
    const kingCount = [...board.values()].filter(isKingOfColor).length;
    if (kingCount !== 1) throw invalidFen({ fen, reason: `${kingCount} ${color} kings` });
  }
}

/**
 * Reads the piece placement field into a board, with the `hasMoved` flags of `hasPieceMoved`.
 *
 * @param {object} params
 * @param {string} params.fen The whole FEN, for the error messages.
 * @param {string} params.placement The first field of the FEN, rank 8 first.
 * @returns {Map<string, { type: string, color: string, hasMoved: boolean }>} The board.
 */
function parsePlacement({ fen, placement }) {
  const rows = placement.split(RANK_SEPARATOR);
  if (rows.length !== BOARD_SIZE) {
    throw invalidFen({ fen, reason: `${rows.length} ranks instead of ${BOARD_SIZE}` });
  }

  const board = new Map();
  rows.forEach((row, rowIndex) => parseRank({ fen, row, rank: BOARD_SIZE - rowIndex, board }));
  checkKingCounts({ fen, board });
  return board;
}

/**
 * Marks as unmoved the king and the rook of each castling right of the FEN.
 *
 * @param {object} params
 * @param {string} params.fen The whole FEN, for the error messages.
 * @param {string} params.castling The castling field of the FEN, such as `KQkq` or `-`.
 * @param {Map<string, { type: string, color: string, hasMoved: boolean }>} params.board The board
 *   read from the placement field, changed in place.
 */
function applyCastlingRights({ fen, castling, board }) {
  if (!CASTLING_PATTERN.test(castling)) {
    throw invalidFen({ fen, reason: `bad castling rights "${castling}"` });
  }
  if (castling === EMPTY_FIELD) return;

  for (const right of castling) {
    const { color, kingSquare, rookSquare } = CASTLING_RIGHTS[right];
    const king = board.get(kingSquare);
    const rook = board.get(rookSquare);
    const isKingInPlace = king?.type === 'king' && king.color === color;
    const isRookInPlace = rook?.type === 'rook' && rook.color === color;
    if (!isKingInPlace || !isRookInPlace) {
      throw invalidFen({ fen, reason: `castling right "${right}" without its king and rook` });
    }
    king.hasMoved = false;
    rook.hasMoved = false;
  }
}

/**
 * Reads the en passant field: the square behind a pawn of the opponent that has just moved two
 * squares.
 *
 * @param {object} params
 * @param {string} params.fen The whole FEN, for the error messages.
 * @param {string} params.enPassant The en passant field of the FEN, such as `d6` or `-`.
 * @param {'white' | 'black'} params.color The color to move.
 * @param {Map<string, { type: string, color: string, hasMoved: boolean }>} params.board The board.
 * @returns {string | null} The en passant target square, or `null` for none.
 */
function parseEnPassant({ fen, enPassant, color, board }) {
  if (enPassant === EMPTY_FIELD) return null;

  const isOnTargetRank = enPassant[1] === EN_PASSANT_RANKS[color];
  if (!isSquare(enPassant) || !isOnTargetRank) {
    throw invalidFen({ fen, reason: `bad en passant square "${enPassant}"` });
  }

  const pushedPawn = board.get(getEnPassantCaptureSquare({ target: enPassant, color }));
  const hasPushedPawn = pushedPawn?.type === 'pawn' && pushedPawn.color === getOpponent(color);
  if (!hasPushedPawn) {
    throw invalidFen({ fen, reason: `no pawn to capture en passant on "${enPassant}"` });
  }
  return enPassant;
}

/**
 * Reads one of the move counters that end a FEN: the halfmove clock or the fullmove number.
 *
 * @param {object} params
 * @param {string} params.fen The whole FEN, for the error messages.
 * @param {string | undefined} params.value The field of the FEN, or `undefined` when the FEN
 *   leaves it out.
 * @param {{ name: string, pattern: RegExp, defaultValue: number }} params.counter The counter, one
 *   of `MOVE_COUNTERS`.
 * @returns {number} The value of the counter, or its default value when the field is left out.
 */
function parseMoveCounter({ fen, value, counter }) {
  if (value === undefined) return counter.defaultValue;

  const number = Number(value);
  const isCounterValue = counter.pattern.test(value) && Number.isSafeInteger(number);
  if (!isCounterValue) throw invalidFen({ fen, reason: `bad ${counter.name} "${value}"` });
  return number;
}

/**
 * Builds a game from a position in Forsyth-Edwards Notation, with its halfmove clock and its
 * fullmove number when the FEN holds them, `0` and `1` otherwise.
 *
 * A FEN holds no history: the game counts the position as seen once for the repetition rule, and
 * has no captured piece. It is over at once when the side to move has no legal move or a draw
 * rule applies, as a played game reaching that position would be.
 *
 * The en passant field may name the square behind any pawn that has just moved two squares, as
 * `toFen` writes it, or only one where a pawn can take, as other writers do: both give the same
 * position for the repetition rule.
 *
 * @param {string} fen The position, such as
 *   `'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'`.
 * @returns {Chessboard} A game in that position, with no capture and no pending promotion.
 * @throws {Error} When the FEN is not a string or does not describe a position the model can play:
 *   a wrong field count, a rank of the wrong length, an unknown piece, a pawn on rank 1 or 8, other
 *   than one king of each color, a bad side, castling right or en passant square, a halfmove
 *   clock that is not a whole number from 0 or a fullmove number that is not one from 1.
 * @example
 * loadFen('4k3/8/8/8/8/8/8/4K2R w K -').getMoves('e1'); // includes 'g1'
 */
export function loadFen(fen) {
  if (typeof fen !== 'string') throw invalidFen({ fen, reason: 'not a string' });

  const fields = fen.trim().split(FIELD_SEPARATOR_PATTERN);
  const hasFieldCount = fields.length >= MIN_FIELD_COUNT && fields.length <= MAX_FIELD_COUNT;
  if (!hasFieldCount) throw invalidFen({ fen, reason: `${fields.length} fields` });

  const [placement, side, castling, enPassant, halfMoveClock, fullMoveNumber] = fields;
  // An own key only: an inherited one, such as "toString", is no side
  const isSide = Object.hasOwn(SIDES, side);
  if (!isSide) throw invalidFen({ fen, reason: `bad side to move "${side}"` });
  const color = SIDES[side];

  const board = parsePlacement({ fen, placement });
  applyCastlingRights({ fen, castling, board });

  const game = new Chessboard();
  game.board = board;
  game.currentColor = color;
  game.enPassantSquare = parseEnPassant({ fen, enPassant, color, board });
  game.halfMoveClock = parseMoveCounter({
    fen,
    value: halfMoveClock,
    counter: MOVE_COUNTERS.halfMoveClock,
  });
  game.fullMoveNumber = parseMoveCounter({
    fen,
    value: fullMoveNumber,
    counter: MOVE_COUNTERS.fullMoveNumber,
  });
  game._startTurn();
  return game;
}

/**
 * Writes the FEN letter of a piece: uppercase for white, lowercase for black.
 *
 * @param {{ type: string, color: string }} piece The piece.
 * @returns {string} The letter, such as `'N'` for a white knight.
 */
function writePieceLetter({ type, color }) {
  const letter = PIECE_LETTERS[type];
  const isWhite = color === 'white';
  return isWhite ? letter.toUpperCase() : letter;
}

/**
 * Writes one rank of the placement field: the letter of each piece from the `a` file to the `h`
 * file, and the length of each run of empty squares as one digit.
 *
 * @param {object} params
 * @param {Map<string, { type: string, color: string }>} params.board The board.
 * @param {number} params.rank The number of the rank, from 1 to 8.
 * @returns {string} The rank, such as `'r3k2r'`.
 */
function writeRank({ board, rank }) {
  const squares = [...BOARD_FILES].map((file) => {
    const piece = board.get(`${file}${rank}`);
    return piece ? writePieceLetter(piece) : EMPTY_SQUARE;
  });
  return squares.join('').replace(EMPTY_SQUARE_RUN_PATTERN, (run) => String(run.length));
}

/**
 * Writes the piece placement field, rank 8 first.
 *
 * @param {Map<string, { type: string, color: string }>} board The board.
 * @returns {string} The placement, such as `'4k3/8/8/8/8/8/8/4K3'`.
 */
function writePlacement(board) {
  const ranks = Array.from({ length: BOARD_SIZE }, (_, index) => BOARD_SIZE - index);
  return ranks.map((rank) => writeRank({ board, rank })).join(RANK_SEPARATOR);
}

/**
 * Writes the castling field from the kings and rooks that have never moved, as the repetition
 * rule of the model reads them. A right says that the king and the rook have never moved, not
 * that castling is possible now.
 *
 * @param {Map<string, { type: string, color: string, hasMoved: boolean }>} board The board.
 * @returns {string} The rights in the order `KQkq`, or `-` for none.
 */
function writeCastlingRights(board) {
  const letters = getCastlingRights(board).map((right) => CASTLING_RIGHT_LETTERS[right]);
  const hasRights = letters.length > 0;
  return hasRights ? letters.join('') : EMPTY_FIELD;
}

/**
 * Writes the position of a game in Forsyth-Edwards Notation, the reverse of `loadFen`: the piece
 * placement, the side to move, the castling rights, the en passant target square, the halfmove
 * clock and the fullmove number.
 *
 * The en passant field holds the square behind a pawn that has just moved two squares, after
 * every such move, whether or not a pawn of the side to move can take there, as the FEN standard
 * says (PGN specification, 16.1.3.4). The repetition rule of the model counts that square only
 * when a pawn can really take, so two FENs that differ only by it are the same position for
 * `getDrawReason`, and `loadFen` reads both.
 *
 * @param {Chessboard} game The game.
 * @returns {string | null} The FEN of the position, or `null` while a promotion is pending, a
 *   position that no FEN can write since the turn has not passed yet, and for a value that is
 *   not a `Chessboard`.
 * @example
 * const game = new Chessboard();
 * game.initialize();
 * game.move({ from: 'e2', to: 'e4' });
 * toFen(game); // 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1'
 */
export function toFen(game) {
  const isGame = game instanceof Chessboard;
  if (!isGame) return null;
  const isPromotionPending = game.promotionSquare !== null;
  if (isPromotionPending) return null;

  return [
    writePlacement(game.board),
    SIDE_LETTERS[game.currentColor],
    writeCastlingRights(game.board),
    game.enPassantSquare ?? EMPTY_FIELD,
    game.halfMoveClock,
    game.fullMoveNumber,
  ].join(FIELD_SEPARATOR);
}
