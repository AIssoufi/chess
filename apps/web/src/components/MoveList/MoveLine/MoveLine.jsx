import { useLayoutEffect, useRef } from 'react';
import { MOVE_LIST_TEXTS } from '../constants.js';
import { getShownPly } from '../utils.js';
import { MOVE_LINE_TEXTS } from './constants.js';
import { getLastTurns } from './utils.js';
import './MoveLine.css';

/**
 * @typedef {object} MoveLineProps
 * @property {readonly import('../../../game/types.js').PlayedMove[]} [moves] The moves of the game,
 *   in order; the line says that none was played without them.
 * @property {number} [shownPly] The number of the move whose position the board shows, from 1,
 *   while the players review the game: the line ends on it, in brass. The last move without it.
 * @property {() => void} [onOpen] Called when the player presses the line, to see every move.
 * @property {import('react').Ref<HTMLButtonElement>} [ref] Receives the button of the line, which
 *   takes the focus back when a review ends.
 */

/** The chevron at the end of the line, which says that it opens. */
function ChevronIcon() {
  return (
    <svg
      className="move-line__chevron"
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

/**
 * Renders a move of the line, in brass when it is the last one of the line, the move shown.
 *
 * @param {object} params
 * @param {import('../../../game/types.js').PlayedMove | null} params.move The move, `null` for
 *   black before its answer.
 * @param {number} params.lastPly The number of the last move of the line.
 * @returns {import('react').ReactNode} The move, or nothing.
 */
function renderMove({ move, lastPly }) {
  if (!move) return null;
  const isCurrent = move.ply === lastPly;
  const className = isCurrent ? 'move-line__move move-line__move--current' : 'move-line__move';
  return <span className={className}>{move.notation}</span>;
}

/**
 * The moves of the game on one line, as the "Mobile partie" artboard draws it under the board of a
 * phone: the last three turns, after « … » when others came first, the last move in brass, and a
 * chevron. The whole line is a button that opens every move, in a sheet. It shows its end, the
 * last move, when the turns are wider than the screen. While the players review the game, it ends
 * on the move shown, as if the game stood there.
 *
 * @param {MoveLineProps} props
 */
export function MoveLine({ moves = [], shownPly, onOpen, ref }) {
  const movesRef = useRef(null);
  const lastPly = getShownPly({ ply: shownPly, moveCount: moves.length });
  const { turns, hasEarlierTurns } = getLastTurns(moves.slice(0, lastPly));

  // The line keeps its last move in sight when its turns overflow it, as on a narrow phone.
  useLayoutEffect(() => {
    const line = movesRef.current;
    line.scrollLeft = line.scrollWidth;
  });

  return (
    <button
      ref={ref}
      type="button"
      className="move-line"
      aria-label={MOVE_LINE_TEXTS.open}
      aria-haspopup="dialog"
      onClick={() => onOpen?.()}
    >
      <span className="move-line__moves" ref={movesRef}>
        {lastPly === 0 && <span className="move-line__empty">{MOVE_LIST_TEXTS.empty}</span>}
        {hasEarlierTurns && <span className="move-line__number">{MOVE_LINE_TEXTS.earlier}</span>}
        {turns.map(({ number, white, black }) => (
          <span key={number} className="move-line__turn">
            <span className="move-line__number">{`${number}.`}</span>
            {renderMove({ move: white, lastPly })}
            {renderMove({ move: black, lastPly })}
          </span>
        ))}
      </span>
      <ChevronIcon />
    </button>
  );
}
