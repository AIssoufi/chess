import { describe, expect, it } from 'vitest';
import { readAccountChanges } from '../../src/me/utils.js';

/** The changes of a body that changes nothing, which each test completes. */
const NO_CHANGE = Object.freeze({
  errorCode: null,
  accountId: null,
  pseudo: null,
  settings: null,
  initialSettings: null,
});

describe('readAccountChanges', () => {
  it.each([
    ['a pseudo, in the form that is kept', { pseudo: ' Ada ' }, { pseudo: 'Ada' }],
    ['settings', { settings: { theme: 'light' } }, { settings: { theme: 'light' } }],
    [
      'the settings of the device',
      { initialSettings: { autoQueen: false } },
      { initialSettings: { autoQueen: false } },
    ],
    ['no setting in an empty object', { settings: {} }, { settings: {} }],
    [
      'the account that the changes are for',
      { accountId: 'a1', settings: {} },
      { accountId: 'a1', settings: {} },
    ],
    [
      'every field, without those that it does not know',
      { pseudo: 'Ada', settings: { theme: 'dark' }, initialSettings: {}, email: 'ada@exemple.fr' },
      { pseudo: 'Ada', settings: { theme: 'dark' }, initialSettings: {} },
    ],
  ])('reads %s', (_case, body, changes) => {
    expect(readAccountChanges(body)).toEqual({ ...NO_CHANGE, ...changes });
  });

  it.each([
    ['no body', null, 'INVALID_BODY'],
    ['an empty body', {}, 'INVALID_BODY'],
    ['a body without a field that it knows', { theme: 'light' }, 'INVALID_BODY'],
    ['an account without a change', { accountId: 'a1' }, 'INVALID_BODY'],
    ['an account that is null', { accountId: null, settings: {} }, 'INVALID_BODY'],
    ['an account that is a number', { accountId: 1, settings: {} }, 'INVALID_BODY'],
    ['a pseudo that is null', { pseudo: null }, 'INVALID_PSEUDO'],
    ['a bad pseudo with good settings', { pseudo: 'A', settings: {} }, 'INVALID_PSEUDO'],
    ['settings that are null', { settings: null }, 'INVALID_SETTINGS'],
    ['a bad setting with a good pseudo', { pseudo: 'Ada', settings: { x: 1 } }, 'INVALID_SETTINGS'],
    ['initial settings in a list', { settings: {}, initialSettings: [] }, 'INVALID_SETTINGS'],
  ])('refuses %s', (_case, body, errorCode) => {
    expect(readAccountChanges(body)).toEqual({ errorCode });
  });
});
