import { describe, expect, it } from 'vitest';
import { isPseudoTakenError, normalizePseudo, toPseudoKey } from '../../src/profile/utils.js';

describe('normalizePseudo', () => {
  it.each([
    ['Issoufi', 'Issoufi'],
    ['  Issoufi ', 'Issoufi'],
    ['Élodie', 'Élodie'],
    ['joueur_42', 'joueur_42'],
    ['jean-luc', 'jean-luc'],
    ['abc', 'abc'],
    ['a'.repeat(20), 'a'.repeat(20)],
    ['Ａｄａ', 'Ada'],
    ['ﬁsher', 'fisher'],
    ['Cafe\u0301', 'Café'],
  ])('keeps %j as %j', (value, pseudo) => {
    expect(normalizePseudo(value)).toBe(pseudo);
  });

  it.each([
    ['two characters', 'ab'],
    ['21 characters', 'a'.repeat(21)],
    ['a space inside', 'Adam Issoufi'],
    ['a Cyrillic letter', 'Аda'],
    ['a sign', 'adam!'],
    ['an emoji', 'adam♟'],
    ['spaces only', '   '],
    ['an empty string', ''],
  ])('refuses a pseudo with %s', (_case, value) => {
    expect(normalizePseudo(value)).toBeNull();
  });

  it.each([[null], [undefined], [42], [['Issoufi']], [{ pseudo: 'Issoufi' }], [Number.NaN]])(
    'refuses %j, which is not a string',
    (value) => {
      expect(normalizePseudo(value)).toBeNull();
    }
  );
});

describe('toPseudoKey', () => {
  it.each([
    ['Élodie', 'élodie'],
    ['ÉLODIE', 'élodie'],
    ['élodie', 'élodie'],
    ['ISSOUFI', 'issoufi'],
    ['ÀÇÈÎÔÙŸŒÆ', 'àçèîôùÿœæ'],
    ['ĞÜŞÖÇ', 'ğüşöç'],
    ['STRAẞE', 'straße'],
    ['Joueur_42', 'joueur_42'],
    ['JEAN-LUC', 'jean-luc'],
    ['007', '007'],
  ])('gives %j the key %j', (pseudo, key) => {
    expect(toPseudoKey(pseudo)).toBe(key);
  });

  it('keeps the accents, so that a pseudo without them is another one', () => {
    expect(toPseudoKey('Elodie')).not.toBe(toPseudoKey('Élodie'));
    expect(toPseudoKey('ELODIE')).toBe('elodie');
  });

  it('gives the dotted capital I its own key, apart from the I without a dot', () => {
    expect(toPseudoKey('İlker')).toBe('i\u0307lker');
    expect(toPseudoKey('İlker')).not.toBe(toPseudoKey('Ilker'));
  });

  it('gives an empty pseudo an empty key', () => {
    expect(toPseudoKey('')).toBe('');
  });
});

describe('isPseudoTakenError', () => {
  it.each([
    ['its key', 'D1_ERROR: UNIQUE constraint failed: profile.pseudo_key: SQLITE_CONSTRAINT'],
    ['its column', 'D1_ERROR: UNIQUE constraint failed: profile.pseudo: SQLITE_CONSTRAINT'],
    ['its column, at the end of the message', 'UNIQUE constraint failed: profile.pseudo'],
  ])('recognizes the error of a pseudo that another profile has, from %s', (_case, message) => {
    expect(isPseudoTakenError(new Error(message))).toBe(true);
  });

  it.each([
    ['another unique column', new Error('UNIQUE constraint failed: profile.user_id')],
    [
      'a column whose name starts like the pseudo',
      new Error('UNIQUE constraint failed: profile.pseudonym'),
    ],
    ['the pseudo of another table', new Error('UNIQUE constraint failed: player.pseudo')],
    ['a missing pseudo', new Error('NOT NULL constraint failed: profile.pseudo')],
    ['another error', new Error('D1 is down')],
    ['a value that is not an error', 'UNIQUE constraint failed: profile.pseudo'],
    ['nothing', undefined],
  ])('refuses %s', (_case, error) => {
    expect(isPseudoTakenError(error)).toBe(false);
  });
});
