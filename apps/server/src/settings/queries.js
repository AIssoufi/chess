/**
 * Reads the settings that the account of a player keeps, as they are written: another
 * version of the site may have written a value that this one does not know.
 *
 * @param {object} params
 * @param {D1Database} params.db The database of the accounts.
 * @param {string} params.userId The id of the player, the id of its Better Auth user.
 * @returns {Promise<Record<string, unknown>>} The settings, an empty object for an account that
 *   keeps none yet.
 */
export async function findSettings({ db, userId }) {
  const text = await db
    .prepare('SELECT settings FROM player_settings WHERE user_id = ?')
    .bind(userId)
    .first('settings');
  return text === null ? {} : JSON.parse(text);
}

/**
 * Keeps settings in the account of a player, in one statement, so that two devices that write at
 * the same moment both keep their changes: `initialSettings` only fill the settings that the
 * account does not keep yet, then `settings` replace theirs. The other settings stay.
 *
 * @param {object} params
 * @param {D1Database} params.db The database of the accounts.
 * @param {string} params.userId The id of the player.
 * @param {Record<string, string | boolean> | null} [params.settings] The changes, which
 *   `areSettings` accepts; `null` for none.
 * @param {Record<string, string | boolean> | null} [params.initialSettings] The settings of the
 *   device, which `areSettings` accepts; `null` for none.
 * @returns {Promise<void>}
 */
export async function saveSettings({ db, userId, settings = null, initialSettings = null }) {
  await db
    .prepare(
      `INSERT INTO player_settings (user_id, settings) VALUES (?1, json_patch(?2, ?3))
         ON CONFLICT (user_id) DO UPDATE
         SET settings = json_patch(json_patch(?2, player_settings.settings), ?3)`
    )
    .bind(userId, JSON.stringify(initialSettings ?? {}), JSON.stringify(settings ?? {}))
    .run();
}
