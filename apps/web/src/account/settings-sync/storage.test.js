import { afterEach, describe, expect, it } from 'vitest';
import { blockLocalStorage } from '../../design-system/theme/test-utils.js';
import { EMPTY_SYNC_RECORD, SETTINGS_SYNC_STORAGE_KEY } from './constants.js';
import { readStoredRecord, storeRecord } from './storage.js';

let restoreLocalStorage = () => {};

afterEach(() => {
  restoreLocalStorage();
  restoreLocalStorage = () => {};
  localStorage.clear();
});

describe('the storage of the record', () => {
  it('reads what it kept, until it forgets it', () => {
    const record = { accountId: 'a1', changes: { theme: 'light' } };

    expect(storeRecord(record)).toBe(true);
    expect(readStoredRecord()).toEqual(record);

    expect(storeRecord(null)).toBe(true);
    expect(localStorage.getItem(SETTINGS_SYNC_STORAGE_KEY)).toBeNull();
    expect(readStoredRecord()).toEqual(EMPTY_SYNC_RECORD);
  });

  it('gives the empty record for a kept text that cannot be read', () => {
    localStorage.setItem(SETTINGS_SYNC_STORAGE_KEY, '{');

    expect(readStoredRecord()).toEqual(EMPTY_SYNC_RECORD);
  });

  it('says that a blocked storage keeps nothing, without an error', () => {
    restoreLocalStorage = blockLocalStorage();

    expect(storeRecord({ accountId: 'a1', changes: {} })).toBe(false);
    expect(storeRecord(null)).toBe(false);
    expect(readStoredRecord()).toEqual(EMPTY_SYNC_RECORD);
  });
});
