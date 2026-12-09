/** The mark that starts the fragment of an address, before the id it targets. */
export const FRAGMENT_MARK = '#';

/** The type of the entries of the Performance API that describe how the page was loaded. */
export const NAVIGATION_ENTRY_TYPE = 'navigation';

/**
 * How a page opened by a link or a typed address was loaded, as the Performance API names it,
 * unlike a `reload` or a `back_forward` load, whose scroll position the browser restores.
 */
export const FRESH_LOAD_TYPE = 'navigate';
