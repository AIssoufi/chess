import {
  DATE_PART_LENGTH,
  DATE_SEPARATOR,
  ELO_PATTERN,
  ESCAPE_CHARACTER,
  ESCAPE_SEQUENCE_PATTERN,
  ESCAPED_CHARACTERS_PATTERN,
  MAX_TAG_VALUE_LENGTH,
  MONTH_INDEX_OFFSET,
  NON_PRINTING_CHARACTERS_PATTERN,
  OPTIONAL_TAG_NAMES,
  PGN_DATE_PATTERN,
  SET_UP_POSITION,
  SEVEN_TAG_ROSTER,
  STRING_QUOTE,
  TAG_NAME_PATTERN,
  TAG_NAMES,
  TAG_PAIR_DELIMITERS,
  TAG_PAIR_TOKEN_COUNT,
  TIME_CONTROL_PATTERN,
  UNKNOWN_TAG_VALUES,
  YEAR_LENGTH,
} from './constants.js';
import { invalidPgn } from './errors.js';

/**
 * Turns a parameter into the text of a tag value: a string, or a finite number, with a space in
 * place of each character a string of PGN may not hold, such as a newline, without the spaces
 * around it, and cut to the 255 characters a string of PGN holds at most.
 *
 * @param {unknown} value The parameter.
 * @returns {string | null} The text, or `null` for any other value and for a text left empty.
 */
function toTagText(value) {
  const isText = typeof value === 'string' || Number.isFinite(value);
  if (!isText) return null;

  const printable = String(value).replace(NON_PRINTING_CHARACTERS_PATTERN, ' ').trim();
  // Cut by code points, so that a character outside the Basic Multilingual Plane stays whole
  const text = Array.from(printable).slice(0, MAX_TAG_VALUE_LENGTH).join('').trimEnd();
  return text === '' ? null : text;
}

/**
 * Turns a parameter into a tag value of a given format.
 *
 * @param {object} params
 * @param {unknown} params.value The parameter.
 * @param {RegExp} params.pattern The format of the tag value.
 * @returns {string | null} The value, or `null` when its text does not match the format.
 */
function toFormattedTagText({ value, pattern }) {
  const text = toTagText(value);
  const isFormatted = text !== null && pattern.test(text);
  return isFormatted ? text : null;
}

/**
 * Writes the day of a date in the format of the `Date` tag, as it falls in UTC.
 *
 * @param {Date} date The date.
 * @returns {string} The day, such as `'2026.12.08'`, or a text that does not match the format of
 *   the tag for an invalid date or a year outside 0 to 9999.
 */
function formatUtcDate(date) {
  const year = String(date.getUTCFullYear()).padStart(YEAR_LENGTH, '0');
  const month = String(date.getUTCMonth() + MONTH_INDEX_OFFSET).padStart(DATE_PART_LENGTH, '0');
  const day = String(date.getUTCDate()).padStart(DATE_PART_LENGTH, '0');
  return [year, month, day].join(DATE_SEPARATOR);
}

/**
 * Turns the date parameter into the value of the `Date` tag.
 *
 * @param {unknown} date A `Date`, written as its day in UTC, or a text already in the format of
 *   the tag, such as `'1858.??.??'`.
 * @returns {string | null} The value, or `null` for any other value.
 */
function toDateTagText(date) {
  const value = date instanceof Date ? formatUtcDate(date) : date;
  return toFormattedTagText({ value, pattern: PGN_DATE_PATTERN });
}

/**
 * Escapes a tag value as a string of PGN: a backslash before each backslash and each quote.
 *
 * @param {string} value The value.
 * @returns {string} The escaped value.
 */
function escapeTagValue(value) {
  return value.replace(ESCAPED_CHARACTERS_PATTERN, (character) => ESCAPE_CHARACTER + character);
}

/**
 * Writes the tag pair section: the Seven Tag Roster in its order, each tag with its value or the
 * value the standard gives an unknown one, then the other tags that have a value, in the ASCII
 * order of their names.
 *
 * @param {object} params
 * @param {object} params.tags The tag values of the parameters.
 * @param {{ result: string, termination: string }} params.ending How the game ended.
 * @param {string | null} params.setUpFen The FEN of the starting position of a game that does
 *   not start from the initial position, or `null`.
 * @returns {string[]} The lines of the tag pairs, such as `[Event "Paris"]`.
 */
export function writeTagPairs({ tags, ending, setUpFen }) {
  const { event, site, date, round, white, black, timeControl, whiteElo, blackElo } = tags;
  const values = {
    [TAG_NAMES.event]: toTagText(event),
    [TAG_NAMES.site]: toTagText(site),
    [TAG_NAMES.date]: toDateTagText(date),
    [TAG_NAMES.round]: toTagText(round),
    [TAG_NAMES.white]: toTagText(white),
    [TAG_NAMES.black]: toTagText(black),
    [TAG_NAMES.result]: ending.result,
    [TAG_NAMES.timeControl]: toFormattedTagText({
      value: timeControl,
      pattern: TIME_CONTROL_PATTERN,
    }),
    [TAG_NAMES.termination]: ending.termination,
    [TAG_NAMES.whiteElo]: toFormattedTagText({ value: whiteElo, pattern: ELO_PATTERN }),
    [TAG_NAMES.blackElo]: toFormattedTagText({ value: blackElo, pattern: ELO_PATTERN }),
    [TAG_NAMES.setUp]: setUpFen === null ? null : SET_UP_POSITION,
    [TAG_NAMES.fen]: setUpFen,
  };

  const rosterPairs = SEVEN_TAG_ROSTER.map((name) => [
    name,
    values[name] ?? UNKNOWN_TAG_VALUES[name],
  ]);
  const hasValue = ([, value]) => value !== null;
  const optionalPairs = OPTIONAL_TAG_NAMES.map((name) => [name, values[name]]).filter(hasValue);
  return [...rosterPairs, ...optionalPairs].map(
    ([name, value]) => `[${name} "${escapeTagValue(value)}"]`
  );
}

/**
 * Reads the value of a string token of PGN: the text between its quotes, each escaped character
 * without its backslash.
 *
 * @param {string} token The string token, quotes included, such as `'"Le \\"Fou\\""'`.
 * @returns {string} The value, such as `'Le "Fou"'`.
 */
function unescapeTagValue(token) {
  const content = token.slice(STRING_QUOTE.length, -STRING_QUOTE.length);
  return content.replace(ESCAPE_SEQUENCE_PATTERN, '$1');
}

/**
 * Tells whether the tokens of a tag pair are `[`, a tag name, a string and `]`.
 *
 * @param {Array<{ kind: string, text: string } | undefined>} tokens The four tokens, some of them
 *   missing at the end of the text.
 * @returns {boolean} true for a well-formed tag pair.
 */
function isTagPair([, name, value, end]) {
  const isTagName = name?.kind === 'symbol' && TAG_NAME_PATTERN.test(name.text);
  const isValue = value?.kind === 'string';
  const isClosed = end?.text === TAG_PAIR_DELIMITERS.end;
  return isTagName && isValue && isClosed;
}

/**
 * Reads the tag pair section that starts the tokens of a game: each `[Name "value"]` until the
 * first token that opens no tag pair, which starts the movetext.
 *
 * @param {Array<{ kind: string, text: string }>} tokens The tokens of the game, as `tokenizePgn`
 *   returns them.
 * @returns {{ tags: Record<string, string>,
 *   movetextTokens: Array<{ kind: string, text: string }> }} The value of each tag by its name,
 *   unescaped, such as `{ Event: 'Paris' }`, and the tokens that follow the tag pairs.
 * @throws {Error} `Invalid PGN: <reason>` for a tag pair that is not `[`, a name of letters,
 *   digits and underscores, a string and `]`, and for a tag that appears twice.
 */
export function readTagPairs(tokens) {
  const tags = new Map();
  let index = 0;
  while (tokens[index]?.text === TAG_PAIR_DELIMITERS.start) {
    const pairTokens = tokens.slice(index, index + TAG_PAIR_TOKEN_COUNT);
    const pairNumber = tags.size + 1;
    if (!isTagPair(pairTokens)) throw invalidPgn({ reason: `tag pair ${pairNumber} is malformed` });

    const [, { text: name }, { text: value }] = pairTokens;
    if (tags.has(name)) throw invalidPgn({ reason: `the tag ${name} appears twice` });
    tags.set(name, unescapeTagValue(value));
    index += TAG_PAIR_TOKEN_COUNT;
  }
  return { tags: Object.fromEntries(tags), movetextTokens: tokens.slice(index) };
}
