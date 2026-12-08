import { describe, expect, it } from 'vitest';
import { getColorChoiceIndex, getKingClassName } from './utils.js';

describe('getColorChoiceIndex', () => {
  it.each([
    ['white', 0],
    ['random', 1],
    ['black', 2],
  ])('finds %s in the order of the artboard', (choice, index) => {
    expect(getColorChoiceIndex(choice)).toBe(index);
  });

  it.each([
    ['no choice', undefined],
    ['null', null],
    ['an unknown choice', 'red'],
    ['a choice in capitals', 'Black'],
    ['a number', 0],
  ])('falls back on the default choice, chance, for %s', (_case, choice) => {
    expect(getColorChoiceIndex(choice)).toBe(1);
  });
});

describe('getKingClassName', () => {
  it.each(['white', 'black'])('draws the king of %s in the colors of its pieces', (color) => {
    expect(getKingClassName(color)).toBe(`color-field__king ec-piece ec-piece--${color}`);
  });

  it.each([
    ['the choice left to chance', 'random'],
    ['no color', undefined],
    ['an inherited key', 'toString'],
  ])('draws no king for %s', (_case, color) => {
    expect(getKingClassName(color)).toBe('');
  });
});
