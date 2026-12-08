import { describe, expect, it } from 'vitest';
import { readComputerGameSettings } from './utils.js';

describe('readComputerGameSettings', () => {
  it.each([[{ level: 1, playerColor: 'white' }], [{ level: 8, playerColor: 'black' }]])(
    'keeps the settings %o',
    (state) => {
      expect(readComputerGameSettings(state)).toEqual(state);
    }
  );

  it.each([
    ['no state', undefined],
    ['null', null],
    ['a string', 'level 6'],
    ['an empty object', {}],
  ])('falls back on level 4 and white for %s', (_case, state) => {
    expect(readComputerGameSettings(state)).toEqual({ level: 4, playerColor: 'white' });
  });

  it.each([
    ['level 0', 0],
    ['level 9', 9],
    ['a level as text', '6'],
    ['a fractional level', 4.5],
    ['NaN', Number.NaN],
  ])('falls back on level 4 for %s, and keeps the color', (_case, level) => {
    expect(readComputerGameSettings({ level, playerColor: 'black' })).toEqual({
      level: 4,
      playerColor: 'black',
    });
  });

  it.each([
    ['a color in capitals', 'Black'],
    ['the choice left to chance', 'random'],
    ['an inherited key', 'toString'],
  ])('falls back on white for %s, and keeps the level', (_case, playerColor) => {
    expect(readComputerGameSettings({ level: 2, playerColor })).toEqual({
      level: 2,
      playerColor: 'white',
    });
  });
});
