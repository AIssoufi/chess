import { SETTINGS_SYNC_STORAGE_KEY } from './constants.js';
import { parseSyncRecord } from './utils.js';

/**
 * Reads the record that `localStorage` keeps.
 *
 * @returns {Readonly<import('./utils.js').SyncRecord>} The record; the one of a device that follows
 *   no account when none is kept, and when the storage is missing or refuses the access.
 */
export function readStoredRecord() {
  try {
    return parseSyncRecord(localStorage.getItem(SETTINGS_SYNC_STORAGE_KEY));
  } catch {
    return parseSyncRecord(null);
  }
}

/**
 * Keeps a record, in place of the one kept before.
 *
 * @param {Readonly<import('./utils.js').SyncRecord> | null} record The record, `null` to forget it.
 * @returns {boolean} Whether the storage holds the change; `false` when it is full, missing or
 *   refuses the access.
 */
export function storeRecord(record) {
  try {
    if (record === null) localStorage.removeItem(SETTINGS_SYNC_STORAGE_KEY);
    else localStorage.setItem(SETTINGS_SYNC_STORAGE_KEY, JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}
