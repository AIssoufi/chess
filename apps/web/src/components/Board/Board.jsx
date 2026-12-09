import { isSquare } from '@chess/rules';
import { useImperativeHandle, useRef, useState } from 'react';
import { preloadPiecesFont } from '../../design-system/pieces-font/pieces-font.js';
import { BoardSquare } from './BoardSquare/BoardSquare.jsx';
import {
  BOARD_LABEL,
  DEFAULT_ACTIVE_SQUARE,
  FILE_ROW,
  NO_SQUARES,
  RANK_COLUMN,
} from './constants.js';
import { useCaptureSignal } from './hooks/useCaptureSignal/useCaptureSignal.js';
import { useFreshMove } from './hooks/useFreshMove/useFreshMove.js';
import { useMoveAnimation } from './hooks/useMoveAnimation/useMoveAnimation.js';
import { usePieceDrag } from './hooks/usePieceDrag/usePieceDrag.js';
import { getDisplayRows, getNextSquare, isLightSquare } from './utils/squares.js';
import './Board.css';

/**
 * @typedef {object} BoardHandle
 * @property {(square: string) => void} focusSquare Moves the keyboard focus to a square.
 */

/**
 * @typedef {object} BoardProps
 * @property {Readonly<Record<string, import('../../game/types.js').Piece>>} [pieces] The piece of
 *   each square that holds one; an empty board without it.
 * @property {'white' | 'black'} [orientation] The side shown at the bottom.
 * @property {string | null} [selectedSquare] The square of the selected piece.
 * @property {readonly string[]} [targets] The squares the selected piece can move to.
 * @property {import('../../game/types.js').PlayedMove | null} [lastMove] The last move, whose
 *   squares are highlighted, and which slides in when it was just played.
 * @property {string | null} [checkSquare] The square of the king in check.
 * @property {'white' | 'black' | null} [fallenKingColor] The color of a mated king, which tips
 *   over.
 * @property {boolean} [areKingsLit] Whether both kings light up, on a draw.
 * @property {boolean} [isGlowing] Whether the board glows golden, on a win.
 * @property {boolean} [showsCoordinates] Whether the corners of the bottom row and of the left
 *   column show their file letter and rank number, as the setting « Afficher les coordonnées » asks.
 * @property {(square: string) => void} [onSquareClick] Called with a square when it is clicked,
 *   tapped, or chosen with Enter or Space.
 * @property {readonly string[]} [draggableSquares] The squares whose piece the player may drag,
 *   with a mouse, a finger or a pen; none without it.
 * @property {(square: string) => void} [onPieceDragStart] Called with the square of a piece once
 *   the player starts to drag it, such as to select it and show its moves.
 * @property {(move: { from: string, to: string }) => boolean} [onPieceDrop] Called when a dragged
 *   piece is dropped on another square of the board; returns `true` when the move is taken,
 *   otherwise the piece shakes for 200 ms and goes back to its square, as it does without it.
 * @property {(capture: import('./hooks/useCaptureSignal/useCaptureSignal.js').BoardCapture)
 *   => void} [onCapture] Called once when the move just played takes a piece, with its square,
 *   the piece, and the boxes of the square and of the glyph of the piece on the screen, such as to
 *   burst it into shards there and fly it away: the board hides it on its square, or fades it out
 *   there when the page reduces its motion.
 * @property {import('react').ReactNode} [children] What shows over the board, such as the
 *   promotion choice, which then covers the board only.
 * @property {import('react').Ref<BoardHandle>} [ref] Receives `focusSquare`.
 */

/**
 * The chessboard of the design system: 8 × 8 buttons in a grid, a piece glyph on each occupied
 * square, the squares of the last move, the selected piece and its possible moves (dots and
 * rings), the king in check, and, unless told otherwise, the coordinates in the corners. One
 * square takes the Tab key, the arrows move the focus from square to square as the board is shown,
 * and Enter or Space choose a square. A piece of `draggableSquares` can also be dragged to a
 * square, where it settles, or shakes and goes back when the move is refused. The mouse shows the
 * open hand over a piece of `draggableSquares`, the hand over each of `targets`, the closed hand
 * over the whole board during a drag, and the arrow elsewhere. The move just
 * played slides in, and the board tells its screen when it takes a piece, which it hides on its
 * square for the screen to fly away, or fades out when the page reduces its motion; the board does
 * not know the rules nor the mode.
 * It preloads the font of the pieces, so that only the screens with a board ask for it early.
 *
 * @param {BoardProps} props
 */
export function Board({
  pieces = {},
  orientation = 'white',
  selectedSquare = null,
  targets = [],
  lastMove = null,
  checkSquare = null,
  fallenKingColor = null,
  areKingsLit = false,
  isGlowing = false,
  showsCoordinates = true,
  onSquareClick,
  draggableSquares = NO_SQUARES,
  onPieceDragStart,
  onPieceDrop,
  onCapture,
  children = null,
  ref,
}) {
  preloadPiecesFont();
  const boardRef = useRef(null);
  const gridRef = useRef(null);
  const [activeSquare, setActiveSquare] = useState(
    DEFAULT_ACTIVE_SQUARE[orientation] ?? DEFAULT_ACTIVE_SQUARE.white
  );
  // A value that is not a list, such as `null`, lets no piece be dragged rather than throw.
  const movableSquares = Array.isArray(draggableSquares) ? draggableSquares : NO_SQUARES;
  const freshMove = useFreshMove(lastMove);
  const { draggedSquare, droppedMoveRef, handlers } = usePieceDrag({
    gridRef,
    orientation,
    draggableSquares: movableSquares,
    onDragStart: onPieceDragStart,
    onDrop: onPieceDrop,
  });
  useMoveAnimation({ boardRef, freshMove, orientation, droppedMoveRef });
  useCaptureSignal({ boardRef, freshMove, onCapture });

  /** @param {string} square */
  const focusSquare = (square) => {
    if (!isSquare(square)) return;
    setActiveSquare(square);
    boardRef.current?.querySelector(`[data-square="${square}"]`)?.focus();
  };
  useImperativeHandle(ref, () => ({ focusSquare }));

  /** @param {import('react').KeyboardEvent} event */
  const handleKeyDown = (event) => {
    const nextSquare = getNextSquare({ square: activeSquare, event, orientation });
    if (!nextSquare) return;
    event.preventDefault();
    focusSquare(nextSquare);
  };

  const lastMoveSquares = lastMove ? [lastMove.from, lastMove.to] : [];
  const raisedSquares = [selectedSquare, lastMove?.to, lastMove?.rook?.to];
  const boardClassNames = [
    'board',
    isGlowing && 'board--glowing',
    draggedSquare && 'board--dragging',
  ];
  return (
    <div className={boardClassNames.filter(Boolean).join(' ')} ref={boardRef}>
      <div
        className="board__grid"
        role="grid"
        aria-label={BOARD_LABEL}
        ref={gridRef}
        onKeyDown={handleKeyDown}
        {...handlers}
      >
        {getDisplayRows(orientation).map((row, rowIndex) => (
          <div className="board__row" role="row" key={row[0]}>
            {row.map((square, columnIndex) => {
              const piece = pieces[square] ?? null;
              const isKing = piece?.type === 'king';
              const isTakenHere = freshMove?.capturedSquare === square;
              const showsFile = showsCoordinates && rowIndex === FILE_ROW;
              const showsRank = showsCoordinates && columnIndex === RANK_COLUMN;
              return (
                <BoardSquare
                  key={square}
                  square={square}
                  piece={piece}
                  isLight={isLightSquare(square)}
                  isLastMove={lastMoveSquares.includes(square)}
                  isSelected={square === selectedSquare}
                  isTarget={targets.includes(square)}
                  isCheck={square === checkSquare}
                  isFallenKing={isKing && piece.color === fallenKingColor}
                  isLitKing={isKing && areKingsLit}
                  isRaised={raisedSquares.includes(square)}
                  isDraggable={movableSquares.includes(square)}
                  isDragged={square === draggedSquare}
                  takenPiece={isTakenHere ? freshMove.captured : null}
                  takenKey={freshMove?.ply}
                  file={showsFile ? square[0] : null}
                  rank={showsRank ? square[1] : null}
                  isTabbable={square === activeSquare}
                  onClick={onSquareClick}
                  onFocus={setActiveSquare}
                />
              );
            })}
          </div>
        ))}
      </div>
      {children}
    </div>
  );
}
