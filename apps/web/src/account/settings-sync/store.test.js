import { afterEach, describe, expect, it } from 'vitest';
import { blockLocalStorage } from '../../design-system/theme/test-utils.js';
import { EMPTY_SYNC_RECORD, SETTINGS_SYNC_STORAGE_KEY } from './constants.js';
import { createSyncRecordStore } from './store.js';

let restoreLocalStorage = () => {};

afterEach(() => {
  restoreLocalStorage();
  restoreLocalStorage = () => {};
  localStorage.clear();
});

describe('createSyncRecordStore', () => {
  it('follows no account on a first visit', () => {
    expect(createSyncRecordStore().read()).toEqual(EMPTY_SYNC_RECORD);
  });

  it('shares the record with the other tabs', () => {
    const store = createSyncRecordStore();
    const otherTabStore = createSyncRecordStore();

    store.follow('a1');
    otherTabStore.add({ theme: 'light' });
    store.add({ autoQueen: true });

    const expected = { accountId: 'a1', changes: { theme: 'light', autoQueen: true } };
    expect(store.read()).toEqual(expected);
    expect(otherTabStore.read()).toEqual(expected);
  });

  describe('follow', () => {
    it('keeps the changes made before the account was known', () => {
      const store = createSyncRecordStore();
      store.add({ theme: 'light' });

      store.follow('a1');

      expect(store.read()).toEqual({ accountId: 'a1', changes: { theme: 'light' } });
    });

    it('keeps the changes of the same account', () => {
      const store = createSyncRecordStore();
      store.follow('a1');
      store.add({ theme: 'light' });

      store.follow('a1');

      expect(store.read()).toEqual({ accountId: 'a1', changes: { theme: 'light' } });
    });

    it('forgets those of another account', () => {
      const store = createSyncRecordStore();
      store.follow('a1');
      store.add({ theme: 'light' });

      store.follow('b2');

      expect(store.read()).toEqual({ accountId: 'b2', changes: {} });
    });
  });

  describe('open', () => {
    it('keeps the changes of the new session apart from those of the previous account', () => {
      const store = createSyncRecordStore();
      store.follow('a1');
      store.add({ autoQueen: true });

      store.open();
      store.add({ theme: 'light' });

      const previous = { accountId: 'a1', changes: { autoQueen: true } };
      expect(store.read()).toEqual({ accountId: null, changes: { theme: 'light' }, previous });
    });

    it.each([
      ['another player', 'b2', { theme: 'light' }],
      ['the same player', 'a1', { theme: 'light', autoQueen: true }],
    ])('gives the changes of the session of %s to their account', (_, accountId, changes) => {
      const store = createSyncRecordStore();
      store.follow('a1');
      store.add({ theme: 'dark', autoQueen: true });
      store.open();
      store.add({ theme: 'light' });

      store.follow(accountId);

      expect(store.read()).toStrictEqual({ accountId, changes });
    });

    it('keeps nothing of an account that received everything', () => {
      const store = createSyncRecordStore();
      store.follow('a1');

      store.open();

      expect(localStorage.getItem(SETTINGS_SYNC_STORAGE_KEY)).toBeNull();
    });

    it('drops the changes of a session whose account was never known', () => {
      const store = createSyncRecordStore();
      const waiting = { accountId: 'a1', changes: { autoQueen: true } };
      store.follow('a1');
      store.add(waiting.changes);

      store.open();
      store.add({ theme: 'light' });
      store.open();
      expect(store.read()).toStrictEqual({ accountId: null, changes: {}, previous: waiting });

      store.add({ theme: 'light' });
      store.close();
      expect(store.read()).toStrictEqual(waiting);
    });
  });

  describe('remove', () => {
    it('removes what the account received, but not a later change of the same setting', () => {
      const store = createSyncRecordStore();
      store.follow('a1');
      store.add({ theme: 'light', autoQueen: true });
      store.add({ theme: 'dark' });

      store.remove({ accountId: 'a1', received: { theme: 'light', autoQueen: true } });

      expect(store.read()).toEqual({ accountId: 'a1', changes: { theme: 'dark' } });
    });

    it('leaves the changes of another account', () => {
      const store = createSyncRecordStore();
      store.follow('b2');
      store.add({ theme: 'light' });

      store.remove({ accountId: 'a1', received: { theme: 'light' } });

      expect(store.read()).toEqual({ accountId: 'b2', changes: { theme: 'light' } });
    });
  });

  describe('close', () => {
    it('keeps the changes that their account has not received', () => {
      const store = createSyncRecordStore();
      store.follow('a1');
      store.add({ theme: 'light' });

      store.close();

      expect(store.read()).toEqual({ accountId: 'a1', changes: { theme: 'light' } });
    });

    it('forgets an account without changes, and changes without an account', () => {
      const store = createSyncRecordStore();
      store.follow('a1');
      store.close();
      expect(localStorage.getItem(SETTINGS_SYNC_STORAGE_KEY)).toBeNull();

      store.add({ theme: 'light' });
      store.close();
      expect(localStorage.getItem(SETTINGS_SYNC_STORAGE_KEY)).toBeNull();
    });
  });

  it('forgets everything', () => {
    const store = createSyncRecordStore();
    store.follow('a1');
    store.add({ theme: 'light' });

    store.forget();

    expect(localStorage.getItem(SETTINGS_SYNC_STORAGE_KEY)).toBeNull();
    expect(store.read()).toEqual(EMPTY_SYNC_RECORD);
  });

  it('keeps in the page what a blocked storage refuses, until it can keep it', () => {
    const store = createSyncRecordStore();
    restoreLocalStorage = blockLocalStorage();

    store.follow('a1');
    store.add({ theme: 'light' });
    expect(store.read()).toEqual({ accountId: 'a1', changes: { theme: 'light' } });

    store.forget();
    expect(store.read()).toEqual(EMPTY_SYNC_RECORD);

    restoreLocalStorage();
    store.follow('b2');
    expect(createSyncRecordStore().read()).toEqual({ accountId: 'b2', changes: {} });
  });
});
