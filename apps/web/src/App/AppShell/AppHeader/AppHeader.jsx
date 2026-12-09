import { ACCOUNT_STATUSES } from '../../../account/constants.js';
import { useAccount } from '../../../account/hooks/useAccount/useAccount.js';
import { AccountEntry } from './AccountEntry/AccountEntry.jsx';
import { HeaderLogo } from './HeaderLogo/HeaderLogo.jsx';
import { MainNav } from './MainNav/MainNav.jsx';
import { SettingsLink } from './SettingsLink/SettingsLink.jsx';
import { SourceCodeLink } from './SourceCodeLink/SourceCodeLink.jsx';
import { ThemeToggle } from './ThemeToggle/ThemeToggle.jsx';
import './AppHeader.css';

/**
 * The header above every screen, after the « En-tête » artboard and, under 720 px, the mobile
 * artboards: the logo, which leads home, the main navigation, then the theme control, the link to
 * the settings (deviation #336), the link to the code and, at the right end, « Se connecter » or
 * the account menu (#296, #439). A player signed in opens the settings from the account menu, as
 * the mockup does, so the header leaves out its link once the account shows (deviation #454);
 * until then, as while the API does not answer offline, the link stays, so that the settings are
 * never out of reach. It needs a router and a `QueryClientProvider` around it.
 */
export function AppHeader() {
  const { status } = useAccount();
  const isSignedIn = status === ACCOUNT_STATUSES.signedIn;
  return (
    <header className="app-header">
      <HeaderLogo />
      <MainNav />
      <div className="app-header__actions">
        <ThemeToggle />
        {!isSignedIn && <SettingsLink />}
        <SourceCodeLink />
        <AccountEntry />
      </div>
    </header>
  );
}
