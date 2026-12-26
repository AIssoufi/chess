import { MOVE_SEPARATOR } from './constants.js';

/**
 * A game as the history lists it, without its moves.
 *
 * @typedef {Omit<import('../application/saveFinishedGame.js').SavedGame, 'moves'>} HistoryGame
 */

/**
 * Keeps a finished game in an account. One statement decides whether the account already keeps it,
 * so that the same game sent twice at the same moment has one row; the first one stays.
 *
 * @param {object} params
 * @param {D1Database} params.db The database of the accounts.
 * @param {string} params.userId The id of the player.
 * @param {import('../application/saveFinishedGame.js').SavedGame} params.game The game.
 * @returns {Promise<void>}
 */
export async function insertGame({ db, userId, game }) {
  const { id, mode, moves, result, endReason, endedAt, level, playerColor } = game;
  await db
    .prepare(
      `INSERT INTO game
           (user_id, id, mode, moves, result, end_reason, ended_at, computer_level, player_color)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (user_id, id) DO NOTHING`
    )
    .bind(
      userId,
      id,
      mode,
      moves.join(MOVE_SEPARATOR),
      result,
      endReason,
      endedAt,
      level,
      playerColor
    )
    .run();
}

/**
 * Reads a page of the history of an account, the last game to end first, and how many games the
 * account keeps.
 *
 * @param {object} params
 * @param {D1Database} params.db The database of the accounts.
 * @param {string} params.userId The id of the player.
 * @param {string | null} params.cursor The id of the last game of the page before, or `null` for
 *   the first page. An id that is not of a game of this account gives an empty page.
 * @param {number} params.limit The most games of the page.
 * @returns {Promise<{ games: HistoryGame[], total: number }>} The page.
 */
export async function findGames({ db, userId, cursor, limit }) {
  const [page, count] = await db.batch([
    db
      .prepare(
        `SELECT id, mode, result, end_reason AS endReason, ended_at AS endedAt,
             computer_level AS level, player_color AS playerColor
           FROM game
           WHERE user_id = ?1 AND (?2 IS NULL OR (ended_at, id) <
             (SELECT ended_at, id FROM game WHERE user_id = ?1 AND id = ?2))
           ORDER BY ended_at DESC, id DESC LIMIT ?3`
      )
      .bind(userId, cursor, limit),
    db.prepare('SELECT count(*) AS total FROM game WHERE user_id = ?').bind(userId),
  ]);
  return { games: page.results, total: count.results[0].total };
}
