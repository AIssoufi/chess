/**
 * The game termination markers of the PGN standard (section 8.2.6), which are also the values of
 * its `Result` tag: white wins, black wins, a draw, and a game in progress, of unknown result or
 * abandoned.
 */
export const PGN_RESULTS = Object.freeze({
  whiteWins: '1-0',
  blackWins: '0-1',
  draw: '1/2-1/2',
  unfinished: '*',
});

/** The result of a game won by each color. */
export const WINNING_RESULTS = Object.freeze({
  white: PGN_RESULTS.whiteWins,
  black: PGN_RESULTS.blackWins,
});

/**
 * The values of the `Termination` tag of the PGN standard (section 9.8.1), which tells why a
 * game ended. A checkmate, a stalemate, a draw rule, a resignation and an agreed draw all end a
 * game in the `normal` way; a flag fall is a `time forfeit`, and a game still in progress is
 * `unterminated`.
 */
export const PGN_TERMINATIONS = Object.freeze({
  abandoned: 'abandoned',
  adjudication: 'adjudication',
  death: 'death',
  emergency: 'emergency',
  normal: 'normal',
  rulesInfraction: 'rules infraction',
  timeForfeit: 'time forfeit',
  unterminated: 'unterminated',
});

/** The name of each tag that the writer may write, by the key of its value in the parameters. */
export const TAG_NAMES = Object.freeze({
  event: 'Event',
  site: 'Site',
  date: 'Date',
  round: 'Round',
  white: 'White',
  black: 'Black',
  result: 'Result',
  timeControl: 'TimeControl',
  termination: 'Termination',
  whiteElo: 'WhiteElo',
  blackElo: 'BlackElo',
  setUp: 'SetUp',
  fen: 'FEN',
});

/** The Seven Tag Roster, which every game writes first, in this order (section 8.1.1). */
export const SEVEN_TAG_ROSTER = Object.freeze([
  TAG_NAMES.event,
  TAG_NAMES.site,
  TAG_NAMES.date,
  TAG_NAMES.round,
  TAG_NAMES.white,
  TAG_NAMES.black,
  TAG_NAMES.result,
]);

/**
 * The value that the standard asks for each tag of the Seven Tag Roster whose value is unknown
 * (section 8.1.1): a question mark, question marks in place of the digits of the date, and the
 * marker of a game whose result is unknown.
 */
export const UNKNOWN_TAG_VALUES = Object.freeze({
  [TAG_NAMES.event]: '?',
  [TAG_NAMES.site]: '?',
  [TAG_NAMES.date]: '????.??.??',
  [TAG_NAMES.round]: '?',
  [TAG_NAMES.white]: '?',
  [TAG_NAMES.black]: '?',
  [TAG_NAMES.result]: PGN_RESULTS.unfinished,
});

/**
 * The tags written after the Seven Tag Roster when they have a value, in the ASCII order of
 * their names, as the export format asks (section 8.1.1).
 */
export const OPTIONAL_TAG_NAMES = Object.freeze(
  [
    TAG_NAMES.timeControl,
    TAG_NAMES.termination,
    TAG_NAMES.whiteElo,
    TAG_NAMES.blackElo,
    TAG_NAMES.setUp,
    TAG_NAMES.fen,
  ].sort()
);

/** The value of the `SetUp` tag of a game that starts from a set-up position (section 9.7.1). */
export const SET_UP_POSITION = '1';

/**
 * The `Date` tag: a year of four digits, a month and a day of two, each replaced by as many
 * question marks when unknown (section 8.1.1.3).
 */
export const PGN_DATE_PATTERN = /^(?:\d{4}|\?{4})\.(?:\d{2}|\?{2})\.(?:\d{2}|\?{2})$/;

/** The number of digits of the month and of the day of a `Date` tag value. */
export const DATE_PART_LENGTH = 2;

/** The number of digits of the year of a `Date` tag value. */
export const YEAR_LENGTH = 4;

/** What separates the year, the month and the day of a `Date` tag value. */
export const DATE_SEPARATOR = '.';

/**
 * What `Date#getUTCMonth` adds to the number of a month, which it counts from 0 for January.
 */
export const MONTH_INDEX_OFFSET = 1;

/**
 * The `WhiteElo` and `BlackElo` tags: a whole number, or `-` for an unrated player (section
 * 9.1.2).
 */
export const ELO_PATTERN = /^(?:-|0|[1-9]\d*)$/;

/** A positive whole number, without a leading zero, as the `TimeControl` tag writes them. */
const POSITIVE_INTEGER_SOURCE = '[1-9]\\d*';

/**
 * One period of a `TimeControl` tag (section 9.6.1): `moves/seconds` (`40/9000`), `seconds` of
 * sudden death (`300`), `seconds+increment` (`180+2`) or a sandclock, `*seconds` (`*180`).
 */
const TIME_CONTROL_PERIOD_SOURCE = `(?:${POSITIVE_INTEGER_SOURCE}(?:[/+]${POSITIVE_INTEGER_SOURCE})?|\\*${POSITIVE_INTEGER_SOURCE})`;

/**
 * The `TimeControl` tag (section 9.6.1): `?` when unknown, `-` without a clock, or periods
 * separated by colons, such as `40/9000:3600`.
 */
export const TIME_CONTROL_PATTERN = new RegExp(
  `^(?:\\?|-|${TIME_CONTROL_PERIOD_SOURCE}(?::${TIME_CONTROL_PERIOD_SOURCE})*)$`
);

/** The most characters of data that a string of PGN holds (section 7). */
export const MAX_TAG_VALUE_LENGTH = 255;

/**
 * The characters that a string of PGN may not hold, such as a newline or a tab (section 7): the
 * writer puts a space in their place.
 */
export const NON_PRINTING_CHARACTERS_PATTERN = /\p{Cc}/gu;

/** The characters that a string of PGN escapes with a backslash: the backslash and the quote. */
export const ESCAPED_CHARACTERS_PATTERN = /[\\"]/g;

/** The character written before each escaped character of a string. */
export const ESCAPE_CHARACTER = '\\';

/**
 * The most characters of a line of movetext: the standard asks for less than 80 printing
 * characters (section 8.2.1).
 */
export const MAX_LINE_LENGTH = 79;

/** What follows the number of a full move before a move of white, as in `12. Nf3`. */
export const WHITE_MOVE_NUMBER_SUFFIX = '.';

/**
 * What follows the number of a full move before a move of black that no move of white precedes,
 * in a game that starts with black to move, as in `12... Nf6`.
 */
export const BLACK_MOVE_NUMBER_SUFFIX = '...';

/** What separates the tokens of the movetext on a line. */
export const TOKEN_SEPARATOR = ' ';

/** What ends each line of the PGN. */
export const LINE_END = '\n';
