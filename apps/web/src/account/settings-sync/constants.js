/**
 * The key of `localStorage` that says whose account the settings of this device follow, with the
 * changes that this account has not received yet, such as those made without network. It holds the
 * id of the account and settings, no other personal data.
 */
export const SETTINGS_SYNC_STORAGE_KEY = 'ec-settings-sync';

/** The record of a device that follows no account, or whose storage holds none. */
export const EMPTY_SYNC_RECORD = Object.freeze({ accountId: null, changes: Object.freeze({}) });
