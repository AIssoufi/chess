import { GAME_ACTION_TEXTS } from '../constants.js';
import { GameIcon } from '../GameIcon/GameIcon.jsx';
import { ACTION_ICON_SIZE_PX, GAME_ACTION_BAR_TEXTS } from './constants.js';
import './GameActionBar.css';

/**
 * @typedef {object} GameActionBarProps
 * @property {() => void} [onShowMoves] Called by « Coups », which opens every move in a sheet.
 * @property {() => void} [onFlip] Called by « Retourner », which turns the board around.
 */

/**
 * The action bar at the bottom of the game screen of a phone, as the "Mobile partie" artboard
 * draws it: an icon over the name of each action. A game on one screen offers « Coups » and
 * « Retourner »; the button that turns the board reads its full name, « Retourner le plateau ».
 * It stays at the bottom of the window while the page scrolls.
 *
 * @param {GameActionBarProps} props
 */
export function GameActionBar({ onShowMoves, onFlip }) {
  return (
    <nav className="game-action-bar" aria-label={GAME_ACTION_BAR_TEXTS.label}>
      <button
        type="button"
        className="game-action-bar__action"
        aria-haspopup="dialog"
        onClick={() => onShowMoves?.()}
      >
        <GameIcon name="moves" size={ACTION_ICON_SIZE_PX} />
        {GAME_ACTION_BAR_TEXTS.moves}
      </button>
      <button
        type="button"
        className="game-action-bar__action"
        aria-label={GAME_ACTION_TEXTS.flip}
        onClick={() => onFlip?.()}
      >
        <GameIcon name="flip" size={ACTION_ICON_SIZE_PX} />
        {GAME_ACTION_BAR_TEXTS.flip}
      </button>
    </nav>
  );
}
