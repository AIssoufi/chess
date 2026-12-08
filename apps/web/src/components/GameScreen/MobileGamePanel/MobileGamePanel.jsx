import { MoveLine } from '../../MoveList/MoveLine/MoveLine.jsx';
import { GAME_ACTION_TEXTS } from '../constants.js';
import { FlipEachTurnOption } from '../FlipEachTurnOption/FlipEachTurnOption.jsx';
import { GameStatus } from '../GameStatus/GameStatus.jsx';
import './MobileGamePanel.css';

/**
 * @typedef {object} MobileGamePanelProps
 * @property {import('../../../game/types.js').GameStatus} [status] What the panel says about the
 *   game.
 * @property {boolean} [isOver] Whether the game is over, which stops the dot of the turn.
 * @property {boolean} [canFlipEachTurn] Whether to offer to turn the board at each move.
 * @property {boolean} [flipsEachTurn] Whether the board turns at each move.
 * @property {() => void} [onFlipsEachTurnChange] Called by the switch that turns it on or off.
 * @property {readonly import('../../../game/types.js').PlayedMove[]} [moves] The moves played.
 * @property {() => void} [onShowMoves] Called by the line of the moves, which opens them all.
 * @property {() => void} [onNewGame] Called by « Nouvelle partie ».
 */

/**
 * The part of the game screen of a phone under the board, as the "Mobile partie" artboard draws
 * it: the status on one line, then the moves on one line, which opens them all. A game on one
 * screen adds, as its side panel does on a desktop, the switch that turns the board at each move
 * and « Nouvelle partie ».
 *
 * @param {MobileGamePanelProps} props
 */
export function MobileGamePanel({
  status,
  isOver = false,
  canFlipEachTurn = false,
  flipsEachTurn = false,
  onFlipsEachTurnChange,
  moves = [],
  onShowMoves,
  onNewGame,
}) {
  return (
    <>
      <GameStatus status={status} isOver={isOver} isCompact />
      <MoveLine moves={moves} onOpen={onShowMoves} />
      {canFlipEachTurn && (
        <FlipEachTurnOption isOn={flipsEachTurn} onChange={onFlipsEachTurnChange} />
      )}
      <button
        type="button"
        className="ec-btn ec-btn--secondary mobile-game-panel__new-game"
        onClick={() => onNewGame?.()}
      >
        {GAME_ACTION_TEXTS.newGame}
      </button>
    </>
  );
}
