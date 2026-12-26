import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { callWorker, interceptEmails, resetAccounts, signUp } from '../../helpers/accounts.js';
import {
  BLACK_MATES,
  GAME_ID,
  UNFINISHED,
  makeFinishedGame,
  makeGameId,
} from '../../helpers/games.js';

/** The player of each test, with its id and its cookies. */
let player;

/**
 * Signs a new player up.
 *
 * @param {object} [identity] The pseudo and the e-mail, those of `signUp` by default.
 * @returns {Promise<{ accountId: string, cookies: string[] }>} The player.
 */
async function createPlayer(identity) {
  const { cookies } = await signUp(identity);
  const me = await callWorker({ route: '/api/me', cookies });
  return { accountId: (await me.json()).id, cookies };
}

/**
 * Sends a finished game.
 *
 * @param {object} [fields] The fields that differ from the fool's mate of the player.
 * @param {string[]} [cookies] The cookies, those of the player by default.
 * @returns {Promise<Response>} The answer of `POST /api/games`.
 */
function postGame(fields, cookies = player.cookies) {
  const body = { accountId: player.accountId, ...makeFinishedGame(fields) };
  return callWorker({ route: '/api/games', body, cookies });
}

/**
 * Reads a page of the history.
 *
 * @param {object} [params]
 * @param {string} [params.query] The query of the address.
 * @param {string[]} [params.cookies] The cookies, those of the player by default.
 * @returns {Promise<{ games: object[], total: number }>} The page.
 */
async function readGames({ query = '', cookies = player.cookies } = {}) {
  const response = await callWorker({ route: `/api/games${query}`, cookies });
  expect(response.status).toBe(200);
  expect(response.headers.get('Cache-Control')).toBe('no-store');
  return response.json();
}

/**
 * Checks an error and that no game was kept.
 *
 * @param {object} params
 * @param {Response} params.response The answer.
 * @param {number} params.status The expected status.
 * @param {string} params.code The expected code.
 */
async function expectRefusal({ response, status, code }) {
  expect(response.status).toBe(status);
  expect(await response.json()).toEqual({ code });
  expect(await env.DB.prepare('SELECT count(*) AS total FROM game').first('total')).toBe(0);
}

beforeEach(async () => {
  await resetAccounts();
  interceptEmails();
  player = await createPlayer();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('POST /api/games', () => {
  it('keeps a game on one screen, with the result of its moves and the date', async () => {
    const before = Date.now();
    const response = await postGame({ result: 'white' });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: GAME_ID });
    const { games, total } = await readGames();
    expect(total).toBe(1);
    expect(games).toEqual([
      {
        id: GAME_ID,
        mode: 'local',
        result: 'black',
        endReason: 'checkmate',
        endedAt: expect.any(String),
        level: null,
        playerColor: null,
      },
    ]);
    const endedAt = Date.parse(games[0].endedAt);
    expect(endedAt).toBeGreaterThanOrEqual(before);
    expect(endedAt).toBeLessThanOrEqual(Date.now());
  });

  it('keeps a game against the computer that the player gives up', async () => {
    const fields = { mode: 'computer', level: 4, playerColor: 'white', moves: UNFINISHED };
    await postGame({ ...fields, ending: 'resignation' });

    const { games } = await readGames();
    expect(games).toMatchObject([
      { mode: 'computer', level: 4, playerColor: 'white', result: 'black' },
    ]);
  });

  it('keeps one game when the same request comes again, with the same answer', async () => {
    const responses = [await postGame(), await postGame()];

    expect(responses.map(({ status }) => status)).toEqual([200, 200]);
    expect(await readGames()).toMatchObject({ total: 1 });
  });

  it('answers 401 without a session', async () => {
    const response = await postGame({}, []);
    await expectRefusal({ response, status: 401, code: 'UNAUTHORIZED' });
  });

  it('answers 409 for a game of another account', async () => {
    const other = await createPlayer({ pseudo: 'Magnus', email: 'magnus@exemple.fr' });
    const response = await postGame({}, other.cookies);
    await expectRefusal({ response, status: 409, code: 'OTHER_ACCOUNT' });
  });

  it('answers 415 without a JSON body', async () => {
    const response = await callWorker({
      route: '/api/games',
      method: 'POST',
      cookies: player.cookies,
      headers: { 'Content-Type': 'text/plain' },
    });
    await expectRefusal({ response, status: 415, code: 'UNSUPPORTED_MEDIA_TYPE' });
  });

  it.each([
    ['a level outside 1 to 8', { mode: 'computer', level: 9, playerColor: 'white' }],
    ['more than 1,000 half-moves', { moves: Array(1001).fill('e2e4') }],
  ])('answers 400 for %s', async (_case, fields) => {
    const response = await postGame(fields);
    await expectRefusal({ response, status: 400, code: 'INVALID_BODY' });
  });

  it.each([
    ['an illegal move', { moves: ['e2e5'] }],
    ['an unfinished game', { moves: UNFINISHED }],
    ['a move after the end', { moves: [...BLACK_MATES, 'e2e4'] }],
  ])('answers 400 for %s', async (_case, fields) => {
    const response = await postGame(fields);
    await expectRefusal({ response, status: 400, code: 'INVALID_GAME' });
  });
});

describe('GET /api/games', () => {
  it('gives the games 10 by 10, the last to end first', async () => {
    const ids = Array.from({ length: 11 }, (_, index) => makeGameId(index));
    for (const id of ids) await postGame({ id });

    const first = await readGames();
    expect(first.total).toBe(11);
    expect(first.games).toHaveLength(10);
    const last = await readGames({ query: `?cursor=${first.games.at(-1).id}` });
    expect(last.total).toBe(11);
    expect(last.games).toHaveLength(1);
    const listed = [...first.games, ...last.games];
    expect(listed.map(({ id }) => id).sort()).toEqual(ids);
    const dates = listed.map(({ endedAt }) => endedAt);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it('never gives the games of another account', async () => {
    await postGame();
    const other = await createPlayer({ pseudo: 'Magnus', email: 'magnus@exemple.fr' });

    const empty = { games: [], total: 0 };
    expect(await readGames({ cookies: other.cookies })).toEqual(empty);
    const query = `?cursor=${GAME_ID}&accountId=${player.accountId}`;
    expect(await readGames({ query, cookies: other.cookies })).toEqual(empty);
  });

  it('answers 401 without a session', async () => {
    const response = await callWorker({ route: '/api/games' });
    await expectRefusal({ response, status: 401, code: 'UNAUTHORIZED' });
  });
});

describe('/api/games', () => {
  it.each([['PUT'], ['PATCH'], ['DELETE']])('answers 405 to %s', async (method) => {
    const response = await callWorker({ route: '/api/games', method, cookies: player.cookies });
    expect(response.headers.get('Allow')).toBe('GET, POST');
    await expectRefusal({ response, status: 405, code: 'METHOD_NOT_ALLOWED' });
  });
});
