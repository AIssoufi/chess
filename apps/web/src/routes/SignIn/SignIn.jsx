import { useState } from 'react';
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router';
import { ACCOUNT_MESSAGES, ACCOUNT_STATUSES } from '../../account/constants.js';
import { useAccount } from '../../account/hooks/useAccount/useAccount.js';
import { useAccountSession } from '../../account/hooks/useAccountSession/useAccountSession.js';
import { FormBanner } from '../../components/FormBanner/FormBanner.jsx';
import { PHONE_LAYOUT_QUERY } from '../../constants/layout.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle/useDocumentTitle.js';
import { useMediaQuery } from '../../hooks/useMediaQuery/useMediaQuery.js';
import { useOnlineStatus } from '../../hooks/useOnlineStatus/useOnlineStatus.js';
import { SCREEN_NAMES, SIGN_IN_TABS } from '../constants.js';
import { Offline } from '../Offline/Offline.jsx';
import { SIGN_IN_TEXTS } from './constants.js';
import { ForgotPasswordDialog } from './ForgotPasswordDialog/ForgotPasswordDialog.jsx';
import { useResetLink } from './hooks/useResetLink/useResetLink.js';
import { NewPasswordDialog } from './NewPasswordDialog/NewPasswordDialog.jsx';
import { SignInCard } from './SignInCard/SignInCard.jsx';
import { SignInPitch } from './SignInPitch/SignInPitch.jsx';
import { readReturnPath } from './utils/return-path.js';
import { readTab, withTab } from './utils/tabs.js';
import './SignIn.css';

/** What the sign-in form says above its fields: nothing, an expired link, or a password saved. */
const NOTICES = Object.freeze({
  none: 'none',
  linkFailed: 'linkFailed',
  passwordSaved: 'passwordSaved',
});

/**
 * The banner of each notice of the sign-in form.
 *
 * @param {string} notice One of `NOTICES`.
 * @returns {import('react').ReactNode} The banner, or nothing.
 */
function renderNotice(notice) {
  if (notice === NOTICES.linkFailed) return <FormBanner>{ACCOUNT_MESSAGES.linkExpired}</FormBanner>;
  if (notice === NOTICES.passwordSaved) {
    return <FormBanner tone="ok">{SIGN_IN_TEXTS.passwordSaved}</FormBanner>;
  }
  return null;
}

/**
 * The sign-in screen of a browser that has a network, after the "Connexion" and "Mobile connexion"
 * artboards: the pitch, then the card of the sign-in and the sign-up, side by side on a wide
 * screen and one above the other under 720 px. A sign-in or a sign-up leads home, signed in, or
 * back to the screen that sent the visitor here, such as the history (`readReturnPath`); a player
 * already signed in goes there at once. The link of the e-mail of « Mot de passe oublié » opens
 * « Choisir un nouveau mot de passe » here, then the sign-in with the new password, its address
 * already typed when the account was signed in on this page (deviation #451); an expired one says
 * so above the form.
 */
function SignInScreen() {
  useDocumentTitle(SCREEN_NAMES.signIn);
  const [searchParams, setSearchParams] = useSearchParams();
  const resetLink = useResetLink();
  const [resetToken, setResetToken] = useState(resetLink.token);
  const [notice, setNotice] = useState(resetLink.hasFailed ? NOTICES.linkFailed : NOTICES.none);
  const [forgotEmail, setForgotEmail] = useState(null);
  const [knownEmail, setKnownEmail] = useState('');
  const isPhone = useMediaQuery(PHONE_LAYOUT_QUERY);
  const navigate = useNavigate();
  const { state } = useLocation();
  const returnPath = readReturnPath(state);
  const { status, account } = useAccount();
  const { startSession, endSession } = useAccountSession();
  const tab = readTab(searchParams);

  const isSignedInWithoutLink = status === ACCOUNT_STATUSES.signedIn && resetToken === null;
  if (isSignedInWithoutLink) return <Navigate to={returnPath} replace />;

  /** @param {string} nextTab One of `SIGN_IN_TABS`. */
  const selectTab = (nextTab) => {
    setSearchParams((params) => withTab({ searchParams: params, tab: nextTab }), {
      replace: true,
      state,
    });
  };

  const handleSignedIn = () => {
    startSession();
    navigate(returnPath, { replace: true });
  };

  const handlePasswordSaved = () => {
    setKnownEmail(account?.email ?? '');
    endSession({ keepsChanges: true });
    setResetToken(null);
    setNotice(NOTICES.passwordSaved);
    selectTab(SIGN_IN_TABS.signIn);
  };

  return (
    <main className="sign-in">
      <SignInPitch />
      <SignInCard
        tab={tab}
        onTabChange={selectTab}
        notice={renderNotice(notice)}
        onSignedIn={handleSignedIn}
        onForgotPassword={(email) => setForgotEmail(email)}
        initialEmail={knownEmail}
      />
      {forgotEmail !== null && (
        <ForgotPasswordDialog
          initialEmail={forgotEmail}
          isSheet={isPhone}
          onClose={() => setForgotEmail(null)}
        />
      )}
      {resetToken !== null && (
        <NewPasswordDialog
          token={resetToken}
          isSheet={isPhone}
          onSaved={handlePasswordSaved}
          onClose={() => setResetToken(null)}
        />
      )}
    </main>
  );
}

/**
 * The "Connexion et inscription" screen, at `/connexion`. It needs the network: offline, it shows
 * the « Hors ligne » state with the two ways to play that need none, as the screens of the server
 * do, and turns back to the sign-in as soon as the network returns. It needs a router and a
 * `QueryClientProvider` around it.
 */
export function SignIn() {
  const isOnline = useOnlineStatus();
  return isOnline ? <SignInScreen /> : <Offline />;
}
