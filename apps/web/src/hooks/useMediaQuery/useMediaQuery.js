import { useCallback, useSyncExternalStore } from 'react';
import { getMediaQueryList } from './utils.js';

/**
 * What a media query reads before the page is in a browser, which never happens in this app
 * since it renders in the browser alone: the query does not match.
 *
 * @returns {boolean} `false`.
 */
function getServerSnapshot() {
  return false;
}

/**
 * Tells whether the window matches a media query, and renders again whenever that changes, such as
 * when the window crosses a width. It reads the query on the first render, so a phone never shows
 * the layout of a desktop first.
 *
 * @param {unknown} query The media query, such as `(width < 720px)`.
 * @returns {boolean} `true` while the window matches it; `false` without `matchMedia` or for a
 *   query that is not a string with text.
 * @example
 * const isPhone = useMediaQuery('(width < 720px)');
 */
export function useMediaQuery(query) {
  const subscribe = useCallback(
    /** @param {() => void} onChange */
    (onChange) => {
      const list = getMediaQueryList(query);
      // A browser whose lists cannot listen still reads the query on each render.
      const canListen = typeof list?.addEventListener === 'function';
      if (!canListen) return () => {};
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query]
  );
  const getSnapshot = () => getMediaQueryList(query)?.matches === true;
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
