import { readSavedComputerGame } from '../../saved-computer-game/storage.js';
import { readResignationView } from '../../view/utils.js';
import { replaySession } from '../utils.js';

/**
 * @typedef {object} RestoredComputerGame
 * @property {number} level The level of the computer, from 1 to 8.
 * @property {'white' | 'black'} playerColor The side of the player.
 * @property {import('../utils.js').GameSession} session The game, its moves replayed.
 */

/**
 * Finds the last game against the computer that `localStorage` keeps, in progress or finished, the
 * resignation of the player included.
 *
 * @returns {RestoredComputerGame | null} The game, or `null` when none is kept, or one that is
 *   unreadable or whose moves are illegal.
 */
export function restoreComputerGame() {
  const savedGame = readSavedComputerGame();
  if (savedGame === null) return null;
  const { id, level, playerColor, moves, isResigned } = savedGame;
  const session = replaySession({ id, moves });
  if (!session) return null;
  if (!isResigned) return { level, playerColor, session };
  const view = readResignationView({ view: session.view, color: playerColor });
  return { level, playerColor, session: { ...session, view } };
}

/**
 * Tells whether `localStorage` keeps a game against the computer that is still going on.
 *
 * @returns {boolean} `false` when it keeps none, a finished one, or one that cannot be read.
 */
export function isComputerGameInProgress() {
  const restoredGame = restoreComputerGame();
  return restoredGame !== null && !restoredGame.session.view.isOver;
}
