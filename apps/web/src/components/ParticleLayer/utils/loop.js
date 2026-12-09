import { CONTEXT_TYPE, NO_FRAME } from '../constants.js';
import { drawParticle, fitCanvas, readPixelRatio } from './canvas.js';
import { getParticleFrame, isParticleOver } from './frames.js';

/**
 * @typedef {object} ParticleLoop
 * @property {(particles: readonly import('../types.js').Particle[]) => void} add Draws more
 *   particles, from the next frame on.
 * @property {() => void} clear Forgets every particle, stops the frames and wipes the canvas.
 */

/**
 * @typedef {object} ParticleLoopParams
 * @property {() => HTMLCanvasElement | null} getCanvas Gives the canvas to draw on, `null` once it
 *   is gone.
 */

/**
 * Reads the context of a canvas.
 *
 * @param {HTMLCanvasElement | null} canvas The canvas.
 * @returns {CanvasRenderingContext2D | null} Its context, `null` without a canvas or when the
 *   browser gives none.
 */
function readContext(canvas) {
  return canvas?.getContext(CONTEXT_TYPE) ?? null;
}

/**
 * Creates the loop that draws the particles of a canvas: one frame per frame of the screen while
 * a particle moves, each frame wiped and drawn again, and no frame at all once every particle is
 * gone, so that an idle layer costs nothing.
 *
 * @param {ParticleLoopParams} params
 * @returns {ParticleLoop} The loop.
 */
export function createParticleLoop({ getCanvas }) {
  let particles = [];
  let frameId = NO_FRAME;

  /** @param {number} nowMs The time of the frame, on the clock of `performance.now()`. */
  const drawFrame = (nowMs) => {
    frameId = NO_FRAME;
    const canvas = getCanvas();
    const context = readContext(canvas);
    if (!context) {
      particles = [];
      return;
    }
    fitCanvas({ canvas, context, pixelRatio: readPixelRatio() });
    particles = particles.filter((particle) => !isParticleOver({ particle, nowMs }));
    for (const particle of particles) {
      const frame = getParticleFrame({ particle, nowMs });
      if (frame) drawParticle({ context, particle, frame });
    }
    if (particles.length > 0) frameId = window.requestAnimationFrame(drawFrame);
  };

  return {
    add(newParticles) {
      const hasParticles = Array.isArray(newParticles) && newParticles.length > 0;
      if (!hasParticles) return;
      particles = [...particles, ...newParticles];
      if (frameId === NO_FRAME) frameId = window.requestAnimationFrame(drawFrame);
    },
    clear() {
      particles = [];
      if (frameId !== NO_FRAME) window.cancelAnimationFrame(frameId);
      frameId = NO_FRAME;
      const canvas = getCanvas();
      const context = readContext(canvas);
      if (context) fitCanvas({ canvas, context, pixelRatio: readPixelRatio() });
    },
  };
}
