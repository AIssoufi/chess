import Chessboard from '../Chessboard.js';
import { PROMOTION_PIECE_TYPES, SPECIAL_MOVES } from '../moves/constants.js';
import { isSquare } from '../squares/utils.js';
import {
  CAPTURE_SIGN,
  CASTLING_SANS,
  CHECKMATE_SIGN,
  CHECK_SIGN,
  DEFAULT_SAN_LANGUAGE,
  PIECE_LETTERS_BY_LANGUAGE,
  PROMOTION_SIGN,
} from './constants.js';

/**
 * Returns the value of a key of a table, without reading the keys that every object inherits,
 * such as `toString`.
 *
 * @param {object} params
 * @param {Readonly<Record<string, string | Readonly<Record<string, string>>>>} params.table The
 *   values, by key.
 * @param {unknown} params.key The key, which may be missing or of any type.
 * @returns {string | Readonly<Record<string, string>> | null} The value, or `null` when the table
 *   has no such key of its own.
 */
function getOwnValue({ table, key }) {
  const isOwnKey = typeof key === 'string' && Object.hasOwn(table, key);
  return isOwnKey ? table[key] : null;
}

/**
 * Returns what tells a piece apart from the other pieces of its type and color that could reach
 * the same square, as section 8.2.3.4 of the PGN standard asks: nothing without such a piece,
 * else the file of its square, else its rank, else the whole square.
 *
 * @param {object} params
 * @param {string} params.from The square the piece leaves.
 * @param {unknown} [params.rivalSquares] The squares of the other pieces that could reach the
 *   target square; values that are not squares, and `from` itself, are ignored.
 * @returns {string} The file, the rank, the square or an empty string.
 */
function getDisambiguation({ from, rivalSquares }) {
  if (!Array.isArray(rivalSquares)) return '';
  const isRivalSquare = (square) => isSquare(square) && square !== from;
  const rivals = rivalSquares.filter(isRivalSquare);
  if (rivals.length === 0) return '';

  const [file, rank] = from;
  const sharesFile = rivals.some((square) => square[0] === file);
  if (!sharesFile) return file;
  const sharesRank = rivals.some((square) => square[1] === rank);
  return sharesRank ? from : rank;
}

/**
 * Returns what the SAN writes before the target square, besides the capture sign: the file of a
 * capturing pawn, nothing for another pawn move, and what tells another piece apart.
 *
 * @param {object} params
 * @param {string} params.from The square the piece leaves.
 * @param {boolean} params.isPawn Whether the moving piece is a pawn.
 * @param {boolean} params.isCapture Whether the move takes a piece.
 * @param {unknown} [params.rivalSquares] The squares of the other pieces that could reach the
 *   target square.
 * @returns {string} The origin, possibly empty.
 */
function getOrigin({ from, isPawn, isCapture, rivalSquares }) {
  if (isPawn) return isCapture ? from[0] : '';
  return getDisambiguation({ from, rivalSquares });
}

/**
 * Returns the end of the SAN of a promotion, such as `=Q`.
 *
 * @param {object} params
 * @param {unknown} params.promotion The `promotion` of the move: `true` for a move of
 *   `Chessboard#move` that promotes, the type of the new piece for one of `playUci`, anything
 *   else for a move that promotes nothing.
 * @param {unknown} [params.promotedType] The type the pawn was promoted to, read when the move
 *   does not name it.
 * @param {Readonly<Record<string, string>>} params.letters The piece letters of the language.
 * @returns {string | null} The sign and the letter of the new piece, an empty string for a move
 *   that promotes nothing, or `null` for a promotion to a type a pawn cannot take.
 */
function getPromotionSuffix({ promotion, promotedType, letters }) {
  const namesNewPiece = PROMOTION_PIECE_TYPES.includes(promotion);
  const isPromotion = promotion === true || namesNewPiece;
  if (!isPromotion) return '';

  const newType = namesNewPiece ? promotion : promotedType;
  if (!PROMOTION_PIECE_TYPES.includes(newType)) return null;
  return `${PROMOTION_SIGN}${letters[newType]}`;
}

/**
 * Returns the sign written after a move: `#` for a checkmate, `+` for a check, even one that ends
 * the game in a draw, and nothing otherwise.
 *
 * @param {object} params
 * @param {unknown} [params.isCheck] Whether the move leaves the other king in check, `true` only.
 * @param {unknown} [params.isCheckmate] Whether the move mates, `true` only.
 * @returns {string} The sign, or an empty string.
 */
function getCheckSign({ isCheck, isCheckmate }) {
  if (isCheckmate === true) return CHECKMATE_SIGN;
  return isCheck === true ? CHECK_SIGN : '';
}

/**
 * Writes a move in Standard Algebraic Notation (SAN), in English as section 8.2.3 of the PGN
 * standard says, or in French for the move lists: the letter of the piece (none for a pawn), what
 * tells it apart from a piece of the same kind (its file first, then its rank, then its square),
 * `x` for a capture, the target square, `=` and the letter of the new piece of a promotion, then
 * `+` for check or `#` for checkmate. Castling reads `O-O` or `O-O-O` and an en passant capture
 * `exd6`, without suffix, in both languages.
 *
 * | Piece  | English | French |
 * | ------ | ------- | ------ |
 * | king   | `K`     | `R`    |
 * | queen  | `Q`     | `D`    |
 * | rook   | `R`     | `T`    |
 * | bishop | `B`     | `F`    |
 * | knight | `N`     | `C`    |
 *
 * @param {object | null} [params]
 * @param {object} params.move The move, as `Chessboard#move` or `playUci` returns it.
 * @param {string} [params.promotedType] The type the pawn of the move was promoted to, for a move
 *   of `Chessboard#move`, whose `promotion` is only `true`. A move of `playUci` names that type in
 *   its `promotion`, which wins over this one.
 * @param {boolean} [params.isCheck] Whether the move, and its promotion, leave the other king in
 *   check, as `game.isInCheck(game.currentColor)` tells once they are played: a check that also
 *   ends the game in a draw still takes its `+`.
 * @param {boolean} [params.isCheckmate] Whether the move, and its promotion, mate, as
 *   `game.isCheckmate(game.currentColor)` tells once they are played.
 * @param {string[]} [params.rivalSquares] The squares of the other pieces of the same type and
 *   color that could also reach the target square before the move, as `getRivalSquares` returns
 *   them.
 * @param {'en' | 'fr'} [params.language] The language, one of `SAN_LANGUAGES`; English when
 *   missing.
 * @returns {string | null} The SAN, or `null` for an unknown language, a missing move, a move
 *   whose squares are not squares or whose piece type is unknown, and a promotion without a valid
 *   new piece.
 * @example
 * const knightMove = { from: 'g1', to: 'f3', piece: { type: 'knight', color: 'white' } };
 * toSan({ move: knightMove }); // 'Nf3'
 * toSan({ move: knightMove, language: SAN_LANGUAGES.french }); // 'Cf3'
 * // The pawn of e7 takes on d8, becomes a queen and mates:
 * toSan({ move, promotedType: 'queen', isCheck: true, isCheckmate: true }); // 'exd8=Q#'
 */
export function toSan(params) {
  const {
    move,
    promotedType,
    isCheck,
    isCheckmate,
    rivalSquares,
    language = DEFAULT_SAN_LANGUAGE,
  } = params ?? {};
  const letters = getOwnValue({ table: PIECE_LETTERS_BY_LANGUAGE, key: language });
  const hasMove = typeof move === 'object' && move !== null;
  const canWrite = letters !== null && hasMove;
  if (!canWrite) return null;

  const { from, to, piece, captured, specialMove, promotion } = move;
  const areSquares = [from, to].every(isSquare);
  const letter = getOwnValue({ table: letters, key: piece?.type });
  const isKnownMove = areSquares && letter !== null;
  if (!isKnownMove) return null;

  const checkSign = getCheckSign({ isCheck, isCheckmate });
  const castling = getOwnValue({ table: CASTLING_SANS, key: specialMove });
  if (castling) return `${castling}${checkSign}`;

  const promotionSuffix = getPromotionSuffix({ promotion, promotedType, letters });
  if (promotionSuffix === null) return null;

  const isCapture = Boolean(captured) || specialMove === SPECIAL_MOVES.enPassant;
  const isPawn = piece.type === 'pawn';
  const origin = getOrigin({ from, isPawn, isCapture, rivalSquares });
  const captureSign = isCapture ? CAPTURE_SIGN : '';
  return `${letter}${origin}${captureSign}${to}${promotionSuffix}${checkSign}`;
}

/**
 * Lists the other pieces of the same type and color as the piece on a square that could also
 * move to a target square, which the SAN of the move must tell apart. Only legal moves count: a
 * pinned piece is no rival. Call it before the move is played.
 *
 * @param {object | null} [params]
 * @param {Chessboard} params.game The game, before the move.
 * @param {string} params.from The square of the moving piece.
 * @param {string} params.to The square it moves to.
 * @returns {string[]} The squares of those pieces, none for a value that is not a `Chessboard`,
 *   an empty `from` and a target that is not a square.
 * @example
 * // Knights on b1 and f3, both of which can reach d2:
 * getRivalSquares({ game, from: 'b1', to: 'd2' }); // ['f3']
 */
export function getRivalSquares(params) {
  const { game, from, to } = params ?? {};
  const isGame = game instanceof Chessboard;
  const piece = isGame ? game.board.get(from) : undefined;
  const isValidMove = Boolean(piece) && isSquare(to);
  if (!isValidMove) return [];

  const canAlsoReach = ([square, other]) => {
    const isSameKind = other.type === piece.type && other.color === piece.color;
    return square !== from && isSameKind && game.getMoves(square).includes(to);
  };
  // A snapshot: getMoves deletes and re-inserts Map keys, so a loop over the Map would never end.
  return [...game.board.entries()].filter(canAlsoReach).map(([square]) => square);
}
