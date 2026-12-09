import { Link, useMatch } from 'react-router';
import { ROUTE_PATHS } from '../../../../routes/constants.js';
import { CURRENT_PAGE, SETTINGS_LINK_LABEL } from './constants.js';
import { GearIcon } from './GearIcon/GearIcon.jsx';

/**
 * The link of the header to the settings screen: an icon button of the design system with the
 * gear of the account menu, marked as the current page on the settings screen. The mockup opens
 * the settings from the account menu only, which a visitor does not have: a visitor reaches them
 * here (deviation #336), and a player signed in from the account menu (deviation #454). It needs
 * a router around it.
 */
export function SettingsLink() {
  const isCurrent = useMatch(ROUTE_PATHS.settings) !== null;
  return (
    <Link
      className="ec-icon-btn"
      to={ROUTE_PATHS.settings}
      aria-label={SETTINGS_LINK_LABEL}
      aria-current={isCurrent ? CURRENT_PAGE : undefined}
    >
      <GearIcon />
    </Link>
  );
}
