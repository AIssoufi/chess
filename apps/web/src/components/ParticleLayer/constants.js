/** The shapes that the layer draws: a filled rectangle with rounded corners, or a ring. */
export const PARTICLE_SHAPES = Object.freeze({ rectangle: 'rectangle', ring: 'ring' });

/** A full turn, in radians. */
export const FULL_TURN = 2 * Math.PI;

/** The context that the layer draws with. */
export const CONTEXT_TYPE = '2d';

/** The id of no pending animation frame: `requestAnimationFrame` never returns 0. */
export const NO_FRAME = 0;

/** The pixels of the screen for each CSS pixel when the browser does not say. */
export const DEFAULT_PIXEL_RATIO = 1;

/** The share of a whole that 1 % is, for the steps written in percent. */
export const PERCENT = 100;

/** How many halvings find the point of a cubic Bézier curve for a progress, to 1e-6 of it. */
export const BEZIER_STEPS = 20;

/**
 * The 12 shards of a captured piece (docs/design/system/README.md, Animations; "Effets" artboard,
 * card « Prise »): squares of 6 px with corners of 2 px on a square of 64 px, which fly 54 px
 * across and 44 px up or down, shrink to a fifth and fade over 1.6 s. Sizes are shares of a
 * square, so that the burst follows the size of the board. Every other shard is brass, the others
 * white, starting with a white one.
 */
export const CAPTURE_SHARDS = Object.freeze({
  count: 12,
  durationMs: 1600,
  easing: Object.freeze({ x1: 0.15, y1: 0.8, x2: 0.3, y2: 1 }),
  sizeInSquares: 6 / 64,
  cornerInSquares: 2 / 64,
  reachInSquares: Object.freeze({ x: 54 / 64, y: 44 / 64 }),
  scale: Object.freeze([1, 0.2]),
  opacity: Object.freeze([1, 0]),
  colorTokens: Object.freeze(['--piece-white', '--brass']),
});

/**
 * The ripple of a capture, under its shards ("Effets" artboard, card « Prise »): a white ring as
 * wide as the square, with a line of 3 px on a square of 64 px, which grows from 0.3 to 1.8 times
 * its size and fades from 0.9 over 1.6 s.
 */
export const CAPTURE_RIPPLE = Object.freeze({
  durationMs: 1600,
  easing: Object.freeze({ x1: 0.2, y1: 0.7, x2: 0.3, y2: 1 }),
  lineInSquares: 3 / 64,
  scale: Object.freeze([0.3, 1.8]),
  opacity: Object.freeze([0.9, 0]),
  colorToken: '--piece-white',
});

/**
 * The confetti of a win (docs/design/system/README.md, Animations; "Victoire" and "Effets"
 * artboards): 36 rectangles with corners of 2 px, 6, 9 or 12 px wide and 10 to 19 px high, in the
 * colors of the board, spread across the layer, that fall from above it to below it with a turn
 * of 620° each. The whole rain lasts 3 s: each confetto falls in one of the durations, and starts
 * at its share of the time that its fall leaves.
 */
export const CONFETTI_RAIN = Object.freeze({
  count: 36,
  durationMs: 3000,
  fallDurationsMs: Object.freeze([1800, 2000, 2200, 2400, 2600]),
  widthsPx: Object.freeze([6, 9, 12]),
  heightsPx: Object.freeze([10, 13, 16, 19]),
  cornerPx: 2,
  /** How far above the top a confetto starts, and below the bottom it ends, in pixels. */
  marginPx: 60,
  spinTurns: 620 / 360,
  /** The step between the places of two confetti, in percent of the width, as the mockup does. */
  spreadStepPercent: 37,
  /** The step between the starts of two confetti, in percent of the time their fall leaves. */
  delayStepPercent: 73,
  colorTokens: Object.freeze(['--brass', '--piece-white', '--sage', '--coral', '--board-light']),
});

/** The tokens whose colors the layer reads before an effect, in the theme of the page. */
export const PARTICLE_COLOR_TOKENS = Object.freeze([
  ...new Set([
    ...CAPTURE_SHARDS.colorTokens,
    CAPTURE_RIPPLE.colorToken,
    ...CONFETTI_RAIN.colorTokens,
  ]),
]);
