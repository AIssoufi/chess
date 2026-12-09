import { Route, Routes } from 'react-router';
import { ComputerGame } from '../routes/ComputerGame/ComputerGame.jsx';
import { ComputerSettings } from '../routes/ComputerSettings/ComputerSettings.jsx';
import { ROUTE_PATHS, UNKNOWN_PATH } from '../routes/constants.js';
import { Home } from '../routes/Home/Home.jsx';
import { LocalGame } from '../routes/LocalGame/LocalGame.jsx';
import { Privacy } from '../routes/Privacy/Privacy.jsx';
import { Settings } from '../routes/Settings/Settings.jsx';
import { UnknownPath } from '../routes/UnknownPath/UnknownPath.jsx';
import { AppShell } from './AppShell/AppShell.jsx';

/**
 * The routes of the app, in React Router's declarative mode: each path of phase 2, and the privacy
 * policy, renders its screen, and any other path the not-found screen, or the « Hors ligne » state
 * offline, all of them inside the layout route of `AppShell`, under the header. It needs a router
 * around it: `BrowserRouter` in the page, `MemoryRouter` in the tests.
 */
export function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path={ROUTE_PATHS.home} element={<Home />} />
        <Route path={ROUTE_PATHS.computerSettings} element={<ComputerSettings />} />
        <Route path={ROUTE_PATHS.localGame} element={<LocalGame />} />
        <Route path={ROUTE_PATHS.computerGame} element={<ComputerGame />} />
        <Route path={ROUTE_PATHS.settings} element={<Settings />} />
        <Route path={ROUTE_PATHS.privacy} element={<Privacy />} />
        <Route path={UNKNOWN_PATH} element={<UnknownPath />} />
      </Route>
    </Routes>
  );
}
