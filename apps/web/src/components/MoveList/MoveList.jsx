import { useEffect, useId, useLayoutEffect, useRef } from 'react';
import { MOVE_LIST_TEXTS, SCROLL_MARGIN_PX, SHOWN_MOVE_SELECTOR } from './constants.js';
import { MoveNavigation } from './MoveNavigation/MoveNavigation.jsx';
import { getKeyStep, getMoveTurns, getScrollTopToShow, getShownPly, getStepPly } from './utils.js';
import './MoveList.css';

/**
 * @typedef {object} MoveListProps
 * @property {readonly import('../../game/types.js').PlayedMove[]} [moves] The moves of the game,
 *   in order; the list says that none was played without them.
 * @property {number} [shownPly] The number of the move whose position the board shows, from 1, in
 *   brass; the last move, the current position, without it.
 * @property {(ply: number) => void} [onShowMove] Called with the number of the move to show, when
 *   the player presses a move, a button of the navigation, or a key of the list.
 * @property {boolean} [focusesShownMove] Whether the move shown takes the focus as the list
 *   appears, such as when « Revoir » of the end of game card opens the review.
 * @property {boolean} [isInSheet] Whether the list stands in the sheet of a phone, whose title
 *   names it: without its card nor its title, with the taller rows of the "Mobile coups" artboard.
 */

/**
 * @typedef {object} MoveCellParams
 * @property {import('../../game/types.js').PlayedMove | null} move The move, `null` for the empty
 *   cell of black before its answer.
 * @property {number} shownPly The number of the move shown.
 * @property {((ply: number) => void) | undefined} onShowMove Called with the number of the move
 *   when the player presses it.
 */

/**
 * Renders one move of the list: a button that shows its position, in brass when it is the move
 * shown, which is then the one stop of the Tab key in the list.
 *
 * @param {MoveCellParams} params
 * @returns {import('react').ReactNode} The cell.
 */
function renderMoveCell({ move, shownPly, onShowMove }) {
  if (!move) return <span />;
  const isShown = move.ply === shownPly;
  const className = isShown
    ? 'ec-move ec-move--current move-list__move'
    : 'ec-move move-list__move';
  return (
    <button
      type="button"
      className={className}
      data-ply={move.ply}
      tabIndex={isShown ? 0 : -1}
      aria-current={isShown ? 'true' : undefined}
      onClick={() => onShowMove?.(move.ply)}
    >
      {move.notation}
    </button>
  );
}

/**
 * Finds the button of a move in the list.
 *
 * @param {object} params
 * @param {HTMLElement | null} params.list The list.
 * @param {number} params.ply The number of the move.
 * @returns {HTMLElement | null} The button, or `null` when the list has no such move.
 */
function findMoveButton({ list, ply }) {
  return list?.querySelector(`[data-ply="${ply}"]`) ?? null;
}

/**
 * The card of the moves of the game (docs/design/system/components/MoveList): two columns, white
 * and black, in French algebraic notation, the move shown in brass, then the buttons that go
 * through the moves, as the "Partie" artboard draws them. Pressing a move shows its position: the
 * screen then reviews the game, and « Dernier coup » takes it back to the current position. The
 * list is one stop of the Tab key, on the move shown; the left and right arrows go through the
 * moves, the up and down arrows through the turns, Home and End to the first and the last move.
 * It keeps the move shown in sight, and scrolls by itself to the last move as the game goes on.
 * It does not know the mode of the game. In the sheet of a phone, it leaves its card and its title
 * to the sheet.
 *
 * @param {MoveListProps} props
 */
export function MoveList({
  moves = [],
  shownPly,
  onShowMove,
  focusesShownMove = false,
  isInSheet = false,
}) {
  const titleId = useId();
  const listRef = useRef(null);
  const lastPly = moves.length;
  const currentPly = getShownPly({ ply: shownPly, moveCount: lastPly });

  // Only as the list appears or is asked to: the navigation keeps the focus that pressed it.
  useEffect(() => {
    if (focusesShownMove) listRef.current?.querySelector(SHOWN_MOVE_SELECTOR)?.focus();
  }, [focusesShownMove]);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    if (currentPly === lastPly) {
      list.scrollTop = list.scrollHeight;
      return;
    }
    const button = findMoveButton({ list, ply: currentPly });
    if (!button) return;
    const listTop = list.getBoundingClientRect().top;
    const { top, bottom } = button.getBoundingClientRect();
    list.scrollTop = getScrollTopToShow({
      scrollTop: list.scrollTop,
      viewHeight: list.clientHeight,
      itemTop: top - listTop + list.scrollTop,
      itemBottom: bottom - listTop + list.scrollTop,
      margin: SCROLL_MARGIN_PX,
    });
  }, [currentPly, lastPly]);

  /** @param {import('react').KeyboardEvent} event */
  const handleKeyDown = (event) => {
    const step = getKeyStep(event);
    if (!step) return;
    event.preventDefault();
    const ply = getStepPly({ ply: currentPly, moveCount: lastPly, step });
    findMoveButton({ list: listRef.current, ply })?.focus();
    if (ply !== currentPly) onShowMove?.(ply);
  };

  // The sheet names the list by its own title; the card, by the title above the list.
  const listName = isInSheet
    ? { 'aria-label': MOVE_LIST_TEXTS.title }
    : { 'aria-labelledby': titleId };
  const listClassName = isInSheet
    ? 'ec-moves move-list__moves move-list__moves--sheet'
    : 'ec-moves move-list__moves';
  const content =
    lastPly === 0 ? (
      <p className="move-list__empty">{MOVE_LIST_TEXTS.empty}</p>
    ) : (
      <>
        <ol className={listClassName} ref={listRef} onKeyDown={handleKeyDown} {...listName}>
          {getMoveTurns(moves).map(({ number, white, black }) => (
            <li key={number}>
              <span className="move-list__number">{`${number}.`}</span>
              {renderMoveCell({ move: white, shownPly: currentPly, onShowMove })}
              {renderMoveCell({ move: black, shownPly: currentPly, onShowMove })}
            </li>
          ))}
        </ol>
        <MoveNavigation shownPly={currentPly} moveCount={lastPly} onShowMove={onShowMove} />
      </>
    );
  if (isInSheet) return content;
  return (
    <section className="ec-card move-list" aria-labelledby={titleId}>
      <h2 id={titleId} className="move-list__title">
        {MOVE_LIST_TEXTS.title}
      </h2>
      {content}
    </section>
  );
}
