import { describe, expect, it } from 'vitest';
import { areSettings } from '../../src/settings/utils.js';

describe('areSettings', () => {
  it.each([
    ['no setting', {}],
    ['one setting', { theme: 'system' }],
    [
      'every setting',
      {
        theme: 'dark',
        showsCoordinates: false,
        showsLegalMoves: false,
        autoQueen: true,
        flipsBoardInLocalGame: true,
        reducesMotion: true,
      },
    ],
  ])('accepts %s', (_case, value) => {
    expect(areSettings(value)).toBe(true);
  });

  it.each([
    ['undefined', undefined],
    ['null', null],
    ['an array', []],
    ['a string', 'theme'],
    ['a number', 1],
    ['an unknown setting', { sounds: true }],
    ['the name of a setting in another case', { Theme: 'light' }],
    ['an unknown theme', { theme: 'sepia' }],
    ['a theme in another case', { theme: 'Light' }],
    ['a theme that is a boolean', { theme: true }],
    ['a switch that is a string', { autoQueen: 'true' }],
    ['a switch that is a number', { autoQueen: 1 }],
    ['a value that is null', { autoQueen: null }],
    ['a value that is an object', { theme: { dark: true } }],
    ['a name that every object has', { constructor: true }],
    ['the prototype of an object', JSON.parse('{ "__proto__": true }')],
    ['one bad setting among good ones', { theme: 'light', autoQueen: true, reducesMotion: 'no' }],
  ])('refuses %s', (_case, value) => {
    expect(areSettings(value)).toBe(false);
  });
});
