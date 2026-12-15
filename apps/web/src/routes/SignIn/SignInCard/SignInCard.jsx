import { useId } from 'react';
import { Link } from 'react-router';
import { Tabs } from '../../../components/Tabs/Tabs.jsx';
import { getTabIds } from '../../../components/Tabs/utils.js';
import { ROUTE_PATHS, SIGN_IN_TABS } from '../../constants.js';
import { SIGN_IN_TEXTS } from '../constants.js';
import { SignInForm } from './SignInForm/SignInForm.jsx';
import { SignUpForm } from './SignUpForm/SignUpForm.jsx';
import './SignInCard.css';

/** The two tabs of the card, in the order of the artboard. */
const CARD_TABS = Object.freeze([
  Object.freeze({ id: SIGN_IN_TABS.signIn, label: SIGN_IN_TEXTS.signInTab }),
  Object.freeze({ id: SIGN_IN_TABS.signUp, label: SIGN_IN_TEXTS.signUpTab }),
]);

/**
 * @typedef {object} SignInCardProps
 * @property {'connexion' | 'inscription'} [tab] The tab shown, one of `SIGN_IN_TABS`; the sign-in
 *   by default.
 * @property {(tab: string) => void} [onTabChange] Called with the tab that the player selects.
 * @property {import('react').ReactNode} [notice] A banner at the top of the sign-in form.
 * @property {() => void} [onSignedIn] Called once a sign-in or a sign-up started a session.
 * @property {(email: string) => void} [onForgotPassword] Called by « Mot de passe oublié ? ».
 * @property {string} [initialEmail] The address that the sign-in starts with; a new one starts
 *   the sign-in form again with it, as after a new password.
 */

/**
 * The card of the "Connexion" artboard: the tabs « Se connecter » and « Créer un compte », the
 * form of the tab shown, then « Continuer sans compte », which leads home. Both forms stay on the
 * page, the hidden one keeping what was typed in it. Google and GitHub, and the line « ou avec
 * votre e-mail » under them, come with their own step of phase 3 (deviation of #439). It needs a
 * router and a `QueryClientProvider` around it.
 *
 * @param {SignInCardProps} props
 */
export function SignInCard({
  tab = SIGN_IN_TABS.signIn,
  onTabChange,
  notice = null,
  onSignedIn,
  onForgotPassword,
  initialEmail = '',
}) {
  const baseId = useId();
  const signInIds = getTabIds({ baseId, tabId: SIGN_IN_TABS.signIn });
  const signUpIds = getTabIds({ baseId, tabId: SIGN_IN_TABS.signUp });
  const isSignUp = tab === SIGN_IN_TABS.signUp;

  return (
    <section className="ec-card sign-in-card" aria-label={SIGN_IN_TEXTS.tabsLabel}>
      <Tabs
        baseId={baseId}
        label={SIGN_IN_TEXTS.tabsLabel}
        tabs={CARD_TABS}
        selectedId={isSignUp ? SIGN_IN_TABS.signUp : SIGN_IN_TABS.signIn}
        onSelect={onTabChange}
      />
      <div id={signInIds.panel} role="tabpanel" aria-labelledby={signInIds.tab} hidden={isSignUp}>
        <SignInForm
          key={initialEmail}
          initialEmail={initialEmail}
          notice={notice}
          onSignedIn={onSignedIn}
          onForgotPassword={onForgotPassword}
        />
      </div>
      <div id={signUpIds.panel} role="tabpanel" aria-labelledby={signUpIds.tab} hidden={!isSignUp}>
        <SignUpForm onSignedUp={onSignedIn} />
      </div>
      <Link className="sign-in-card__skip" to={ROUTE_PATHS.home}>
        {SIGN_IN_TEXTS.withoutAccount}
      </Link>
    </section>
  );
}
