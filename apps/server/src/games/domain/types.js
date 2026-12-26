/**
 * A game that a player says is finished: its moves and how it was played, never its result, which
 * `judgeGame` finds.
 *
 * @typedef {object} FinishedGame
 * @property {string} id The id of the game, a UUID that the browser made.
 * @property {'local' | 'computer'} mode How it was played, one of `GAME_MODES`.
 * @property {string[]} moves The moves in UCI, from the starting position.
 * @property {'resignation' | 'agreement' | null} ending What the players declared, one of
 *   `DECLARED_ENDINGS`, or `null` when the last move ended the game.
 * @property {number | null} level The level of the computer, `null` on one screen.
 * @property {'white' | 'black' | null} playerColor The color of the player against the computer,
 *   `null` on one screen.
 */

/**
 * How a game ended.
 *
 * @typedef {object} Verdict
 * @property {'white' | 'black' | 'draw'} result The color that won, or `draw`.
 * @property {string} endReason How the game ended, one of `END_REASONS`.
 */

export {};
