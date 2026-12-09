import { useId, useLayoutEffect, useRef } from 'react';
import { MOVE_LIST_TEXTS } from './constants.js';
import { getMoveTurns } from './utils.js';
import './MoveList.css';

/**
 * @typedef {object} MoveListProps
 * @property {readonly import('../../game/types.js').PlayedMove[]} [moves] The moves of the game,
 *   in order; the list says that none was played without them.
 * @property {boolean} [isInSheet] Whether the list stands in the sheet of a phone, whose title
 *   names it: without its card nor its title, with the taller rows of the "Mobile coups" artboard.
 */

/**
 * Renders one move of the list, in brass when it is the last one.
 *
 * @param {object} params
 * @param {import('../../game/types.js').PlayedMove | null} params.move The move, `null` for the
 *   empty cell of black before its answer.
 * @param {number} params.lastPly The number of the last move of the game.
 * @returns {import('react').ReactNode} The cell.
 */
function renderMoveCell({ move, lastPly }) {
  if (!move) return <span />;
  const isCurrent = move.ply === lastPly;
  const className = isCurrent ? 'ec-move ec-move--current' : 'ec-move';
  return (
    <span className={className} aria-current={isCurrent ? 'true' : undefined}>
      {move.notation}
    </span>
  );
}

/**
 * The card of the moves of the game (docs/design/system/components/MoveList): two columns, white
 * and black, in French algebraic notation, the last move in brass. It scrolls by itself to the
 * last move, and the keyboard can scroll it too. It does not know the mode of the game. In the sheet
 * of a phone, it leaves its card and its title to the sheet.
 *
 * @param {MoveListProps} props
 */
export function MoveList({ moves = [], isInSheet = false }) {
  const titleId = useId();
  const listRef = useRef(null);
  const lastPly = moves.length;

  useLayoutEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [lastPly]);

  // The sheet names the list by its own title; the card, by the title above the list.
  const listName = isInSheet
    ? { 'aria-label': MOVE_LIST_TEXTS.title }
    : { 'aria-labelledby': titleId };
  const listClassName = isInSheet
    ? 'ec-moves move-list__moves move-list__moves--sheet'
    : 'ec-moves move-list__moves';
  const list =
    lastPly === 0 ? (
      <p className="move-list__empty">{MOVE_LIST_TEXTS.empty}</p>
    ) : (
      <ol className={listClassName} ref={listRef} tabIndex={0} {...listName}>
        {getMoveTurns(moves).map(({ number, white, black }) => (
          <li key={number}>
            <span className="move-list__number">{`${number}.`}</span>
            {renderMoveCell({ move: white, lastPly })}
            {renderMoveCell({ move: black, lastPly })}
          </li>
        ))}
      </ol>
    );
  if (isInSheet) return list;
  return (
    <section className="ec-card move-list" aria-labelledby={titleId}>
      <h2 id={titleId} className="move-list__title">
        {MOVE_LIST_TEXTS.title}
      </h2>
      {list}
    </section>
  );
}
