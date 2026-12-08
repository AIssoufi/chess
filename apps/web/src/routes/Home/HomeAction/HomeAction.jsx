import { Link } from 'react-router';
import { getActionClassName, isRoutePath } from './utils.js';

/**
 * @typedef {object} HomeActionProps
 * @property {string} [label] The text of the action, as the mockup writes it.
 * @property {string} [to] The path it leads to, one of `ROUTE_PATHS`; without it, the action is
 *   not shown.
 * @property {'primary' | 'secondary'} [variant] The button variant of the design system.
 * @property {'medium' | 'large'} [size] The height: 48 px, or 52 px for the main action of an area.
 * @property {string} [className] Classes of the caller, for its layout.
 */

/**
 * A button of the home that "Carte des actions" maps to a screen: a link styled as a button. The
 * home shows only what works, as the designer decided in #301, so an action without the path of
 * its screen renders nothing rather than a disabled button. It needs a router around it, for its
 * link.
 *
 * @param {HomeActionProps} props
 */
export function HomeAction({ label = '', to, variant, size, className }) {
  if (!isRoutePath(to)) return null;

  return (
    <Link className={getActionClassName({ variant, size, className })} to={to}>
      {label}
    </Link>
  );
}
