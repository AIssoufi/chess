import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCaptureSignal } from './useCaptureSignal.js';

/** The box of a square on the screen. */
const SQUARE_BOX = Object.freeze({ left: 300, top: 75, width: 75, height: 75 });

/** A pawn of black. */
const BLACK_PAWN = Object.freeze({ type: 'pawn', color: 'black' });

/** The white pawn of e4 takes the black pawn of d5. */
const CAPTURE = Object.freeze({
  ply: 3,
  from: 'e4',
  to: 'd5',
  piece: Object.freeze({ type: 'pawn', color: 'white' }),
  captured: BLACK_PAWN,
  capturedSquare: 'd5',
  rook: null,
});

/** The white pawn of e5 takes the black pawn of d5 en passant, landing on d6. */
const EN_PASSANT = Object.freeze({ ...CAPTURE, from: 'e5', to: 'd6', capturedSquare: 'd5' });

/** A move that takes nothing. */
const QUIET_MOVE = Object.freeze({ ...CAPTURE, ply: 4, captured: null, capturedSquare: null });

/** The box of the glyph of the piece taken, in the middle of its square. */
const TAKEN_BOX = Object.freeze({ left: 307.5, top: 82.5, width: 60, height: 60 });

/**
 * Builds a board whose squares d5 and d6 measure SQUARE_BOX, with the glyph of a piece taken on d5
 * that measures TAKEN_BOX.
 */
function createBoard() {
  const board = document.createElement('div');
  for (const square of ['d5', 'd6']) {
    const element = board.appendChild(document.createElement('button'));
    element.dataset.square = square;
    element.getBoundingClientRect = () => ({ ...SQUARE_BOX, square });
  }
  const taken = board.firstChild.appendChild(document.createElement('span'));
  taken.dataset.taken = '';
  taken.getBoundingClientRect = () => TAKEN_BOX;
  return board;
}

/** Renders the hook; its `rerender` takes the next move just played. */
function renderSignal({ boardRef = { current: createBoard() }, freshMove, onCapture }) {
  return renderHook((props) => useCaptureSignal({ boardRef, onCapture, ...props }), {
    initialProps: { freshMove },
  });
}

describe('useCaptureSignal', () => {
  let onCapture;

  beforeEach(() => {
    onCapture = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('tells the square, the piece, the box of a capture just played and that of its glyph', () => {
    renderSignal({ freshMove: CAPTURE, onCapture });

    expect(onCapture).toHaveBeenCalledTimes(1);
    expect(onCapture).toHaveBeenCalledWith({
      square: 'd5',
      piece: BLACK_PAWN,
      box: { ...SQUARE_BOX, square: 'd5' },
      pieceBox: TAKEN_BOX,
    });
  });

  it('tells the box of the square as that of the glyph when the square shows none', () => {
    renderSignal({ freshMove: { ...EN_PASSANT, capturedSquare: null }, onCapture });

    expect(onCapture.mock.calls[0][0].pieceBox).toEqual({ ...SQUARE_BOX, square: 'd6' });
  });

  it('tells the square of the pawn taken en passant, not the square reached', () => {
    renderSignal({ freshMove: EN_PASSANT, onCapture });

    expect(onCapture.mock.calls[0][0].square).toBe('d5');
  });

  it('falls back to the square reached when the move does not say where the piece was', () => {
    renderSignal({ freshMove: { ...EN_PASSANT, capturedSquare: null }, onCapture });

    expect(onCapture.mock.calls[0][0].square).toBe('d6');
  });

  it('tells each capture once, even when the board renders again', () => {
    const { rerender } = renderSignal({ freshMove: CAPTURE, onCapture });

    rerender({ freshMove: CAPTURE });

    expect(onCapture).toHaveBeenCalledTimes(1);
  });

  it('tells the next capture too', () => {
    const { rerender } = renderSignal({ freshMove: CAPTURE, onCapture });

    rerender({ freshMove: { ...CAPTURE, ply: 5 } });

    expect(onCapture).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['no move just played', null],
    ['a move that takes nothing', QUIET_MOVE],
  ])('tells nothing for %s', (_, freshMove) => {
    renderSignal({ freshMove, onCapture });

    expect(onCapture).not.toHaveBeenCalled();
  });

  it('tells nothing without a board, nor when the square is missing from it', () => {
    renderSignal({ boardRef: { current: null }, freshMove: CAPTURE, onCapture });
    renderSignal({ freshMove: { ...CAPTURE, capturedSquare: 'h8' }, onCapture });

    expect(onCapture).not.toHaveBeenCalled();
  });

  it('throws nothing without a callback', () => {
    expect(() => renderSignal({ freshMove: CAPTURE, onCapture: undefined })).not.toThrow();
  });
});
