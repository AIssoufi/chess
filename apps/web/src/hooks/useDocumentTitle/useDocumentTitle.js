import { useEffect } from 'react';
import { formatDocumentTitle } from './utils.js';

/**
 * Gives the document the title of the screen that calls it, once rendered and whenever the name
 * changes: the name of the screen, then the title of the site, as `formatDocumentTitle` writes it.
 * Every route calls it, so the title of the screen left never stays.
 *
 * @param {unknown} [screenName] The name of the screen; leave it out for the home screen, whose
 *   title is that of the site alone.
 */
export function useDocumentTitle(screenName) {
  useEffect(() => {
    document.title = formatDocumentTitle(screenName);
  }, [screenName]);
}
