import { afterEach, describe, expect, it, vi } from 'vitest';
import { LIFTED_PIECE_BOX_PROPERTIES, LIFTED_PIECE_POPOVER } from '../constants.js';
import { isPieceLifted, liftPiece, lowerPiece, placeLiftedPiece } from './pieceLift.js';

/** The box of the square of the tests on the screen: 75 px, a fraction of a pixel from the top. */
const SQUARE_BOX = Object.freeze({ top: 412.5, left: 300, width: 75, height: 75 });

/**
 * Builds a square of the page with the glyph of a piece, in a browser that shows popovers.
 *
 * @param {object} [params]
 * @param {boolean} [params.supportsPopovers] Whether the glyph can show as a popover.
 * @returns {{ square: HTMLElement, piece: HTMLElement }} The square and its glyph.
 */
function buildSquare({ supportsPopovers = true } = {}) {
  const square = document.createElement('button');
  square.dataset.square = 'e2';
  square.getBoundingClientRect = () => SQUARE_BOX;
  const piece = document.createElement('span');
  piece.dataset.piece = '';
  piece.showPopover = supportsPopovers ? vi.fn() : undefined;
  square.append(piece);
  document.body.append(square);
  return { square, piece };
}

/**
 * Reads the box of a piece set by the script.
 *
 * @param {HTMLElement} piece The glyph of the piece.
 * @returns {Record<string, string>} Each property of the box, `''` when unset.
 */
function readBox(piece) {
  return Object.fromEntries(
    LIFTED_PIECE_BOX_PROPERTIES.map((property) => [
      property,
      piece.style.getPropertyValue(property),
    ])
  );
}

/** The box of a piece that the script left alone. */
const NO_BOX = Object.freeze({ top: '', left: '', width: '', height: '' });

/** The box of a piece laid over the square of the tests. */
const SQUARE_PIECE_BOX = Object.freeze({
  top: '412.5px',
  left: '300px',
  width: '75px',
  height: '75px',
});

describe('liftPiece', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('shows the piece as a manual popover, laid over the box of its square', () => {
    const { piece } = buildSquare();

    liftPiece(piece);

    expect(piece.getAttribute('popover')).toBe(LIFTED_PIECE_POPOVER);
    expect(piece.showPopover).toHaveBeenCalledTimes(1);
    expect(readBox(piece)).toEqual(SQUARE_PIECE_BOX);
    expect(isPieceLifted(piece)).toBe(true);
  });

  it('shows a lifted piece once', () => {
    const { piece } = buildSquare();

    liftPiece(piece);
    liftPiece(piece);

    expect(piece.showPopover).toHaveBeenCalledTimes(1);
  });

  it('leaves the piece in the board where the browser has no popovers', () => {
    const { piece } = buildSquare({ supportsPopovers: false });

    liftPiece(piece);

    expect(piece.hasAttribute('popover')).toBe(false);
    expect(readBox(piece)).toEqual(NO_BOX);
  });

  it('leaves the piece in the board when the browser refuses to show it', () => {
    const { piece } = buildSquare();
    piece.showPopover.mockImplementation(() => {
      throw new DOMException('Not connected', 'InvalidStateError');
    });

    expect(() => liftPiece(piece)).not.toThrow();

    expect(piece.hasAttribute('popover')).toBe(false);
    expect(readBox(piece)).toEqual(NO_BOX);
  });

  it('lifts no glyph outside every square, and no missing glyph', () => {
    const piece = document.body.appendChild(document.createElement('span'));
    piece.showPopover = vi.fn();

    liftPiece(piece);

    expect(piece.showPopover).not.toHaveBeenCalled();
    expect(() => liftPiece(null)).not.toThrow();
    expect(() => liftPiece(undefined)).not.toThrow();
  });
});

describe('placeLiftedPiece', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('lays a lifted piece over the box its square holds now, such as after a scroll', () => {
    const { square, piece } = buildSquare();
    liftPiece(piece);
    square.getBoundingClientRect = () => ({ ...SQUARE_BOX, top: 300 });

    placeLiftedPiece(piece);

    expect(readBox(piece)).toEqual({ ...SQUARE_PIECE_BOX, top: '300px' });
  });

  it('leaves a piece that is not lifted, and a missing one, alone', () => {
    const { piece } = buildSquare();

    placeLiftedPiece(piece);

    expect(readBox(piece)).toEqual(NO_BOX);
    expect(() => placeLiftedPiece(null)).not.toThrow();
  });

  it('leaves a lifted glyph that left its square alone', () => {
    const { piece } = buildSquare();
    liftPiece(piece);
    document.body.append(piece);

    placeLiftedPiece(piece);

    expect(readBox(piece)).toEqual(SQUARE_PIECE_BOX);
  });
});

describe('lowerPiece', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('puts a lifted piece back in the board, and keeps the rest of its style', () => {
    const { piece } = buildSquare();
    liftPiece(piece);
    piece.style.setProperty('opacity', '0.5');

    lowerPiece(piece);

    expect(piece.hasAttribute('popover')).toBe(false);
    expect(readBox(piece)).toEqual(NO_BOX);
    expect(piece.style.getPropertyValue('opacity')).toBe('0.5');
    expect(isPieceLifted(piece)).toBe(false);
  });

  it('leaves a piece that is not lifted, and a missing one, alone', () => {
    const { piece } = buildSquare();
    piece.style.setProperty('top', '4px');

    lowerPiece(piece);

    expect(piece.style.getPropertyValue('top')).toBe('4px');
    expect(() => lowerPiece(null)).not.toThrow();
    expect(() => lowerPiece(undefined)).not.toThrow();
  });
});

describe('isPieceLifted', () => {
  it('tells no lift without a glyph, or for a value that is not an element', () => {
    expect(isPieceLifted(null)).toBe(false);
    expect(isPieceLifted(undefined)).toBe(false);
    expect(isPieceLifted({})).toBe(false);
  });
});
