import { describe, expect, it } from 'vitest';
import { readParagraphParts } from './utils.js';

describe('readParagraphParts', () => {
  it('gives a list of pieces as it is', () => {
    const paragraph = ['Voir les ', { text: 'Paramètres', to: '/parametres' }, '.'];

    expect(readParagraphParts(paragraph)).toBe(paragraph);
  });

  it('gives an empty list as it is', () => {
    expect(readParagraphParts([])).toEqual([]);
  });

  it('gives a lone string as the only piece', () => {
    expect(readParagraphParts('Sans compte, aucun cookie.')).toEqual([
      'Sans compte, aucun cookie.',
    ]);
  });

  it('keeps an empty string as an empty piece', () => {
    expect(readParagraphParts('')).toEqual(['']);
  });

  it.each([
    ['undefined', undefined],
    ['null', null],
    ['a number', 3],
    ['a link alone', { text: 'Paramètres', to: '/parametres' }],
  ])('gives no piece for %s', (_case, paragraph) => {
    expect(readParagraphParts(paragraph)).toEqual([]);
  });
});
