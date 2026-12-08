import { describe, expect, it } from 'vitest';
import { ENGINE_LEVELS } from '../../engine/levels.js';
import { NBSP } from '../labels/constants.js';
import { COMPUTER_LEVELS, DEFAULT_COMPUTER_LEVEL } from './constants.js';
import { formatElo, formatLevel, getComputerLevel, isComputerLevel } from './utils.js';

/** The narrow no-break space that French puts between the groups of digits of a number. */
const NARROW_NBSP = String.fromCodePoint(0x202f);

/** Values that are not the number of a level. */
const NOT_LEVELS = Object.freeze([
  ['zero', 0],
  ['the level after the last one', 9],
  ['a negative level', -1],
  ['a fractional level', 4.5],
  ['NaN', Number.NaN],
  ['Infinity', Number.POSITIVE_INFINITY],
  ['a level as a string', '4'],
  ['an object', { level: 4 }],
  ['undefined', undefined],
  ['null', null],
]);

describe('COMPUTER_LEVELS', () => {
  it('names as many levels as the engine sets, numbered from 1', () => {
    expect(COMPUTER_LEVELS).toHaveLength(ENGINE_LEVELS.length);
    expect(COMPUTER_LEVELS.map(({ level }) => level)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('goes from the beginner at 400 Elo to the grandmaster at 2,500', () => {
    expect(COMPUTER_LEVELS[0]).toMatchObject({ name: 'Débutant', elo: 400 });
    expect(COMPUTER_LEVELS.at(-1)).toMatchObject({ name: 'Grand maître', elo: 2500 });
  });

  it('chooses the club player of the artboard by default', () => {
    expect(getComputerLevel(DEFAULT_COMPUTER_LEVEL)).toMatchObject({
      name: 'Joueur de club',
      elo: 1300,
    });
  });
});

describe('isComputerLevel', () => {
  it.each([1, 4, 8])('accepts level %i', (level) => {
    expect(isComputerLevel(level)).toBe(true);
  });

  it.each(NOT_LEVELS)('refuses %s', (_case, value) => {
    expect(isComputerLevel(value)).toBe(false);
  });
});

describe('getComputerLevel', () => {
  it('gives the first and the last level', () => {
    expect(getComputerLevel(1)).toBe(COMPUTER_LEVELS[0]);
    expect(getComputerLevel(8)).toBe(COMPUTER_LEVELS[7]);
  });

  it.each(NOT_LEVELS)('gives no level for %s', (_case, value) => {
    expect(getComputerLevel(value)).toBeNull();
  });
});

describe('formatLevel', () => {
  it('writes the level after the name of the computer', () => {
    expect(formatLevel(4)).toBe('niveau 4');
  });
});

describe('formatElo', () => {
  it('groups the thousands as French does', () => {
    expect(formatElo(1300)).toBe(`environ 1${NARROW_NBSP}300${NBSP}Elo`);
  });

  it('writes a rating under a thousand as it is', () => {
    expect(formatElo(400)).toBe(`environ 400${NBSP}Elo`);
  });
});
