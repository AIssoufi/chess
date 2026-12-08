/**
 * The keys of a radio group, after the ARIA authoring practices: the arrows move the choice to the
 * next or the previous option, round the ends, and Home and End to the first or the last one.
 */
export const CHOICE_KEYS = Object.freeze({
  next: Object.freeze(['ArrowRight', 'ArrowDown']),
  previous: Object.freeze(['ArrowLeft', 'ArrowUp']),
  first: 'Home',
  last: 'End',
});
