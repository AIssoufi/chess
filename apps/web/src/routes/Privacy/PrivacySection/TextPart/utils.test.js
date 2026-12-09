import { describe, expect, it } from 'vitest';
import { readTextPart } from './utils.js';

describe('readTextPart', () => {
  it('reads a string as plain text', () => {
    expect(readTextPart('Sans compte, aucun cookie.')).toEqual({
      kind: 'text',
      text: 'Sans compte, aucun cookie.',
    });
  });

  it('reads a text with a `to` as a link to a screen of the app', () => {
    expect(readTextPart({ text: 'Paramètres', to: '/parametres' })).toEqual({
      kind: 'route',
      text: 'Paramètres',
      target: '/parametres',
    });
  });

  it('reads a text with an `href` as a link outside the app', () => {
    expect(readTextPart({ text: 'contact@issoufi.fr', href: 'mailto:contact@issoufi.fr' })).toEqual(
      { kind: 'external', text: 'contact@issoufi.fr', target: 'mailto:contact@issoufi.fr' }
    );
  });

  it('prefers the screen of the app when a piece gives both a `to` and an `href`', () => {
    expect(readTextPart({ text: 'Paramètres', to: '/parametres', href: 'https://x.fr' })).toEqual({
      kind: 'route',
      text: 'Paramètres',
      target: '/parametres',
    });
  });

  it.each([
    ['without a target', { text: 'Paramètres' }],
    ['with empty targets', { text: 'Paramètres', to: '', href: '' }],
    ['with targets that are not strings', { text: 'Paramètres', to: 1, href: null }],
  ])('keeps the text of a link %s, as plain text', (_case, part) => {
    expect(readTextPart(part)).toEqual({ kind: 'text', text: 'Paramètres' });
  });

  it.each([
    ['an empty string', ''],
    ['undefined', undefined],
    ['null', null],
    ['a number', 42],
    ['an array', ['Paramètres']],
    ['a link without a text', { to: '/parametres' }],
    ['a link with an empty text', { text: '', href: 'mailto:contact@issoufi.fr' }],
    ['a link whose text is not a string', { text: 7, to: '/parametres' }],
  ])('gives nothing for %s', (_case, part) => {
    expect(readTextPart(part)).toBeNull();
  });
});
