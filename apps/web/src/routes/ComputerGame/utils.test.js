import { describe, expect, it } from 'vitest';
import { readComputerGameSettings } from './utils.js';

describe('readComputerGameSettings', () => {
  it.each([[{ level: 1, playerColor: 'white' }], [{ level: 8, playerColor: 'black' }]])(
    'keeps the settings %o',
    (state) => {
      expect(readComputerGameSettings(state)).toEqual(state);
    }
  );

  it('keeps the settings alone, without the other keys of the state', () => {
    expect(readComputerGameSettings({ level: 3, playerColor: 'black', extra: true })).toEqual({
      level: 3,
      playerColor: 'black',
    });
  });

  it.each([
    ['no state', undefined],
    ['null', null],
    ['a string', 'level 6'],
    ['an empty object', {}],
    ['level 0', { level: 0, playerColor: 'white' }],
    ['level 9', { level: 9, playerColor: 'white' }],
    ['a level as text', { level: '6', playerColor: 'white' }],
    ['a fractional level', { level: 4.5, playerColor: 'white' }],
    ['NaN', { level: Number.NaN, playerColor: 'white' }],
    ['no color', { level: 2 }],
    ['a color in capitals', { level: 2, playerColor: 'Black' }],
    ['the choice left to chance', { level: 2, playerColor: 'random' }],
    ['an inherited key', { level: 2, playerColor: 'toString' }],
  ])('reads no settings from %s', (_case, state) => {
    expect(readComputerGameSettings(state)).toBeNull();
  });
});
