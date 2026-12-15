import { useLayoutEffect, useRef } from 'react';
import { NavigationType, useLocation, useNavigationType } from 'react-router';
import { isFreshPageLoad, readTargetId, whenFontsLoadUnmoved } from './utils.js';

/**
 * Scrolls the window to the element that the fragment of an address targets, if the screen has
 * one, as the browser does for the address of a page.
 *
 * @param {string} hash The fragment of the address, `''` without one.
 * @returns {boolean} Whether the screen had a target to scroll to.
 */
function scrollToTarget(hash) {
  const targetId = readTargetId(hash);
  const target = targetId ? document.getElementById(targetId) : null;
  target?.scrollIntoView();
  return Boolean(target);
}

/**
 * Opens each screen that a link of the app leads to at its top, as a load of its address would,
 * before the browser paints it: React Router, in its declarative mode, keeps the scroll position
 * of the screen left, which would open the next one halfway down (deviation #417). A link or a
 * replace whose address has a fragment (`#cookies`) scrolls instead to the element it targets,
 * or to the top when the screen has none. The back and forward buttons of the browser move
 * nothing, so that the browser puts the window back where it was. When the app opens, only a
 * fresh load of an address with a fragment scrolls, to its target, which the browser looks for
 * before the screen renders; a reload keeps the position the browser restores. That target comes
 * back into view once the fonts of the site have loaded, unless the reader has moved the page
 * first: the app may render before them, in the fallback font, which sets the text above it
 * taller, and Safari, without scroll anchoring, would leave the window where the target was.
 * Mounted once, in `AppShell`; it needs a router around it.
 */
export function useScrollToTop() {
  const { key, hash } = useLocation();
  const navigationType = useNavigationType();
  const isOpeningRef = useRef(true);

  useLayoutEffect(() => {
    const isOpening = isOpeningRef.current;
    isOpeningRef.current = false;
    if (isOpening) {
      const hasOpenedOnTarget = isFreshPageLoad(window.performance) && scrollToTarget(hash);
      if (hasOpenedOnTarget) {
        whenFontsLoadUnmoved({
          fonts: document.fonts,
          eventTarget: window,
          callback: () => scrollToTarget(hash),
        });
      }
      return;
    }
    const isHistoryTraversal = navigationType === NavigationType.Pop;
    if (isHistoryTraversal) return;
    const hasScrolledToTarget = scrollToTarget(hash);
    if (!hasScrolledToTarget) window.scrollTo(0, 0);
  }, [key, hash, navigationType]);
}
