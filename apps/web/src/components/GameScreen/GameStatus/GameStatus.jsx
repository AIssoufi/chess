import { STATUS_DETAIL_PREFIX } from './constants.js';
import './GameStatus.css';

/**
 * @typedef {object} GameStatusProps
 * @property {import('../../../game/types.js').GameStatus} [status] What to say about the game.
 * @property {boolean} [isOver] Whether the game is over, which stops the dot of the turn.
 * @property {boolean} [isCompact] Whether the status is the line of a phone, under the board, as
 *   the "Mobile partie" artboard draws it, rather than the box of the side panel.
 */

/** The status of a game before its source says anything. */
const EMPTY_STATUS = Object.freeze({ title: '', detail: null });

/**
 * The status of a game, as its source words it: a dot that pulses while the game goes on, or a
 * spinner while the other player thinks, such as the computer, its title, such as « Aux blancs de jouer », then its detail after a dot. It is a box in the side
 * panel of the "Partie locale" artboard and a line on a phone.
 *
 * @param {GameStatusProps} props
 */
export function GameStatus({ status = EMPTY_STATUS, isOver = false, isCompact = false }) {
  const className = [
    'game-status',
    isCompact && 'game-status--compact',
    isOver && 'game-status--over',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <p className={className}>
      {status?.isPending ? (
        <span className="game-status__spinner" aria-hidden="true" />
      ) : (
        <span className="game-status__dot" aria-hidden="true" />
      )}
      <span className="game-status__title">{status?.title ?? ''}</span>
      {status?.detail && (
        <span className="game-status__detail">{`${STATUS_DETAIL_PREFIX}${status.detail}`}</span>
      )}
    </p>
  );
}
