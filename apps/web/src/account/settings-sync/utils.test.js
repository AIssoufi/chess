import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../../settings/constants.js';
import {
  getChangesLeft,
  getChangesOf,
  getSettingsToGive,
  getSettingsToShow,
  getWaitingChanges,
  hasSettings,
  parseSyncRecord,
  withChanges,
} from './utils.js';

/** The record of a device that follows no account. */
const EMPTY_RECORD = { accountId: null, changes: {} };

describe('hasSettings', () => {
  it.each([{ settings: {} }, { settings: { theme: 'light' } }])('is true for %j', (account) => {
    expect(hasSettings(account)).toBe(true);
  });

  it.each([undefined, null, 'a1', {}, { settings: null }, { settings: [] }, { settings: 'dark' }])(
    'is false for %j',
    (account) => {
      expect(hasSettings(account)).toBe(false);
    }
  );
});

describe('parseSyncRecord', () => {
  it('reads the account and its changes', () => {
    const record = { accountId: 'a1', changes: { theme: 'light', autoQueen: true } };

    expect(parseSyncRecord(JSON.stringify(record))).toEqual(record);
  });

  it('leaves out the changes that fit no setting', () => {
    const text = '{"accountId":"a1","changes":{"theme":"sepia","autoQueen":true,"sounds":true}}';

    expect(parseSyncRecord(text)).toEqual({ accountId: 'a1', changes: { autoQueen: true } });
  });

  it.each([undefined, null, '', '{', 'null', '3', '[]', '"a1"', '{}', '{"accountId":3}'])(
    'gives the record of a device that follows no account for %j',
    (text) => {
      expect(parseSyncRecord(text)).toEqual(EMPTY_RECORD);
    }
  );

  it.each(['null', '[]', '"theme"', '{}'])(
    'reads an account without changes from %s',
    (changes) => {
      expect(parseSyncRecord(`{"accountId":"a1","changes":${changes}}`)).toEqual({
        accountId: 'a1',
        changes: {},
      });
    }
  );
});

describe('parseSyncRecord with the changes of a previous account', () => {
  const previous = { accountId: 'b2', changes: { autoQueen: true } };

  it('reads them apart from the changes of the new session', () => {
    const record = { accountId: null, changes: { theme: 'light' }, previous };

    expect(parseSyncRecord(JSON.stringify(record))).toEqual(record);
  });

  it.each([
    null,
    'b2',
    [],
    {},
    { accountId: 'b2' },
    { accountId: 'b2', changes: {} },
    { accountId: 'b2', changes: { theme: 'sepia' } },
    { accountId: 3, changes: { autoQueen: true } },
  ])('leaves out %j', (badPrevious) => {
    const record = { accountId: null, changes: { theme: 'light' }, previous: badPrevious };

    expect(parseSyncRecord(JSON.stringify(record))).toStrictEqual({
      accountId: null,
      changes: { theme: 'light' },
    });
  });
});

describe('getWaitingChanges', () => {
  const previous = { accountId: 'b2', changes: { autoQueen: true } };

  it('gives the changes that a known account has not received', () => {
    const record = { accountId: 'a1', changes: { theme: 'light' } };

    expect(getWaitingChanges(record)).toEqual(record);
  });

  it('gives those of the previous account when the new one was never known', () => {
    expect(getWaitingChanges({ accountId: null, changes: { theme: 'light' }, previous })).toBe(
      previous
    );
  });

  it.each([
    ['an account that received everything', { accountId: 'a1', changes: {} }],
    ['changes for nobody', { accountId: null, changes: { theme: 'light' } }],
    ['an empty record', EMPTY_RECORD],
  ])('gives none for %s', (_, record) => {
    expect(getWaitingChanges(record)).toBeNull();
  });
});

describe('getChangesOf', () => {
  const previous = { accountId: 'a1', changes: { theme: 'light', autoQueen: true } };

  it.each([
    ['the same account', { accountId: 'a1', changes: { theme: 'dark' } }, { theme: 'dark' }],
    ['a new session', { accountId: null, changes: { theme: 'dark' } }, { theme: 'dark' }],
    ['another account', { accountId: 'b2', changes: { theme: 'dark' } }, {}],
    [
      'a new session of the previous account, the last change of a setting winning',
      { accountId: null, changes: { theme: 'dark' }, previous },
      { theme: 'dark', autoQueen: true },
    ],
    [
      'a new session after the one of another account',
      { accountId: null, changes: { theme: 'dark' }, previous: { ...previous, accountId: 'b2' } },
      { theme: 'dark' },
    ],
  ])('for the record of %s', (_, record, expected) => {
    expect(getChangesOf({ record, accountId: 'a1' })).toEqual(expected);
  });
});

describe('withChanges', () => {
  const account = Object.freeze({ id: 'a1', settings: { theme: 'dark', autoQueen: true } });

  it('puts the changes on their way over the settings of the account', () => {
    const record = { accountId: 'a1', changes: { theme: 'light' } };

    expect(withChanges({ account, record })).toEqual({
      id: 'a1',
      settings: { theme: 'light', autoQueen: true },
    });
    expect(account.settings.theme).toBe('dark');
  });

  it('gives the same account without a change, or with those of another account', () => {
    const otherRecord = { accountId: 'b2', changes: { theme: 'light' } };

    expect(withChanges({ account, record: EMPTY_RECORD })).toBe(account);
    expect(withChanges({ account, record: otherRecord })).toBe(account);
  });

  it('gives back no account, and one of an older API', () => {
    const record = { accountId: 'a1', changes: { theme: 'light' } };
    const olderAccount = { id: 'a1' };

    expect(withChanges({ account: null, record })).toBeNull();
    expect(withChanges({ account: olderAccount, record })).toBe(olderAccount);
  });
});

describe('getSettingsToShow', () => {
  it('gives the settings of the account alone, so that the device keeps the missing ones', () => {
    const accountSettings = { theme: 'light', showsCoordinates: false };

    expect(getSettingsToShow({ accountSettings, changes: {} })).toEqual(accountSettings);
    expect(getSettingsToShow({ accountSettings: {}, changes: {} })).toEqual({});
  });

  it('puts the changes that the account has not received first', () => {
    const accountSettings = { theme: 'light', autoQueen: true };

    expect(getSettingsToShow({ accountSettings, changes: { theme: 'dark' } })).toEqual({
      theme: 'dark',
      autoQueen: true,
    });
  });

  it('takes the value of a first visit for each value that cannot be read, and that one only', () => {
    const accountSettings = {
      theme: 'sepia',
      showsLegalMoves: null,
      autoQueen: true,
      sounds: 'on',
    };

    expect(getSettingsToShow({ accountSettings, changes: {} })).toEqual({
      theme: DEFAULT_SETTINGS.theme,
      showsLegalMoves: DEFAULT_SETTINGS.showsLegalMoves,
      autoQueen: true,
    });
  });
});

describe('getSettingsToGive', () => {
  const settings = Object.freeze({ ...DEFAULT_SETTINGS, theme: 'light' });

  it('gives all those of the device to an account that keeps none', () => {
    expect(getSettingsToGive({ accountSettings: {}, changes: {}, settings })).toEqual(settings);
  });

  it('gives only those that the account does not keep and that no change holds', () => {
    expect(
      getSettingsToGive({
        accountSettings: { theme: 'dark' },
        changes: { autoQueen: true },
        settings,
      })
    ).toEqual({
      showsCoordinates: true,
      showsLegalMoves: true,
      flipsBoardInLocalGame: false,
      reducesMotion: false,
    });
  });

  it('gives none to an account that keeps them all, even one that cannot be read', () => {
    const accountSettings = { ...DEFAULT_SETTINGS, theme: 'sepia' };

    expect(getSettingsToGive({ accountSettings, changes: {}, settings })).toEqual({});
  });
});

describe('getChangesLeft', () => {
  it('removes what the account received', () => {
    const changes = { theme: 'light', autoQueen: true };

    expect(getChangesLeft({ changes, received: { theme: 'light' } })).toEqual({ autoQueen: true });
    expect(getChangesLeft({ changes, received: changes })).toEqual({});
  });

  it('keeps a setting changed again meanwhile', () => {
    expect(
      getChangesLeft({ changes: { theme: 'dark', autoQueen: false }, received: { theme: 'light' } })
    ).toEqual({ theme: 'dark', autoQueen: false });
  });
});
