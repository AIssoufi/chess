import { QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { Route, Routes } from 'react-router';
import { ComputerGame } from '../routes/ComputerGame/ComputerGame.jsx';
import { ComputerSettings } from '../routes/ComputerSettings/ComputerSettings.jsx';
import { ROUTE_PATHS, UNKNOWN_PATH } from '../routes/constants.js';
import { History } from '../routes/History/History.jsx';
import { Home } from '../routes/Home/Home.jsx';
import { LocalGame } from '../routes/LocalGame/LocalGame.jsx';
import { Privacy } from '../routes/Privacy/Privacy.jsx';
import { Settings } from '../routes/Settings/Settings.jsx';
import { SignIn } from '../routes/SignIn/SignIn.jsx';
import { UnknownPath } from '../routes/UnknownPath/UnknownPath.jsx';
import { AppShell } from './AppShell/AppShell.jsx';
import { createQueryClient } from './utils.js';

/**
 * The routes of the app, in React Router's declarative mode: each path of phase 2, the privacy
 * policy, the sign-in screen and the history of the account render their screen, and any other path the not-found screen, or
 * the « Hors ligne » state offline, all of them inside the layout route of `AppShell`, under the
 * header. Around them, the client of TanStack Query keeps the account of the player for every
 * screen, one client per app. It needs a router around it: `BrowserRouter` in the page,
 * `MemoryRouter` in the tests.
 */
export function App() {
  const [queryClient] = useState(createQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <Routes>
        <Route element={<AppShell />}>
          <Route path={ROUTE_PATHS.home} element={<Home />} />
          <Route path={ROUTE_PATHS.computerSettings} element={<ComputerSettings />} />
          <Route path={ROUTE_PATHS.localGame} element={<LocalGame />} />
          <Route path={ROUTE_PATHS.computerGame} element={<ComputerGame />} />
          <Route path={ROUTE_PATHS.settings} element={<Settings />} />
          <Route path={ROUTE_PATHS.privacy} element={<Privacy />} />
          <Route path={ROUTE_PATHS.signIn} element={<SignIn />} />
          <Route path={ROUTE_PATHS.history} element={<History />} />
          <Route path={UNKNOWN_PATH} element={<UnknownPath />} />
        </Route>
      </Routes>
    </QueryClientProvider>
  );
}
