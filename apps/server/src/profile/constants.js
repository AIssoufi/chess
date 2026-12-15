/**
 * The characters a pseudo may hold, 3 to 20 of them, as the mockup bounds a pseudo (« 3 à 20
 * caractères »): Latin letters, accented or not, digits, `_` and `-`. Other alphabets are left out,
 * so that no pseudo copies another one with a look-alike letter, such as a Cyrillic `а`.
 */
export const PSEUDO_PATTERN = /^[\p{Script=Latin}0-9_-]{3,20}$/u;

/**
 * The Unicode form that a pseudo is written in before it is checked and kept, which turns the wide
 * letters of Asian keyboards into their ASCII letters and splits the ligatures, such as `ﬁ`.
 */
export const PSEUDO_NORMALIZATION_FORM = 'NFKC';

/**
 * The message of SQLite when a write gives a profile a pseudo that another one has, as D1 gives it:
 * `UNIQUE constraint failed: profile.pseudo_key: SQLITE_CONSTRAINT` from the key, which ignores the
 * case of every letter, or `profile.pseudo` from the column itself, which ignores the case of the
 * ASCII letters only (`migrations/0003_pseudo_key.sql`).
 */
export const PSEUDO_TAKEN_PATTERN = /UNIQUE constraint failed: profile\.pseudo(?:_key)?\b/;

/** What a write of a pseudo gives: kept, or refused since another player has it. */
export const PSEUDO_WRITE_RESULTS = Object.freeze({ saved: 'saved', taken: 'taken' });

/**
 * The codes of the errors of a pseudo, which the sign-up and `PATCH /api/me` answer with, and the
 * app turns into French messages.
 */
export const PSEUDO_ERROR_CODES = Object.freeze({
  invalid: 'INVALID_PSEUDO',
  taken: 'PSEUDO_TAKEN',
});
