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
 * @property {() => void} [onNewGame] Called by « Nouvelle partie ».
 * @property {() => void} [onFlip] Called by the button that turns the board around.
 */

/**
 * The side panel of a game, as the "Partie locale" artboard draws it: the card of the game, with
 * its name as the heading of the screen, its time control, the link to its settings when it has
 * some, the status of the game and the switch
 * that turns the board at each move; the move list; then « Nouvelle partie » and the button that
 * turns the board around.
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
  onNewGame,
  onFlip,
}) {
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
      <MoveList moves={moves} />
      <div className="game-panel__actions">
        <button
          type="button"
          className="ec-btn ec-btn--secondary game-panel__new-game"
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
