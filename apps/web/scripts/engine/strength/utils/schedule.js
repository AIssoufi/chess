/**
 * @typedef {object} Opening
 * @property {string} name What the opening is called.
 * @property {readonly string[]} moves Its moves in UCI, from the starting position.
 */

/**
 * @typedef {object} ScheduledGame
 * @property {number} white The level that plays white.
 * @property {number} black The level that plays black.
 * @property {Readonly<Opening>} opening The opening the game starts from.
 */

/**
 * @typedef {object} BuildPairingsParams
 * @property {readonly number[]} measured The levels whose rating is measured.
 * @property {readonly number[]} anchors The levels whose rating is known.
 */

/**
 * Lists the pairs of levels that play each other: the measured levels between them, then each
 * measured level against each anchor. Two anchors never meet, since their games tell nothing about
 * the measured levels, and a level found twice plays once.
 *
 * @param {BuildPairingsParams} params
 * @returns {[number, number][]} The pairs, the lower level first.
 * @example
 * buildPairings({ measured: [1, 2], anchors: [5] }); // [[1, 2], [1, 5], [2, 5]]
 */
export function buildPairings({ measured, anchors }) {
  const measuredLevels = [...new Set(measured)].sort((a, b) => a - b);
  const anchorLevels = [...new Set(anchors)]
    .filter((level) => !measuredLevels.includes(level))
    .sort((a, b) => a - b);

  const pairings = [];
  measuredLevels.forEach((level, index) => {
    for (const opponent of measuredLevels.slice(index + 1)) pairings.push([level, opponent]);
  });
  for (const level of measuredLevels) {
    for (const anchor of anchorLevels) pairings.push([level, anchor]);
  }
  return pairings;
}

/**
 * @typedef {object} BuildScheduleParams
 * @property {readonly [number, number][]} pairings The pairs of levels that play each other.
 * @property {readonly Readonly<Opening>[]} openings The openings the games start from.
 */

/**
 * Lists the games of a match: for each pairing, each opening twice, each level taking white once,
 * so that neither the side nor the opening favors a level.
 *
 * @param {BuildScheduleParams} params
 * @returns {ScheduledGame[]} The games, pairing by pairing.
 * @example
 * buildSchedule({ pairings: [[1, 2]], openings: [ruyLopez] });
 * // [{ white: 1, black: 2, opening: ruyLopez }, { white: 2, black: 1, opening: ruyLopez }]
 */
export function buildSchedule({ pairings, openings }) {
  return pairings.flatMap(([first, second]) =>
    openings.flatMap((opening) => [
      { white: first, black: second, opening },
      { white: second, black: first, opening },
    ])
  );
}
