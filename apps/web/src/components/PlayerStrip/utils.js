/**
 * @typedef {object} StripClassNameParams
 * @property {unknown} [isActive] Whether it is the player's turn, which the brass border shows.
 * @property {unknown} [isCompact] Whether the strip keeps less room above and below its content.
 */

/**
 * Builds the classes of the strip of a player: the strip of the design system, with its brass
 * border on the player's turn, and its compact padding when asked. Only `true` counts.
 *
 * @param {StripClassNameParams} [params]
 * @returns {string} The classes, such as `ec-player ec-player--active player-strip`.
 * @example
 * getStripClassName({ isActive: true }); // 'ec-player ec-player--active player-strip'
 * getStripClassName({ isCompact: true }); // 'ec-player player-strip player-strip--compact'
 */
export function getStripClassName({ isActive, isCompact } = {}) {
  const classNames = ['ec-player'];
  if (isActive === true) classNames.push('ec-player--active');
  classNames.push('player-strip');
  if (isCompact === true) classNames.push('player-strip--compact');
  return classNames.join(' ');
}

/**
 * Gives each piece taken a key of its own, that it keeps while other pieces are taken: its type
 * and how many pieces of that type come before it. A piece taken later, which the strip sorts
 * among the others, then gets an element of its own rather than the element of another.
 *
 * @param {readonly string[]} types The types of the pieces taken, in the order shown.
 * @returns {string[]} One key for each piece, such as `pawn-1` for the second pawn.
 * @example
 * getCapturedKeys(['pawn', 'pawn', 'knight']); // ['pawn-0', 'pawn-1', 'knight-0']
 */
export function getCapturedKeys(types) {
  const counts = new Map();
  return types.map((type) => {
    const count = counts.get(type) ?? 0;
    counts.set(type, count + 1);
    return `${type}-${count}`;
  });
}

/**
 * @typedef {object} FindCapturedPieceParams
 * @property {ParentNode | null | undefined} root The element that holds the strips, such as the
 *   column of the board.
 * @property {unknown} color The color of the player who took the piece, whose strip shows it.
 * @property {unknown} type The type of the piece taken, such as `'knight'`.
 */

/**
 * Finds the glyph of a piece just taken in the reserve of the player who took it: the last one of
 * its type, since the strip sorts the pieces taken by type and shows the last one taken of a type
 * last.
 *
 * @param {FindCapturedPieceParams} params
 * @returns {HTMLElement | null} The glyph, or `null` when no strip of that color shows a piece of
 *   that type.
 * @example
 * findCapturedPiece({ root: boardColumn, color: 'white', type: 'pawn' }); // <span data-captured-type="pawn">
 */
export function findCapturedPiece({ root, color, type }) {
  if (typeof root?.querySelectorAll !== 'function') return null;
  const strip = [...root.querySelectorAll('.player-strip')].find(
    (element) => element.dataset.color === color
  );
  if (!strip) return null;
  const glyphs = [...strip.querySelectorAll('[data-captured-type]')].filter(
    (glyph) => glyph.dataset.capturedType === type
  );
  return glyphs.at(-1) ?? null;
}
