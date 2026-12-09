import { DEFAULT_GAME_ICON_SIZE_PX, GAME_ICON_PATHS } from './constants.js';

/**
 * @typedef {object} GameIconProps
 * @property {keyof typeof GAME_ICON_PATHS} [name] The icon, one of `GAME_ICON_PATHS`; an unknown
 *   name draws nothing.
 * @property {number} [size] Its side, in pixels.
 */

/**
 * The icon of a game action, in the color of its text and hidden from screen readers, since its
 * button carries the name: the list of the moves, the arrows that turn the board, the arrow back
 * that takes back a move, the line of the draw, or the flag of the resignation.
 *
 * @param {GameIconProps} props
 */
export function GameIcon({ name, size = DEFAULT_GAME_ICON_SIZE_PX }) {
  const path = Object.hasOwn(GAME_ICON_PATHS, name) ? GAME_ICON_PATHS[name] : null;
  if (!path) return null;
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  );
}
