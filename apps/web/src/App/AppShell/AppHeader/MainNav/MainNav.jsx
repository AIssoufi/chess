import { Link, useLocation } from 'react-router';
import { MAIN_NAV_LABEL, NAV_ITEMS } from './constants.js';
import { getNavLinkCurrent } from './utils.js';
import './MainNav.css';

/**
 * The main navigation of the header, on a wide screen: one link per entry of `NAV_ITEMS`, the
 * entry of the screen shown marked as current, as the « En-tête » artboard draws it. Under
 * 720 px, the mockup moves it to a bottom bar, which waits for a second entry (the écart of #293
 * on the navigation): the header then leaves it out. It needs a router around it.
 */
export function MainNav() {
  const { pathname } = useLocation();

  return (
    <nav className="main-nav" aria-label={MAIN_NAV_LABEL}>
      {NAV_ITEMS.map((item) => (
        <Link
          key={item.path}
          className="main-nav__link"
          to={item.path}
          aria-current={getNavLinkCurrent({ item, pathname })}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
