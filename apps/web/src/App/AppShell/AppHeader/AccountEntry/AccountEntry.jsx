import { Link, useMatch } from 'react-router';
import { ACCOUNT_STATUSES } from '../../../../account/constants.js';
import { useAccount } from '../../../../account/hooks/useAccount/useAccount.js';
import { PHONE_LAYOUT_QUERY } from '../../../../constants/layout.js';
import { useMediaQuery } from '../../../../hooks/useMediaQuery/useMediaQuery.js';
import { ROUTE_PATHS } from '../../../../routes/constants.js';
import { AccountMenu } from './AccountMenu/AccountMenu.jsx';
import { ACCOUNT_ENTRY_TEXTS, CURRENT_PAGE } from './constants.js';
import './AccountEntry.css';

/**
 * The account entry at the right end of the header: « Se connecter », « Connexion » under 720 px,
 * for a visitor, as the « En-tête » and mobile artboards draw it, then the account menu once a
 * session starts. While the app asks the server who is signed in, it shows nothing, so that a
 * player signed in never sees « Se connecter » flash. It needs a router and a
 * `QueryClientProvider` around it.
 */
export function AccountEntry() {
  const { status, account } = useAccount();
  const isPhone = useMediaQuery(PHONE_LAYOUT_QUERY);
  const isSignInScreen = useMatch(ROUTE_PATHS.signIn) !== null;

  if (status === ACCOUNT_STATUSES.signedIn) return <AccountMenu account={account} />;
  if (status === ACCOUNT_STATUSES.pending) return null;
  return (
    <Link
      className="account-entry__sign-in"
      to={ROUTE_PATHS.signIn}
      aria-current={isSignInScreen ? CURRENT_PAGE : undefined}
    >
      {isPhone ? ACCOUNT_ENTRY_TEXTS.signInShort : ACCOUNT_ENTRY_TEXTS.signIn}
    </Link>
  );
}
