import { getOpponent } from '@chess/rules';
import { AGREED_DRAW_REASON, GAME_OUTCOMES } from '../constants.js';
import { getGameOutcome } from '../moves/utils.js';

/**
 * Lists the squares that each piece of the side to play can reach.
 *
 * @param {import('@chess/rules').Chessboard} game The game.
 * @returns {Record<string, string[]>} The targets by the square of the piece, for the pieces that
 *   have at least one; empty once the game is over.
 */
function readLegalMoves(game) {
  if (game.isOver) return {};
  // A snapshot of the board: getMoves deletes and puts back its entries while it looks for checks.
  const entries = [...game.board.entries()];
  const legalMoves = {};
  for (const [square, piece] of entries) {
    if (piece.color !== game.currentColor) continue;
    const targets = game.getMoves(square);
    if (targets.length > 0) legalMoves[square] = targets;
  }
  return legalMoves;
}

/**
 * Returns the square of the king of a color.
 *
 * @param {object} params
 * @param {Record<string, import('../types.js').Piece>} params.pieces The pieces by square.
 * @param {string} params.color The color of the king.
 * @returns {string | null} The square, or `null` when the board holds no such king.
 */
function findKingSquare({ pieces, color }) {
  const isKingOfColor = ([, piece]) => piece.type === 'king' && piece.color === color;
  const entry = Object.entries(pieces).find(isKingOfColor);
  return entry ? entry[0] : null;
}

/**
 * Reads what the game screen shows of a game: its pieces, the side to play and its legal moves,
 * the king in check, the outcome and the moves played.
 *
 * @param {object} params
 * @param {import('@chess/rules').Chessboard} params.game The game.
 * @param {readonly import('../types.js').PlayedMove[]} params.moves The moves played on it, in
 *   order, as `playMove` describes them.
 * @returns {import('../types.js').GameView} The view, a copy that later moves leave unchanged.
 * @example
 * readGameView({ game: createGame(), moves: [] }).legalMoves.g1; // ['h3', 'f3']
 */
export function readGameView({ game, moves }) {
  const pieces = {};
  for (const [square, { type, color }] of game.board) pieces[square] = { type, color };
  const outcome = getGameOutcome(game);
  const checkSquare = outcome.isCheck ? findKingSquare({ pieces, color: outcome.color }) : null;
  return {
    pieces,
    turn: game.currentColor,
    legalMoves: readLegalMoves(game),
    checkSquare,
    outcome,
    isOver: game.isOver,
    moves: [...moves],
    lastMove: moves.at(-1) ?? null,
  };
}

/**
 * Ends a game on a draw that its players agreed to: the view of the game, over, with no legal
 * move and the outcome of a draw by agreement. A game already over keeps its own result.
 *
 * @param {import('../types.js').GameView} view The game.
 * @returns {import('../types.js').GameView} The view of the drawn game, a new one when the game
 *   was going on.
 * @example
 * readAgreedDrawView(view).outcome; // { outcome: 'draw', drawReason: 'agreement', … }
 */
export function readAgreedDrawView(view) {
  if (view.isOver) return view;
  const outcome = { ...view.outcome, outcome: GAME_OUTCOMES.draw, drawReason: AGREED_DRAW_REASON };
  return { ...view, legalMoves: {}, outcome, isOver: true };
}

/**
 * @typedef {object} ResignationViewParams
 * @property {import('../types.js').GameView} view The game.
 * @property {import('../types.js').Color} color The side that resigns, which may differ from the
 *   side to play, such as the player who resigns while the computer thinks.
 */

/**
 * Ends a game on the resignation of a side: the view of the game, over, with no legal move and
 * the outcome of a resignation, whose winner is the other side. A game already over keeps its own
 * result.
 *
 * @param {ResignationViewParams} params
 * @returns {import('../types.js').GameView} The view of the game won by the other side, a new one
 *   when the game was going on.
 * @example
 * readResignationView({ view, color: 'white' }).outcome;
 * // { outcome: 'resignation', winner: 'black', … }
 */
export function readResignationView({ view, color }) {
  if (view.isOver) return view;
  const outcome = {
    ...view.outcome,
    outcome: GAME_OUTCOMES.resignation,
    winner: getOpponent(color),
  };
  return { ...view, legalMoves: {}, outcome, isOver: true };
}
