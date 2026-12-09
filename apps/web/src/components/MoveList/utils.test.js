import { describe, expect, it } from 'vitest';
import {
  getKeyStep,
  getMovePlacement,
  getMoveTurns,
  getScrollTopToShow,
  getShownPly,
  getStepPly,
} from './utils.js';

const E4 = Object.freeze({ ply: 1, notation: 'e4' });
const E5 = Object.freeze({ ply: 2, notation: 'e5' });
const NF3 = Object.freeze({ ply: 3, notation: 'Cf3' });

describe('getMoveTurns', () => {
  it('pairs the moves by turn, white first', () => {
    expect(getMoveTurns([E4, E5, NF3])).toEqual([
      { number: 1, white: E4, black: E5 },
      { number: 2, white: NF3, black: null },
    ]);
  });

  it('gives one full turn for two moves', () => {
    expect(getMoveTurns([E4, E5])).toEqual([{ number: 1, white: E4, black: E5 }]);
  });

  it('gives no turn without moves', () => {
    expect(getMoveTurns([])).toEqual([]);
  });
});

describe('getShownPly', () => {
  it('shows a move of the game, the first and the last included', () => {
    expect(getShownPly({ ply: 1, moveCount: 5 })).toBe(1);
    expect(getShownPly({ ply: 3, moveCount: 5 })).toBe(3);
    expect(getShownPly({ ply: 5, moveCount: 5 })).toBe(5);
  });

  it.each([
    ['past the last move', 6],
    ['before the first move', 0],
    ['negative', -1],
    ['not whole', 2.5],
    ['not a number', Number.NaN],
    ['a string', '2'],
    ['missing', undefined],
    ['null', null],
  ])('shows the last move for a number %s', (_, ply) => {
    expect(getShownPly({ ply, moveCount: 5 })).toBe(5);
  });

  it('shows no move for a game without moves or a bad count', () => {
    expect(getShownPly({ ply: 1, moveCount: 0 })).toBe(0);
    expect(getShownPly({ ply: 1, moveCount: -2 })).toBe(0);
    expect(getShownPly({ ply: 1, moveCount: Number.NaN })).toBe(0);
    expect(getShownPly({ ply: 1, moveCount: undefined })).toBe(0);
  });
});

describe('getStepPly', () => {
  it.each([
    ['first', 1],
    ['previous', 2],
    ['next', 4],
    ['last', 5],
    ['previousTurn', 1],
    ['nextTurn', 5],
  ])('takes the step %s from the third of five moves', (step, expected) => {
    expect(getStepPly({ ply: 3, moveCount: 5, step })).toBe(expected);
  });

  it('stops at the first move and at the last one', () => {
    expect(getStepPly({ ply: 1, moveCount: 5, step: 'previous' })).toBe(1);
    expect(getStepPly({ ply: 2, moveCount: 5, step: 'previousTurn' })).toBe(1);
    expect(getStepPly({ ply: 5, moveCount: 5, step: 'next' })).toBe(5);
    expect(getStepPly({ ply: 4, moveCount: 5, step: 'nextTurn' })).toBe(5);
  });

  it('stays on the move shown for an unknown step', () => {
    expect(getStepPly({ ply: 3, moveCount: 5, step: 'toString' })).toBe(3);
    expect(getStepPly({ ply: 3, moveCount: 5, step: undefined })).toBe(3);
  });

  it('steps from the last move for a move that the game lacks', () => {
    expect(getStepPly({ ply: 9, moveCount: 5, step: 'previous' })).toBe(4);
    expect(getStepPly({ ply: undefined, moveCount: 5, step: 'next' })).toBe(5);
  });

  it('gives no move for a game without moves', () => {
    expect(getStepPly({ ply: 0, moveCount: 0, step: 'first' })).toBe(0);
    expect(getStepPly({ ply: 1, moveCount: 0, step: 'next' })).toBe(0);
  });
});

describe('getKeyStep', () => {
  it.each([
    ['ArrowLeft', 'previous'],
    ['ArrowRight', 'next'],
    ['ArrowUp', 'previousTurn'],
    ['ArrowDown', 'nextTurn'],
    ['Home', 'first'],
    ['End', 'last'],
  ])('takes %s as the step %s', (key, step) => {
    expect(getKeyStep({ key })).toBe(step);
  });

  it.each(['altKey', 'ctrlKey', 'metaKey'])(
    'leaves a key held with %s to the browser',
    (modifier) => {
      expect(getKeyStep({ key: 'ArrowLeft', [modifier]: true })).toBeNull();
    }
  );

  it('keeps a step with Shift, which makes no shortcut', () => {
    expect(getKeyStep({ key: 'End', shiftKey: true })).toBe('last');
  });

  it('takes no step for another key or a bad event', () => {
    expect(getKeyStep({ key: 'Enter' })).toBeNull();
    expect(getKeyStep({ key: 'toString' })).toBeNull();
    expect(getKeyStep({ key: undefined })).toBeNull();
    expect(getKeyStep(undefined)).toBeNull();
  });
});

describe('getScrollTopToShow', () => {
  const VIEW = Object.freeze({ scrollTop: 200, viewHeight: 300, margin: 4 });

  it('keeps the scroll when the move is in sight with its room', () => {
    expect(getScrollTopToShow({ ...VIEW, itemTop: 204, itemBottom: 240 })).toBe(200);
    expect(getScrollTopToShow({ ...VIEW, itemTop: 400, itemBottom: 496 })).toBe(200);
  });

  it('scrolls up to a move above the view, with its room', () => {
    expect(getScrollTopToShow({ ...VIEW, itemTop: 40, itemBottom: 76 })).toBe(36);
    expect(getScrollTopToShow({ ...VIEW, itemTop: 203, itemBottom: 239 })).toBe(199);
  });

  it('scrolls down to a move below the view, with its room', () => {
    expect(getScrollTopToShow({ ...VIEW, itemTop: 600, itemBottom: 636 })).toBe(340);
    expect(getScrollTopToShow({ ...VIEW, itemTop: 460, itemBottom: 497 })).toBe(201);
  });

  it('never scrolls above the top of the list', () => {
    expect(getScrollTopToShow({ ...VIEW, itemTop: 2, itemBottom: 38 })).toBe(0);
  });

  it('keeps no room without a margin', () => {
    expect(
      getScrollTopToShow({ scrollTop: 200, viewHeight: 300, itemTop: 40, itemBottom: 76 })
    ).toBe(40);
  });

  it('keeps the scroll for a bad measure, and starts at the top without one', () => {
    expect(getScrollTopToShow({ ...VIEW, itemTop: Number.NaN, itemBottom: 76 })).toBe(200);
    expect(getScrollTopToShow({ ...VIEW, itemTop: 40, itemBottom: undefined })).toBe(200);
    expect(getScrollTopToShow({ ...VIEW, scrollTop: undefined, itemTop: 40, itemBottom: 76 })).toBe(
      0
    );
  });
});

describe('getMovePlacement', () => {
  it('places the list in its card without params', () => {
    expect(getMovePlacement()).toBe('card');
    expect(getMovePlacement({})).toBe('card');
  });

  it('places the list in the sheet, even when it is said to stand in the column too', () => {
    expect(getMovePlacement({ isInSheet: true })).toBe('sheet');
    expect(getMovePlacement({ isInSheet: true, isInColumn: true })).toBe('sheet');
  });

  it('places the list in the column of a phone held sideways', () => {
    expect(getMovePlacement({ isInColumn: true })).toBe('column');
    expect(getMovePlacement({ isInSheet: false, isInColumn: true })).toBe('column');
  });

  it.each([1, 'true', 'yes', {}, null, undefined, Number.NaN])(
    'counts only true, not %j, as a placement asked for',
    (value) => {
      expect(getMovePlacement({ isInSheet: value, isInColumn: value })).toBe('card');
    }
  );
});
