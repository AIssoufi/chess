/**
 * Reads a media query of the window, when the browser can.
 *
 * @param {unknown} query The media query, such as `(width < 720px)`.
 * @returns {MediaQueryList | null} Its list, `null` without `matchMedia` or for a query that is
 *   not a string with text.
 * @example
 * getMediaQueryList('(width < 720px)')?.matches; // true on a phone
 * getMediaQueryList(''); // null
 */
export function getMediaQueryList(query) {
  const isQuery = typeof query === 'string' && query.trim() !== '';
  const canQuery = typeof window.matchMedia === 'function';
  if (!isQuery || !canQuery) return null;
  return window.matchMedia(query);
}
