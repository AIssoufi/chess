/**
 * The shapes that the particle layer draws and moves.
 */

/**
 * @typedef {object} Point
 * @property {number} x From the left of the layer, in CSS pixels.
 * @property {number} y From the top of the layer, in CSS pixels.
 */

/**
 * One shard, ring or confetto of the layer, which moves from one place to another over its time.
 *
 * @typedef {object} Particle
 * @property {'rectangle' | 'ring'} shape What it looks like: one of `PARTICLE_SHAPES`.
 * @property {string} color Its color, as a token of the theme gives it; the layer draws nothing of
 *   a particle without one.
 * @property {number} startMs When it starts to move, on the clock of `performance.now()`; it shows
 *   nothing before.
 * @property {number} durationMs How long it moves, after which it is gone.
 * @property {(progress: number) => number} easing The curve of its movement, from the share of
 *   its time spent to the share of the way made.
 * @property {Point} from Its center when it starts.
 * @property {Point} to Its center when it ends.
 * @property {number} width Its width, or the outer diameter of a ring, in CSS pixels.
 * @property {number} height Its height, in CSS pixels; a ring ignores it.
 * @property {number} cornerRadius The radius of the corners of a rectangle, in CSS pixels.
 * @property {number} lineWidth The width of the line of a ring, in CSS pixels.
 * @property {readonly number[]} scale Its scale when it starts, then when it ends.
 * @property {readonly number[]} opacity Its opacity when it starts, then when it ends.
 * @property {readonly number[]} rotation Its rotation when it starts, then when it ends, in
 *   radians.
 */

/**
 * Where a particle is and how it looks at one time.
 *
 * @typedef {object} ParticleFrame
 * @property {number} x The left of its center, in CSS pixels from the left of the layer.
 * @property {number} y The top of its center, in CSS pixels from the top of the layer.
 * @property {number} scale Its scale.
 * @property {number} opacity Its opacity, from 0 to 1.
 * @property {number} rotation Its rotation, in radians.
 */

/**
 * The box of an element on the screen, as `getBoundingClientRect` measures it.
 *
 * @typedef {object} ScreenBox
 * @property {number} left From the left of the window, in CSS pixels.
 * @property {number} top From the top of the window, in CSS pixels.
 * @property {number} width Its width, in CSS pixels.
 * @property {number} height Its height, in CSS pixels.
 */

export {};
