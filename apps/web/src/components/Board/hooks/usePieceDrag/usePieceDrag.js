import { useRef, useState } from 'react';
import { isMotionReduced } from '../../../../design-system/motion/utils.js';
import { NO_SQUARES } from '../../constants.js';
import { liftPiece, lowerPiece, placeLiftedPiece } from '../../utils/pieceLift.js';
import { getPointerOffset, getSquareAtPoint } from '../../utils/squares.js';
import { DRAG_TRANSLATE_PROPERTY, MAIN_BUTTON } from './constants.js';
import { getReturnAnimation, getShakeAnimation, isDragMove, toTranslate } from './utils.js';

/**
 * @typedef {object} DroppedMove
 * @property {string} from The square the piece left.
 * @property {string} to The square it was dropped on.
 * @property {{ x: number, y: number }} position Where the player let go of it, from the center of
 *   `to`, in pixels, which its slide to that square starts from.
 */

/**
 * @typedef {object} UsePieceDragParams
 * @property {import('react').RefObject<HTMLElement | null>} gridRef The grid of the squares, which
 *   takes the pointer during a drag; its squares carry their square in `data-square` and their
 *   piece in a `[data-piece]` child.
 * @property {'white' | 'black'} orientation The side shown at the bottom.
 * @property {readonly string[]} [draggableSquares] The squares whose piece the player may drag;
 *   none without it.
 * @property {(square: string) => void} [onDragStart] Called with the square of a piece once the
 *   pointer moved far enough to drag it.
 * @property {(move: { from: string, to: string }) => boolean} [onDrop] Called when a piece is
 *   dropped on another square of the board; returns `true` when it takes the move, otherwise the
 *   piece shakes and goes back.
 */

/**
 * @typedef {object} PieceDragHandlers
 * @property {(event: import('react').PointerEvent) => void} onPointerDown Notes a press on a piece
 *   that may move.
 * @property {(event: import('react').PointerEvent) => void} onPointerMove Starts the drag past a
 *   few pixels, then carries the piece under the pointer.
 * @property {(event: import('react').PointerEvent) => void} onPointerUp Drops the piece.
 * @property {(event: import('react').PointerEvent) => void} onPointerCancel Brings the piece back,
 *   such as when the browser takes the pointer over.
 * @property {(event: import('react').MouseEvent) => void} onClickCapture Swallows the click that
 *   ends a drag, so that a drop never presses a square too.
 */

/**
 * @typedef {object} PieceDrag
 * @property {string | null} draggedSquare The square of the piece being dragged, if any.
 * @property {import('react').RefObject<DroppedMove | null>} droppedMoveRef The move just dropped,
 *   until the render that follows reads it.
 * @property {PieceDragHandlers} handlers The handlers of the grid.
 */

/**
 * Reads where a pointer is, from the top left corner of the window.
 *
 * @param {import('react').PointerEvent} event The pointer event.
 * @returns {{ x: number, y: number }} The point, in pixels.
 */
function getPoint(event) {
  return { x: event.clientX, y: event.clientY };
}

/**
 * Finds the glyph of the piece of a square.
 *
 * @param {object} params
 * @param {HTMLElement | null} params.grid The grid of the squares.
 * @param {string} params.square The square.
 * @returns {HTMLElement | null} The glyph, or `null` without a grid or a piece.
 */
function findPiece({ grid, square }) {
  return grid?.querySelector(`[data-square="${square}"] [data-piece]`) ?? null;
}

/**
 * Sends the next events of a pointer to an element, even once the pointer leaves it, when the
 * browser can: it refuses a pointer that is no longer down.
 *
 * @param {object} params
 * @param {HTMLElement} params.element The element.
 * @param {number} params.pointerId The pointer.
 */
function capturePointer({ element, pointerId }) {
  try {
    element.setPointerCapture?.(pointerId);
  } catch {
    // The drag goes on while the pointer stays over the board.
  }
}

/**
 * Plays an animation on a piece, with the Web Animations API, which the Content Security Policy
 * allows where it refuses a style attribute.
 *
 * @param {object} params
 * @param {HTMLElement | null} params.piece The glyph of the piece.
 * @param {import('./utils.js').PieceAnimation} params.animation The animation.
 * @returns {Animation | null} The animation playing, or `null` where none can play.
 */
function animatePiece({ piece, animation }) {
  if (typeof piece?.animate !== 'function') return null;
  return piece.animate(animation.keyframes, animation.options);
}

/**
 * @typedef {object} Release
 * @property {Animation} animation The animation that brings a released piece back to its square.
 * @property {HTMLElement | null} piece The glyph of that piece, lifted until it is back.
 */

/**
 * Lets the player drag a piece to a square, with a mouse, a finger or a pen, beside the clicks
 * and the keyboard: past a few pixels, the piece rises into the top layer of the page, above the
 * board, its edges and every other layer, and follows the pointer over the whole window, through
 * the CSS `translate` property that the Content Security Policy allows from a script (deviation
 * #395); dropped on another square of the board, it asks `onDrop` to play the move, and shakes for
 * 200 ms before it slides back when the move is refused; dropped on its square or off the board,
 * it slides back, still above everything, and goes back into the board once on its square. When
 * the page reduces its motion, it fades on its square instead. A press that does not move stays a
 * click.
 *
 * @param {UsePieceDragParams} params
 * @returns {PieceDrag} The square dragged, the move just dropped and the handlers of the grid.
 * @example
 * const { draggedSquare, droppedMoveRef, handlers } = usePieceDrag({
 *   gridRef, orientation, draggableSquares, onDragStart, onDrop,
 * });
 * return <div ref={gridRef} {...handlers}>…</div>;
 */
export function usePieceDrag({
  gridRef,
  orientation,
  draggableSquares = NO_SQUARES,
  onDragStart,
  onDrop,
}) {
  const dragRef = useRef(null);
  const wasDraggedRef = useRef(false);
  const droppedMoveRef = useRef(null);
  /** @type {import('react').RefObject<Release | null>} */
  const releaseRef = useRef(null);
  const [draggedSquare, setDraggedSquare] = useState(null);

  /**
   * Ends the drag of a pointer and stops carrying its piece, which stays lifted until it is back
   * on a square.
   *
   * @param {import('react').PointerEvent} event The event that ends it.
   * @returns {{ from: string, position: { x: number, y: number }, piece: HTMLElement | null }
   *   | null} The drag, or `null` for another pointer or a press that never dragged.
   */
  const finishDrag = (event) => {
    const drag = dragRef.current;
    if (drag?.pointerId !== event.pointerId) return null;
    dragRef.current = null;
    if (!drag.isDragging) return null;
    wasDraggedRef.current = true;
    setDraggedSquare(null);
    const piece = findPiece({ grid: gridRef.current, square: drag.from });
    piece?.style.removeProperty(DRAG_TRANSLATE_PROPERTY);
    return { from: drag.from, position: drag.position, piece };
  };

  /**
   * Plays the animation that brings a released piece back to its square, above everything, then
   * puts it back in the board; keeps it to stop it on a new drag.
   *
   * @param {{ piece: HTMLElement | null, animation: import('./utils.js').PieceAnimation }} params
   */
  const release = ({ piece, animation }) => {
    placeLiftedPiece(piece);
    const playing = animatePiece({ piece, animation });
    if (!playing) {
      lowerPiece(piece);
      return;
    }
    const current = { animation: playing, piece };
    releaseRef.current = current;
    // A release stopped by a new drag already lowered its piece.
    const land = () => {
      if (releaseRef.current !== current) return;
      releaseRef.current = null;
      lowerPiece(piece);
    };
    playing.onfinish = land;
    playing.oncancel = land;
  };

  /** Stops the return of a released piece, which goes back into the board on its square. */
  const stopRelease = () => {
    const current = releaseRef.current;
    releaseRef.current = null;
    current?.animation.cancel();
    lowerPiece(current?.piece);
  };

  /** @param {import('react').PointerEvent} event */
  const onPointerDown = (event) => {
    wasDraggedRef.current = false;
    const square = event.target.closest?.('[data-square]')?.dataset.square;
    const isMainPress = event.isPrimary && event.button === MAIN_BUTTON;
    if (!isMainPress || !draggableSquares.includes(square)) return;
    const start = getPoint(event);
    dragRef.current = { pointerId: event.pointerId, from: square, start, isDragging: false };
  };

  /** @param {import('react').PointerEvent} event */
  const onPointerMove = (event) => {
    const drag = dragRef.current;
    const grid = gridRef.current;
    const isDragPointer = drag?.pointerId === event.pointerId;
    if (!isDragPointer || !grid) return;
    const point = getPoint(event);
    const piece = findPiece({ grid, square: drag.from });
    if (!drag.isDragging) {
      if (!isDragMove({ start: drag.start, point })) return;
      drag.isDragging = true;
      stopRelease();
      capturePointer({ element: grid, pointerId: event.pointerId });
      liftPiece(piece);
      setDraggedSquare(drag.from);
      onDragStart?.(drag.from);
    }
    const rect = grid.getBoundingClientRect();
    drag.position = getPointerOffset({ point, square: drag.from, rect, orientation });
    placeLiftedPiece(piece);
    piece?.style.setProperty(DRAG_TRANSLATE_PROPERTY, toTranslate(drag.position));
  };

  /** @param {import('react').PointerEvent} event */
  const onPointerUp = (event) => {
    const drag = finishDrag(event);
    const grid = gridRef.current;
    if (!drag || !grid) return;
    const reducesMotion = isMotionReduced();
    const point = getPoint(event);
    const rect = grid.getBoundingClientRect();
    const position = getPointerOffset({ point, square: drag.from, rect, orientation });
    const to = getSquareAtPoint({ point, rect, orientation });
    const isMoveTry = to !== null && to !== drag.from;
    if (!isMoveTry) {
      release({ piece: drag.piece, animation: getReturnAnimation({ position, reducesMotion }) });
      return;
    }

    const dropPosition = getPointerOffset({ point, square: to, rect, orientation });
    droppedMoveRef.current = { from: drag.from, to, position: dropPosition };
    const isTaken = onDrop?.({ from: drag.from, to }) === true;
    if (isTaken) {
      // The board settles the piece on the square it reached, from where it was let go.
      lowerPiece(drag.piece);
      return;
    }
    droppedMoveRef.current = null;
    release({ piece: drag.piece, animation: getShakeAnimation({ position, reducesMotion }) });
  };

  /** @param {import('react').PointerEvent} event */
  const onPointerCancel = (event) => {
    const drag = finishDrag(event);
    if (!drag) return;
    const animation = getReturnAnimation({
      position: drag.position,
      reducesMotion: isMotionReduced(),
    });
    release({ piece: drag.piece, animation });
  };

  /** @param {import('react').MouseEvent} event */
  const onClickCapture = (event) => {
    // The keyboard clicks a square with a detail of 0: Enter or Space never end a drag.
    const isPointerClick = event.detail !== 0;
    if (!wasDraggedRef.current || !isPointerClick) return;
    wasDraggedRef.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  return {
    draggedSquare,
    droppedMoveRef,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onClickCapture },
  };
}
