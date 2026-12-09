/**
 * The two levels of motion of the app, the values of `data-motion` on `<html>`: every effect, or
 * the 150 ms fades that replace them (docs/design/system/README.md, Animations).
 */
export const MOTIONS = Object.freeze({ full: 'full', reduced: 'reduced' });

/**
 * The attribute of `<html>` that tells the stylesheets and the animations of the app whether to
 * reduce the motion: the device or the setting « Réduire les animations » may ask for it.
 */
export const MOTION_ATTRIBUTE = 'data-motion';

/** The media query of a device that asks for reduced motion. */
export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/**
 * The easing of the design system (docs/design/system/README.md, Animations), quick to leave and
 * slow to arrive: the slide of a move and the flight of a piece taken follow it.
 */
export const STANDARD_EASING = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
