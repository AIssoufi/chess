import { afterEach, describe, expect, it, vi } from 'vitest';
import { readRequestBody, stubAccountApi } from '../account/test-utils.js';
import { fetchGames, sendFinishedGame } from './api.js';
import { buildGame } from './test-utils.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('sendFinishedGame', () => {
  it('sends the game with the account that it is for, even if the page closes', async () => {
    const fetchStub = stubAccountApi({ '/api/games': { body: { id: 'game-1' } } });

    await sendFinishedGame({ accountId: 'user-1', game: { id: 'game-1', mode: 'local' } });

    expect(readRequestBody({ fetchStub, path: '/api/games' })).toEqual({
      accountId: 'user-1',
      id: 'game-1',
      mode: 'local',
    });
    expect(fetchStub.mock.calls[0][1]).toMatchObject({ method: 'POST', keepalive: true });
  });
});

describe('fetchGames', () => {
  const PAGE = Object.freeze({ games: [buildGame()], total: 1 });

  it.each([[undefined], [null]])(
    'reads the most recent games without a cursor (%s)',
    async (cursor) => {
      const fetchStub = stubAccountApi({ '/api/games': { body: PAGE } });

      await expect(fetchGames(cursor)).resolves.toEqual(PAGE);
      expect(fetchStub.mock.calls[0][1]).toMatchObject({ method: 'GET' });
    }
  );

  it('reads the games after another one', async () => {
    stubAccountApi({ '/api/games?cursor=game-10': { body: PAGE } });

    await expect(fetchGames('game-10')).resolves.toEqual(PAGE);
  });

  it('escapes a cursor that is not a plain id', async () => {
    const fetchStub = stubAccountApi({ '/api/games?cursor=a%26b%3D1': { body: PAGE } });

    await fetchGames('a&b=1');

    expect(fetchStub).toHaveBeenCalledTimes(1);
  });

  it('fails without a session', async () => {
    stubAccountApi({ '/api/games': { status: 401, body: { code: 'UNAUTHORIZED' } } });

    await expect(fetchGames()).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });
});
