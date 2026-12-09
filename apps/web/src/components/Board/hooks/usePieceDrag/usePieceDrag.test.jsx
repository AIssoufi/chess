import { fireEvent, render, renderHook, screen } from '@testing-library/react';
import { useEffect, useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MOTION_ATTRIBUTE } from '../../../../design-system/motion/constants.js';
import { applyMotion } from '../../../../design-system/motion/utils.js';
import { DRAG_TRANSLATE_PROPERTY, SHAKE_ANIMATION } from './constants.js';
import { usePieceDrag } from './usePieceDrag.js';

/** The squares of the test grid: two pieces that may move, and an empty square. */
const SQUARES = Object.freeze(['e2', 'g1', 'e4']);

/** The box of the grid: 600 px from the top left corner of the window, 75 px a square. */
const RECT = Object.freeze({ left: 0, top: 0, width: 600, height: 600 });

/** The side of a square of the test grid, in pixels. */
const SQUARE_SIDE = 75;

/** The centers of the squares of the tests, seen from white. */
const CENTERS = Object.freeze({
  e2: Object.freeze({ x: 337.5, y: 487.5 }),
  e4: Object.freeze({ x: 337.5, y: 337.5 }),
  g1: Object.freeze({ x: 487.5, y: 562.5 }),
});

/** The pointer of a mouse, the main one of the screen. */
const MOUSE = Object.freeze({ pointerId: 1, isPrimary: true, button: 0 });

/**
 * A grid with a piece on e2 and g1, as the board lays it out, that the player drags pieces on.
 *
 * @param {object} props
 * @param {(ref: object) => void} [props.onDroppedMoveRef] Receives the ref of the move just
 *   dropped, once rendered.
 * @param {(square: string) => void} [props.onClick] Called with a square when it is clicked.
 */
function DragGrid({ onDroppedMoveRef, onClick, ...params }) {
  const gridRef = useRef(null);
  const { draggedSquare, droppedMoveRef, handlers } = usePieceDrag({
    gridRef,
    orientation: 'white',
    ...params,
  });
  useEffect(() => {
    onDroppedMoveRef?.(droppedMoveRef);
  }, [onDroppedMoveRef, droppedMoveRef]);
  return (
    <div data-testid="grid" data-dragged={draggedSquare ?? 'none'} ref={gridRef} {...handlers}>
      {SQUARES.map((square) => (
        <button key={square} type="button" data-square={square} onClick={() => onClick?.(square)}>
          {square !== 'e4' && <span data-piece="">♟</span>}
        </button>
      ))}
    </div>
  );
}

/**
 * Renders the grid, laid out on RECT, with a spy on `animate` of each piece and on the pointer
 * capture of the grid.
 *
 * @param {object} [props] The props of DragGrid.
 */
function renderGrid(props = {}) {
  const view = render(<DragGrid draggableSquares={['e2', 'g1']} {...props} />);
  const grid = screen.getByTestId('grid');
  grid.getBoundingClientRect = () => RECT;
  grid.setPointerCapture = vi.fn();
  const animations = [];
  const pieces = {};
  for (const square of SQUARES) layOutSquare({ square });
  for (const square of ['e2', 'g1']) {
    pieces[square] = getSquare(square).querySelector('[data-piece]');
    pieces[square].showPopover = vi.fn();
    pieces[square].animate = vi.fn(() => {
      const animation = { cancel: vi.fn() };
      animations.push(animation);
      return animation;
    });
  }
  return { ...view, grid, pieces, animations };
}

/** Returns the button of a square. */
function getSquare(square) {
  return document.querySelector(`[data-square="${square}"]`);
}

/**
 * Lays a square out on the screen, around its center in CENTERS, moved down by a scroll of the
 * page.
 *
 * @param {object} params
 * @param {string} params.square The square.
 * @param {number} [params.scrollPx] How far the page scrolled up since the grid was laid out.
 */
function layOutSquare({ square, scrollPx = 0 }) {
  const { x, y } = CENTERS[square];
  const half = SQUARE_SIDE / 2;
  getSquare(square).getBoundingClientRect = () => ({
    left: x - half,
    top: y - half - scrollPx,
    width: SQUARE_SIDE,
    height: SQUARE_SIDE,
  });
}

/** Tells whether a piece is lifted into the top layer of the page, laid at a left and a top. */
function readLift(piece) {
  if (!piece.hasAttribute('popover')) return null;
  return { left: piece.style.getPropertyValue('left'), top: piece.style.getPropertyValue('top') };
}

/** Presses a square with a pointer, at a point. */
function pressAt({ square, point, pointer = MOUSE }) {
  fireEvent.pointerDown(getSquare(square), { ...pointer, clientX: point.x, clientY: point.y });
}

/** Moves the pointer to a point. */
function moveTo({ grid, point, pointer = MOUSE }) {
  fireEvent.pointerMove(grid, { ...pointer, clientX: point.x, clientY: point.y });
}

/** Lets go of the pointer at a point. */
function releaseAt({ grid, point, pointer = MOUSE }) {
  fireEvent.pointerUp(grid, { ...pointer, clientX: point.x, clientY: point.y });
}

/** Drags the piece of a square to a point, and lets go of it there. */
function drag({ grid, from, to }) {
  pressAt({ square: from, point: CENTERS[from] });
  moveTo({ grid, point: to });
  releaseAt({ grid, point: to });
}

/** Reads where the piece of a square is carried, as its `translate` property. */
function readTranslate(piece) {
  return piece.style.getPropertyValue(DRAG_TRANSLATE_PROPERTY);
}

describe('usePieceDrag', () => {
  beforeEach(() => {
    applyMotion(false);
  });

  afterEach(() => {
    document.documentElement.removeAttribute(MOTION_ATTRIBUTE);
  });

  it('carries the piece under the pointer once it moved past the slop', () => {
    const onDragStart = vi.fn();
    const { grid, pieces } = renderGrid({ onDragStart });

    pressAt({ square: 'e2', point: CENTERS.e2 });
    moveTo({ grid, point: { x: 337.5, y: 479.5 } });
    expect(onDragStart).not.toHaveBeenCalled();
    expect(readTranslate(pieces.e2)).toBe('');
    expect(readLift(pieces.e2)).toBeNull();

    moveTo({ grid, point: { x: 340, y: 470 } });
    expect(onDragStart).toHaveBeenCalledExactlyOnceWith('e2');
    expect(grid.setPointerCapture).toHaveBeenCalledWith(MOUSE.pointerId);
    expect(grid.dataset.dragged).toBe('e2');
    expect(readTranslate(pieces.e2)).toBe('2.5px -17.5px');
    expect(pieces.e2.showPopover).toHaveBeenCalledTimes(1);
    expect(readLift(pieces.e2)).toEqual({ left: '300px', top: '450px' });

    moveTo({ grid, point: { x: 300, y: 400 } });
    expect(readTranslate(pieces.e2)).toBe('-37.5px -87.5px');
    expect(onDragStart).toHaveBeenCalledTimes(1);
  });

  it('keeps a lifted piece over its square when the page scrolls during the drag', () => {
    const { grid, pieces } = renderGrid();

    pressAt({ square: 'e2', point: CENTERS.e2 });
    moveTo({ grid, point: CENTERS.e4 });
    layOutSquare({ square: 'e2', scrollPx: 40 });
    moveTo({ grid, point: CENTERS.g1 });

    expect(readLift(pieces.e2)).toEqual({ left: '300px', top: '410px' });
    expect(pieces.e2.showPopover).toHaveBeenCalledTimes(1);
  });

  it('carries the piece in the board where the browser has no popovers', () => {
    const { grid, pieces } = renderGrid({ onDrop: () => false });
    pieces.e2.showPopover = undefined;

    pressAt({ square: 'e2', point: CENTERS.e2 });
    moveTo({ grid, point: { x: 300, y: 400 } });
    expect(readTranslate(pieces.e2)).toBe('-37.5px -87.5px');
    expect(readLift(pieces.e2)).toBeNull();

    releaseAt({ grid, point: CENTERS.e4 });
    expect(pieces.e2.animate).toHaveBeenCalledTimes(1);
    expect(pieces.e2.style).toHaveLength(0);
  });

  it('keeps a press that does not move a click', () => {
    const onClick = vi.fn();
    const onDragStart = vi.fn();
    renderGrid({ onClick, onDragStart });

    pressAt({ square: 'e2', point: CENTERS.e2 });
    fireEvent.pointerUp(getSquare('e2'), { ...MOUSE, clientX: 337.5, clientY: 487.5 });
    fireEvent.click(getSquare('e2'), { detail: 1 });

    expect(onClick).toHaveBeenCalledExactlyOnceWith('e2');
    expect(onDragStart).not.toHaveBeenCalled();
  });

  it('asks to play the move of a piece dropped on another square, and lets it settle there', () => {
    let droppedMoveRef = null;
    let droppedMove = null;
    const onDrop = vi.fn(() => {
      droppedMove = droppedMoveRef.current;
      return true;
    });
    const onClick = vi.fn();
    const { grid, pieces } = renderGrid({
      onDrop,
      onClick,
      onDroppedMoveRef: (ref) => {
        droppedMoveRef = ref;
      },
    });

    drag({ grid, from: 'e2', to: { x: 345, y: 330 } });

    expect(onDrop).toHaveBeenCalledExactlyOnceWith({ from: 'e2', to: 'e4' });
    expect(droppedMove).toEqual({ from: 'e2', to: 'e4', position: { x: 7.5, y: -7.5 } });
    expect(readTranslate(pieces.e2)).toBe('');
    expect(pieces.e2.animate).not.toHaveBeenCalled();
    // The board settles the piece on the square it reached: the one dragged goes back in it.
    expect(readLift(pieces.e2)).toBeNull();
    expect(pieces.e2.style).toHaveLength(0);
    expect(grid.dataset.dragged).toBe('none');

    // The click that ends a drag presses no square.
    fireEvent.click(getSquare('e4'), { detail: 1 });
    expect(onClick).not.toHaveBeenCalled();
  });

  it('shakes a piece whose move is refused, then slides it back, and forgets the drop', () => {
    let droppedMoveRef = null;
    const onDrop = vi.fn(() => false);
    const { grid, pieces, animations } = renderGrid({
      onDrop,
      onDroppedMoveRef: (ref) => {
        droppedMoveRef = ref;
      },
    });

    drag({ grid, from: 'g1', to: CENTERS.e4 });

    expect(onDrop).toHaveBeenCalledExactlyOnceWith({ from: 'g1', to: 'e4' });
    expect(droppedMoveRef.current).toBeNull();
    expect(readTranslate(pieces.g1)).toBe('');
    expect(pieces.g1.animate).toHaveBeenCalledTimes(1);
    const [keyframes, options] = pieces.g1.animate.mock.calls[0];
    expect(keyframes[0]).toEqual({ translate: '-150px -225px', offset: 0 });
    expect(keyframes[1].translate).toBe(`${-150 + SHAKE_ANIMATION.amplitudePx}px -225px`);
    expect(keyframes.at(-1)).toEqual({ translate: '0px 0px', offset: 1 });
    expect(options.duration).toBeGreaterThan(SHAKE_ANIMATION.durationMs);

    // It shakes and slides back above everything, then goes back into the board.
    expect(readLift(pieces.g1)).toEqual({ left: '450px', top: '525px' });
    animations[0].onfinish();
    expect(readLift(pieces.g1)).toBeNull();
    expect(pieces.g1.style).toHaveLength(0);
  });

  it('shakes a piece dropped on another square when nobody takes the move', () => {
    const { grid, pieces } = renderGrid();

    drag({ grid, from: 'e2', to: CENTERS.e4 });

    expect(pieces.e2.animate.mock.calls[0][0]).toHaveLength(SHAKE_ANIMATION.swingCount + 3);
  });

  it('only fades a refused piece in on its square when the page reduces its motion', () => {
    applyMotion(true);
    const { grid, pieces } = renderGrid({ onDrop: () => false });

    drag({ grid, from: 'e2', to: CENTERS.e4 });

    expect(pieces.e2.animate.mock.calls[0][0]).toEqual([{ opacity: 0 }, { opacity: 1 }]);
  });

  it.each([
    ['on its own square', { x: 350, y: 500 }, '12.5px 12.5px'],
    ['off the board', { x: 650, y: 487.5 }, '312.5px 0px'],
  ])('slides a piece dropped %s back, without a move', (_, point, start) => {
    const onDrop = vi.fn();
    const { grid, pieces, animations } = renderGrid({ onDrop });

    drag({ grid, from: 'e2', to: point });

    expect(onDrop).not.toHaveBeenCalled();
    const [keyframes] = pieces.e2.animate.mock.calls[0];
    expect(keyframes).toEqual([{ translate: start }, { translate: '0px 0px' }]);
    expect(readLift(pieces.e2)).toEqual({ left: '300px', top: '450px' });

    // A return that the browser stops, such as when the piece leaves the page, ends it too.
    animations[0].oncancel();
    expect(readLift(pieces.e2)).toBeNull();
  });

  it('slides the piece back from where it was when the browser takes the pointer over', () => {
    const onDrop = vi.fn();
    const { grid, pieces } = renderGrid({ onDrop });

    pressAt({ square: 'e2', point: CENTERS.e2 });
    moveTo({ grid, point: { x: 337.5, y: 400 } });
    fireEvent.pointerCancel(grid, MOUSE);
    releaseAt({ grid, point: CENTERS.e4 });

    expect(onDrop).not.toHaveBeenCalled();
    expect(readTranslate(pieces.e2)).toBe('');
    expect(grid.dataset.dragged).toBe('none');
    expect(pieces.e2.animate.mock.calls[0][0]).toEqual([
      { translate: '0px -87.5px' },
      { translate: '0px 0px' },
    ]);
  });

  it('stops the return of a piece when the player grabs it again', () => {
    const { grid, pieces, animations } = renderGrid({ onDrop: () => false });

    drag({ grid, from: 'e2', to: CENTERS.e4 });
    pressAt({ square: 'e2', point: CENTERS.e2 });
    moveTo({ grid, point: CENTERS.e4 });

    expect(animations[0].cancel).toHaveBeenCalledTimes(1);
    expect(pieces.e2.showPopover).toHaveBeenCalledTimes(2);
    // The event of the stopped return, which comes later, leaves the piece of the new drag lifted.
    animations[0].oncancel();
    expect(readLift(pieces.e2)).toEqual({ left: '300px', top: '450px' });
  });

  it('puts a returning piece back in the board when the player grabs another one', () => {
    const { grid, pieces, animations } = renderGrid({ onDrop: () => false });

    drag({ grid, from: 'e2', to: CENTERS.e4 });
    pressAt({ square: 'g1', point: CENTERS.g1 });
    moveTo({ grid, point: CENTERS.e4 });

    expect(animations[0].cancel).toHaveBeenCalledTimes(1);
    expect(readLift(pieces.e2)).toBeNull();
    expect(readLift(pieces.g1)).toEqual({ left: '450px', top: '525px' });
  });

  it('lets a pointer click again after a drag, and the keyboard click at any time', () => {
    const onClick = vi.fn();
    const { grid } = renderGrid({ onClick, onDrop: () => false });

    drag({ grid, from: 'e2', to: CENTERS.e4 });
    // Enter or Space click with a detail of 0, which a drag never swallows.
    fireEvent.click(getSquare('g1'), { detail: 0 });
    expect(onClick).toHaveBeenCalledExactlyOnceWith('g1');

    drag({ grid, from: 'e2', to: CENTERS.e4 });
    pressAt({ square: 'g1', point: CENTERS.g1 });
    fireEvent.click(getSquare('g1'), { detail: 1 });
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['a square whose piece may not move', 'e4', MOUSE],
    ['the right button of a mouse', 'e2', { ...MOUSE, button: 2 }],
    ['a second finger', 'e2', { ...MOUSE, isPrimary: false }],
  ])('drags nothing from %s', (_, square, pointer) => {
    const onDragStart = vi.fn();
    const { grid } = renderGrid({ onDragStart });

    pressAt({ square, point: CENTERS.e2, pointer });
    moveTo({ grid, point: CENTERS.g1, pointer });
    releaseAt({ grid, point: CENTERS.g1, pointer });

    expect(onDragStart).not.toHaveBeenCalled();
    expect(grid.dataset.dragged).toBe('none');
  });

  it('drags nothing without draggable squares, or with a press outside every square', () => {
    const onDragStart = vi.fn();
    render(<DragGrid onDragStart={onDragStart} />);
    const grid = screen.getByTestId('grid');
    grid.getBoundingClientRect = () => RECT;

    pressAt({ square: 'e2', point: CENTERS.e2 });
    moveTo({ grid, point: CENTERS.e4 });
    fireEvent.pointerDown(grid, { ...MOUSE, clientX: 0, clientY: 0 });
    moveTo({ grid, point: CENTERS.e4 });

    expect(onDragStart).not.toHaveBeenCalled();
  });

  it('follows its own pointer alone', () => {
    const onDrop = vi.fn();
    const { grid, pieces } = renderGrid({ onDrop });
    const otherPointer = { ...MOUSE, pointerId: 2 };

    pressAt({ square: 'e2', point: CENTERS.e2 });
    moveTo({ grid, point: CENTERS.e4, pointer: otherPointer });
    expect(readTranslate(pieces.e2)).toBe('');

    moveTo({ grid, point: CENTERS.e4 });
    releaseAt({ grid, point: CENTERS.e4, pointer: otherPointer });
    fireEvent.pointerCancel(grid, otherPointer);
    expect(grid.dataset.dragged).toBe('e2');
    expect(onDrop).not.toHaveBeenCalled();
  });

  it('drags on when the browser refuses to give the pointer to the grid', () => {
    const onDrop = vi.fn(() => true);
    const { grid } = renderGrid({ onDrop });
    grid.setPointerCapture = vi.fn(() => {
      throw new DOMException('No active pointer', 'NotFoundError');
    });

    drag({ grid, from: 'e2', to: CENTERS.e4 });

    expect(onDrop).toHaveBeenCalledExactlyOnceWith({ from: 'e2', to: 'e4' });
  });

  it('does nothing without a grid, nor with a piece that cannot animate', () => {
    const gridRef = { current: null };
    const { result } = renderHook(() =>
      usePieceDrag({ gridRef, orientation: 'white', draggableSquares: ['e2'] })
    );
    const target = getSquareTarget('e2');
    const { handlers } = result.current;

    expect(() => {
      handlers.onPointerDown({ ...MOUSE, target, clientX: 0, clientY: 0 });
      handlers.onPointerMove({ ...MOUSE, clientX: 100, clientY: 100 });
      handlers.onPointerUp({ ...MOUSE, clientX: 100, clientY: 100 });
      handlers.onPointerCancel(MOUSE);
    }).not.toThrow();

    const { grid, pieces } = renderGrid({ onDrop: () => false });
    pieces.e2.animate = undefined;
    expect(() => drag({ grid, from: 'e2', to: CENTERS.e4 })).not.toThrow();
    // Without a return to wait for, the piece goes back into the board at once.
    expect(readLift(pieces.e2)).toBeNull();
  });
});

/**
 * Builds the target of an event on a square, outside any document.
 *
 * @param {string} square The square.
 */
function getSquareTarget(square) {
  return { closest: () => ({ dataset: { square } }) };
}
