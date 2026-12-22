import { useEffect } from 'react';
import { ACCOUNT_MESSAGES, ACCOUNT_STATUSES } from '../../account/constants.js';
import { useAccount } from '../../account/hooks/useAccount/useAccount.js';
import { FormBanner } from '../../components/FormBanner/FormBanner.jsx';
import { useToast } from '../../components/Toast/hooks/useToast/useToast.js';
import { Toast } from '../../components/Toast/Toast.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle/useDocumentTitle.js';
import { EMAIL_CONFIRMATION_TEXTS } from './EmailConfirmation/constants.js';
import { EmailConfirmation } from './EmailConfirmation/EmailConfirmation.jsx';
import { CONFIRMATION_RESULTS } from './hooks/useConfirmationLink/constants.js';
import { useConfirmationLink } from './hooks/useConfirmationLink/useConfirmationLink.js';
import { HomeFooter } from './HomeFooter/HomeFooter.jsx';
import { HomeHero } from './HomeHero/HomeHero.jsx';
import { PlayModes } from './PlayModes/PlayModes.jsx';
import { SignUpInvite } from './SignUpInvite/SignUpInvite.jsx';
import './Home.css';

/**
 * The "Accueil" screen, at `/`, after the "Accueil" and "Mobile accueil" artboards: the hero with
 * its board, the ways to play, then the invitation to sign up, one under the other. Its actions lead where
 * "Carte des actions" says: the local game, the settings against the computer and the sign-up. A
 * visitor sees « Créer un compte » and that invitation, which a player signed in never sees (#301);
 * a player whose address waits for its confirmation sees the banner « Confirmez votre adresse
 * e-mail » first. The link of the confirmation e-mail leads here: it welcomes the player in a
 * toast, or says above the page that it has expired. Until online play, it shows only what works
 * without it. Under its main landmark, the footer that only the home has, with the links to the
 * privacy policy and to the code of the site (deviation #415). Its document keeps the title of the
 * site alone, which the uptime monitor looks for. It needs a router and a `QueryClientProvider`
 * around it.
 */
export function Home() {
  useDocumentTitle();
  const { status, account } = useAccount();
  const confirmation = useConfirmationLink();
  const { toast, showToast } = useToast();
  const isVisitor = status === ACCOUNT_STATUSES.visitor;
  const isEmailUnconfirmed =
    status === ACCOUNT_STATUSES.signedIn && account?.emailVerified === false;

  useEffect(() => {
    if (confirmation !== CONFIRMATION_RESULTS.confirmed) return;
    showToast({ message: EMAIL_CONFIRMATION_TEXTS.confirmed });
  }, [confirmation, showToast]);

  return (
    <>
      <main className="home">
        {confirmation === CONFIRMATION_RESULTS.failed && (
          <FormBanner>{ACCOUNT_MESSAGES.linkExpired}</FormBanner>
        )}
        {isEmailUnconfirmed && <EmailConfirmation email={account.email} />}
        <HomeHero showsSignUp={isVisitor} />
        <PlayModes />
        {isVisitor && <SignUpInvite />}
        <Toast toast={toast} />
      </main>
      <HomeFooter />
    </>
  );
}
