import { Outlet, useLocation } from 'react-router';
import { LANDSCAPE_PHONE_QUERY } from '../../constants/layout.js';
import { useMediaQuery } from '../../hooks/useMediaQuery/useMediaQuery.js';
import { AppHeader } from './AppHeader/AppHeader.jsx';
import { useScrollToTop } from './hooks/useScrollToTop/useScrollToTop.js';
import { isGameScreenPath } from './utils.js';

/**
 * The frame of every screen of the app, as the element of the layout route that holds all the
 * others: the header of the mockup, then the screen of the address, which the router renders in
 * its `Outlet`. Each screen that a link leads to opens at its top, or on the section that the
 * fragment of its address targets, while the back and forward buttons of the browser keep the
 * position they return to. On a phone held sideways, a game screen comes without the header, so
 * that its board takes the whole height of the screen; its logo leads home instead (deviation
 * #391). It needs a router around it.
 */
export function AppShell() {
  useScrollToTop();
  const { pathname } = useLocation();
  const isLandscapePhone = useMediaQuery(LANDSCAPE_PHONE_QUERY);
  const hidesHeader = isLandscapePhone && isGameScreenPath(pathname);
  return (
    <>
      {!hidesHeader && <AppHeader />}
      <Outlet />
    </>
  );
}
