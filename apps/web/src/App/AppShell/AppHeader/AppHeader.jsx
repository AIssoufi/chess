import { useLocation } from 'react-router';
import { ACCOUNT_STATUSES } from '../../../account/constants.js';
import { useAccount } from '../../../account/hooks/useAccount/useAccount.js';
import { PHONE_LAYOUT_QUERY } from '../../../constants/layout.js';
import { useMediaQuery } from '../../../hooks/useMediaQuery/useMediaQuery.js';
import { AccountEntry } from './AccountEntry/AccountEntry.jsx';
import { HeaderLogo } from './HeaderLogo/HeaderLogo.jsx';
import { MainNav } from './MainNav/MainNav.jsx';
import { SettingsLink } from './SettingsLink/SettingsLink.jsx';
import { SourceCodeLink } from './SourceCodeLink/SourceCodeLink.jsx';
import { SubPageTitle } from './SubPageTitle/SubPageTitle.jsx';
import { ThemeToggle } from './ThemeToggle/ThemeToggle.jsx';
import { getSubPage } from './utils.js';
import './AppHeader.css';

/**
 * The header above every screen, after the « En-tête » artboard and, under 720 px, the mobile
 * artboards: the logo, which leads home, the main navigation, then the theme control, the link to
 * the settings (deviation #336), the link to the code and, at the right end, « Se connecter » or
 * the account menu (#296, #439). A player signed in opens the settings from the account menu, as
 * the mockup does, so the header leaves out its link once the account shows (deviation #454);
 * until then, as while the API does not answer offline, the link stays, so that the settings are
 * never out of reach. On a phone, a sub-page such as « Historique » has an arrow and its name in
 * place of the logo and the navigation, and only the link to the code and the account on the right,
 * after « Mobile historique ». It needs a router and a `QueryClientProvider` around it.
 */
export function AppHeader() {
  const { status } = useAccount();
  const { pathname } = useLocation();
  const isPhone = useMediaQuery(PHONE_LAYOUT_QUERY);
  const isSignedIn = status === ACCOUNT_STATUSES.signedIn;
  const subPage = getSubPage(pathname);
  const showsSubPageHeader = isPhone && subPage !== null;

  if (showsSubPageHeader) {
    return (
      <header className="app-header">
        <SubPageTitle title={subPage.title} backPath={subPage.backPath} />
        <div className="app-header__actions">
          <SourceCodeLink />
          <AccountEntry />
        </div>
      </header>
    );
  }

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
