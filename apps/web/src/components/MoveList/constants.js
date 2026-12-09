/** The texts of the move list, in French: its title, and what it says before the first move. */
export const MOVE_LIST_TEXTS = Object.freeze({
  title: 'Coups',
  empty: 'Aucun coup joué',
});

/**
 * Where the list stands: in its card, in the side panel of a desktop; in the sheet of a phone,
 * which holds its title; or in the column of a phone held sideways (deviation #391).
 */
export const MOVE_PLACEMENTS = Object.freeze({
  card: 'card',
  sheet: 'sheet',
  column: 'column',
});

/** The classes of the list in each of its placements. */
export const MOVE_LIST_CLASS_NAMES = Object.freeze({
  [MOVE_PLACEMENTS.card]: 'ec-moves move-list__moves',
  [MOVE_PLACEMENTS.sheet]: 'ec-moves move-list__moves move-list__moves--sheet',
  [MOVE_PLACEMENTS.column]: 'ec-moves move-list__moves move-list__moves--column',
});

/** The number of the first move of a game, the first that the list can show. */
export const FIRST_PLY = 1;

/** The number of moves of a turn in the list: one of white, then one of black. */
export const MOVES_PER_TURN = 2;

/**
 * The steps that take the list from the move it shows to another one: the first or the last
 * move, the move before or after it, or the move of the same side one turn before or after it.
 */
export const MOVE_STEPS = Object.freeze({
  first: 'first',
  previous: 'previous',
  next: 'next',
  last: 'last',
  previousTurn: 'previousTurn',
  nextTurn: 'nextTurn',
});

/**
 * The step of each key of the list: the left and right arrows go through the moves one by one,
 * as the "Revoir" artboard says, the up and down arrows go up and down its rows, one turn
 * (deviation #386), and Home and End reach the first and the last move, which is the current
 * position.
 */
export const MOVE_STEP_KEYS = Object.freeze({
  ArrowLeft: MOVE_STEPS.previous,
  ArrowRight: MOVE_STEPS.next,
  ArrowUp: MOVE_STEPS.previousTurn,
  ArrowDown: MOVE_STEPS.nextTurn,
  Home: MOVE_STEPS.first,
  End: MOVE_STEPS.last,
});

/**
 * The room that the list keeps between the move it scrolls to and its edges, in pixels: the focus
 * ring of 2 px and its offset of 2 px.
 */
export const SCROLL_MARGIN_PX = 4;

/** The button of the move shown, the one that the list marks as current. */
export const SHOWN_MOVE_SELECTOR = '[aria-current="true"]';
