import { fillText } from '../labels/utils.js';
import { COMPUTER_LEVELS, ELO_TEXT, LEVEL_TEXT, NUMBER_LOCALE } from './constants.js';

/** Groups the digits of a rating as French does, with a narrow no-break space: `1 300`. */
const ELO_FORMAT = new Intl.NumberFormat(NUMBER_LOCALE);

/**
 * Tells whether a value is the number of a level of the computer.
 *
 * @param {unknown} value The value, such as a level read from the history of the browser.
 * @returns {boolean} Whether it is an integer from 1 to 8.
 * @example
 * isComputerLevel(4); // true
 * isComputerLevel('4'); // false
 */
export function isComputerLevel(value) {
  return Number.isInteger(value) && value >= 1 && value <= COMPUTER_LEVELS.length;
}

/**
 * Returns a level of the computer, with its name, its rating and its description.
 *
 * @param {unknown} level The number of the level.
 * @returns {Readonly<import('./constants.js').ComputerLevel> | null} The level, or `null` for a
 *   value that is not the number of one.
 * @example
 * getComputerLevel(4).name; // 'Joueur de club'
 */
export function getComputerLevel(level) {
  return isComputerLevel(level) ? COMPUTER_LEVELS[level - 1] : null;
}

/**
 * Writes a level after the name of the computer.
 *
 * @param {number} level The number of the level.
 * @returns {string} The level, such as `niveau 4`.
 */
export function formatLevel(level) {
  return fillText({ text: LEVEL_TEXT, values: { level: String(level) } });
}

/**
 * Writes the rating that a level plays at, with its digits grouped as French does.
 *
 * @param {number} elo The rating.
 * @returns {string} The rating, such as `environ 1 300 Elo`.
 */
export function formatElo(elo) {
  return fillText({ text: ELO_TEXT, values: { elo: ELO_FORMAT.format(elo) } });
}
