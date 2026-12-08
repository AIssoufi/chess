/**
 * Builds the error that the PGN reader throws for a text it cannot read as one game.
 *
 * @param {object} params
 * @param {string} params.reason What is wrong with the text, such as
 *   `'move 3. Nf6 is malformed, illegal or ambiguous'`.
 * @param {unknown} [params.cause] The error that revealed the problem, such as the one of
 *   `loadFen` for a bad `FEN` tag.
 * @returns {Error} The error, whose message reads `Invalid PGN: <reason>`.
 */
export function invalidPgn({ reason, cause }) {
  return new Error(`Invalid PGN: ${reason}`, { cause });
}
