import { describe, expect, it } from 'vitest';
import { CAPTURE_FLIGHT } from './constants.js';
import { getFlightAnimation, getLandingAnimation } from './utils.js';

/** The flying piece, 60 px tall, laid at the top left corner of the layer. */
const PIECE_BOX = Object.freeze({ left: 0, top: 0, width: 60, height: 60 });

/** The glyph of the piece taken on its square, 60 px tall, centered on (130, 130). */
const SQUARE_GLYPH_BOX = Object.freeze({ left: 100, top: 100, width: 60, height: 60 });

/** Its place in the reserve: a track of 16 px, 18 px tall, centered on (408, 29). */
const RESERVE_GLYPH_BOX = Object.freeze({ left: 400, top: 20, width: 16, height: 18 });

describe('getFlightAnimation', () => {
  it('lays the piece over its square, then over its place in the reserve, at its size', () => {
    const animation = getFlightAnimation({
      piece: PIECE_BOX,
      from: SQUARE_GLYPH_BOX,
      to: RESERVE_GLYPH_BOX,
    });

    expect(animation.keyframes).toEqual([
      { transform: 'translate(100px, 100px) scale(1)' },
      { transform: 'translate(378px, -1px) scale(0.3)' },
    ]);
  });

  it('animates the transform only, on the duration and the easing of the flight', () => {
    const { keyframes, options } = getFlightAnimation({
      piece: PIECE_BOX,
      from: SQUARE_GLYPH_BOX,
      to: RESERVE_GLYPH_BOX,
    });

    expect(keyframes.flatMap(Object.keys)).toEqual(['transform', 'transform']);
    expect(options).toEqual({
      duration: CAPTURE_FLIGHT.durationMs,
      easing: CAPTURE_FLIGHT.easing,
      fill: 'forwards',
    });
  });

  it('scales a piece laid elsewhere from its own center', () => {
    const piece = { left: 50, top: 10, width: 40, height: 30 };

    const [start] = getFlightAnimation({ piece, from: piece, to: RESERVE_GLYPH_BOX }).keyframes;

    expect(start).toEqual({ transform: 'translate(0px, 0px) scale(1)' });
  });

  it.each([
    ['a missing box', { piece: PIECE_BOX, from: undefined, to: RESERVE_GLYPH_BOX }],
    ['a box of no height', { piece: { ...PIECE_BOX, height: 0 }, from: PIECE_BOX, to: PIECE_BOX }],
    [
      'a box of a negative height',
      { piece: PIECE_BOX, from: PIECE_BOX, to: { ...PIECE_BOX, height: -4 } },
    ],
    [
      'a place that is not a number',
      { piece: PIECE_BOX, from: { ...PIECE_BOX, left: '10' }, to: PIECE_BOX },
    ],
    [
      'a width that is not finite',
      { piece: PIECE_BOX, from: PIECE_BOX, to: { ...PIECE_BOX, width: NaN } },
    ],
  ])('builds no flight for %s', (_, params) => {
    expect(getFlightAnimation(params)).toBeNull();
  });
});

describe('getLandingAnimation', () => {
  it('hides the place of the piece for the whole flight, then lets it show', () => {
    expect(getLandingAnimation()).toEqual({
      keyframes: [{ opacity: 0 }, { opacity: 0 }],
      options: { duration: CAPTURE_FLIGHT.durationMs },
    });
  });
});
