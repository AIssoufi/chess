import { Outlet } from 'react-router';
import { AppHeader } from './AppHeader/AppHeader.jsx';
import { useScrollToTop } from './hooks/useScrollToTop/useScrollToTop.js';

/**
 * The frame of every screen of the app, as the element of the layout route that holds all the
 * others: the header of the mockup, then the screen of the address, which the router renders in
 * its `Outlet`. Each screen that a link leads to opens at its top, or on the section that the
 * fragment of its address targets, while the back and forward buttons of the browser keep the
 * position they return to. It needs a router around it.
 */
export function AppShell() {
  useScrollToTop();
  return (
    <>
      <AppHeader />
      <Outlet />
    </>
  );
}
