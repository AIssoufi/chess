import { Link } from 'react-router';
import { VisuallyHidden } from '../../../components/VisuallyHidden/VisuallyHidden.jsx';
import { NEW_TAB_HINT, SOURCE_CODE_NAME, SOURCE_CODE_URL } from '../../../constants/sourceCode.js';
import { ROUTE_PATHS, SCREEN_NAMES } from '../../constants.js';
import { FOOTER_SEPARATOR } from './constants.js';
import './HomeFooter.css';

/**
 * The footer of the home, the only screen that has one, as the designer decided in deviation #415:
 * one centered line under the last section, with a link to the privacy policy, which Google asks
 * the home to lead to before it validates the consent screen of its sign-in, and one to the code
 * of the site, which opens a new tab as the link of the header does (deviation #297), and says so
 * to screen readers. When the line is too narrow, it wraps between the links. It needs a router
 * around it.
 */
export function HomeFooter() {
  return (
    <footer className="home-footer">
      <p className="home-footer__links">
        <span>
          <Link className="home-footer__link" to={ROUTE_PATHS.privacy}>
            {SCREEN_NAMES.privacy}
          </Link>
          <span aria-hidden="true">{FOOTER_SEPARATOR}</span>
        </span>
        <a
          className="home-footer__link"
          href={SOURCE_CODE_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          {SOURCE_CODE_NAME}
          <VisuallyHidden>{` ${NEW_TAB_HINT}`}</VisuallyHidden>
        </a>
      </p>
    </footer>
  );
}
