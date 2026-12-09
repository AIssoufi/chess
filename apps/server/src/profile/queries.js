import { PSEUDO_WRITE_RESULTS } from './constants.js';
import { isPseudoTakenError } from './utils.js';

/**
 * The profile of a player, as the table `profile` keeps it.
 *
 * @typedef {object} Profile
 * @property {string} pseudo The pseudo that the other players see.
 * @property {string} createdAt When the profile was written, in ISO 8601.
 */

/**
 * Reads the profile of a player.
 *
 * @param {object} params
 * @param {D1Database} params.db The database of the accounts.
 * @param {string} params.userId The id of the player, the id of its Better Auth user.
 * @returns {Promise<Profile | null>} The profile, or `null` when the player has none yet, such as
 *   after a sign-up whose pseudo another player took at the same moment.
 */
export function findProfile({ db, userId }) {
  return db
    .prepare('SELECT pseudo, created_at AS createdAt FROM profile WHERE user_id = ?')
    .bind(userId)
    .first();
}

/**
 * Tells whether a player already has a pseudo, whatever the case of its ASCII letters, which the
 * column compares without.
 *
 * @param {object} params
 * @param {D1Database} params.db The database of the accounts.
 * @param {string} params.pseudo The pseudo, as `normalizePseudo` gives it.
 * @returns {Promise<boolean>} Whether a profile holds it.
 */
export async function isPseudoTaken({ db, pseudo }) {
  const row = await db.prepare('SELECT 1 FROM profile WHERE pseudo = ?').bind(pseudo).first();
  return row !== null;
}

/**
 * Gives a player a pseudo: changes the one of its profile, or writes its profile with it when it
 * has none. The column refuses a pseudo that another player has, even one taken between a check
 * and this write.
 *
 * @param {object} params
 * @param {D1Database} params.db The database of the accounts.
 * @param {string} params.userId The id of the player.
 * @param {string} params.pseudo The pseudo, as `normalizePseudo` gives it.
 * @param {Date} [params.now] The time of the write, now by default.
 * @returns {Promise<'saved' | 'taken'>} `saved` once the player has the pseudo, `taken` when
 *   another player has it.
 */
export async function savePseudo({ db, userId, pseudo, now = new Date() }) {
  try {
    const update = await db
      .prepare('UPDATE profile SET pseudo = ? WHERE user_id = ?')
      .bind(pseudo, userId)
      .run();
    const hasNoProfile = update.meta.changes === 0;
    if (hasNoProfile) {
      await db
        .prepare('INSERT INTO profile (user_id, pseudo, created_at) VALUES (?, ?, ?)')
        .bind(userId, pseudo, now.toISOString())
        .run();
    }
    return PSEUDO_WRITE_RESULTS.saved;
  } catch (error) {
    if (isPseudoTakenError(error)) return PSEUDO_WRITE_RESULTS.taken;
    throw error;
  }
}
