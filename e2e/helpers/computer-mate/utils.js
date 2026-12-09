import { expect } from '@playwright/test';
import { press } from '../board/utils.js';
import { getBoardSquare, playBoardMoves } from '../game-screen/utils.js';
import {
  BLACK_BISHOP_LABEL,
  BLACK_QUEEN_LABEL,
  EMPTY_SQUARE_SUFFIX,
  FILES,
  LAST_MOVE,
  MATING_SQUARE,
  OPENING_MOVE,
  TARGET_SUFFIX,
  WAITING_MOVES,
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
 * Lists the squares strictly between two squares of one rank, file or diagonal.
 *
 * @param {object} params
 * @param {string} params.from The first square, from `a1` to `h8`.
 * @param {string} params.to The last square.
 * @returns {string[] | null} The squares between them, from `from`, or `null` when no rank, file
 *   nor diagonal joins them or when they are the same square.
 * @example
 * listSquaresBetween({ from: 'd8', to: 'h4' }); // ['e7', 'f6', 'g5']
 */
export function listSquaresBetween({ from, to }) {
  const fromFile = FILES.indexOf(from[0]);
  const toFile = FILES.indexOf(to[0]);
  const fromRank = Number(from[1]);
  const toRank = Number(to[1]);
  const fileDistance = Math.abs(toFile - fromFile);
  const rankDistance = Math.abs(toRank - fromRank);
  const distance = Math.max(fileDistance, rankDistance);
  const isLine = fileDistance === 0 || rankDistance === 0 || fileDistance === rankDistance;
  if (distance === 0 || !isLine) return null;

  const fileStep = Math.sign(toFile - fromFile);
  const rankStep = Math.sign(toRank - fromRank);
  return Array.from({ length: distance - 1 }, (_, index) => {
    const step = index + 1;
    return `${FILES[fromFile + fileStep * step]}${fromRank + rankStep * step}`;
  });
}

/**
 * Tells whether two squares share a diagonal.
 *
 * @param {object} params
 * @param {string} params.from The first square, from `a1` to `h8`.
 * @param {string} params.to The other square.
 * @returns {boolean} `true` on one diagonal.
 */
function isOnDiagonal({ from, to }) {
  const fileDistance = Math.abs(FILES.indexOf(to[0]) - FILES.indexOf(from[0]));
  const rankDistance = Math.abs(Number(to[1]) - Number(from[1]));
  return fileDistance === rankDistance;
}

/**
 * Lists the squares whose name holds a piece.
 *
 * @param {object} params
 * @param {Record<string, string>} params.names The name of each square.
 * @param {string} params.label The name of the piece, after its separator, such as `, fou noir`.
 * @returns {string[]} The squares of that piece.
 */
function findPieceSquares({ names, label }) {
  return Object.keys(names).filter((square) => names[square].includes(label));
}

/**
 * Tells whether a piece reaches h4 from its square once the g pawn stands on g4: every square
 * between them is empty, and the pawn is not one of them.
 *
 * @param {object} params
 * @param {Record<string, string>} params.names The name of each square.
 * @param {string} params.from The square of the piece.
 * @returns {boolean} `true` when the way to h4 is open.
 */
function isWayToMatingSquareOpen({ names, from }) {
  const path = listSquaresBetween({ from, to: MATING_SQUARE });
  if (path === null) return false;
  const isPathEmpty = path.every((square) => names[square].endsWith(EMPTY_SQUARE_SUFFIX));
  const doesPawnBlockPath = path.includes(LAST_MOVE.to);
  return isPathEmpty && !doesPawnBlockPath;
}

/**
 * Tells whether the computer mates on h4 once the player has pushed its g pawn: the black queen
 * or a black bishop reaches that empty square, which nothing of the player can then cover.
 *
 * @param {Record<string, string>} names The name of each square, as `readSquareNames` reads it.
 * @returns {boolean} `true` when pushing the g pawn lets the computer mate.
 */
export function isMateOnLastMove(names) {
  const isMatingSquareEmpty = names[MATING_SQUARE]?.endsWith(EMPTY_SQUARE_SUFFIX) ?? false;
  if (!isMatingSquareEmpty) return false;

  const queens = findPieceSquares({ names, label: BLACK_QUEEN_LABEL });
  const bishops = findPieceSquares({ names, label: BLACK_BISHOP_LABEL }).filter((square) =>
    isOnDiagonal({ from: square, to: MATING_SQUARE })
  );
  return [...queens, ...bishops].some((from) => isWayToMatingSquareOpen({ names, from }));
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
 * Plays the first of some moves that the board allows: presses the piece of each in turn, until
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
    await press(getBoardSquare({ page, square: from }));
    const target = getBoardSquare({ page, square: to });
    const targetName = (await target.getAttribute('aria-label')) ?? '';
    if (targetName.endsWith(TARGET_SUFFIX)) {
      await press(target);
      return true;
    }
  }
  return false;
}

/**
 * Plays the first legal move of the player in the order of the board: presses each of its pieces
 * until one shows a possible move, then presses that square. It gets the player out of a check.
 *
 * @param {import('@playwright/test').Page} page The page of the game.
 * @returns {Promise<void>} Resolves once the move is played.
 * @throws {Error} When no piece of the player can move.
 */
async function playAnyMove(page) {
  const names = await readSquareNames(page);
  const pieces = Object.keys(names).filter((square) => holdsWhitePiece(names[square]));
  for (const square of pieces) {
    await press(getBoardSquare({ page, square }));
    const targets = page.locator(`[data-square][aria-label$="${TARGET_SUFFIX}"]`);
    if ((await targets.count()) > 0) {
      await press(targets.first());
      return;
    }
  }
  throw new Error('No piece of the player can move');
}

/**
 * Lets the computer, playing black, mate the player: opens the diagonal of the king with f3, then
 * waits with moves far from it until the black queen or a black bishop can reach h4, and pushes
 * the g pawn then.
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
  await expect(playerTurn).toBeVisible({ timeout });
  await playBoardMoves({ page, moves: [OPENING_MOVE] });

  for (let count = 0; count < maxMoves; count += 1) {
    await expect(playerTurn.or(endCard)).toBeVisible({ timeout });
    if (await endCard.isVisible()) return;

    const names = await readSquareNames(page);
    const moves = isMateOnLastMove(names) ? [LAST_MOVE, ...WAITING_MOVES] : WAITING_MOVES;
    const isPlayed = await playFirstLegalMove({ page, moves });
    if (!isPlayed) await playAnyMove(page);
  }
  await expect(endCard).toBeVisible({ timeout });
}
