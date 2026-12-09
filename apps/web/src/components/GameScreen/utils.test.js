import { describe, expect, it } from 'vitest';
import { getLocalEnding } from '../../game/sources/local/utils.js';
import {
  BEFORE_PROMOTION,
  FOOLS_MATE,
  REPETITION,
  STALEMATE,
  playGame,
} from '../../game/test-utils.js';
import { SQUARE_ACTIONS } from './constants.js';
import { getBottomColor, getEndingEffects, getSquareAction } from './utils.js';

describe('getBottomColor', () => {
  it.each([
    ['white', 'white', false, false, 'white'],
    ['black', 'white', false, false, 'white'],
    ['black', 'white', false, true, 'black'],
    ['white', 'white', true, false, 'white'],
    ['black', 'white', true, false, 'black'],
    ['black', 'white', true, true, 'white'],
    ['white', 'black', false, false, 'black'],
    ['white', 'black', false, true, 'white'],
    ['white', 'black', true, false, 'white'],
  ])(
    'shows %s to play, seen from %s, flipping each turn: %s, flipped: %s, from %s',
    (turn, perspective, flipsEachTurn, isFlipped, bottom) => {
      expect(getBottomColor({ turn, perspective, flipsEachTurn, isFlipped })).toBe(bottom);
    }
  );

  it.each([
    ['a value that is not a color', 'red'],
    ['undefined', undefined],
    ['null', null],
  ])('shows white at the bottom for a perspective that is %s', (_case, perspective) => {
    expect(
      getBottomColor({ turn: 'black', perspective, flipsEachTurn: false, isFlipped: false })
    ).toBe('white');
  });
});

describe('getSquareAction', () => {
  const start = playGame().view;

  it('selects a piece of the side that plays and that can move', () => {
    expect(
      getSquareAction({ view: start, playableColor: 'white', selectedSquare: null, square: 'g1' })
    ).toEqual({ type: SQUARE_ACTIONS.select, square: 'g1' });
  });

  it('moves the selected piece to one of its targets', () => {
    expect(
      getSquareAction({ view: start, playableColor: 'white', selectedSquare: 'g1', square: 'f3' })
    ).toEqual({ type: SQUARE_ACTIONS.move, from: 'g1', to: 'f3', isPromotion: false });
  });

  it('tells a pawn move to the last rank as a promotion', () => {
    const { view } = playGame(BEFORE_PROMOTION);

    expect(
      getSquareAction({ view, playableColor: 'white', selectedSquare: 'b7', square: 'a8' })
    ).toEqual({ type: SQUARE_ACTIONS.move, from: 'b7', to: 'a8', isPromotion: true });
  });

  it('selects another piece of the same side', () => {
    expect(
      getSquareAction({ view: start, playableColor: 'white', selectedSquare: 'g1', square: 'e2' })
    ).toEqual({ type: SQUARE_ACTIONS.select, square: 'e2' });
  });

  it.each([
    ['the selected piece again', 'g1', 'g1'],
    ['an empty square it cannot reach', 'g1', 'e5'],
    ['a piece of the other side', 'g1', 'e7'],
    ['a piece of its side that cannot move', null, 'e1'],
    ['an empty square, without selection', null, 'e4'],
    ['a value that is not a square', null, 'z9'],
    ['a key of the prototype', null, 'constructor'],
  ])('clears the selection on %s', (_case, selectedSquare, square) => {
    expect(
      getSquareAction({ view: start, playableColor: 'white', selectedSquare, square })
    ).toEqual({
      type: SQUARE_ACTIONS.clear,
    });
  });

  it('does nothing while no side may move', () => {
    expect(
      getSquareAction({ view: start, playableColor: null, selectedSquare: 'g1', square: 'f3' })
    ).toEqual({ type: SQUARE_ACTIONS.none });
  });
});

describe('getEndingEffects', () => {
  it('shows nothing while the game goes on', () => {
    expect(getEndingEffects({ view: playGame().view, ending: null })).toEqual({
      fallenKingColor: null,
      areKingsLit: false,
      isGlowing: false,
    });
  });

  it('tips the mated king over and makes the board glow', () => {
    const { view } = playGame(FOOLS_MATE);

    expect(getEndingEffects({ view, ending: getLocalEnding(view) })).toEqual({
      fallenKingColor: 'white',
      areKingsLit: false,
      isGlowing: true,
    });
  });

  it.each([
    ['a stalemate', STALEMATE],
    ['a draw', REPETITION],
  ])('lights both kings on %s', (_case, moves) => {
    const { view } = playGame(moves);

    expect(getEndingEffects({ view, ending: getLocalEnding(view) })).toEqual({
      fallenKingColor: null,
      areKingsLit: true,
      isGlowing: false,
    });
  });
});
