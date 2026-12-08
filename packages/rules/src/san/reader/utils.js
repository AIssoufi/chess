import Chessboard from '../../Chessboard.js';
import { CASTLING_KING_FILE_STEP, CASTLING_SIDES } from '../../moves/constants.js';
import { isPromotionMove } from '../../moves/utils.js';
import { BOARD_FILES } from '../../squares/constants.js';
import { CASTLING_MOVES_BY_SAN, ENGLISH_PIECE_TYPES, SAN_MOVE_PATTERN } from './constants.js';

/** The piece type of a SAN move written without a piece letter. */
const PAWN_TYPE = 'pawn';

/**
 * Tells whether a move of a king is a castling, which the model plays as the king's two-square
 * move and SAN writes `O-O` or `O-O-O`, never with the letter of the king.
 *
 * @param {object} params
 * @param {{ type: string }} params.piece The moving piece.
 * @param {string} params.from The square it leaves.
 * @param {string} params.to The square it reaches.
 * @returns {boolean} true for a king that crosses two files.
 */
function isCastlingMove({ piece, from, to }) {
  const fileDistance = Math.abs(BOARD_FILES.indexOf(from[0]) - BOARD_FILES.indexOf(to[0]));
  return piece.type === 'king' && fileDistance === CASTLING_KING_FILE_STEP;
}

/**
 * Lists the pieces of the side to move, with their squares. It reads a snapshot of the board,
 * since `getMoves` deletes and re-inserts its Map keys.
 *
 * @param {Chessboard} game The game.
 * @returns {Array<[string, { type: string, color: string }]>} The squares and the pieces.
 */
function getPiecesToMove(game) {
  const isPieceToMove = ([, piece]) => piece.color === game.currentColor;
  return [...game.board.entries()].filter(isPieceToMove);
}

/**
 * Finds the castling that a SAN names, when the side to move may castle on that side.
 *
 * @param {object} params
 * @param {Chessboard} params.game The game.
 * @param {string} params.castling The castling as the SAN writes it, such as `'O-O'` or `'0-0-0'`.
 * @returns {Array<{ from: string, to: string, promotion: null }>} The castling, or nothing when it
 *   is not legal.
 */
function findCastlings({ game, castling }) {
  const specialMove = CASTLING_MOVES_BY_SAN[castling];
  const { kingTargetFile } = CASTLING_SIDES.find((side) => side.specialMove === specialMove);
  const isKing = ([, piece]) => piece.type === 'king';
  const toCastling = ([from, piece]) => ({ from, piece, to: `${kingTargetFile}${from[1]}` });
  const isLegalCastling = ({ from, piece, to }) =>
    isCastlingMove({ piece, from, to }) && game.getMoves(from).includes(to);

  return getPiecesToMove(game)
    .filter(isKing)
    .map(toCastling)
    .filter(isLegalCastling)
    .map(({ from, to }) => ({ from, to, promotion: null }));
}

/**
 * Tells whether the origin that a SAN writes suits the moving piece: any file and rank for a
 * piece, which tell it apart from its rivals, but for a pawn its file with a capture and only
 * then, and never its rank, so that `e2e4` or `xd5` is no SAN.
 *
 * @param {object} params
 * @param {boolean} params.isPawn Whether the SAN names a pawn move.
 * @param {string | undefined} params.fromFile The file the SAN writes before the target square.
 * @param {string | undefined} params.fromRank The rank the SAN writes before the target square.
 * @param {boolean} params.isCapture Whether the SAN writes `x`.
 * @returns {boolean} true when the SAN writes the origin of its piece as the standard does.
 */
function isOriginWellWritten({ isPawn, fromFile, fromRank, isCapture }) {
  if (!isPawn) return true;
  const hasFile = fromFile !== undefined;
  const hasRank = fromRank !== undefined;
  return hasFile === isCapture && !hasRank;
}

/**
 * Tells whether a square lies on the file and the rank that a SAN writes before its target
 * square, when it writes them.
 *
 * @param {object} params
 * @param {string} params.square The square of a piece.
 * @param {string | undefined} params.fromFile The file of the SAN, if any.
 * @param {string | undefined} params.fromRank The rank of the SAN, if any.
 * @returns {boolean} true when the square matches both.
 */
function isOnOrigin({ square, fromFile, fromRank }) {
  const isOnFile = fromFile === undefined || square[0] === fromFile;
  const isOnRank = fromRank === undefined || square[1] === fromRank;
  return isOnFile && isOnRank;
}

/**
 * Tells whether a piece can legally move to the target square of a SAN, in the way the SAN
 * says: a capture only with `x`, a promotion only with its new piece, and no castling.
 *
 * @param {object} params
 * @param {Chessboard} params.game The game.
 * @param {string} params.from The square of the piece.
 * @param {{ type: string, color: string }} params.piece The piece.
 * @param {string} params.to The target square of the SAN.
 * @param {boolean} params.isCapture Whether the SAN writes `x`.
 * @param {string | null} params.promotion The promotion piece type of the SAN, or `null`.
 * @returns {boolean} true when the piece can play the move of the SAN.
 */
function canPlaySanMove({ game, from, piece, to, isCapture, promotion }) {
  const isLegalMove = game.getMoves(from).includes(to);
  if (!isLegalMove || isCastlingMove({ piece, from, to })) return false;

  // A pawn that changes file captures, en passant included; another piece captures what it lands on
  const isPawn = piece.type === PAWN_TYPE;
  const capturesPiece = isPawn ? from[0] !== to[0] : game.board.has(to);
  const promotesPawn = isPromotionMove({ piece, to });
  const hasPromotion = promotion !== null;
  return capturesPiece === isCapture && promotesPawn === hasPromotion;
}

/**
 * Finds the moves of the side to move that a SAN other than a castling may name.
 *
 * @param {object} params
 * @param {Chessboard} params.game The game.
 * @param {Record<string, string | undefined>} params.groups The named groups of the SAN, as
 *   `SAN_MOVE_PATTERN` reads them.
 * @returns {Array<{ from: string, to: string, promotion: string | null }>} The moves: none when
 *   the SAN names no legal move, several when it is ambiguous.
 */
function findPieceMoves({ game, groups }) {
  const { letter, fromFile, fromRank, capture, to } = groups;
  const type = letter === undefined ? PAWN_TYPE : ENGLISH_PIECE_TYPES[letter];
  const isPawn = type === PAWN_TYPE;
  const isCapture = capture !== undefined;
  const promotion = groups.promotion === undefined ? null : ENGLISH_PIECE_TYPES[groups.promotion];
  if (!isOriginWellWritten({ isPawn, fromFile, fromRank, isCapture })) return [];

  const isCandidate = ([square, piece]) =>
    piece.type === type && isOnOrigin({ square, fromFile, fromRank });
  const playsSanMove = ([from, piece]) =>
    canPlaySanMove({ game, from, piece, to, isCapture, promotion });
  return getPiecesToMove(game)
    .filter(isCandidate)
    .filter(playsSanMove)
    .map(([from]) => ({ from, to, promotion }));
}

/**
 * Reads a move written in English Standard Algebraic Notation (SAN), as PGN writes it (section
 * 8.2.3 of its standard), in the position of a game, and returns the legal move it names.
 *
 * It accepts the SAN that `toSan` writes, and the usual variants: castling with zeros (`0-0`,
 * `0-0-0`), a promotion without `=` (`e8Q`), a file or a rank that tells apart a piece without
 * rival (`Ngf3`), and a `+` or `#` that it does not check, followed by one of the move suffix
 * annotations `!`, `?`, `!!`, `??`, `!?` and `?!`. It never guesses: a SAN that names two legal
 * moves, such as `Nd2` with knights on b1 and f3, names none.
 *
 * It reads the move without playing it: `playUci` plays it once `toUci` writes it.
 *
 * @param {object | null} [params]
 * @param {Chessboard} params.game The game, which stays unchanged.
 * @param {unknown} params.san The move, such as `'Nf3'`, `'exd8=Q#'` or `'O-O-O'`.
 * @returns {{ from: string, to: string, promotion: string | null } | null} The move, in the shape
 *   that `parseUci` returns: its squares and the type of the promotion piece, `null` for none.
 *   `null` when the game is not a `Chessboard`, is over or awaits a promotion, and for a SAN that
 *   is not a string or not well-formed (a French letter, a pawn capture without the file of the
 *   pawn, a king move of two files instead of `O-O`), names no legal move, writes `x` for a move
 *   that captures nothing or leaves it out for a capture, lacks the new piece of a promotion or
 *   names one for another move, or is ambiguous.
 * @example
 * const game = new Chessboard();
 * game.initialize();
 * parseSan({ game, san: 'Nf3' }); // { from: 'g1', to: 'f3', promotion: null }
 * parseSan({ game, san: 'Nf6' }); // null: black is not to move
 * // Knights on b1 and f3, both of which can reach d2:
 * parseSan({ game, san: 'Nd2' }); // null
 * parseSan({ game, san: 'Nbd2' }); // { from: 'b1', to: 'd2', promotion: null }
 */
export function parseSan(params) {
  const { game, san } = params ?? {};
  const isGame = game instanceof Chessboard;
  const match = typeof san === 'string' ? SAN_MOVE_PATTERN.exec(san) : null;
  if (!isGame || !match) return null;
  const isAwaitingMove = !game.isOver && game.promotionSquare === null;
  if (!isAwaitingMove) return null;

  const { castling } = match.groups;
  const isCastling = castling !== undefined;
  const moves = isCastling
    ? findCastlings({ game, castling })
    : findPieceMoves({ game, groups: match.groups });
  const isUnambiguous = moves.length === 1;
  return isUnambiguous ? moves[0] : null;
}
