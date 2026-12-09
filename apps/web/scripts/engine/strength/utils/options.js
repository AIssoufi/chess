import { availableParallelism } from 'node:os';
import { COMPUTER_LEVELS } from '../../../../src/game/levels/constants.js';
import { isComputerLevel } from '../../../../src/game/levels/utils.js';
import { ANCHOR_LEVELS, MEASURED_LEVELS, OPENINGS } from '../constants.js';

/** What separates the levels of a list given on the command line, such as `1,2,3,4`. */
const LIST_SEPARATOR = ',';

/**
 * The options of the command line, by name, as `parseArgs` of `node:util` takes them: each one a
 * string, all optional.
 */
export const COMMAND_OPTIONS = Object.freeze({
  levels: { type: 'string' },
  anchors: { type: 'string' },
  openings: { type: 'string' },
  concurrency: { type: 'string' },
  output: { type: 'string' },
});

/**
 * @typedef {object} MeasureOptions
 * @property {number[]} levels The levels whose rating is measured.
 * @property {number[]} anchors The levels whose rating is known.
 * @property {number} openings How many of `OPENINGS` the games start from, the first ones.
 * @property {number} concurrency How many games are played at once.
 * @property {string | null} output The file where each game is written as it ends, one JSON
 *   object per line, or `null` for none.
 */

/**
 * Reads a whole number of the command line, at least 1.
 *
 * @param {object} params
 * @param {string} params.name The name of the option, for the error.
 * @param {string} params.text Its value.
 * @returns {number} The number.
 * @throws {RangeError} For any other value.
 */
function parsePositiveInteger({ name, text }) {
  const value = Number(text);
  const isPositiveInteger = Number.isInteger(value) && value >= 1;
  if (!isPositiveInteger) throw new RangeError(`--${name} takes a whole number from 1: ${text}`);
  return value;
}

/**
 * Reads a list of levels of the command line, such as `1,2,3,4`.
 *
 * @param {object} params
 * @param {string} params.name The name of the option, for the error.
 * @param {string} params.text Its value.
 * @returns {number[]} The levels, in the order given.
 * @throws {RangeError} When the list is empty or holds anything but a level of the computer.
 */
function parseLevels({ name, text }) {
  const levels = text.split(LIST_SEPARATOR).map((item) => Number(item.trim()));
  const areLevels = levels.every(isComputerLevel);
  if (!areLevels) {
    throw new RangeError(`--${name} takes levels from 1 to ${COMPUTER_LEVELS.length}: ${text}`);
  }
  return levels;
}

/**
 * Reads the options of the command line, each one missing taking its default: levels 1 to 4
 * measured against levels 5 and 6, from all the openings, one game per processor but one.
 *
 * @param {Readonly<Partial<Record<keyof typeof COMMAND_OPTIONS, string>>>} values The values that
 *   `parseArgs` read, by name.
 * @returns {MeasureOptions} The options.
 * @throws {RangeError} For a value that is not one of its option, or more openings than there are.
 * @example
 * readMeasureOptions({ levels: '4', openings: '2' }).levels; // [4]
 */
export function readMeasureOptions(values) {
  const { levels, anchors, openings, concurrency, output } = values;
  const openingCount =
    openings === undefined
      ? OPENINGS.length
      : parsePositiveInteger({ name: 'openings', text: openings });
  if (openingCount > OPENINGS.length) {
    throw new RangeError(`--openings takes at most ${OPENINGS.length}: ${openings}`);
  }
  const measuredLevels =
    levels === undefined ? [...MEASURED_LEVELS] : parseLevels({ name: 'levels', text: levels });
  const anchorLevels =
    anchors === undefined ? [...ANCHOR_LEVELS] : parseLevels({ name: 'anchors', text: anchors });
  const isMeasuredAnchor = anchorLevels.some((level) => measuredLevels.includes(level));
  if (isMeasuredAnchor) throw new RangeError('A level cannot be measured and anchor at once');
  return {
    levels: measuredLevels,
    anchors: anchorLevels,
    openings: openingCount,
    concurrency:
      concurrency === undefined
        ? Math.max(1, availableParallelism() - 1)
        : parsePositiveInteger({ name: 'concurrency', text: concurrency }),
    output: output ?? null,
  };
}

/**
 * @typedef {object} ReadAnchorRatingsParams
 * @property {readonly number[]} anchors The anchor levels.
 * @property {readonly Readonly<import('../../../../src/game/levels/constants.js').ComputerLevel>[]}
 *   [levels] The levels of the computer, with their rating: `COMPUTER_LEVELS` by default.
 */

/**
 * Gives the rating of each anchor, as `src/game/levels/constants.js` holds it.
 *
 * @param {ReadAnchorRatingsParams} params
 * @returns {Map<number, number>} The rating of each one.
 * @throws {RangeError} For a level that has no rating, or when no anchor is given.
 */
export function readAnchorRatings({ anchors, levels = COMPUTER_LEVELS }) {
  if (anchors.length === 0) throw new RangeError('The measure needs at least one anchor');
  return new Map(
    anchors.map((level) => {
      const elo = levels[level - 1]?.elo ?? null;
      if (elo === null) throw new RangeError(`Level ${level} has no rating to anchor on`);
      return [level, elo];
    })
  );
}
