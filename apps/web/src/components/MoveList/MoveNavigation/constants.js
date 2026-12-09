import { MOVE_STEPS } from '../constants.js';

/**
 * The buttons of the navigation through the moves, in their order, as the "Partie" and "Mobile
 * coups" artboards draw them, in every mode until the designer says otherwise (deviation #383):
 * each with its step, its name, which screen readers read, in French, and the path of its icon,
 * on a grid of 24.
 */
export const MOVE_NAVIGATION_BUTTONS = Object.freeze([
  Object.freeze({ step: MOVE_STEPS.first, label: 'Premier coup', icon: 'M18 6l-6 6 6 6M8 6v12' }),
  Object.freeze({ step: MOVE_STEPS.previous, label: 'Coup précédent', icon: 'M15 6l-6 6 6 6' }),
  Object.freeze({ step: MOVE_STEPS.next, label: 'Coup suivant', icon: 'M9 6l6 6-6 6' }),
  Object.freeze({ step: MOVE_STEPS.last, label: 'Dernier coup', icon: 'M6 6l6 6-6 6M16 6v12' }),
]);

/** The side of the icon of each button, in pixels, as the artboards draw it. */
export const MOVE_NAVIGATION_ICON_SIZE_PX = 20;
