import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { savePseudo } from '../../src/profile/queries.js';
import { findSettings, saveSettings } from '../../src/settings/queries.js';
import { insertUser, resetAccounts } from '../helpers/accounts.js';

/** The migration that adds the settings, by its name in `migrations/`. */
const PLAYER_SETTINGS_MIGRATION = '0004_player_settings.sql';

/** Writes settings as they are, without the checks of the Worker. */
const INSERT_SETTINGS = 'INSERT INTO player_settings (user_id, settings) VALUES (?, ?)';

/**
 * Reads the pseudos of the profiles.
 *
 * @returns {Promise<string[]>} The pseudos, in their order.
 */
async function readPseudos() {
  const { results } = await env.DB.prepare('SELECT pseudo FROM profile ORDER BY pseudo').all();
  return results.map(({ pseudo }) => pseudo);
}

beforeEach(async () => {
  await resetAccounts();
  await env.DB.batch([insertUser('ada'), insertUser('magnus')]);
  await savePseudo({ db: env.DB, userId: 'ada', pseudo: 'Ada' });
});

describe('the migration of the settings', () => {
  it('leaves the accounts written before it, with a profile or without one', async () => {
    await env.DB.prepare('DROP TABLE player_settings').run();
    const { queries } = env.TEST_MIGRATIONS.find(({ name }) => name === PLAYER_SETTINGS_MIGRATION);
    await env.DB.batch(queries.map((query) => env.DB.prepare(query)));

    expect(await readPseudos()).toEqual(['Ada']);
    for (const userId of ['ada', 'magnus']) {
      expect(await findSettings({ db: env.DB, userId }), userId).toEqual({});
      await saveSettings({ db: env.DB, userId, settings: { theme: 'light' } });
      expect(await findSettings({ db: env.DB, userId }), userId).toEqual({ theme: 'light' });
    }
  });

  it('forgets the settings of a player whose account is deleted, and no others', async () => {
    await saveSettings({ db: env.DB, userId: 'ada', settings: { theme: 'light' } });
    await saveSettings({ db: env.DB, userId: 'magnus', settings: { theme: 'dark' } });
    await env.DB.prepare('DELETE FROM "user" WHERE "id" = ?').bind('ada').run();

    const { results } = await env.DB.prepare('SELECT user_id FROM player_settings').all();
    expect(results).toEqual([{ user_id: 'magnus' }]);
  });

  it.each([
    ['a text that is not JSON', 'light'],
    ['a list', '["light"]'],
    ['a JSON text', '"light"'],
    ['null', 'null'],
    ['nothing', null],
  ])('refuses %s', async (_case, settings) => {
    await expect(env.DB.prepare(INSERT_SETTINGS).bind('ada', settings).run()).rejects.toThrow(
      /constraint failed/
    );
  });

  it('refuses the settings of a player who does not exist', async () => {
    await expect(env.DB.prepare(INSERT_SETTINGS).bind('nobody', '{}').run()).rejects.toThrow(
      /FOREIGN KEY constraint failed/
    );
  });
});
