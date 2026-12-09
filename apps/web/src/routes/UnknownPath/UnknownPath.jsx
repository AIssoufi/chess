import { useOnlineStatus } from '../../hooks/useOnlineStatus/useOnlineStatus.js';
import { NotFound } from '../NotFound/NotFound.jsx';
import { Offline } from '../Offline/Offline.jsx';

/**
 * The screen of a path that no route of phase 2 matches. Online, it is the not-found screen.
 * Offline, the app cannot tell a wrong address from one of the screens to come, which need the
 * server, such as the lobby or an invitation: it shows the « Hors ligne » state with the two ways
 * to play that need no network (deviation of #363), and turns back to the not-found screen as soon
 * as the network returns. It needs a router around it, for the links of both screens.
 */
export function UnknownPath() {
  const isOnline = useOnlineStatus();
  return isOnline ? <NotFound /> : <Offline />;
}
