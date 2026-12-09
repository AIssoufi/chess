import { MoveList } from '../../MoveList/MoveList.jsx';
import { GAME_ACTION_TEXTS } from '../constants.js';
import { FlipEachTurnOption } from '../FlipEachTurnOption/FlipEachTurnOption.jsx';
import { GameIcon } from '../GameIcon/GameIcon.jsx';
import { GameStatus } from '../GameStatus/GameStatus.jsx';
import { GameTitle } from '../GameTitle/GameTitle.jsx';
import { GAME_PANEL_TEXTS } from './constants.js';
import './GamePanel.css';

/**
 * @typedef {object} GamePanelProps
 * @property {string} [title] The name of the mode, the heading of the screen.
 * @property {string} [timeControl] The time control, shown after the name.
 * @property {string | null} [settingsPath] The path of the settings of the game, which « Changer »
 *   opens after the time control; no link without it.
 * @property {boolean} [isOfflineCapable] Whether to say that the game plays offline.
 * @property {import('../../../game/types.js').GameStatus} [status] What the panel says about the
 *   game.
 * @property {boolean} [isOver] Whether the game is over, which stops the dot of the turn.
 * @property {boolean} [canFlipEachTurn] Whether to offer to turn the board at each move.
 * @property {boolean} [flipsEachTurn] Whether the board turns at each move.
 * @property {() => void} [onFlipsEachTurnChange] Called by the switch that turns it on or off.
 * @property {readonly import('../../../game/types.js').PlayedMove[]} [moves] The moves played.
 * @property {number} [shownPly] The number of the move whose position the board shows, from 1;
 *   the last move without it.
 * @property {(ply: number) => void} [onShowMove] Called with the number of the move to show, from
 *   the move list.
 * @property {boolean} [focusesShownMove] Whether the move shown takes the focus as the panel
 *   appears, once « Revoir » has opened the review of a finished game.
 * @property {boolean} [canUndo] Whether « Annuler le coup » may take back a move now; disabled
 *   otherwise.
 * @property {() => void} [onUndo] Called by « Annuler le coup »; no such button without it, for
 *   a mode that cannot take back moves.
 * @property {boolean} [canDeclareDraw] Whether « Déclarer nulle » may end the game now; disabled
 *   otherwise.
 * @property {() => void} [onDeclareDraw] Called by « Déclarer nulle », which asks to confirm; no
 *   such button without it, for a mode that cannot declare a draw.
 * @property {boolean} [canResign] Whether « Abandonner » may end the game now; disabled otherwise.
 * @property {() => void} [onResign] Called by « Abandonner », which asks to confirm; no such
 *   button without it, for a mode that cannot resign.
 * @property {() => void} [onNewGame] Called by « Nouvelle partie ».
 * @property {() => void} [onFlip] Called by the button that turns the board around.
 */

/**
 * The side panel of a game, as the "Partie locale" artboard draws it: the card of the game, with
 * its name as the heading of the screen, its time control, the link to its settings when it has
 * some, the status of the game and the switch that turns the board at each move; the move list,
 * whose moves show their position; « Annuler le coup », which takes back the last move,
 * « Déclarer nulle », which asks to confirm a draw, and « Abandonner », in coral, which asks to
 * confirm the resignation, each when the mode offers it; then « Nouvelle partie » and the button
 * that turns the board around.
 *
 * @param {GamePanelProps} props
 */
export function GamePanel({
  title = '',
  timeControl = '',
  settingsPath = null,
  isOfflineCapable = false,
  status = { title: '', detail: null },
  isOver = false,
  canFlipEachTurn = false,
  flipsEachTurn = false,
  onFlipsEachTurnChange,
  moves = [],
  shownPly,
  onShowMove,
  focusesShownMove = false,
  canUndo = false,
  onUndo,
  canDeclareDraw = false,
  onDeclareDraw,
  canResign = false,
  onResign,
  onNewGame,
  onFlip,
}) {
  const offersGameActions = [onUndo, onDeclareDraw, onResign].some(Boolean);
  return (
    <>
      <section className="ec-card game-panel__card">
        <div className="game-panel__heading">
          <GameTitle title={title} timeControl={timeControl} settingsPath={settingsPath} />
          {isOfflineCapable && (
            <span className="game-panel__offline">{GAME_PANEL_TEXTS.offline}</span>
          )}
        </div>
        <GameStatus status={status} isOver={isOver} />
        {canFlipEachTurn && (
          <FlipEachTurnOption isOn={flipsEachTurn} onChange={onFlipsEachTurnChange} />
        )}
      </section>
      <MoveList
        moves={moves}
        shownPly={shownPly}
        onShowMove={onShowMove}
        focusesShownMove={focusesShownMove}
      />
      {offersGameActions && (
        <div className="game-panel__actions game-panel__actions--wrap">
          {onUndo && (
            <button
              type="button"
              className="ec-btn ec-btn--secondary game-panel__action"
              disabled={!canUndo}
              onClick={() => onUndo()}
            >
              {GAME_ACTION_TEXTS.undo}
            </button>
          )}
          {onDeclareDraw && (
            <button
              type="button"
              className="ec-btn ec-btn--secondary game-panel__action"
              aria-haspopup="dialog"
              disabled={!canDeclareDraw}
              onClick={() => onDeclareDraw()}
            >
              {GAME_ACTION_TEXTS.declareDraw}
            </button>
          )}
          {onResign && (
            <button
              type="button"
              className="ec-btn ec-btn--danger game-panel__action"
              aria-haspopup="dialog"
              disabled={!canResign}
              onClick={() => onResign()}
            >
              {GAME_ACTION_TEXTS.resign}
            </button>
          )}
        </div>
      )}
      <div className="game-panel__actions">
        <button
          type="button"
          className="ec-btn ec-btn--secondary game-panel__action"
          onClick={() => onNewGame?.()}
        >
          {GAME_ACTION_TEXTS.newGame}
        </button>
        <button
          type="button"
          className="ec-btn ec-btn--secondary game-panel__flip"
          aria-label={GAME_ACTION_TEXTS.flip}
          onClick={() => onFlip?.()}
        >
          <GameIcon name="flip" />
        </button>
      </div>
    </>
  );
}
