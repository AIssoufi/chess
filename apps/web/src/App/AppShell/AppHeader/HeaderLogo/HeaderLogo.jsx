import { Link } from 'react-router';
import { ROUTE_PATHS } from '../../../../routes/constants.js';
import { LOGO_LINK_LABEL, LOGO_WORD, MARK_SQUARES } from './constants.js';
import './HeaderLogo.css';

/**
 * The logo of the header, which leads to the home screen: the 2 × 2 mark of the design system,
 * drawn with the colors of the tokens, and the word « Échecs » in the color of the text, so that
 * it reads in both themes (docs/design/assets/README.md). It needs a router around it, for its
 * link.
 */
export function HeaderLogo() {
  return (
    <Link className="header-logo" to={ROUTE_PATHS.home} aria-label={LOGO_LINK_LABEL}>
      <span className="header-logo__mark" aria-hidden="true">
        {MARK_SQUARES.map((square, index) => (
          <span key={index} className={`header-logo__square header-logo__square--${square}`} />
        ))}
      </span>
      <span className="header-logo__word">{LOGO_WORD}</span>
    </Link>
  );
}
