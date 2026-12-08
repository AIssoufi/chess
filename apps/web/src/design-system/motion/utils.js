import { MOTION_ATTRIBUTE, MOTIONS, REDUCED_MOTION_QUERY } from './constants.js';

/**
 * Tells whether the device asks for reduced motion.
 *
 * @returns {boolean} `true` when it matches `prefers-reduced-motion: reduce`; `false` otherwise,
 *   also when the browser has no `matchMedia`.
 */
export function readDeviceReducesMotion() {
  const canQuery = typeof window.matchMedia === 'function';
  return canQuery && window.matchMedia(REDUCED_MOTION_QUERY).matches === true;
}

/**
 * Sets the level of motion of the page, by setting `data-motion` on `<html>`, which the
 * stylesheets and the animations of the app read.
 *
 * @param {unknown} reducesMotion Whether to reduce the motion; only `true` reduces it.
 * @returns {'full' | 'reduced'} The level set.
 */
export function applyMotion(reducesMotion) {
  const motion = reducesMotion === true ? MOTIONS.reduced : MOTIONS.full;
  document.documentElement.setAttribute(MOTION_ATTRIBUTE, motion);
  return motion;
}

/**
 * Tells whether the page reduces its motion: the `data-motion` of `<html>`, or, before the app
 * sets it, the wish of the device.
 *
 * @returns {boolean} Whether every effect becomes a fade.
 */
export function isMotionReduced() {
  const motion = document.documentElement.getAttribute(MOTION_ATTRIBUTE);
  if (motion === MOTIONS.reduced) return true;
  if (motion === MOTIONS.full) return false;
  return readDeviceReducesMotion();
}
