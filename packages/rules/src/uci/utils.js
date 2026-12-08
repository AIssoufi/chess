import Chessboard from '../Chessboard.js';
import { PROMOTION_PIECE_TYPES } from '../moves/constants.js';
import { isPromotionMove } from '../moves/utils.js';
import { isSquare } from '../squares/utils.js';
import { PROMOTION_LETTERS, PROMOTION_TYPES, UCI_MOVE_PATTERN } from './constants.js';

/**
 * Reads a move written in UCI, the notation of chess engines: the square the piece leaves, the
 * square it reaches, then the lowercase letter of the promotion piece, if any. Castling is the
 * king's two-square move, such as `e1g1`.
 *
 * It checks the notation only, not the position: `playUci` tells whether a game accepts the move.
 *
 * @param {unknown} uci The move, such as `'e2e4'` or `'e7e8q'`.
 * @returns {{ from: string, to: string, promotion: string | null } | null} The squares of the move
 *   and the type of the promotion piece, `null` for none; or `null` for a value that is not a
 *   well-formed UCI move: not a string, of the wrong length, with a square off the board, the same
 *   square twice, as in the null move `0000`, an unknown or uppercase promotion letter, or any
 *   other character, spaces included.
 * @example
 * parseUci('e7e8q'); // { from: 'e7', to: 'e8', promotion: 'queen' }
 * parseUci('e7e8Q'); // null
 */
export function parseUci(uci) {
  if (typeof uci !== 'string') return null;
  const match = UCI_MOVE_PATTERN.exec(uci);
  if (!match) return null;

  const [, from, to, letter] = match;
  if (from === to) return null;
  const promotion = letter ? PROMOTION_TYPES[letter] : null;
  return { from, to, promotion };
}

/**
 * Writes a move in UCI, the reverse of `parseUci`: the square the piece leaves, the square it
 * reaches, then the lowercase letter of the promotion piece, if any. Castling, which the model
 * plays as the king's two-square move, gives that move, such as `e1g1`.
 *
 * @param {object | null} [move]
 * @param {string} move.from The square the piece leaves, such as `'e7'`.
 * @param {string} move.to The square the piece reaches, such as `'e8'`.
 * @param {string | null} [move.promotion] The type of the promotion piece, one of
 *   `PROMOTION_PIECE_TYPES`, or `null` or nothing for a move without promotion. The boolean
 *   `promotion` that `Chessboard#move` returns does not name the piece and is refused.
 * @returns {string | null} The move, such as `'e7e8q'`, or `null` when a square is not a square
 *   of the board, both squares are the same, or the promotion is not a promotion piece type.
 * @example
 * toUci({ from: 'e7', to: 'e8', promotion: 'queen' }); // 'e7e8q'
 * toUci({ from: 'e1', to: 'g1' }); // 'e1g1'
 */
export function toUci(move) {
  const { from, to, promotion = null } = move ?? {};
  const areDistinctSquares = isSquare(from) && isSquare(to) && from !== to;
  if (!areDistinctSquares) return null;

  if (promotion === null) return `${from}${to}`;
  const isPromotionType = PROMOTION_PIECE_TYPES.includes(promotion);
  if (!isPromotionType) return null;
  return `${from}${to}${PROMOTION_LETTERS[promotion]}`;
}

/**
 * Plays a move written in UCI on a game: `Chessboard#move`, then `promote` when a pawn reaches
 * the last rank, so that the turn passes in one call.
 *
 * The game stays unchanged whenever the move is refused, a promotion included: it never stops
 * on a pending promotion.
 *
 * @param {object | null} [params]
 * @param {Chessboard} params.game The game, changed in place when the move is played.
 * @param {unknown} params.uci The move, such as `'e2e4'`, `'e1g1'` or `'e7e8q'`.
 * @returns {object | null} What `Chessboard#move` returns, `from`, `to`, `piece`, `captured`,
 *   `specialMove` and `enPassantCaptureSquare`, with `promotion` holding the type of the
 *   promotion piece, `null` for none, so that `toUci` writes the move back. `null` when the game
 *   is not a `Chessboard`, the move is not well-formed UCI, it is illegal, a promotion lacks its
 *   letter, a move that is not one has a letter, the game is over or a promotion is pending.
 * @example
 * const game = loadFen('4k3/P7/8/8/8/8/8/4K3 w - - 0 1');
 * playUci({ game, uci: 'a7a8n' }); // { from: 'a7', to: 'a8', promotion: 'knight', ... }
 * playUci({ game, uci: 'e8e7q' }); // null: a king is not promoted
 */
export function playUci(params) {
  const { game, uci } = params ?? {};
  const isGame = game instanceof Chessboard;
  if (!isGame) return null;
  const parsedMove = parseUci(uci);
  if (!parsedMove) return null;

  const { from, to, promotion } = parsedMove;
  const isPromotion = isPromotionMove({ piece: game.getPiece(from), to });
  const hasPromotionLetter = promotion !== null;
  const doesLetterMatchMove = isPromotion === hasPromotionLetter;
  if (!doesLetterMatchMove) return null;

  const playedMove = game.move({ from, to });
  if (!playedMove) return null;
  if (isPromotion) game.promote({ position: to, type: promotion });
  return { ...playedMove, promotion };
}
