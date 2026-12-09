import {
  CAPTURE_RIPPLE,
  CAPTURE_SHARDS,
  CONFETTI_RAIN,
  FULL_TURN,
  PARTICLE_SHAPES,
  PERCENT,
} from '../constants.js';
import { createCubicBezier, linear } from './easing.js';

/** The rotation of a particle that does not turn. */
const NO_ROTATION = Object.freeze([0, 0]);

/** The scale and the opacity of a particle that keeps its size and shows whole. */
const WHOLE = Object.freeze([1, 1]);

/**
 * Tells whether a number is a size that something can be drawn at.
 *
 * @param {unknown} value The number.
 * @returns {boolean} Whether it is finite and above 0.
 */
function isPositiveSize(value) {
  return Number.isFinite(value) && value > 0;
}

/**
 * Tells whether a value is a point with finite coordinates.
 *
 * @param {unknown} value The value.
 * @returns {boolean} Whether its `x` and `y` are finite numbers.
 */
function isPoint(value) {
  return Number.isFinite(value?.x) && Number.isFinite(value?.y);
}

/**
 * Picks the item of a list for an index, starting again at its first item past its end.
 *
 * @template T
 * @param {object} params
 * @param {readonly T[]} params.items The list.
 * @param {number} params.index The index.
 * @returns {T} The item.
 */
function pickInTurn({ items, index }) {
  return items[index % items.length];
}

/**
 * Reads the color of a token among the colors read from the theme.
 *
 * @param {object} params
 * @param {Readonly<Record<string, string>> | undefined} params.colors The colors, by token.
 * @param {string} params.token The token, such as `'--brass'`.
 * @returns {string} Its color, or an empty string when it is missing.
 */
function readColor({ colors, token }) {
  const color = colors?.[token];
  return typeof color === 'string' ? color : '';
}

/**
 * @typedef {object} CaptureBurstParams
 * @property {import('../types.js').Point} center The center of the square of the piece taken,
 *   from the top left corner of the layer.
 * @property {number} squareSize The side of a square of the board, in CSS pixels.
 * @property {Readonly<Record<string, string>>} colors The colors of the tokens of the theme.
 * @property {number} startMs When the burst starts, on the clock of `performance.now()`.
 */

/**
 * Builds the burst of a captured piece, as the card « Prise » of the "Effets" artboard plays it:
 * a white ripple that grows from the square, under 12 shards, white and brass in turn, that fly
 * out in an oval and fade, all over 1.6 s.
 *
 * @param {CaptureBurstParams} params
 * @returns {import('../types.js').Particle[]} The ripple, then the shards; none when the center
 *   or the size of the square is not a number that can be drawn.
 */
export function createCaptureBurst({ center, squareSize, colors, startMs }) {
  const canDraw = isPoint(center) && isPositiveSize(squareSize) && Number.isFinite(startMs);
  if (!canDraw) return [];

  const ripple = {
    shape: PARTICLE_SHAPES.ring,
    color: readColor({ colors, token: CAPTURE_RIPPLE.colorToken }),
    startMs,
    durationMs: CAPTURE_RIPPLE.durationMs,
    easing: createCubicBezier(CAPTURE_RIPPLE.easing),
    from: center,
    to: center,
    width: squareSize,
    height: squareSize,
    cornerRadius: 0,
    lineWidth: CAPTURE_RIPPLE.lineInSquares * squareSize,
    scale: CAPTURE_RIPPLE.scale,
    opacity: CAPTURE_RIPPLE.opacity,
    rotation: NO_ROTATION,
  };

  const { count, reachInSquares, colorTokens } = CAPTURE_SHARDS;
  const shardSize = CAPTURE_SHARDS.sizeInSquares * squareSize;
  const shardEasing = createCubicBezier(CAPTURE_SHARDS.easing);
  const shards = Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * FULL_TURN;
    return {
      shape: PARTICLE_SHAPES.rectangle,
      color: readColor({ colors, token: pickInTurn({ items: colorTokens, index }) }),
      startMs,
      durationMs: CAPTURE_SHARDS.durationMs,
      easing: shardEasing,
      from: center,
      to: {
        x: center.x + Math.cos(angle) * reachInSquares.x * squareSize,
        y: center.y + Math.sin(angle) * reachInSquares.y * squareSize,
      },
      width: shardSize,
      height: shardSize,
      cornerRadius: CAPTURE_SHARDS.cornerInSquares * squareSize,
      lineWidth: 0,
      scale: CAPTURE_SHARDS.scale,
      opacity: CAPTURE_SHARDS.opacity,
      rotation: NO_ROTATION,
    };
  });
  return [ripple, ...shards];
}

/**
 * @typedef {object} ConfettiRainParams
 * @property {number} width The width of the layer, in CSS pixels.
 * @property {number} height The height of the layer, in CSS pixels.
 * @property {Readonly<Record<string, string>>} colors The colors of the tokens of the theme.
 * @property {number} startMs When the rain starts, on the clock of `performance.now()`.
 */

/**
 * Builds the confetti of a win, as the "Victoire" artboard drops them: 36 confetti in the colors
 * of the board, spread across the layer, that fall from above it to below it while they turn. Each
 * one starts in turn, so that the last one is gone when the 3 s of the rain end.
 *
 * @param {ConfettiRainParams} params
 * @returns {import('../types.js').Particle[]} The confetti; none when the layer has no size or the
 *   start is not a number.
 */
export function createConfettiRain({ width, height, colors, startMs }) {
  const canDraw = isPositiveSize(width) && isPositiveSize(height) && Number.isFinite(startMs);
  if (!canDraw) return [];

  const { count, durationMs, fallDurationsMs, marginPx, colorTokens } = CONFETTI_RAIN;
  const turn = CONFETTI_RAIN.spinTurns * FULL_TURN;
  return Array.from({ length: count }, (_, index) => {
    const fallMs = pickInTurn({ items: fallDurationsMs, index });
    const delayShare = ((index * CONFETTI_RAIN.delayStepPercent) % PERCENT) / PERCENT;
    const x = (((index * CONFETTI_RAIN.spreadStepPercent) % PERCENT) / PERCENT) * width;
    return {
      shape: PARTICLE_SHAPES.rectangle,
      color: readColor({ colors, token: pickInTurn({ items: colorTokens, index }) }),
      startMs: startMs + delayShare * (durationMs - fallMs),
      durationMs: fallMs,
      easing: linear,
      from: { x, y: -marginPx },
      to: { x, y: height + marginPx },
      width: pickInTurn({ items: CONFETTI_RAIN.widthsPx, index }),
      height: pickInTurn({ items: CONFETTI_RAIN.heightsPx, index }),
      cornerRadius: CONFETTI_RAIN.cornerPx,
      lineWidth: 0,
      scale: WHOLE,
      opacity: WHOLE,
      rotation: [0, turn],
    };
  });
}
