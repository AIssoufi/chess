import { WHITE_SCORES } from '../constants.js';
import { roundElo } from './elo.js';

/** How many digits after the point the score of a pairing shows, as a percentage. */
const SCORE_DIGITS = 1;

/** The share of a score as a percentage. */
const PERCENT = 100;

/**
 * @typedef {object} PairingTally
 * @property {[number, number]} levels The two levels, the lower first, from whose side the tally
 *   counts.
 * @property {number} games The number of games between them.
 * @property {number} wins The games the lower level won.
 * @property {number} draws The games drawn.
 * @property {number} losses The games the lower level lost.
 * @property {number} score The share of the points of the lower level, from 0 to 1.
 */

/**
 * Counts the wins, the draws and the losses of each pair of levels that played, from the side of
 * the lower level.
 *
 * @param {readonly import('./elo.js').GameResult[]} games The games.
 * @returns {PairingTally[]} A tally per pair, in the order of the levels.
 */
export function tallyPairings(games) {
  /** @type {Map<string, PairingTally>} */
  const tallies = new Map();
  for (const { white, black, whiteScore } of games) {
    const levels = /** @type {[number, number]} */ ([white, black].sort((a, b) => a - b));
    const key = levels.join('-');
    const tally = tallies.get(key) ?? { levels, games: 0, wins: 0, draws: 0, losses: 0, score: 0 };
    const isWhiteLower = white === levels[0];
    const lowerScore = isWhiteLower ? whiteScore : 1 - whiteScore;
    tally.games += 1;
    if (lowerScore === WHITE_SCORES.win) tally.wins += 1;
    else if (lowerScore === WHITE_SCORES.loss) tally.losses += 1;
    else tally.draws += 1;
    tally.score = (tally.wins + tally.draws * WHITE_SCORES.draw) / tally.games;
    tallies.set(key, tally);
  }
  return [...tallies.values()].sort(
    (first, second) => first.levels[0] - second.levels[0] || first.levels[1] - second.levels[1]
  );
}

/**
 * @typedef {object} FormatReportParams
 * @property {readonly import('./elo.js').GameResult[]} games The games played.
 * @property {ReadonlyMap<number, import('./elo.js').RatingEstimate>} estimates The rating estimated
 *   for each measured level.
 * @property {ReadonlyMap<number, number>} anchors The rating of each anchor.
 */

/**
 * Writes the results of a measure as plain text: the tally of each pairing, the rating of each
 * anchor, then the rating estimated for each measured level, with its standard error and rounded
 * to the hundred, as `src/game/levels/constants.js` takes it.
 *
 * @param {FormatReportParams} params
 * @returns {string} The report, one line per pairing and per level.
 */
export function formatReport({ games, estimates, anchors }) {
  const pairingLines = tallyPairings(games).map(
    ({ levels: [lower, higher], games: count, wins, draws, losses, score }) =>
      `  ${lower} vs ${higher}: ${count} games, +${wins} =${draws} -${losses}, ` +
      `${(score * PERCENT).toFixed(SCORE_DIGITS)}% for level ${lower}`
  );
  const anchorLines = [...anchors].map(([level, elo]) => `  level ${level}: ${elo} Elo (anchor)`);
  const estimateLines = [...estimates].map(
    ([level, { elo, error, games: count }]) =>
      `  level ${level}: ${Math.round(elo)} ± ${Math.round(error)} Elo over ${count} games, ` +
      `rounded to ${roundElo(elo)}`
  );
  return [
    `Games: ${games.length}`,
    'Pairings, from the side of the lower level:',
    ...pairingLines,
    'Ratings:',
    ...anchorLines,
    ...estimateLines,
  ].join('\n');
}
