import {
  FRAGMENT_MARK,
  FRESH_LOAD_TYPE,
  NAVIGATION_ENTRY_TYPE,
  READER_MOVE_EVENTS,
  READER_MOVE_LISTENER_OPTIONS,
} from './constants.js';

/**
 * Tells whether the page was opened by a link or a typed address, rather than by a reload or the
 * back and forward buttons of the browser, whose scroll position the browser restores itself.
 *
 * @param {unknown} timing The `performance` object of the window.
 * @returns {boolean} Whether its load was a fresh one, `false` when the browser does not say.
 * @example
 * isFreshPageLoad(window.performance); // true after a link from another site
 */
export function isFreshPageLoad(timing) {
  const canListEntries = typeof timing?.getEntriesByType === 'function';
  if (!canListEntries) return false;
  const entries = timing.getEntriesByType(NAVIGATION_ENTRY_TYPE);
  return Array.isArray(entries) && entries[0]?.type === FRESH_LOAD_TYPE;
}

/**
 * Reads the id of the element that the fragment of an address targets, decoded as the browser
 * decodes it: `'#cookies'` targets `cookies`. A fragment badly encoded keeps its text as written.
 *
 * @param {unknown} hash The fragment of the address, as the router gives it.
 * @returns {string} The id, `''` for an address without a fragment, a `#` alone, or a value that
 *   is not a fragment.
 * @example
 * readTargetId('#cookies'); // 'cookies'
 * readTargetId('#d%C3%A9but'); // 'début'
 * readTargetId('#'); // ''
 */
export function readTargetId(hash) {
  const isFragment = typeof hash === 'string' && hash.startsWith(FRAGMENT_MARK);
  if (!isFragment) return '';
  const id = hash.slice(FRAGMENT_MARK.length);
  try {
    return decodeURIComponent(id);
  } catch {
    return id;
  }
}

/**
 * @typedef {object} WhenFontsLoadUnmovedParams
 * @property {unknown} fonts The `document.fonts` of the page, whose `ready` promise settles once
 *   the fonts that the page asked for have loaded, or failed to.
 * @property {Pick<EventTarget, 'addEventListener' | 'removeEventListener'>} eventTarget Where the
 *   events of the reader arrive: the window.
 * @property {() => void} callback What to do once the fonts have loaded, if the reader has not
 *   moved the page meanwhile.
 */

/**
 * Calls back once the fonts of the page have loaded, unless the reader scrolls, touches, clicks
 * or presses a key first. Until the fonts arrive, a fallback font lays the text out, taller or
 * shorter, so a position set before then may no longer show what it aimed at.
 *
 * @param {WhenFontsLoadUnmovedParams} params
 * @example
 * whenFontsLoadUnmoved({ fonts: document.fonts, eventTarget: window, callback: showTarget });
 */
export function whenFontsLoadUnmoved({ fonts, eventTarget, callback }) {
  const ready = fonts?.ready;
  const canWaitForFonts = typeof ready?.then === 'function';
  if (!canWaitForFonts) return;
  let hasReaderMoved = false;
  const markMoved = () => {
    hasReaderMoved = true;
  };
  for (const type of READER_MOVE_EVENTS) {
    eventTarget.addEventListener(type, markMoved, READER_MOVE_LISTENER_OPTIONS);
  }
  const settle = () => {
    for (const type of READER_MOVE_EVENTS) {
      eventTarget.removeEventListener(type, markMoved, READER_MOVE_LISTENER_OPTIONS);
    }
    if (!hasReaderMoved) callback();
  };
  ready.then(settle, settle);
}
