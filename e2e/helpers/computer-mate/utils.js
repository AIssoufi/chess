import { expect } from '@playwright/test';
import { PROMOTION_TEXTS } from '../../../apps/web/src/components/PromotionChooser/constants.js';
import { press } from '../board/utils.js';
import { getBoardSquare } from '../game-screen/utils.js';
import {
  PLAYER_MOVES,
  PLAYER_PAWN_LABEL,
  PROMOTION_CHOICE,
  PROMOTION_RANK,
  SELECTED_SUFFIX,
  TARGET_SUFFIX,
  WHITE_PIECE_LABELS,
} from './constants.js';

/**
 * Reads the name of every square of the board, which says its piece, such as `e2, pion blanc`.
 *
 * @param {import('@playwright/test').Page} page The page of the game.
 * @returns {Promise<Record<string, string>>} The name of each square, by square.
 */
export function readSquareNames(page) {
  return page.evaluate(() =>
    Object.fromEntries(
      [...document.querySelectorAll('[data-square]')].map((cell) => [
        cell.dataset.square,
        cell.getAttribute('aria-label') ?? '',
      ])
    )
  );
}

/**
 * Tells whether the name of a square says that it holds a piece of the player.
 *
 * @param {string | undefined} name The name of the square.
 * @returns {boolean} `true` for a white piece.
 */
function holdsWhitePiece(name = '') {
  return WHITE_PIECE_LABELS.some((label) => name.includes(label));
}

/**
 * Selects the piece of a square, unless it is selected already: a press on the selected piece
 * would let it go, so that a piece left selected by the try of an earlier move would show no
 * possible move.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {string} params.square The square of a piece of the player.
 * @returns {Promise<void>} Resolves once the piece is pressed, or found selected.
 */
async function selectPiece({ page, square }) {
  const cell = getBoardSquare({ page, square });
  const name = (await cell.getAttribute('aria-label')) ?? '';
  if (!name.includes(SELECTED_SUFFIX)) await press(cell);
}

/**
 * Plays the move of the selected piece to one of its possible moves, and promotes a pawn that
 * reaches its last rank: until then, the choice of its new piece covers the board and keeps every
 * other press from it.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {string} params.name The name of the square of the selected piece.
 * @param {import('@playwright/test').Locator} params.target The square to move it to.
 * @returns {Promise<void>} Resolves once the move is played.
 */
async function playTo({ page, name, target }) {
  const to = (await target.getAttribute('data-square')) ?? '';
  await press(target);
  const isPromotion = name.includes(PLAYER_PAWN_LABEL) && to.endsWith(PROMOTION_RANK);
  if (!isPromotion) return;
  const choice = page.getByRole('dialog', { name: PROMOTION_TEXTS.title });
  await press(choice.getByRole('button', { name: PROMOTION_CHOICE, exact: true }));
}

/**
 * Plays the first of some moves that the board allows: selects the piece of each in turn, until
 * its destination is a possible move, then presses that destination.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {readonly { from: string, to: string }[]} params.moves The moves, in the order tried.
 * @returns {Promise<boolean>} `true` once a move is played, `false` when none is legal.
 */
async function playFirstLegalMove({ page, moves }) {
  const names = await readSquareNames(page);
  for (const { from, to } of moves) {
    if (!holdsWhitePiece(names[from])) continue;
    await selectPiece({ page, square: from });
    const target = getBoardSquare({ page, square: to });
    const targetName = (await target.getAttribute('aria-label')) ?? '';
    if (targetName.endsWith(TARGET_SUFFIX)) {
      await playTo({ page, name: names[from], target });
      return true;
    }
  }
  return false;
}

/**
 * Plays the first legal move of the player in the order of the board: selects each of its pieces
 * until one shows a possible move, then plays it there. It gets the player out of a check.
 *
 * @param {import('@playwright/test').Page} page The page of the game.
 * @returns {Promise<void>} Resolves once the move is played.
 * @throws {Error} When no piece of the player can move.
 */
async function playAnyMove(page) {
  const names = await readSquareNames(page);
  const pieces = Object.keys(names).filter((square) => holdsWhitePiece(names[square]));
  for (const square of pieces) {
    await selectPiece({ page, square });
    const targets = page.locator(`[data-square][aria-label$="${TARGET_SUFFIX}"]`);
    if ((await targets.count()) > 0) {
      await playTo({ page, name: names[square], target: targets.first() });
      return;
    }
  }
  throw new Error('No piece of the player can move');
}

/**
 * Lets the computer, playing black, mate the player: pushes the f and g pawns of the fool's mate,
 * which open the king to a queen or a bishop on h4, then waits with moves far from the king until
 * the computer mates there.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of a game against the computer,
 *   the player playing white.
 * @param {import('@playwright/test').Locator} params.playerTurn The status of the turn of the
 *   player.
 * @param {import('@playwright/test').Locator} params.endCard The card of the end of the game.
 * @param {number} params.maxMoves The most moves of the player before the computer must have
 *   mated.
 * @param {number} params.timeout How long a reply of the engine may take, in milliseconds.
 * @returns {Promise<void>} Resolves once the end card shows.
 */
export async function letComputerMate({ page, playerTurn, endCard, maxMoves, timeout }) {
  for (let count = 0; count < maxMoves; count += 1) {
    await expect(playerTurn.or(endCard)).toBeVisible({ timeout });
    if (await endCard.isVisible()) return;

    const isPlayed = await playFirstLegalMove({ page, moves: PLAYER_MOVES });
    if (!isPlayed) await playAnyMove(page);
  }
  await expect(endCard).toBeVisible({ timeout });
}
