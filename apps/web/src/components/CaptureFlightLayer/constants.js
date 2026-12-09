import { STANDARD_EASING } from '../../design-system/motion/constants.js';

/**
 * The flight of a piece taken, from its square to its place in the reserve of the player who took
 * it (docs/design/system/README.md, Animations: « Capture · 600 ms », then « the piece flies to
 * the player's reserve »), on the easing of the design system. It leaves with the shards of the
 * capture (deviations #407 and #408).
 */
export const CAPTURE_FLIGHT = Object.freeze({ durationMs: 600, easing: STANDARD_EASING });
