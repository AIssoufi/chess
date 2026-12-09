import { interpolate } from './easing.js';

/**
 * @typedef {object} ParticleTimeParams
 * @property {import('../types.js').Particle} particle The particle.
 * @property {number} nowMs The time of the frame, on the clock of `performance.now()`.
 */

/**
 * Tells whether a particle has ended its movement, so that the layer forgets it.
 *
 * @param {ParticleTimeParams} params
 * @returns {boolean} Whether its time is over; `true` for a particle whose times are not numbers.
 */
export function isParticleOver({ particle, nowMs }) {
  const endMs = particle.startMs + particle.durationMs;
  const isRunning = nowMs <= endMs;
  return !isRunning;
}

/**
 * Finds where a particle is and how it looks at a time: its center, scale, opacity and rotation
 * on the way from its start to its end, along its easing.
 *
 * @param {ParticleTimeParams} params
 * @returns {import('../types.js').ParticleFrame | null} The frame, or `null` before its start and
 *   after its end, when it shows nothing.
 * @example
 * getParticleFrame({ particle: shard, nowMs: shard.startMs }); // { x, y, scale: 1, opacity: 1, … }
 */
export function getParticleFrame({ particle, nowMs }) {
  const elapsedMs = nowMs - particle.startMs;
  const isMoving = elapsedMs >= 0 && elapsedMs <= particle.durationMs;
  if (!isMoving) return null;

  const progress = particle.easing(elapsedMs / particle.durationMs);
  return {
    x: interpolate({ range: [particle.from.x, particle.to.x], progress }),
    y: interpolate({ range: [particle.from.y, particle.to.y], progress }),
    scale: interpolate({ range: particle.scale, progress }),
    opacity: interpolate({ range: particle.opacity, progress }),
    rotation: interpolate({ range: particle.rotation, progress }),
  };
}
