import { SHORTCUT_MODIFIERS } from '../Board/constants.js';
import {
  FIRST_PLY,
  MOVE_PLACEMENTS,
  MOVE_STEP_KEYS,
  MOVE_STEPS,
  MOVES_PER_TURN,
} from './constants.js';

/**
 * @typedef {object} MoveTurn
 * @property {number} number The number of the turn, from 1.
 * @property {import('../../game/types.js').PlayedMove | null} white The move of white.
 * @property {import('../../game/types.js').PlayedMove | null} black The move of black, `null`
 *   while black has not answered.
 */

/**
 * Groups the moves of a game by turn, white first, as the move list numbers them.
 *
 * @param {readonly import('../../game/types.js').PlayedMove[]} moves The moves, in order.
 * @returns {MoveTurn[]} One turn per pair of moves.
 * @example
 * getMoveTurns([e4, e5, nf3]);
 * // [{ number: 1, white: e4, black: e5 }, { number: 2, white: nf3, black: null }]
 */
export function getMoveTurns(moves) {
  const turns = [];
  for (let index = 0; index < moves.length; index += MOVES_PER_TURN) {
    turns.push({
      number: index / MOVES_PER_TURN + 1,
      white: moves[index],
      black: moves[index + 1] ?? null,
    });
  }
  return turns;
}

/**
 * @typedef {object} ShownPlyParams
 * @property {unknown} ply The number of the move to show, such as the move under review.
 * @property {number} moveCount The number of moves of the game.
 */

/**
 * Tells which move the list shows in brass: the move asked for when the game has it, otherwise
 * the last one, the current position.
 *
 * @param {ShownPlyParams} params
 * @returns {number} The number of the move, from 1, or `0` for a game without moves.
 * @example
 * getShownPly({ ply: 2, moveCount: 5 }); // 2
 * getShownPly({ ply: 9, moveCount: 5 }); // 5
 * getShownPly({ ply: undefined, moveCount: 0 }); // 0
 */
export function getShownPly({ ply, moveCount }) {
  const count = Number.isInteger(moveCount) && moveCount > 0 ? moveCount : 0;
  const isMoveOfGame = Number.isInteger(ply) && ply >= FIRST_PLY && ply <= count;
  return isMoveOfGame ? ply : count;
}

/**
 * @typedef {object} StepPlyParams
 * @property {number} ply The number of the move shown, as `getShownPly` gives it.
 * @property {number} moveCount The number of moves of the game.
 * @property {string} step The step, one of `MOVE_STEPS`.
 */

/**
 * Tells which move a step of the navigation shows, kept between the first and the last move: a
 * step past either end stops there, and an unknown step stays on the move shown.
 *
 * @param {StepPlyParams} params
 * @returns {number} The number of the move to show, `0` for a game without moves.
 * @example
 * getStepPly({ ply: 3, moveCount: 5, step: 'previous' }); // 2
 * getStepPly({ ply: 1, moveCount: 5, step: 'previousTurn' }); // 1
 * getStepPly({ ply: 3, moveCount: 5, step: 'last' }); // 5
 */
export function getStepPly({ ply, moveCount, step }) {
  const shownPly = getShownPly({ ply, moveCount });
  if (shownPly === 0) return 0;
  const targets = {
    [MOVE_STEPS.first]: FIRST_PLY,
    [MOVE_STEPS.previous]: shownPly - 1,
    [MOVE_STEPS.next]: shownPly + 1,
    [MOVE_STEPS.last]: moveCount,
    [MOVE_STEPS.previousTurn]: shownPly - MOVES_PER_TURN,
    [MOVE_STEPS.nextTurn]: shownPly + MOVES_PER_TURN,
  };
  const target = Object.hasOwn(targets, step) ? targets[step] : shownPly;
  return Math.min(Math.max(target, FIRST_PLY), moveCount);
}

/**
 * Tells which step a key pressed in the list takes, as `MOVE_STEP_KEYS` says, unless a modifier
 * makes it a shortcut of the browser or the system, such as Alt+Left to go back.
 *
 * @param {Pick<KeyboardEvent, 'key' | 'altKey' | 'ctrlKey' | 'metaKey'>} event The key event.
 * @returns {string | null} The step, one of `MOVE_STEPS`, or `null` for another key.
 * @example
 * getKeyStep({ key: 'ArrowLeft' }); // 'previous'
 * getKeyStep({ key: 'ArrowLeft', altKey: true }); // null
 */
export function getKeyStep(event) {
  const isShortcut = SHORTCUT_MODIFIERS.some((modifier) => event?.[modifier] === true);
  const key = event?.key;
  const isStepKey = typeof key === 'string' && Object.hasOwn(MOVE_STEP_KEYS, key);
  if (isShortcut || !isStepKey) return null;
  return MOVE_STEP_KEYS[key];
}

/**
 * @typedef {object} ScrollTopParams
 * @property {number} scrollTop How far the list is scrolled, in pixels.
 * @property {number} viewHeight The height of the part of the list in sight.
 * @property {number} itemTop The top of the move to show, from the top of the content of the list.
 * @property {number} itemBottom The bottom of that move, from the same top.
 * @property {number} [margin] The room to keep between the move and the edges of the list.
 */

/**
 * Tells how far to scroll a list so that one of its moves is in sight, with some room around it,
 * moving it as little as it can: not at all when the move is in sight already.
 *
 * @param {ScrollTopParams} params
 * @returns {number} The scroll position, never negative; the current one for a bad measure.
 * @example
 * getScrollTopToShow({ scrollTop: 200, viewHeight: 300, itemTop: 40, itemBottom: 76, margin: 4 });
 * // 36
 */
export function getScrollTopToShow({ scrollTop, viewHeight, itemTop, itemBottom, margin = 0 }) {
  const measures = [scrollTop, viewHeight, itemTop, itemBottom, margin];
  if (!measures.every(Number.isFinite)) return Number.isFinite(scrollTop) ? scrollTop : 0;
  const top = itemTop - margin;
  const bottom = itemBottom + margin;
  if (top < scrollTop) return Math.max(top, 0);
  const viewBottom = scrollTop + viewHeight;
  if (bottom > viewBottom) return Math.max(bottom - viewHeight, 0);
  return scrollTop;
}

/**
 * @typedef {object} MovePlacementParams
 * @property {unknown} [isInSheet] Whether the list stands in the sheet of a phone.
 * @property {unknown} [isInColumn] Whether the list stands in the column of a phone held sideways.
 */

/**
 * Tells where the list stands, one of `MOVE_PLACEMENTS`: in the sheet when it says so, even in the
 * column, then in the column, and in its card otherwise. Only `true` counts.
 *
 * @param {MovePlacementParams} [params]
 * @returns {'card' | 'sheet' | 'column'} The placement.
 * @example
 * getMovePlacement({ isInColumn: true }); // 'column'
 * getMovePlacement({ isInSheet: true, isInColumn: true }); // 'sheet'
 */
export function getMovePlacement({ isInSheet, isInColumn } = {}) {
  if (isInSheet === true) return MOVE_PLACEMENTS.sheet;
  if (isInColumn === true) return MOVE_PLACEMENTS.column;
  return MOVE_PLACEMENTS.card;
}
