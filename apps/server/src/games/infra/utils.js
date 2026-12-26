/**
 * Judges the games in a `GameReferee` Durable Object, a new one for each game.
 *
 * @param {DurableObjectNamespace} namespace The binding `GAME_REFEREE` of the Worker.
 * @returns {import('../application/saveFinishedGame.js').Judge} The judge.
 */
export function createJudge(namespace) {
  return (finishedGame) => namespace.get(namespace.newUniqueId()).judge(finishedGame);
}
