import {
  PGN_TOKEN_PATTERN,
  SKIPPED_TOKEN_KINDS,
  UNREADABLE_CHARACTER_REASONS,
} from './constants.js';
import { invalidPgn } from './errors.js';

/**
 * Tells what is wrong with a character that starts no token: an unclosed comment or string, a
 * brace that closes nothing, or a character that PGN does not use.
 *
 * @param {string} character The character, a whole code point.
 * @returns {string} The reason.
 */
function getUnreadableReason(character) {
  const isKnownProblem = Object.hasOwn(UNREADABLE_CHARACTER_REASONS, character);
  return isKnownProblem
    ? UNREADABLE_CHARACTER_REASONS[character]
    : `unexpected character "${character}"`;
}

/**
 * Cuts a PGN into its tokens (section 7 of its standard), without the white space, the lines
 * that start with `%` and the comments, which carry nothing for the reader.
 *
 * @param {string} text The PGN, with `\n` line ends.
 * @returns {Array<{ kind: string, text: string }>} The tokens in their order, each with the name
 *   of its group in `PGN_TOKEN_PATTERN`, such as `{ kind: 'symbol', text: 'Nf3' }`.
 * @throws {Error} `Invalid PGN: <reason>` for a comment or a string never closed, a `}` that
 *   closes no comment, and a character that starts no token.
 */
export function tokenizePgn(text) {
  // A copy, so that the position of this sticky pattern belongs to this call alone
  const pattern = new RegExp(PGN_TOKEN_PATTERN);
  const tokens = [];
  while (pattern.lastIndex < text.length) {
    const start = pattern.lastIndex;
    const match = pattern.exec(text);
    if (!match) {
      const character = String.fromCodePoint(text.codePointAt(start));
      throw invalidPgn({ reason: getUnreadableReason(character) });
    }

    const [kind, tokenText] = Object.entries(match.groups).find(([, value]) => value !== undefined);
    if (!SKIPPED_TOKEN_KINDS.includes(kind)) tokens.push({ kind, text: tokenText });
  }
  return tokens;
}
