import { GAME_ACTION_TEXTS } from '../constants.js';
import { GameIcon } from '../GameIcon/GameIcon.jsx';
import { ACTION_ICON_SIZE_PX, GAME_ACTION_BAR_TEXTS } from './constants.js';
import './GameActionBar.css';

/**
 * @typedef {object} GameActionBarProps
 * @property {() => void} [onShowMoves] Called by « Coups », which opens every move in a sheet; no
 *   « Coups » without it, for a screen that shows the moves beside the bar.
 * @property {() => void} [onFlip] Called by « Retourner », which turns the board around.
 * @property {boolean} [canUndo] Whether « Annuler » may take back a move now; disabled otherwise.
 * @property {() => void} [onUndo] Called by « Annuler », which takes back the last move; no
 *   « Annuler » without it, for a mode that cannot take back moves.
 * @property {boolean} [canDeclareDraw] Whether « Nulle » may end the game now; disabled otherwise.
 * @property {() => void} [onDeclareDraw] Called by « Nulle », which asks to confirm the draw;
 *   no « Nulle » without it, for a mode that cannot declare one.
 * @property {boolean} [canResign] Whether « Abandon » may end the game now; disabled otherwise.
 * @property {() => void} [onResign] Called by « Abandon », which asks to confirm the resignation;
 *   no « Abandon » without it, for a mode that cannot resign.
 * @property {boolean} [isInColumn] Whether the bar ends the column of a phone held sideways
 *   (deviation #391): a box with rounded corners, as the strips of the players, rather than a bar
 *   that sticks to the bottom of the window.
 */

/**
 * @typedef {object} BarActionProps
 * @property {keyof typeof import('../GameIcon/constants.js').GAME_ICON_PATHS} [icon] Its icon.
 * @property {string} [text] Its short name, under its icon.
 * @property {string} [label] Its full name, which screen readers read in place of the short one.
 * @property {boolean} [opensDialog] Whether it opens a dialog, which screen readers announce.
 * @property {boolean} [isDanger] Whether it ends or loses something, such as « Abandon », in coral.
 * @property {boolean} [isDisabled] Whether it can do nothing now.
 * @property {() => void} [onPress] Called when the player presses it.
 */

/**
 * One action of the bar: its icon over its short name, in coral for an action that ends or loses
 * something.
 *
 * @param {BarActionProps} props
 */
function BarAction({
  icon,
  text = '',
  label,
  opensDialog = false,
  isDanger = false,
  isDisabled = false,
  onPress,
}) {
  const className = isDanger
    ? 'game-action-bar__action game-action-bar__action--danger'
    : 'game-action-bar__action';
  return (
    <button
      type="button"
      className={className}
      aria-label={label}
      aria-haspopup={opensDialog ? 'dialog' : undefined}
      disabled={isDisabled}
      onClick={() => onPress?.()}
    >
      <GameIcon name={icon} size={ACTION_ICON_SIZE_PX} />
      {text}
    </button>
  );
}

/**
 * The action bar at the bottom of the game screen of a phone, as the "Mobile partie" artboard
 * draws it: an icon over the name of each action. A game on one screen offers « Coups »,
 * « Retourner », « Annuler », which takes back the last move, « Nulle », which asks to confirm a
 * draw, and « Abandon », in coral, which asks to confirm the resignation, these three only when
 * the mode offers them, and « Coups » only when the screen hides the moves; their full names, « Retourner le plateau », « Annuler le coup »,
 * « Déclarer nulle » and « Abandonner », are what screen readers read. It stays at the bottom of
 * the window while the page scrolls, but in the column of a phone held sideways, which it ends.
 *
 * @param {GameActionBarProps} props
 */
export function GameActionBar({
  onShowMoves,
  onFlip,
  canUndo = false,
  onUndo,
  canDeclareDraw = false,
  onDeclareDraw,
  canResign = false,
  onResign,
  isInColumn = false,
}) {
  const className = isInColumn ? 'game-action-bar game-action-bar--column' : 'game-action-bar';
  return (
    <nav className={className} aria-label={GAME_ACTION_BAR_TEXTS.label}>
      {onShowMoves && (
        <BarAction
          icon="moves"
          text={GAME_ACTION_BAR_TEXTS.moves}
          opensDialog
          onPress={onShowMoves}
        />
      )}
      <BarAction
        icon="flip"
        text={GAME_ACTION_BAR_TEXTS.flip}
        label={GAME_ACTION_TEXTS.flip}
        onPress={onFlip}
      />
      {onUndo && (
        <BarAction
          icon="undo"
          text={GAME_ACTION_BAR_TEXTS.undo}
          label={GAME_ACTION_TEXTS.undo}
          isDisabled={!canUndo}
          onPress={onUndo}
        />
      )}
      {onDeclareDraw && (
        <BarAction
          icon="draw"
          text={GAME_ACTION_BAR_TEXTS.declareDraw}
          label={GAME_ACTION_TEXTS.declareDraw}
          opensDialog
          isDisabled={!canDeclareDraw}
          onPress={onDeclareDraw}
        />
      )}
      {onResign && (
        <BarAction
          icon="resign"
          text={GAME_ACTION_BAR_TEXTS.resign}
          label={GAME_ACTION_TEXTS.resign}
          opensDialog
          isDanger
          isDisabled={!canResign}
          onPress={onResign}
        />
      )}
    </nav>
  );
}
