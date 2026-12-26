import { useDeferredValue, useId } from 'react';
import { Navigate } from 'react-router';
import { ACCOUNT_STATUSES } from '../../account/constants.js';
import { useAccountReading } from '../../account/hooks/useAccount/useAccount.js';
import { VisuallyHidden } from '../../components/VisuallyHidden/VisuallyHidden.jsx';
import { PHONE_LAYOUT_QUERY } from '../../constants/layout.js';
import { useGameHistory } from '../../history/hooks/useGameHistory/useGameHistory.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle/useDocumentTitle.js';
import { useMediaQuery } from '../../hooks/useMediaQuery/useMediaQuery.js';
import { useOnlineStatus } from '../../hooks/useOnlineStatus/useOnlineStatus.js';
import { ROUTE_PATHS, SCREEN_NAMES } from '../constants.js';
import { Offline } from '../Offline/Offline.jsx';
import { GameList } from './GameList/GameList.jsx';
import { GameTable } from './GameTable/GameTable.jsx';
import { HistoryEmpty } from './HistoryEmpty/HistoryEmpty.jsx';
import { HistoryError } from './HistoryError/HistoryError.jsx';
import { HistoryCountSkeleton } from './HistorySkeleton/HistoryCountSkeleton/HistoryCountSkeleton.jsx';
import { HistorySkeleton } from './HistorySkeleton/HistorySkeleton.jsx';
import { formatGameCount } from './utils/games.js';
import './History.css';

/** What the sign-in screen gets, so that it leads back here. */
const SIGN_IN_STATE = Object.freeze({ returnPath: ROUTE_PATHS.history });

/**
 * The history of the player who is signed in, or on the way to be: the heading, how many games the
 * account holds, then the table of a computer or the list of a phone, the state without any game,
 * the skeleton, which takes the place of the number and of the games, or the error. On a phone, the
 * header names the screen, so the heading is for screen readers alone. The account comes before its
 * games: when it does not come, « Réessayer » asks for it again.
 */
function HistoryScreen() {
  useDocumentTitle(SCREEN_NAMES.history);
  const headingId = useId();
  const isPhone = useMediaQuery(PHONE_LAYOUT_QUERY);
  const { state, error: accountError, retry: retryAccount } = useAccountReading();
  const history = useGameHistory({ accountId: state.account?.id ?? null });
  const error = accountError ?? history.error;
  const isLoading = error === null && history.total === null;
  const hasGames = history.pages.length > 0;
  const Games = isPhone ? GameList : GameTable;

  /** The part under the heading, for what the app knows of the games. */
  const renderGames = () => {
    if (error !== null) {
      const retry = accountError === null ? history.retry : retryAccount;
      return <HistoryError error={error} onRetry={retry} />;
    }
    if (isLoading) return <HistorySkeleton isPhone={isPhone} />;
    return hasGames ? <Games history={history} labelledBy={headingId} /> : <HistoryEmpty />;
  };

  return (
    <main className="history">
      <div className="history__heading">
        {isPhone ? (
          <VisuallyHidden as="h1">
            <span id={headingId}>{SCREEN_NAMES.history}</span>
          </VisuallyHidden>
        ) : (
          <h1 className="history__title" id={headingId}>
            {SCREEN_NAMES.history}
          </h1>
        )}
        {isLoading && <HistoryCountSkeleton />}
        {hasGames && <p className="history__count">{formatGameCount(history.total)}</p>}
      </div>
      {renderGames()}
    </main>
  );
}

/**
 * « Historique des parties », the finished games of the account (#496), after the « Historique » and
 * « Mobile historique » artboards without what does not exist yet: the filters, the search, the
 * cadence, the Elo and « Revoir ». Without network, it is the « Hors ligne » state; a visitor goes to
 * the sign-in, which leads back here.
 *
 * It follows the status of the player a step behind (`useDeferredValue`): a sign-out from the
 * account menu ends the session, then leads home in a transition, and a visitor seen at once would
 * be sent to the sign-in in its place. It needs a router and a `QueryClientProvider` around it.
 */
export function History() {
  const isOnline = useOnlineStatus();
  const { state } = useAccountReading();
  const status = useDeferredValue(state.status);
  if (!isOnline) return <Offline />;
  const isVisitor = status === ACCOUNT_STATUSES.visitor;
  if (isVisitor) return <Navigate to={ROUTE_PATHS.signIn} replace state={SIGN_IN_STATE} />;
  return <HistoryScreen />;
}
