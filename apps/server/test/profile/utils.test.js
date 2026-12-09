import { describe, expect, it } from 'vitest';
import { isPseudoTakenError, normalizePseudo } from '../../src/profile/utils.js';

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

describe('isPseudoTakenError', () => {
  it('recognizes the error of a pseudo that another profile has', () => {
    const error = new Error(
      'D1_ERROR: UNIQUE constraint failed: profile.pseudo: SQLITE_CONSTRAINT'
    );

    expect(isPseudoTakenError(error)).toBe(true);
  });

  it.each([
    ['another unique column', new Error('UNIQUE constraint failed: profile.user_id')],
    ['another error', new Error('D1 is down')],
    ['a value that is not an error', 'UNIQUE constraint failed: profile.pseudo'],
    ['nothing', undefined],
  ])('refuses %s', (_case, error) => {
    expect(isPseudoTakenError(error)).toBe(false);
  });
});
