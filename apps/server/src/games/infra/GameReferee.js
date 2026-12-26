import { DurableObject } from 'cloudflare:workers';
import { judgeGame } from '../domain/judgeGame.js';

/**
 * The Durable Object that replays a finished game to find its result. The replay of a long game
 * takes over 100 ms of CPU, more than ten times the 10 ms that the Workers Free plan gives a request
 * of the Worker, while a request of a Durable Object may take 30 s, as for `PasswordHasher`. It
 * keeps nothing: the Worker reaches a new one for each game.
 */
export class GameReferee extends DurableObject {
  /**
   * Finds how a finished game ended.
   *
   * @param {import('../domain/types.js').FinishedGame} finishedGame The game.
   * @returns {import('../domain/types.js').Verdict | null} The verdict of `judgeGame`.
   */
  judge(finishedGame) {
    return judgeGame(finishedGame);
  }
}
