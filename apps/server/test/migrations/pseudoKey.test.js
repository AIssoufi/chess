import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetAccounts } from '../helpers/accounts.js';

/** The migration that adds the key of the pseudo, by its name in `migrations/`. */
const PSEUDO_KEY_MIGRATION = '0003_pseudo_key.sql';

/** The time of the writes of the tests. */
const NOW = '2026-12-09T10:00:00.000Z';

/** How the code deployed before the migration writes a profile: without a key. */
const INSERT_WITHOUT_KEY = 'INSERT INTO profile (user_id, pseudo, created_at) VALUES (?, ?, ?)';

/** The players of the tests, each with the Better Auth user that its profile needs. */
const USER_IDS = Object.freeze(['ada', 'magnus', 'elodie', 'elise']);

/**
 * Writes a Better Auth user, which a profile needs.
 *
 * @param {string} id The id of the user.
 * @returns {D1PreparedStatement} The statement, for a batch.
 */
function insertUser(id) {
  return env.DB.prepare(
    `INSERT INTO "user" ("id", "name", "email", "emailVerified", "createdAt", "updatedAt")
       VALUES (?, '', ?, 0, ?, ?)`
  ).bind(id, `${id}@exemple.fr`, NOW, NOW);
}

/**
 * Writes a profile as the code deployed before the migration does, without a key.
 *
 * @param {object} params
 * @param {string} params.userId The id of the player.
 * @param {string} params.pseudo The pseudo.
 * @returns {D1PreparedStatement} The statement, for a batch or a run.
 */
function insertWithoutKey({ userId, pseudo }) {
  return env.DB.prepare(INSERT_WITHOUT_KEY).bind(userId, pseudo, NOW);
}

/**
 * Reads the pseudo and the key of each profile, in the order of the pseudos.
 *
 * @returns {Promise<{ pseudo: string, pseudoKey: string | null }[]>} The profiles.
 */
async function readKeys() {
  const { results } = await env.DB.prepare(
    'SELECT pseudo, pseudo_key AS pseudoKey FROM profile ORDER BY user_id'
  ).all();
  return results;
}

beforeEach(async () => {
  await resetAccounts();
  await env.DB.batch(USER_IDS.map(insertUser));
});

describe('the migration of the key of the pseudo', () => {
  it('lets the code deployed before it write profiles without a key', async () => {
    await env.DB.batch([
      insertWithoutKey({ userId: 'ada', pseudo: 'Ada' }),
      insertWithoutKey({ userId: 'magnus', pseudo: 'Magnus' }),
    ]);

    expect(await readKeys()).toEqual([
      { pseudo: 'Ada', pseudoKey: null },
      { pseudo: 'Magnus', pseudoKey: null },
    ]);
  });

  it('still refuses to that code a pseudo that differs by the case of ASCII letters', async () => {
    await insertWithoutKey({ userId: 'ada', pseudo: 'Ada' }).run();

    await expect(insertWithoutKey({ userId: 'magnus', pseudo: 'ADA' }).run()).rejects.toThrow(
      /UNIQUE constraint failed: profile\.pseudo\b/
    );
  });

  it('fills the key of the profiles written before it, and keeps it unique', async () => {
    await env.DB.batch([
      env.DB.prepare('DROP INDEX profile_pseudo_key'),
      env.DB.prepare('ALTER TABLE profile DROP COLUMN pseudo_key'),
      insertWithoutKey({ userId: 'ada', pseudo: 'Ada' }),
      insertWithoutKey({ userId: 'magnus', pseudo: 'MAGNUS' }),
      insertWithoutKey({ userId: 'elodie', pseudo: 'Élodie' }),
      insertWithoutKey({ userId: 'elise', pseudo: 'élise' }),
    ]);
    const { queries } = env.TEST_MIGRATIONS.find(({ name }) => name === PSEUDO_KEY_MIGRATION);
    await env.DB.batch(queries.map((query) => env.DB.prepare(query)));

    expect(await readKeys()).toEqual([
      { pseudo: 'Ada', pseudoKey: 'ada' },
      { pseudo: 'élise', pseudoKey: 'élise' },
      { pseudo: 'Élodie', pseudoKey: 'Élodie' },
      { pseudo: 'MAGNUS', pseudoKey: 'magnus' },
    ]);
    await expect(
      env.DB.prepare(`UPDATE profile SET pseudo = 'ada_2', pseudo_key = 'ada' WHERE user_id = ?`)
        .bind('magnus')
        .run()
    ).rejects.toThrow(/UNIQUE constraint failed: profile\.pseudo_key\b/);
  });
});
