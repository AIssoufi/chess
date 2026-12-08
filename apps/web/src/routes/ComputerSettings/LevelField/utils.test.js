import { describe, expect, it } from 'vitest';
import { buildLevelOptions } from './utils.js';

describe('buildLevelOptions', () => {
  it('gives each of the 8 levels a tile with its number, named after the level', () => {
    const options = buildLevelOptions();

    expect(options).toHaveLength(8);
    expect(options[0]).toEqual({ id: '1', main: '1', label: 'Niveau 1, Débutant' });
    expect(options[3]).toEqual({ id: '4', main: '4', label: 'Niveau 4, Joueur de club' });
    expect(options[7]).toEqual({ id: '8', main: '8', label: 'Niveau 8, Grand maître' });
  });
});
