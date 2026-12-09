/**
 * Tells whether the fragment of the address targets an element of the page, such as `'#cookies'`:
 * a `#` alone, an empty string or a value that is not a string targets nothing.
 *
 * @param {unknown} hash The fragment of the address, as the router gives it.
 * @returns {boolean} Whether it names a target.
 * @example
 * hasTarget('#cookies'); // true
 * hasTarget('#'); // false
 * hasTarget(''); // false
 */
export function hasTarget(hash) {
  return typeof hash === 'string' && hash.startsWith('#') && hash.length > 1;
}
