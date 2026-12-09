import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router';
import { hasTarget } from './utils.js';

/**
 * Brings the window back to the top of the page when the screen that calls it opens, as a load of
 * its address would, before the browser paints it: a link of the app keeps the scroll position of
 * the screen left, which would open this one halfway down (deviation #417 asks the same for every
 * screen). An address whose fragment targets an element (`#cookies`) leaves the window where the
 * browser puts it, on that element; dropping the fragment brings the window back to the top. It
 * needs a router around it.
 */
export function useScrollToTop() {
  const { hash } = useLocation();

  useLayoutEffect(() => {
    if (hasTarget(hash)) return;
    window.scrollTo(0, 0);
  }, [hash]);
}
