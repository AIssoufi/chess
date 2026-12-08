import { HeaderLogo } from './HeaderLogo/HeaderLogo.jsx';
import { MainNav } from './MainNav/MainNav.jsx';
import { SettingsLink } from './SettingsLink/SettingsLink.jsx';
import { SourceCodeLink } from './SourceCodeLink/SourceCodeLink.jsx';
import { ThemeToggle } from './ThemeToggle/ThemeToggle.jsx';
import './AppHeader.css';

/**
 * The header above every screen, after the « En-tête » artboard and, under 720 px, the mobile
 * artboards: the logo, which leads home, the main navigation, then the theme control, the link to
 * the settings (deviation #336) and the link to the code. A visitor of the app without a server
 * sees no « Se connecter », which needs the accounts of phase 3 (deviation #296). It needs a
 * router around it.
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
      </div>
    </header>
  );
}
