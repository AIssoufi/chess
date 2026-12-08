import { getOpponent, isColor, isPromotionMove } from '@chess/rules';
import { GAME_OUTCOMES } from '../../game/constants.js';
import { DEFAULT_PERSPECTIVE, SQUARE_ACTIONS } from './constants.js';

/**
 * Returns the side shown at the bottom of the board.
 *
 * @param {object} params
 * @param {'white' | 'black'} params.turn The side to play.
 * @param {unknown} params.perspective The side of the person at the screen, at the bottom unless
 *   the board turns; white for a value that is not a color.
 * @param {boolean} params.flipsEachTurn Whether the board turns to the side to play at each move.
 * @param {boolean} params.isFlipped Whether the player turned the board around.
 * @returns {'white' | 'black'} The side at the bottom.
 * @example
 * getBottomColor({ turn: 'black', perspective: 'white', flipsEachTurn: false, isFlipped: false });
 * // 'white'
 * getBottomColor({ turn: 'black', perspective: 'white', flipsEachTurn: true, isFlipped: false });
 * // 'black'
 */
export function getBottomColor({ turn, perspective, flipsEachTurn, isFlipped }) {
  const ownColor = isColor(perspective) ? perspective : DEFAULT_PERSPECTIVE;
  const baseColor = flipsEachTurn ? turn : ownColor;
  return isFlipped ? getOpponent(baseColor) : baseColor;
}

/**
 * @typedef {object} SquareActionParams
 * @property {import('../../game/types.js').GameView} view The game.
 * @property {'white' | 'black' | null} playableColor The side whose pieces may move now.
 * @property {string | null} selectedSquare The square of the selected piece.
 * @property {string} square The square that was clicked, tapped, or chosen with the keyboard.
 */

/**
 * Tells what choosing a square does: it moves the selected piece there when it can, selects a
 * piece of the side that may move, or clears the selection.
 *
 * @param {SquareActionParams} params
 * @returns {{ type: string, square?: string, from?: string, to?: string, isPromotion?: boolean }}
 *   The action, whose `type` is one of `SQUARE_ACTIONS`: `move` with its squares and whether it
 *   promotes a pawn, `select` with its square, `clear`, or `none` while no piece may move.
 * @example
 * getSquareAction({ view, playableColor: 'white', selectedSquare: null, square: 'e2' });
 * // { type: 'select', square: 'e2' }
 */
export function getSquareAction({ view, playableColor, selectedSquare, square }) {
  if (!playableColor) return { type: SQUARE_ACTIONS.none };
  const targets = (selectedSquare && view.legalMoves[selectedSquare]) || [];
  if (targets.includes(square)) {
    const piece = view.pieces[selectedSquare];
    const isPromotion = isPromotionMove({ piece, to: square });
    return { type: SQUARE_ACTIONS.move, from: selectedSquare, to: square, isPromotion };
  }
  const isOwnPiece = view.pieces[square]?.color === playableColor;
  const canMove = Object.hasOwn(view.legalMoves, square);
  const isNewSelection = isOwnPiece && canMove && square !== selectedSquare;
  if (isNewSelection) return { type: SQUARE_ACTIONS.select, square };
  return { type: SQUARE_ACTIONS.clear };
}

/**
 * Tells how the board marks the end of a game: the mated king tips over, both kings light up on a
 * draw, and the board glows on a win.
 *
 * @param {object} params
 * @param {import('../../game/types.js').GameView} params.view The game.
 * @param {import('../../game/types.js').GameEnding | null} params.ending Its result, if it is over.
 * @returns {{ fallenKingColor: 'white' | 'black' | null, areKingsLit: boolean,
 *   isGlowing: boolean }} The effects, none while the game goes on.
 * @example
 * // After the fool's mate:
 * getEndingEffects({ view, ending }); // { fallenKingColor: 'white', areKingsLit: false, isGlowing: true }
 */
export function getEndingEffects({ view, ending }) {
  if (!ending) return { fallenKingColor: null, areKingsLit: false, isGlowing: false };
  const isCheckmate = view.outcome.outcome === GAME_OUTCOMES.checkmate;
  return {
    fallenKingColor: isCheckmate ? view.outcome.color : null,
    areKingsLit: !isCheckmate,
    isGlowing: ending.isWin,
  };
}
