import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { findGames, insertGame } from '../../src/games/infra/queries.js';
import { findSettings, saveSettings } from '../../src/settings/queries.js';
import { insertUser, resetAccounts } from '../helpers/accounts.js';
import { makeSavedGame } from '../helpers/games.js';

/** The migration that adds the games, by its name in `migrations/`. */
const GAMES_MIGRATION = '0005_games.sql';

/**
 * Keeps a game of `ada` as it is, without the checks of the Worker.
 *
 * @param {object} [fields] The fields that differ from `makeSavedGame`.
 * @returns {Promise<void>}
 */
function addGame(fields) {
  return insertGame({ db: env.DB, userId: 'ada', game: makeSavedGame(fields) });
}

/**
 * Counts the games of an account.
 *
 * @param {string} userId The id of the player.
 * @returns {Promise<number>} How many games it keeps.
 */
async function countGames(userId) {
  return (await findGames({ db: env.DB, userId, cursor: null, limit: 1 })).total;
}

beforeEach(async () => {
  await resetAccounts();
  await env.DB.batch([insertUser('ada'), insertUser('magnus')]);
});

describe('the migration of the games', () => {
  it('leaves the accounts written before it, which then keep games', async () => {
    await saveSettings({ db: env.DB, userId: 'ada', settings: { theme: 'light' } });
    await env.DB.prepare('DROP TABLE game').run();
    const { queries } = env.TEST_MIGRATIONS.find(({ name }) => name === GAMES_MIGRATION);
    await env.DB.batch(queries.map((query) => env.DB.prepare(query)));

    expect(await findSettings({ db: env.DB, userId: 'ada' })).toEqual({ theme: 'light' });
    await addGame();
    expect(await countGames('ada')).toBe(1);
  });

  it('forgets the games of a player whose account is deleted, and no others', async () => {
    await addGame();
    await insertGame({ db: env.DB, userId: 'magnus', game: makeSavedGame() });
    await env.DB.prepare('DELETE FROM "user" WHERE "id" = ?').bind('ada').run();

    expect(await countGames('ada')).toBe(0);
    expect(await countGames('magnus')).toBe(1);
  });

  it.each([
    ['no move', { moves: [] }],
    ['an unknown result', { result: '1-0' }],
    ['a level outside 1 to 8', { mode: 'computer', level: 9, playerColor: 'white' }],
    ['an unknown color', { mode: 'computer', level: 4, playerColor: 'random' }],
    ['a computer without a level', { mode: 'computer', level: null, playerColor: 'white' }],
    ['a computer without a color', { mode: 'computer', level: 4, playerColor: null }],
  ])('refuses %s', async (_case, fields) => {
    await expect(addGame(fields)).rejects.toThrow(/CHECK constraint failed/);
  });

  it('refuses the game of a player who does not exist', async () => {
    const game = makeSavedGame();
    await expect(insertGame({ db: env.DB, userId: 'nobody', game })).rejects.toThrow(
      /FOREIGN KEY constraint failed/
    );
  });
});
