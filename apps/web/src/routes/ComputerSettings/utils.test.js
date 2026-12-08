import { describe, expect, it, vi } from 'vitest';
import { resolvePlayerColor } from './utils.js';

describe('resolvePlayerColor', () => {
  it.each(['white', 'black'])(
    'keeps the color %s that the player chose, without a draw',
    (choice) => {
      const random = vi.fn(() => 0);

      expect(resolvePlayerColor({ choice, random })).toBe(choice);
      expect(random).not.toHaveBeenCalled();
    }
  );

  it.each([
    [0, 'white'],
    [0.4999, 'white'],
    [0.5, 'black'],
    [0.9999, 'black'],
  ])('draws white or black for a choice left to chance (draw %s)', (draw, color) => {
    expect(resolvePlayerColor({ choice: 'random', random: () => draw })).toBe(color);
  });

  it.each([
    ['no choice', undefined],
    ['null', null],
    ['a color in capitals', 'White'],
    ['a number', 1],
    ['an inherited key', 'toString'],
  ])('leaves the color to chance for %s', (_case, choice) => {
    expect(resolvePlayerColor({ choice, random: () => 0.7 })).toBe('black');
  });

  it('draws with Math.random by default, and survives no params', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.1);

    expect(resolvePlayerColor()).toBe('white');
    expect(resolvePlayerColor({ choice: 'random' })).toBe('white');

    vi.restoreAllMocks();
  });
});
