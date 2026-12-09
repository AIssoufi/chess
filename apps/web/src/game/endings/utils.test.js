import { describe, expect, it } from 'vitest';
import { GAME_OUTCOMES } from '../constants.js';
import { FOOLS_MATE, REPETITION, STALEMATE, playGame } from '../test-utils.js';
import { readAgreedDrawView, readResignationView } from '../view/utils.js';
import { countTurns, formatResignationMove, getDrawEnding, hasWinner } from './utils.js';

describe('countTurns', () => {
  it.each([
    ['no move', 0, 0],
    ['the first move of white', 1, 1],
    ['a move of each side', 2, 1],
    ['the next move of white', 3, 2],
    ["the fool's mate", 4, 2],
  ])('counts %s', (_case, count, turns) => {
    expect(countTurns(Array.from({ length: count }))).toBe(turns);
  });
});

describe('hasWinner', () => {
  it('finds a winner after a checkmate and after a resignation', () => {
    const { view } = playGame(['e2e4']);

    expect(hasWinner(playGame(FOOLS_MATE).view)).toBe(true);
    expect(hasWinner(readResignationView({ view, color: 'black' }))).toBe(true);
  });

  it('finds none while the game goes on, in check too, and after a draw', () => {
    const { view } = playGame(['e2e4']);

    expect(hasWinner(view)).toBe(false);
    expect(hasWinner(playGame(['e2e4', 'f7f6', 'd1h5']).view)).toBe(false);
    expect(hasWinner(playGame(STALEMATE).view)).toBe(false);
    expect(hasWinner(playGame(REPETITION).view)).toBe(false);
    expect(hasWinner(readAgreedDrawView(view))).toBe(false);
  });
});

describe('formatResignationMove', () => {
  it.each([
    ['before any move, with the only ordinal in er', 0, '1er'],
    ['before the reply of black to the first move', 1, '1er'],
    ['once each side has moved', 2, '2e'],
    ['before the reply of black to the second move', 3, '2e'],
    ['before the 27th move of white', 52, '27e'],
    ['before the 27th move of black', 53, '27e'],
    ['in a long game', 199, '100e'],
  ])('writes the move %s', (_case, count, ordinal) => {
    expect(formatResignationMove(Array.from({ length: count }))).toBe(ordinal);
  });
});

describe('getDrawEnding', () => {
  /**
   * Ends the starting position on a draw, as the rules would for a reason.
   *
   * @param {unknown} drawReason The reason of the draw.
   * @returns {import('../types.js').GameView} The view.
   */
  function drawnView(drawReason) {
    const { view } = playGame([]);
    return {
      ...view,
      isOver: true,
      outcome: { ...view.outcome, outcome: GAME_OUTCOMES.draw, drawReason },
    };
  }

  it('explains a stalemate with the side that cannot move', () => {
    expect(getDrawEnding(playGame(STALEMATE).view)).toEqual({
      title: 'Pat',
      subtitle: 'Les noirs n’ont plus de coup légal et ne sont pas en échec.',
      isWin: false,
    });
  });

  it('explains a threefold repetition', () => {
    expect(getDrawEnding(playGame(REPETITION).view)).toEqual({
      title: 'Nulle',
      subtitle: 'Position répétée trois fois.',
      isWin: false,
    });
  });

  it.each([
    ['fifty-move-rule', 'Cinquante coups sans prise ni mouvement de pion.'],
    ['insufficient-material', 'Matériel insuffisant pour mater.'],
    ['agreement', 'Partie nulle d’un commun accord.'],
  ])('explains a draw by %s', (drawReason, subtitle) => {
    expect(getDrawEnding(drawnView(drawReason))).toEqual({
      title: 'Nulle',
      subtitle,
      isWin: false,
    });
  });

  it.each([
    ['an unknown reason', 'unknown'],
    ['a key of the prototype', 'toString'],
    ['no reason', null],
  ])('leaves the subtitle empty for %s', (_case, drawReason) => {
    expect(getDrawEnding(drawnView(drawReason)).subtitle).toBe('');
  });
});
