/**
 * How far a pointer may move, in pixels, from where it pressed a piece, and still click it rather
 * than drag it, so that the shaking hand of a tap never drags.
 */
export const PIECE_DRAG_SLOP_PX = 8;

/**
 * The CSS property that carries a dragged piece under the pointer: the individual `translate`,
 * which adds to the `transform` that lifts a selected piece rather than replacing it, and which
 * no transition of Board.css follows.
 */
export const DRAG_TRANSLATE_PROPERTY = 'translate';

/**
 * The shake of a piece dropped on a square it cannot reach (Board component of the design
 * system): 200 ms of swings, 6 px to each side, before it slides back to its square.
 */
export const SHAKE_ANIMATION = Object.freeze({ durationMs: 200, amplitudePx: 6, swingCount: 4 });

/** The sides of the swings of a shake, in turn: right, then left. */
export const SWING_DIRECTIONS = Object.freeze([1, -1]);

/** The button of a mouse, or the contact of a finger or a pen, that drags a piece. */
export const MAIN_BUTTON = 0;
