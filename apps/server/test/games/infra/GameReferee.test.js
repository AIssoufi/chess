import { env } from 'cloudflare:workers';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createJudge } from '../../../src/games/infra/utils.js';
import { UNFINISHED, makeFinishedGame } from '../../helpers/games.js';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('createJudge', () => {
  it('judges in the GameReferee Durable Objects, a new one for each game', async () => {
    const newUniqueId = vi.spyOn(env.GAME_REFEREE, 'newUniqueId');
    const judge = createJudge(env.GAME_REFEREE);

    expect(await judge(makeFinishedGame())).toEqual({ result: 'black', endReason: 'checkmate' });
    expect(await judge(makeFinishedGame({ moves: UNFINISHED }))).toBeNull();
    expect(newUniqueId).toHaveBeenCalledTimes(2);
  });
});
