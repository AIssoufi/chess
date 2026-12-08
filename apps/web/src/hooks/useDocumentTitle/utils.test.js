import { describe, expect, it } from 'vitest';
import { formatDocumentTitle } from './utils.js';

describe('formatDocumentTitle', () => {
  it('writes the name of the screen, then the title of the site', () => {
    expect(formatDocumentTitle('Partie locale')).toBe("Partie locale · Jeu d'échecs");
  });

  it('gives the title of the site alone for the home screen', () => {
    expect(formatDocumentTitle()).toBe("Jeu d'échecs");
  });

  it('trims the spaces around the name', () => {
    expect(formatDocumentTitle('  Page introuvable ')).toBe("Page introuvable · Jeu d'échecs");
  });

  it('keeps a name of a single character', () => {
    expect(formatDocumentTitle('A')).toBe("A · Jeu d'échecs");
  });

  it.each(['', ' ', '\t\n'])('gives the title of the site alone for the name %j', (name) => {
    expect(formatDocumentTitle(name)).toBe("Jeu d'échecs");
  });

  it.each([null, undefined, 0, 42, Number.NaN, true, {}, ['Partie locale']])(
    'gives the title of the site alone for %j, which is not a name',
    (value) => {
      expect(formatDocumentTitle(value)).toBe("Jeu d'échecs");
    }
  );
});
