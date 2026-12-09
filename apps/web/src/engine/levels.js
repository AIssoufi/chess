import { ALL_MOVES_MULTI_PV, UCI_OPTIONS } from './constants.js';

/**
 * @typedef {object} EngineLevel
 * @property {Readonly<Record<string, string | number | boolean>>} options The UCI options that set
 *   the strength of the level, by name.
 * @property {number | null} depth The deepest the search of a move goes, in plies, `null` for no
 *   limit but the time.
 * @property {number} thinkTimeMs How long the engine thinks over a move, in milliseconds: the most
 *   its search takes, and the least it waits before it answers, so that the time grows with the
 *   level, from 0.3 s to 3 s, as the "Partie contre l'ordinateur" artboard says.
 */

/**
 * The strength of the engine at each level of the computer, from 1 to 8 (ADR 0017): levels 1 to 4
 * use `Skill Level` with a capped depth and a `MultiPV` that widens the choice of the lower ones,
 * below the lowest Elo that Stockfish can aim at, and levels 5 to 8 use `UCI_LimitStrength` with
 * the Elo of the level. Stockfish picks the move of `Skill Level` at the depth of the skill plus
 * one, so a deeper cap would change no move. The settings of levels 1 to 4 come from games between
 * the levels, which `pnpm --filter @chess/web engine-strength` plays again. A level is the entry at
 * its number minus one.
 *
 * @type {readonly Readonly<EngineLevel>[]}
 */
export const ENGINE_LEVELS = Object.freeze(
  [
    {
      options: { [UCI_OPTIONS.skillLevel]: 0, [UCI_OPTIONS.multiPv]: ALL_MOVES_MULTI_PV },
      depth: 1,
      thinkTimeMs: 300,
    },
    {
      options: { [UCI_OPTIONS.skillLevel]: 0, [UCI_OPTIONS.multiPv]: 6 },
      depth: 1,
      thinkTimeMs: 500,
    },
    {
      options: { [UCI_OPTIONS.skillLevel]: 1, [UCI_OPTIONS.multiPv]: 8 },
      depth: 2,
      thinkTimeMs: 700,
    },
    { options: { [UCI_OPTIONS.skillLevel]: 1 }, depth: 2, thinkTimeMs: 1000 },
    {
      options: { [UCI_OPTIONS.limitStrength]: true, [UCI_OPTIONS.elo]: 1600 },
      depth: null,
      thinkTimeMs: 1400,
    },
    {
      options: { [UCI_OPTIONS.limitStrength]: true, [UCI_OPTIONS.elo]: 1900 },
      depth: null,
      thinkTimeMs: 1900,
    },
    {
      options: { [UCI_OPTIONS.limitStrength]: true, [UCI_OPTIONS.elo]: 2200 },
      depth: null,
      thinkTimeMs: 2400,
    },
    {
      options: { [UCI_OPTIONS.limitStrength]: true, [UCI_OPTIONS.elo]: 2500 },
      depth: null,
      thinkTimeMs: 3000,
    },
  ].map(({ options, ...limits }) => Object.freeze({ options: Object.freeze(options), ...limits }))
);
