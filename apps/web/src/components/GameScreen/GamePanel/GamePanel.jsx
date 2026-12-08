import { useId } from 'react';
import { MoveList } from '../../MoveList/MoveList.jsx';
import { CAPTION_SEPARATOR } from '../constants.js';
import { GAME_PANEL_TEXTS, STATUS_DETAIL_PREFIX } from './constants.js';
import './GamePanel.css';

/**
 * @typedef {object} GamePanelProps
 * @property {string} [title] The name of the mode, the heading of the screen.
 * @property {string} [timeControl] The time control, shown after the name.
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

/** The icon of the button that turns the board around: two opposite arrows. */
function FlipIcon() {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M7 4v16M7 20l-4-4M7 20l4-4M17 20V4M17 4l-4 4M17 4l4 4" />
    </svg>
  );
}

/**
 * The side panel of a game, as the "Partie locale" artboard draws it: the card of the game, with
 * its name as the heading of the screen, its time control, the status of the game and the switch
 * that turns the board at each move; the move list; then « Nouvelle partie » and the button that
 * turns the board around.
 *
 * @param {GamePanelProps} props
 */
export function GamePanel({
  title = '',
  timeControl = '',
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
  const switchLabelId = useId();
  const statusClassName = isOver
    ? 'game-panel__status game-panel__status--over'
    : 'game-panel__status';
  return (
    <>
      <section className="ec-card game-panel__card">
        <div className="game-panel__heading">
          <div className="game-panel__title-line">
            <h1 className="game-panel__title">{title}</h1>
            {timeControl && (
              <span className="game-panel__time-control">{`${CAPTION_SEPARATOR}${timeControl}`}</span>
            )}
          </div>
          {isOfflineCapable && (
            <span className="game-panel__offline">{GAME_PANEL_TEXTS.offline}</span>
          )}
        </div>
        <p className={statusClassName}>
          <span className="game-panel__status-dot" aria-hidden="true" />
          <span className="game-panel__status-title">{status.title}</span>
          {status.detail && (
            <span className="game-panel__status-detail">{`${STATUS_DETAIL_PREFIX}${status.detail}`}</span>
          )}
        </p>
        {canFlipEachTurn && (
          <div className="game-panel__option">
            <div className="game-panel__option-text">
              <span id={switchLabelId} className="game-panel__option-label">
                {GAME_PANEL_TEXTS.flipEachTurn}
              </span>
              <span className="game-panel__option-hint">{GAME_PANEL_TEXTS.flipEachTurnHint}</span>
            </div>
            <button
              type="button"
              role="switch"
              className="ec-switch game-panel__switch"
              aria-checked={flipsEachTurn}
              aria-labelledby={switchLabelId}
              onClick={() => onFlipsEachTurnChange?.()}
            />
          </div>
        )}
      </section>
      <MoveList moves={moves} />
      <div className="game-panel__actions">
        <button
          type="button"
          className="ec-btn ec-btn--secondary game-panel__new-game"
          onClick={() => onNewGame?.()}
        >
          {GAME_PANEL_TEXTS.newGame}
        </button>
        <button
          type="button"
          className="ec-btn ec-btn--secondary game-panel__flip"
          aria-label={GAME_PANEL_TEXTS.flip}
          onClick={() => onFlip?.()}
        >
          <FlipIcon />
        </button>
      </div>
    </>
  );
}
