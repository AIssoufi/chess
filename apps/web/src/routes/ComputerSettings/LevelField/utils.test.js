import { describe, expect, it } from 'vitest';
import { NBSP } from '../../../game/labels/constants.js';
import { buildLevelOptions, describeLevel } from './utils.js';

/** The narrow no-break space that groups the digits of a rating in French. */
const NARROW_NBSP = String.fromCodePoint(0x202f);

describe('buildLevelOptions', () => {
  it('gives each of the 8 levels a tile with its number, named after the level', () => {
    const options = buildLevelOptions();

    expect(options).toHaveLength(8);
    expect(options[0]).toEqual({ id: '1', main: '1', label: 'Niveau 1, Débutant' });
    expect(options[3]).toEqual({ id: '4', main: '4', label: 'Niveau 4, Joueur de club' });
    expect(options[7]).toEqual({ id: '8', main: '8', label: 'Niveau 8, Grand maître' });
  });
});

describe('describeLevel', () => {
  it('names a level with its rating', () => {
    expect(describeLevel({ name: 'Confirmé', elo: 1600 })).toBe(
      `Confirmé, environ 1${NARROW_NBSP}600${NBSP}Elo`
    );
  });

  it.each([
    ['a rating not measured yet', null],
    ['no rating', undefined],
    ['NaN', Number.NaN],
    ['a rating as text', '1300'],
  ])('names a level alone for %s', (_case, elo) => {
    expect(describeLevel({ name: 'Joueur de club', elo })).toBe('Joueur de club');
  });

  it.each([
    ['no level', undefined],
    ['null', null],
    ['a level without a name', { elo: null }],
  ])('gives an empty name for %s', (_case, level) => {
    expect(describeLevel(level)).toBe('');
  });
});
