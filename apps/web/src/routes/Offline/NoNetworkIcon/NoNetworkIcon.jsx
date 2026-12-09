import { DEFAULT_ICON_SIZE_PX, ICON_STROKE_WIDTH } from './constants.js';
import './NoNetworkIcon.css';

/**
 * @typedef {object} NoNetworkIconProps
 * @property {number} [size] The side of the icon, in CSS pixels; a value that is not a positive
 *   number gives the default size.
 * @property {string} [className] Classes added to the icon, such as one that places it.
 */

/**
 * The icon of a lost network, after the « Hors ligne » artboards: the waves of a Wi-Fi signal,
 * crossed out, drawn in coral. It is decoration, hidden from assistive technologies: the heading of
 * the screen says the same.
 *
 * @param {NoNetworkIconProps} props
 */
export function NoNetworkIcon({ size = DEFAULT_ICON_SIZE_PX, className = '' }) {
  const isValidSize = Number.isFinite(size) && size > 0;
  const side = isValidSize ? size : DEFAULT_ICON_SIZE_PX;
  const extraClassName = typeof className === 'string' ? className : '';

  return (
    <svg
      className={`no-network-icon ${extraClassName}`.trim()}
      aria-hidden="true"
      width={side}
      height={side}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={ICON_STROKE_WIDTH}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2 2l20 20M8.5 16a5 5 0 0 1 7 0M5 12.5a10 10 0 0 1 4-2.4M19 12.5a10 10 0 0 0-2.3-1.7M12 19.5h.01" />
    </svg>
  );
}
