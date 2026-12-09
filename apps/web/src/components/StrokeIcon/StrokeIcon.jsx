import { DEFAULT_ICON_SIZE_PX, ICON_STROKE_WIDTH, ICON_VIEW_BOX } from './constants.js';

/**
 * @typedef {object} StrokeIconProps
 * @property {string} [path] The path of the icon, on a grid of 24, as the mockup draws it; without
 *   it, nothing is drawn.
 * @property {number} [size] Its side, in pixels, 18 by default.
 * @property {string} [className] Classes of the caller, for its color or its place.
 */

/**
 * A stroke icon of the design system: a 2 px line with round caps and joins, in the color of its
 * text, hidden from screen readers since the text or the label beside it carries the meaning.
 *
 * @param {StrokeIconProps} props
 */
export function StrokeIcon({ path, size = DEFAULT_ICON_SIZE_PX, className }) {
  const hasPath = typeof path === 'string' && path !== '';
  if (!hasPath) return null;
  return (
    <svg
      className={className}
      aria-hidden="true"
      width={size}
      height={size}
      viewBox={ICON_VIEW_BOX}
      fill="none"
      stroke="currentColor"
      strokeWidth={ICON_STROKE_WIDTH}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  );
}
