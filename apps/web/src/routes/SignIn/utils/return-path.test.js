import { describe, expect, it } from 'vitest';
import { readReturnPath } from './return-path.js';

describe('readReturnPath', () => {
  it('gives the history to the visitor that it sent', () => {
    expect(readReturnPath({ returnPath: '/profil/historique' })).toBe('/profil/historique');
  });

  it.each([
    [undefined],
    [null],
    ['/profil/historique'],
    [{}],
    [{ returnPath: null }],
    [{ returnPath: 42 }],
    [{ returnPath: '/parametres' }],
    [{ returnPath: '//exemple.fr/profil/historique' }],
    [{ returnPath: 'https://exemple.fr' }],
  ])('leads home for %o', (state) => {
    expect(readReturnPath(state)).toBe('/');
  });
});
