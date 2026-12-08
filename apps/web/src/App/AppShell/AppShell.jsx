import { Outlet } from 'react-router';
import { AppHeader } from './AppHeader/AppHeader.jsx';

/**
 * The frame of every screen of the app, as the element of the layout route that holds all the
 * others: the header of the mockup, then the screen of the address, which the router renders in
 * its `Outlet`. It needs a router around it.
 */
export function AppShell() {
  return (
    <>
      <AppHeader />
      <Outlet />
    </>
  );
}
