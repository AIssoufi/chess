import { MoveLine } from '../../MoveList/MoveLine/MoveLine.jsx';
import { MoveNavigation } from '../../MoveList/MoveNavigation/MoveNavigation.jsx';
import { getShownPly } from '../../MoveList/utils.js';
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
 * @property {number} [shownPly] The number of the move whose position the board shows, from 1,
 *   while the players review the game; the last move without it.
 * @property {(ply: number) => void} [onShowMove] Called with the number of the move to show, from
 *   the navigation of a review.
 * @property {import('react').RefObject<HTMLButtonElement | null>} [moveLineRef] Receives the line
 *   of the moves, which takes the focus when the navigation ends the review.
 * @property {() => void} [onShowMoves] Called by the line of the moves, which opens them all.
 * @property {() => void} [onNewGame] Called by « Nouvelle partie ».
 */

/**
 * The part of the game screen of a phone under the board, as the "Mobile partie" artboard draws
 * it: the status on one line, then the moves on one line, which opens them all. A game on one
 * screen adds, as its side panel does on a desktop, the switch that turns the board at each move
 * and « Nouvelle partie ». While the players review a past position, the line ends on the move
 * shown and the buttons that go through the moves follow it, as the "Mobile revoir" artboard lays
 * them out (deviation #384); once « Dernier coup » or « Coup suivant » reaches the current
 * position, they leave and the line takes their focus.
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
  shownPly,
  onShowMove,
  moveLineRef,
  onShowMoves,
  onNewGame,
}) {
  const moveCount = moves.length;
  const ply = getShownPly({ ply: shownPly, moveCount });
  const isReviewing = ply < moveCount;

  /** @param {number} nextPly */
  const handleShowMove = (nextPly) => {
    // The navigation leaves with the review: the line, just above it, keeps the focus on the page.
    const endsReview = nextPly >= moveCount;
    if (endsReview) moveLineRef?.current?.focus();
    onShowMove?.(nextPly);
  };

  return (
    <>
      <GameStatus status={status} isOver={isOver} isCompact />
      <MoveLine moves={moves} shownPly={ply} onOpen={onShowMoves} ref={moveLineRef} />
      {isReviewing && (
        <MoveNavigation shownPly={ply} moveCount={moveCount} onShowMove={handleShowMove} />
      )}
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
