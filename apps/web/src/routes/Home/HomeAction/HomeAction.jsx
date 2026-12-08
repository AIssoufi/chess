import { Link } from 'react-router';
import { SOON_SUFFIX } from './constants.js';
import { getActionClassName, isRoutePath } from './utils.js';

/**
 * @typedef {object} HomeActionProps
 * @property {string} [label] The text of the action, as the mockup writes it.
 * @property {string} [to] The path it leads to, one of `ROUTE_PATHS`; missing for an action that
 *   needs an account or the server, which waits for phase 3 or 4.
 * @property {'primary' | 'secondary'} [variant] The button variant of the design system.
 * @property {'medium' | 'large'} [size] The height: 48 px, or 52 px for the main action of an area.
 * @property {string} [className] Classes of the caller, for its layout.
 */

/**
 * A button of the home that "Carte des actions" maps to a screen: a link styled as a button when
 * its screen exists, or a disabled button whose label ends with "(bientôt)" while that screen
 * waits for a later phase. It needs a router around it, for its link.
 *
 * @param {HomeActionProps} props
 */
export function HomeAction({ label = '', to, variant, size, className }) {
  const actionClassName = getActionClassName({ variant, size, className });

  if (isRoutePath(to)) {
    return (
      <Link className={actionClassName} to={to}>
        {label}
      </Link>
    );
  }

  return (
    <button type="button" className={actionClassName} disabled>
      {`${label} ${SOON_SUFFIX}`.trim()}
    </button>
  );
}
