import { DEFAULT_PIXEL_RATIO, FULL_TURN, PARTICLE_SHAPES } from '../constants.js';

/**
 * Reads how many pixels of the screen make one CSS pixel, so that the canvas stays sharp.
 *
 * @returns {number} The `devicePixelRatio` of the window, or 1 when it is not a positive number.
 */
export function readPixelRatio() {
  const ratio = window.devicePixelRatio;
  const isUsable = Number.isFinite(ratio) && ratio > 0;
  return isUsable ? ratio : DEFAULT_PIXEL_RATIO;
}

/**
 * @typedef {object} TokenColorsParams
 * @property {Element} element The element whose theme gives the colors, such as the canvas.
 * @property {readonly string[]} tokens The tokens to read, such as `'--brass'`.
 */

/**
 * Reads the colors of tokens of the theme where an element sits, since a canvas cannot draw with
 * a `var()`.
 *
 * @param {TokenColorsParams} params
 * @returns {Record<string, string>} The color of each token, an empty string for a token that the
 *   theme does not set.
 * @example
 * readTokenColors({ element: canvas, tokens: ['--brass'] }); // { '--brass': '#e3b448' }
 */
export function readTokenColors({ element, tokens }) {
  const style = window.getComputedStyle(element);
  return Object.fromEntries(tokens.map((token) => [token, style.getPropertyValue(token).trim()]));
}

/**
 * @typedef {object} CenterInLayerParams
 * @property {import('../types.js').ScreenBox} box The box of an element on the screen.
 * @property {import('../types.js').ScreenBox} layerBox The box of the layer on the screen.
 */

/**
 * Finds the center of an element in the layer, from the top left corner of the layer.
 *
 * @param {CenterInLayerParams} params
 * @returns {import('../types.js').Point} The center, in CSS pixels.
 * @example
 * getCenterInLayer({
 *   box: { left: 140, top: 90, width: 60, height: 60 },
 *   layerBox: { left: 40, top: 30, width: 800, height: 600 },
 * }); // { x: 130, y: 90 }
 */
export function getCenterInLayer({ box, layerBox }) {
  return {
    x: box.left - layerBox.left + box.width / 2,
    y: box.top - layerBox.top + box.height / 2,
  };
}

/**
 * @typedef {object} FitCanvasParams
 * @property {HTMLCanvasElement} canvas The canvas.
 * @property {CanvasRenderingContext2D} context Its context.
 * @property {number} pixelRatio The pixels of the screen for each CSS pixel.
 */

/**
 * Gives the canvas the pixels of its box on the screen, wipes it, and lets its context draw in
 * CSS pixels, so that each frame starts blank and sharp, even after the window was resized.
 *
 * @param {FitCanvasParams} params
 */
export function fitCanvas({ canvas, context, pixelRatio }) {
  const width = Math.round(canvas.clientWidth * pixelRatio);
  const height = Math.round(canvas.clientHeight * pixelRatio);
  const hasSize = canvas.width === width && canvas.height === height;
  if (hasSize) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, width, height);
  } else {
    // A new size wipes the canvas and resets its context.
    canvas.width = width;
    canvas.height = height;
  }
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
}

/**
 * @typedef {object} DrawParticleParams
 * @property {CanvasRenderingContext2D} context The context of the canvas, drawing in CSS pixels.
 * @property {import('../types.js').Particle} particle The particle.
 * @property {import('../types.js').ParticleFrame} frame Where it is and how it looks now.
 */

/**
 * Draws a particle where its frame puts it: a filled rectangle with rounded corners, or a ring.
 * A particle without a color draws nothing.
 *
 * @param {DrawParticleParams} params
 */
export function drawParticle({ context, particle, frame }) {
  if (!particle.color) return;
  context.save();
  context.globalAlpha = frame.opacity;
  context.translate(frame.x, frame.y);
  context.rotate(frame.rotation);
  context.scale(frame.scale, frame.scale);
  context.beginPath();
  if (particle.shape === PARTICLE_SHAPES.ring) {
    context.strokeStyle = particle.color;
    context.lineWidth = particle.lineWidth;
    // The line is centered on the circle, so that the ring is as wide as its square; a negative
    // radius would throw.
    const radius = Math.max(0, (particle.width - particle.lineWidth) / 2);
    context.arc(0, 0, radius, 0, FULL_TURN);
    context.stroke();
  } else {
    const { width, height, cornerRadius } = particle;
    context.fillStyle = particle.color;
    // Firefox before 112 and Safari before 16 draw no rounded rectangle: a plain one then.
    if (typeof context.roundRect === 'function') {
      context.roundRect(-width / 2, -height / 2, width, height, cornerRadius);
    } else {
      context.rect(-width / 2, -height / 2, width, height);
    }
    context.fill();
  }
  context.restore();
}
