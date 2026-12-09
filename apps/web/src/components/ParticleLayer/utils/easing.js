import { BEZIER_STEPS } from '../constants.js';

/**
 * @typedef {object} BezierControls
 * @property {number} x1 The time of the first control point, from 0 to 1.
 * @property {number} y1 The progress of the first control point.
 * @property {number} x2 The time of the second control point, from 0 to 1.
 * @property {number} y2 The progress of the second control point.
 */

/**
 * @typedef {object} BezierPointParams
 * @property {number} first The coordinate of the first control point.
 * @property {number} second The coordinate of the second control point.
 * @property {number} t The parameter of the curve, from 0 to 1.
 */

/**
 * Reads one coordinate of a point of a cubic Bézier curve that starts at 0 and ends at 1.
 *
 * @param {BezierPointParams} params
 * @returns {number} The coordinate.
 */
function getBezierPoint({ first, second, t }) {
  const rest = 1 - t;
  return 3 * first * rest * rest * t + 3 * second * rest * t * t + t * t * t;
}

/**
 * Builds the easing of a CSS `cubic-bezier()` timing function, so that the canvas moves its
 * particles on the curves of the design system.
 *
 * @param {BezierControls} controls The control points, as CSS writes them.
 * @returns {(progress: number) => number} The easing, from the share of the time spent, clamped
 *   to 0 and 1, to the share of the way made.
 * @example
 * const easeOut = createCubicBezier({ x1: 0, y1: 0, x2: 0.58, y2: 1 });
 * easeOut(0.5); // 0.68…
 */
export function createCubicBezier({ x1, y1, x2, y2 }) {
  return (progress) => {
    if (!(progress > 0)) return 0;
    if (progress >= 1) return 1;
    // The time of the curve grows with its parameter: halve the range of the parameter until its
    // time meets the progress.
    let low = 0;
    let high = 1;
    for (let step = 0; step < BEZIER_STEPS; step += 1) {
      const middle = (low + high) / 2;
      const isEarly = getBezierPoint({ first: x1, second: x2, t: middle }) < progress;
      if (isEarly) low = middle;
      else high = middle;
    }
    return getBezierPoint({ first: y1, second: y2, t: (low + high) / 2 });
  };
}

/**
 * The linear easing: the way made follows the time spent.
 *
 * @param {number} progress The share of the time spent.
 * @returns {number} The same share, clamped to 0 and 1.
 */
export function linear(progress) {
  if (!(progress > 0)) return 0;
  return Math.min(progress, 1);
}

/**
 * @typedef {object} InterpolateParams
 * @property {readonly number[]} range The value at the start, then at the end.
 * @property {number} progress The share of the way made.
 */

/**
 * Finds the value at a share of the way between two values.
 *
 * @param {InterpolateParams} params
 * @returns {number} The value.
 * @example
 * interpolate({ range: [1, 0.2], progress: 0.5 }); // 0.6
 */
export function interpolate({ range, progress }) {
  const [start, end] = range;
  return start + (end - start) * progress;
}
