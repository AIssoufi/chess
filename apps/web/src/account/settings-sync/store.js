import { EMPTY_SYNC_RECORD } from './constants.js';
import { readStoredRecord, storeRecord } from './storage.js';
import { getChangesLeft, getChangesOf, getWaitingChanges } from './utils.js';

/**
 * @typedef {object} SyncRecordStore
 * @property {() => Readonly<import('./utils.js').SyncRecord>} read The record, as the last tab of
 *   the site that wrote it left it.
 * @property {() => void} open Follows an account that is not known yet, once a session started: the
 *   changes made from now on are for it, never for the account followed before, whose changes are
 *   kept apart in case it is the same one.
 * @property {(accountId: string) => void} follow Follows an account, once the API gave it, and
 *   forgets the changes that were for another one.
 * @property {(changes: import('./utils.js').SyncRecord['changes']) => void} add Adds changes that
 *   the account has not received.
 * @property {(params: { accountId: string, received: import('./utils.js').SyncRecord['changes'] })
 *   => void} remove Removes the changes that an account received.
 * @property {() => void} close Follows no account any more, once the browser has no session: only
 *   changes that their account has not received are kept, for the next sign-in to the same account,
 *   as after a session that expired.
 * @property {() => void} forget Keeps nothing of any account, once the player signed out.
 */

/**
 * Creates the store of the record of this device: whose account its settings follow, and the
 * changes that this account has not received. The tabs of the site share it, so it is read from
 * the storage each time. The page keeps it when the storage refuses it, until it is reloaded.
 *
 * @returns {SyncRecordStore} The store.
 */
export function createSyncRecordStore() {
  /** @type {Readonly<import('./utils.js').SyncRecord> | null} The record that the storage refused. */
  let unstored = null;

  const read = () => unstored ?? readStoredRecord();

  /** @param {Readonly<import('./utils.js').SyncRecord> | null} record */
  const write = (record) => {
    const isStored = storeRecord(record);
    unstored = isStored ? null : (record ?? EMPTY_SYNC_RECORD);
  };

  const open = () => {
    const previous = getWaitingChanges(read());
    write(previous === null ? null : { ...EMPTY_SYNC_RECORD, previous });
  };

  const follow = (accountId) => {
    const record = read();
    if (record.accountId === accountId) return;
    write({ accountId, changes: getChangesOf({ record, accountId }) });
  };

  const add = (changes) => {
    const record = read();
    write({ ...record, changes: { ...record.changes, ...changes } });
  };

  const remove = ({ accountId, received }) => {
    const record = read();
    if (record.accountId !== accountId) return;
    write({ accountId, changes: getChangesLeft({ changes: record.changes, received }) });
  };

  const close = () => write(getWaitingChanges(read()));

  const forget = () => write(null);

  return { read, open, follow, add, remove, close, forget };
}

/** The record of this device, which the reading of the account and its settings share. */
export const syncRecordStore = createSyncRecordStore();
