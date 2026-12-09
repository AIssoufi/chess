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

  it('goes from the beginner at 500 Elo to the grandmaster at 2,500 Elo', () => {
    expect(COMPUTER_LEVELS[0]).toMatchObject({ name: 'Débutant', elo: 500 });
    expect(COMPUTER_LEVELS.slice(4).map(({ elo }) => elo)).toEqual([1600, 1900, 2200, 2500]);
    expect(COMPUTER_LEVELS.at(-1)).toMatchObject({ name: 'Grand maître', elo: 2500 });
  });

  it('gives levels 1 to 4 their measured rating, rounded to the hundred and below level 5', () => {
    const measured = COMPUTER_LEVELS.slice(0, 4).map(({ elo }) => elo);

    expect(measured).toEqual([500, 800, 1000, 1300]);
    for (const elo of measured) expect(elo % 100).toBe(0);
    expect(Math.max(...measured)).toBeLessThan(COMPUTER_LEVELS[4].elo);
  });

  it('gives each level a higher rating than the one before', () => {
    const ratings = COMPUTER_LEVELS.map(({ elo }) => elo);

    for (let index = 1; index < ratings.length; index += 1) {
      expect(ratings[index]).toBeGreaterThan(ratings[index - 1]);
    }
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
