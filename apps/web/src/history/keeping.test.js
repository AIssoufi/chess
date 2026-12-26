import { afterEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '../App/utils.js';
import { ACCOUNT_QUERY_KEY } from '../account/constants.js';
import { readRequestBody, stubAccountApi } from '../account/test-utils.js';
import { GAMES_QUERY_KEY } from './constants.js';
import { keepFinishedGame } from './keeping.js';

/** A game as the API receives it. */
const GAME = Object.freeze({
  id: '0b9f1f3e-6c1f-4b8e-9d0a-3f5b2c7d8e9f',
  mode: 'local',
  moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'],
  ending: null,
  level: null,
  playerColor: null,
});

/**
 * Sends the game to an API that gives one answer.
 *
 * @param {import('../account/test-utils.js').TestResponse} answer The answer.
 */
async function keep(answer) {
  const fetchStub = stubAccountApi({ '/api/games': answer });
  const queryClient = createQueryClient();
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
  await keepFinishedGame({ queryClient, accountId: 'user-1', game: GAME });
  return { fetchStub, invalidate };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('keepFinishedGame', () => {
  it('sends the game with the account, in a request that outlives the page', async () => {
    const { fetchStub, invalidate } = await keep({ body: { id: GAME.id } });

    expect(fetchStub).toHaveBeenCalledExactlyOnceWith(
      '/api/games',
      expect.objectContaining({ method: 'POST', credentials: 'same-origin', keepalive: true })
    );
    expect(readRequestBody({ fetchStub, path: '/api/games' })).toEqual({
      accountId: 'user-1',
      ...GAME,
    });
    expect(invalidate).toHaveBeenCalledExactlyOnceWith({ queryKey: GAMES_QUERY_KEY });
  });

  it.each([
    [401, 'UNAUTHORIZED'],
    [409, 'OTHER_ACCOUNT'],
  ])('has the account read again after a %i %s', async (status, code) => {
    const { invalidate } = await keep({ status, body: { code } });

    expect(invalidate).toHaveBeenCalledExactlyOnceWith({ queryKey: ACCOUNT_QUERY_KEY });
  });

  it.each([
    [400, { code: 'INVALID_GAME' }],
    [500, undefined],
  ])('says nothing of a %i, and sends nothing again', async (status, body) => {
    const { fetchStub, invalidate } = await keep({ status, body });

    expect(fetchStub).toHaveBeenCalledOnce();
    expect(invalidate).not.toHaveBeenCalled();
  });

  it('says nothing of a missing network', async () => {
    const { invalidate } = await keep(() => Promise.reject(new TypeError('Failed to fetch')));

    expect(invalidate).not.toHaveBeenCalled();
  });

  it('lets a mistake of the app through', async () => {
    const queryClient = createQueryClient();
    stubAccountApi({ '/api/games': { body: {} } });
    vi.spyOn(queryClient, 'invalidateQueries').mockImplementation(() => {
      throw new TypeError('a mistake');
    });

    await expect(
      keepFinishedGame({ queryClient, accountId: 'user-1', game: GAME })
    ).rejects.toThrow('a mistake');
  });
});
