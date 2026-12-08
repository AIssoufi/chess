/** What choosing a square of the board does, as `getSquareAction` tells it. */
export const SQUARE_ACTIONS = Object.freeze({
  move: 'move',
  select: 'select',
  clear: 'clear',
  none: 'none',
});

/** What screen readers call the column of the board and its player strips. */
export const BOARD_SECTION_LABEL = 'Plateau';

/** What separates the parts of a caption, such as `Partie locale · Sans limite`. */
export const CAPTION_SEPARATOR = ' · ';
