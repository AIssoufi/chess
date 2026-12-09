import {
  ELO_ROUNDING_STEP,
  ELO_SCALE,
  ELO_SEARCH_MARGIN,
  ESTIMATE_TOLERANCE_ELO,
  MAX_ESTIMATE_ROUNDS,
  MAX_ESTIMATE_STEP_ELO,
} from '../constants.js';

/** How fast the expected score changes with the rating, per Elo, around an even game. */
const SCORE_SLOPE_PER_ELO = Math.LN10 / ELO_SCALE;

/**
 * @typedef {object} GameResult
 * @property {number} white The level that played white.
 * @property {number} black The level that played black.
 * @property {number} whiteScore The score of white: 1, 0.5 or 0.
 */

/**
 * @typedef {object} RatingEstimate
 * @property {number} elo The rating that best explains the results, in Elo.
 * @property {number} error Its standard error, in Elo, the other ratings taken as exact: under the
 *   Elo model, the true rating lies within it about two times out of three.
 * @property {number} games The number of games of the level.
 */

/**
 * @typedef {object} ExpectedScoreParams
 * @property {number} rating The rating of the player.
 * @property {number} opponentRating The rating of the opponent.
 */

/**
 * Gives the score that a player is expected to make against an opponent, under the Elo model.
 *
 * @param {ExpectedScoreParams} params
 * @returns {number} The expected score, from 0 to 1.
 * @example
 * expectedScore({ rating: 1600, opponentRating: 1600 }); // 0.5
 * expectedScore({ rating: 1600, opponentRating: 1200 }); // about 0.91
 */
export function expectedScore({ rating, opponentRating }) {
  return 1 / (1 + 10 ** ((opponentRating - rating) / ELO_SCALE));
}

/**
 * @typedef {object} ListGamesOfParams
 * @property {readonly GameResult[]} games The games.
 * @property {number} level The level whose games to list.
 */

/**
 * Lists the games of a level, each with its score and its opponent.
 *
 * @param {ListGamesOfParams} params
 * @returns {{ opponent: number, score: number }[]} Its games.
 */
function listGamesOf({ games, level }) {
  return games.flatMap(({ white, black, whiteScore }) => {
    if (white === level) return [{ opponent: black, score: whiteScore }];
    if (black === level) return [{ opponent: white, score: 1 - whiteScore }];
    return [];
  });
}

/**
 * @typedef {object} EstimateRatingsParams
 * @property {readonly GameResult[]} games The games played.
 * @property {ReadonlyMap<number, number>} anchors The levels whose rating is known, which the
 *   estimate keeps, and that rating.
 */

/**
 * Estimates the rating of every level that played and is not an anchor, as the ratings that make
 * the results the most likely under the Elo model (a Bradley-Terry fit, a draw counting as half a
 * win), the anchors kept at their rating. A level with only wins or only losses has no finite
 * estimate, and stops `ELO_SEARCH_MARGIN` beyond the anchors.
 *
 * @param {EstimateRatingsParams} params
 * @returns {Map<number, RatingEstimate>} The estimate of each level, in the order of the levels.
 * @throws {RangeError} Without an anchor.
 */
export function estimateRatings({ games, anchors }) {
  if (anchors.size === 0) throw new RangeError('The estimate needs at least one anchor');
  const anchorRatings = [...anchors.values()];
  const lowest = Math.min(...anchorRatings) - ELO_SEARCH_MARGIN;
  const highest = Math.max(...anchorRatings) + ELO_SEARCH_MARGIN;
  const start = anchorRatings.reduce((sum, rating) => sum + rating, 0) / anchorRatings.length;

  const levels = [...new Set(games.flatMap(({ white, black }) => [white, black]))]
    .filter((level) => !anchors.has(level))
    .sort((a, b) => a - b);
  const gamesByLevel = new Map(levels.map((level) => [level, listGamesOf({ games, level })]));
  const ratings = new Map([...anchors, ...levels.map((level) => [level, start])]);

  /**
   * Sums, over the games of a level, what it scored beyond its expected score, and the variance
   * of that score.
   *
   * @param {number} level
   */
  const measureFit = (level) => {
    let surplus = 0;
    let variance = 0;
    for (const { opponent, score } of gamesByLevel.get(level)) {
      const expected = expectedScore({
        rating: ratings.get(level),
        opponentRating: ratings.get(opponent),
      });
      surplus += score - expected;
      variance += expected * (1 - expected);
    }
    return { surplus, variance };
  };

  for (let round = 0; round < MAX_ESTIMATE_ROUNDS; round += 1) {
    let largestChange = 0;
    for (const level of levels) {
      const { surplus, variance } = measureFit(level);
      // A Newton step on the likelihood of the games of the level, bounded so that it never
      // overshoots when the variance nears zero.
      const step = surplus / (SCORE_SLOPE_PER_ELO * Math.max(variance, Number.EPSILON));
      const boundedStep = Math.min(Math.max(step, -MAX_ESTIMATE_STEP_ELO), MAX_ESTIMATE_STEP_ELO);
      const rating = ratings.get(level);
      const nextRating = Math.min(Math.max(rating + boundedStep, lowest), highest);
      largestChange = Math.max(largestChange, Math.abs(nextRating - rating));
      ratings.set(level, nextRating);
    }
    if (largestChange < ESTIMATE_TOLERANCE_ELO) break;
  }

  return new Map(
    levels.map((level) => {
      const { variance } = measureFit(level);
      const error = 1 / (SCORE_SLOPE_PER_ELO * Math.sqrt(variance));
      return [level, { elo: ratings.get(level), error, games: gamesByLevel.get(level).length }];
    })
  );
}

/**
 * Rounds a rating to the precision that the levels show: the hundred.
 *
 * @param {number} elo The rating.
 * @returns {number} The rating rounded to the nearest hundred.
 * @example
 * roundElo(1449); // 1400
 * roundElo(1450); // 1500
 */
export function roundElo(elo) {
  return Math.round(elo / ELO_ROUNDING_STEP) * ELO_ROUNDING_STEP;
}
