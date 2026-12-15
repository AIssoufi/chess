/** The mark that starts the fragment of an address, before the id it targets. */
export const FRAGMENT_MARK = '#';

/** The type of the entries of the Performance API that describe how the page was loaded. */
export const NAVIGATION_ENTRY_TYPE = 'navigation';

/**
 * How a page opened by a link or a typed address was loaded, as the Performance API names it,
 * unlike a `reload` or a `back_forward` load, whose scroll position the browser restores.
 */
export const FRESH_LOAD_TYPE = 'navigate';

/**
 * The events by which a reader moves the page: once one of them comes, the app no longer brings
 * the target of the address back into view when the fonts arrive.
 */
export const READER_MOVE_EVENTS = Object.freeze(['wheel', 'touchstart', 'pointerdown', 'keydown']);

/** The options of the listeners of those events: heard before the page, never delaying a scroll. */
export const READER_MOVE_LISTENER_OPTIONS = Object.freeze({ capture: true, passive: true });
