import { describe, expect, it } from 'vitest';
import { GAME_OUTCOMES } from '../constants.js';
import { REPETITION, STALEMATE, playGame } from '../test-utils.js';
import { countTurns, getDrawEnding } from './utils.js';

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
