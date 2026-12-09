import { describe, expect, it } from 'vitest';
import {
  getCoordinateClassName,
  getDisplayPosition,
  getDisplayRows,
  getNextSquare,
  getPointerOffset,
  getSquareAtPoint,
  isLightSquare,
} from './squares.js';

describe('getDisplayPosition', () => {
  it.each([
    ['a1', 'white', { column: 0, row: 7 }],
    ['h8', 'white', { column: 7, row: 0 }],
    ['e4', 'white', { column: 4, row: 4 }],
    ['a1', 'black', { column: 7, row: 0 }],
    ['h8', 'black', { column: 0, row: 7 }],
  ])('shows %s seen from %s at %o', (square, orientation, position) => {
    expect(getDisplayPosition({ square, orientation })).toEqual(position);
  });
});

describe('getDisplayRows', () => {
  it('shows a8 at the top left and h1 at the bottom right, seen from white', () => {
    const rows = getDisplayRows('white');

    expect(rows).toHaveLength(8);
    expect(rows[0]).toEqual(['a8', 'b8', 'c8', 'd8', 'e8', 'f8', 'g8', 'h8']);
    expect(rows[7][7]).toBe('h1');
  });

  it('shows h1 at the top left and a8 at the bottom right, seen from black', () => {
    const rows = getDisplayRows('black');

    expect(rows[0]).toEqual(['h1', 'g1', 'f1', 'e1', 'd1', 'c1', 'b1', 'a1']);
    expect(rows[7][7]).toBe('a8');
  });

  it('lists the 64 squares once', () => {
    expect(new Set(getDisplayRows('white').flat()).size).toBe(64);
  });
});

describe('isLightSquare', () => {
  it.each([
    ['a1', false],
    ['h1', true],
    ['a8', true],
    ['h8', false],
    ['e4', true],
    ['d4', false],
  ])('tells whether %s is light', (square, isLight) => {
    expect(isLightSquare(square)).toBe(isLight);
  });
});

describe('getNextSquare', () => {
  it.each([
    ['ArrowUp', 'white', 'e3'],
    ['ArrowDown', 'white', 'e1'],
    ['ArrowLeft', 'white', 'd2'],
    ['ArrowRight', 'white', 'f2'],
    ['Home', 'white', 'a2'],
    ['End', 'white', 'h2'],
    ['PageUp', 'white', 'e8'],
    ['PageDown', 'white', 'e1'],
    ['ArrowUp', 'black', 'e1'],
    ['ArrowLeft', 'black', 'f2'],
    ['Home', 'black', 'h2'],
    ['PageUp', 'black', 'e1'],
  ])('moves %s from e2 as the board is shown from %s', (key, orientation, square) => {
    expect(getNextSquare({ square: 'e2', event: { key }, orientation })).toBe(square);
  });

  it('stops at the edge of the board', () => {
    expect(getNextSquare({ square: 'a8', event: { key: 'ArrowUp' }, orientation: 'white' })).toBe(
      'a8'
    );
    expect(
      getNextSquare({ square: 'h1', event: { key: 'ArrowRight' }, orientation: 'white' })
    ).toBe('h1');
  });

  it.each([
    ['a key that does not navigate', { key: 'Enter' }],
    ['a key of the prototype', { key: 'toString' }],
    ['a missing key', {}],
    ['a shortcut of the browser', { key: 'ArrowLeft', altKey: true }],
    ['a shortcut with Control', { key: 'Home', ctrlKey: true }],
    ['a shortcut with Command', { key: 'ArrowUp', metaKey: true }],
  ])('returns null for %s', (_case, event) => {
    expect(getNextSquare({ square: 'e2', event, orientation: 'white' })).toBeNull();
  });

  it.each([['z9'], [null], ['']])('returns null for the square %o', (square) => {
    expect(getNextSquare({ square, event: { key: 'ArrowUp' }, orientation: 'white' })).toBeNull();
  });
});

describe('getCoordinateClassName', () => {
  it.each([
    [true, false, 'ec-coord'],
    [true, true, 'ec-coord'],
    [false, false, 'ec-coord ec-coord--on-dark'],
    [false, true, 'ec-coord ec-coord--on-dark-lit'],
  ])(
    'colors a coordinate on a square light: %s, highlighted: %s',
    (isLight, isHighlighted, name) => {
      expect(getCoordinateClassName({ isLight, isHighlighted })).toBe(name);
    }
  );
});

/** A board of 600 px, 100 px from the left of the window and 50 px from its top: 75 px a square. */
const RECT = Object.freeze({ left: 100, top: 50, width: 600, height: 600 });

describe('getSquareAtPoint', () => {
  it.each([
    [{ x: 100, y: 50 }, 'white', 'a8'],
    [{ x: 699.9, y: 649.9 }, 'white', 'h1'],
    [{ x: 437, y: 387 }, 'white', 'e4'],
    [{ x: 175, y: 125 }, 'white', 'b7'],
    [{ x: 100, y: 50 }, 'black', 'h1'],
    [{ x: 437, y: 387 }, 'black', 'd5'],
  ])('finds the square under %o, seen from %s: %s', (point, orientation, square) => {
    expect(getSquareAtPoint({ point, rect: RECT, orientation })).toBe(square);
  });

  it.each([
    [{ x: 99.9, y: 300 }],
    [{ x: 700, y: 300 }],
    [{ x: 300, y: 49.9 }],
    [{ x: 300, y: 650 }],
    [{ x: Number.NaN, y: 300 }],
    [{ x: undefined, y: 300 }],
  ])('finds no square off the board, at %o', (point) => {
    expect(getSquareAtPoint({ point, rect: RECT, orientation: 'white' })).toBeNull();
  });

  it('finds no square on a board with no size, such as one not laid out yet', () => {
    const rect = { left: 0, top: 0, width: 0, height: 0 };
    expect(getSquareAtPoint({ point: { x: 0, y: 0 }, rect, orientation: 'white' })).toBeNull();
  });
});

describe('getPointerOffset', () => {
  it('measures the distance from the center of a square, seen from white', () => {
    const point = { x: 437.5, y: 400 };
    expect(getPointerOffset({ point, square: 'e4', rect: RECT, orientation: 'white' })).toEqual({
      x: 0,
      y: 12.5,
    });
    expect(getPointerOffset({ point, square: 'e2', rect: RECT, orientation: 'white' })).toEqual({
      x: 0,
      y: -137.5,
    });
  });

  it('measures it on the turned board, seen from black', () => {
    const point = { x: 437.5, y: 387.5 };
    expect(getPointerOffset({ point, square: 'd5', rect: RECT, orientation: 'black' })).toEqual({
      x: 0,
      y: 0,
    });
  });

  it.each([['z9'], [''], [null], [undefined]])('measures nothing from %o', (square) => {
    const point = { x: 300, y: 300 };
    expect(getPointerOffset({ point, square, rect: RECT, orientation: 'white' })).toEqual({
      x: 0,
      y: 0,
    });
  });

  it('measures nothing from a point that is not a number', () => {
    const point = { x: Number.NaN, y: 300 };
    expect(getPointerOffset({ point, square: 'e4', rect: RECT, orientation: 'white' })).toEqual({
      x: 0,
      y: 0,
    });
  });
});
