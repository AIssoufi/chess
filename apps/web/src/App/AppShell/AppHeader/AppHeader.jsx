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
 * the account menu (#296, #439). It needs a router and a `QueryClientProvider` around it.
 */
export function AppHeader() {
  return (
    <header className="app-header">
      <HeaderLogo />
      <MainNav />
      <div className="app-header__actions">
        <ThemeToggle />
        <SettingsLink />
        <SourceCodeLink />
        <AccountEntry />
      </div>
    </header>
  );
}
