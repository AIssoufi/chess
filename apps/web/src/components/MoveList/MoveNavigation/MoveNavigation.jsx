import { getShownPly, getStepPly } from '../utils.js';
import { MOVE_NAVIGATION_BUTTONS, MOVE_NAVIGATION_ICON_SIZE_PX } from './constants.js';
import './MoveNavigation.css';

/**
 * @typedef {object} MoveNavigationProps
 * @property {number} [shownPly] The number of the move shown, from 1; the last move without it.
 * @property {number} [moveCount] The number of moves of the game; every button does nothing
 *   without moves.
 * @property {(ply: number) => void} [onShowMove] Called with the number of the move that a button
 *   shows.
 */

/**
 * The icon of a button of the navigation, in the color of its button and hidden from screen
 * readers, since the button carries the name.
 *
 * @param {{ path?: string }} props
 */
function NavigationIcon({ path = '' }) {
  return (
    <svg
      aria-hidden="true"
      width={MOVE_NAVIGATION_ICON_SIZE_PX}
      height={MOVE_NAVIGATION_ICON_SIZE_PX}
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

/**
 * The buttons under the list of the moves, as the "Partie" and "Mobile coups" artboards draw
 * them: « Premier coup », « Coup précédent », « Coup suivant » and « Dernier coup », which shows
 * the current position again. A button that would show the move already shown is disabled with
 * `aria-disabled`, rather than `disabled`, so that it keeps the focus that pressed it, such as
 * « Dernier coup » once back to the current position.
 *
 * @param {MoveNavigationProps} props
 */
export function MoveNavigation({ shownPly, moveCount = 0, onShowMove }) {
  const ply = getShownPly({ ply: shownPly, moveCount });
  return (
    <div className="move-navigation">
      {MOVE_NAVIGATION_BUTTONS.map(({ step, label, icon }) => {
        const target = getStepPly({ ply, moveCount, step });
        const isDisabled = target === ply;
        return (
          <button
            key={step}
            type="button"
            className="ec-btn ec-btn--secondary move-navigation__button"
            aria-label={label}
            aria-disabled={isDisabled ? 'true' : undefined}
            onClick={() => {
              if (!isDisabled) onShowMove?.(target);
            }}
          >
            <NavigationIcon path={icon} />
          </button>
        );
      })}
    </div>
  );
}
