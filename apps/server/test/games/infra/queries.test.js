import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { findGames, insertGame } from '../../../src/games/infra/queries.js';
import { insertUser, resetAccounts } from '../../helpers/accounts.js';
import { makeGameId, makeSavedGame } from '../../helpers/games.js';

/**
 * Keeps a game in an account.
 *
 * @param {string} userId The id of the player.
 * @param {object} [fields] The fields that differ from `makeSavedGame`.
 * @returns {Promise<void>}
 */
function addGame(userId, fields) {
  return insertGame({ db: env.DB, userId, game: makeSavedGame(fields) });
}

/**
 * Reads a page of 2 games.
 *
 * @param {string} userId The id of the player.
 * @param {string | null} [cursor] The id of the last game of the page before.
 * @returns {Promise<{ ids: string[], total: number }>} The ids of the games and their total.
 */
async function readPage(userId, cursor = null) {
  const { games, total } = await findGames({ db: env.DB, userId, cursor, limit: 2 });
  return { ids: games.map(({ id }) => id), total };
}

beforeEach(async () => {
  await resetAccounts();
  await env.DB.batch([insertUser('ada'), insertUser('magnus')]);
});

describe('the games of an account', () => {
  it('are none at first', async () => {
    expect(await readPage('ada')).toEqual({ ids: [], total: 0 });
  });

  it('come back with everything but their moves, which the table keeps', async () => {
    const { moves, ...game } = makeSavedGame({ mode: 'computer', level: 8, playerColor: 'black' });
    await addGame('ada', game);

    const page = await findGames({ db: env.DB, userId: 'ada', cursor: null, limit: 2 });
    expect(page).toEqual({ games: [game], total: 1 });
    expect(await env.DB.prepare('SELECT moves FROM game').first('moves')).toBe(moves.join(' '));
  });

  it('come page by page, the last to end first, then by id', async () => {
    await addGame('ada', { id: makeGameId(1), endedAt: '2026-12-26T18:00:00.000Z' });
    await addGame('ada', { id: makeGameId(2), endedAt: '2026-12-26T19:00:00.000Z' });
    await addGame('ada', { id: makeGameId(3), endedAt: '2026-12-26T18:00:00.000Z' });

    expect(await readPage('ada')).toEqual({ ids: [makeGameId(2), makeGameId(3)], total: 3 });
    expect(await readPage('ada', makeGameId(3))).toEqual({ ids: [makeGameId(1)], total: 3 });
    expect(await readPage('ada', makeGameId(1))).toEqual({ ids: [], total: 3 });
  });

  it('stay out of the reach of another account, its cursor included', async () => {
    await addGame('ada', { id: makeGameId(1), endedAt: '2026-12-26T18:00:00.000Z' });
    await addGame('magnus', { id: makeGameId(2), endedAt: '2026-12-26T19:00:00.000Z' });

    expect(await readPage('ada')).toEqual({ ids: [makeGameId(1)], total: 1 });
    expect(await readPage('ada', makeGameId(2))).toEqual({ ids: [], total: 1 });
    expect(await readPage('ada', 'unknown')).toEqual({ ids: [], total: 1 });
  });

  it('are kept once when the same game comes twice at the same moment', async () => {
    await Promise.all([addGame('ada'), addGame('ada', { endedAt: '2026-12-27T08:00:00.000Z' })]);
    await addGame('ada', { result: 'white' });

    const { games, total } = await findGames({
      db: env.DB,
      userId: 'ada',
      cursor: null,
      limit: 2,
    });
    expect(total).toBe(1);
    expect(games).toHaveLength(1);
    expect(games[0].result).toBe('black');
  });

  it('may have the id of a game of another account, which stays as it is', async () => {
    await addGame('ada');
    await addGame('magnus', { result: 'white' });

    const { games } = await findGames({ db: env.DB, userId: 'ada', cursor: null, limit: 2 });
    expect(games).toMatchObject([{ result: 'black' }]);
    expect(await readPage('magnus')).toMatchObject({ total: 1 });
  });
});
