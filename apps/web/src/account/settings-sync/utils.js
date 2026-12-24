import { DEFAULT_SETTINGS } from '../../settings/constants.js';
import { isRecord, isSettingValue, parseJson, pickSettings } from '../../settings/utils.js';
import { EMPTY_SYNC_RECORD } from './constants.js';

/** The names of the settings, each of which the account keeps on its own. */
const SETTING_KEYS = Object.freeze(Object.keys(DEFAULT_SETTINGS));

/**
 * What a device remembers of its exchange of settings with an account.
 *
 * @typedef {object} SyncRecord
 * @property {string | null} accountId The id of the account that the device follows, `null` before
 *   the API gave it.
 * @property {Readonly<Partial<import('../../settings/types.js').Settings>>} changes The changes of
 *   the player that the account has not received yet.
 */

/**
 * Tells whether an account of the API holds settings; an older version of the API gives none.
 *
 * @param {unknown} account The account that `GET /api/me` gave.
 * @returns {boolean} Whether its settings can be read.
 */
export function hasSettings(account) {
  return isRecord(account) && isRecord(account.settings);
}

/**
 * Reads the record that `localStorage` keeps as JSON.
 *
 * @param {unknown} text The kept text, `null` when nothing is kept.
 * @returns {Readonly<SyncRecord>} The record, without the changes that do not fit their setting;
 *   the one of a device that follows no account for a text that cannot be read.
 * @example
 * parseSyncRecord('{"accountId":"a1","changes":{"theme":"light"}}');
 * // { accountId: 'a1', changes: { theme: 'light' } }
 */
export function parseSyncRecord(text) {
  const kept = parseJson(text);
  if (!isRecord(kept)) return EMPTY_SYNC_RECORD;
  const accountId = typeof kept.accountId === 'string' ? kept.accountId : null;
  return Object.freeze({ accountId, changes: pickSettings(kept.changes) });
}

/**
 * Tells whether a record may hold changes for an account: those of this account, or those of a
 * player who signed in and whose account was not known yet.
 *
 * @param {object} params
 * @param {Readonly<SyncRecord>} params.record The record of the device.
 * @param {string} params.accountId The id of the account.
 * @returns {boolean} Whether the changes are for this account.
 */
export function isRecordOf({ record, accountId }) {
  return record.accountId === null || record.accountId === accountId;
}

/**
 * Gives an account whose settings hold the changes that the device was sending when it asked for
 * it: they may reach the account after it was read, from another tab, and the older value must not
 * undo them.
 *
 * @template {import('../api.js').Account | null} T
 * @param {object} params
 * @param {T} params.account The account that the API gave, `null` without a session.
 * @param {Readonly<SyncRecord>} params.record The record of the device before the request.
 * @returns {T} The account, the same one when there is nothing to add.
 */
export function withChanges({ account, record }) {
  const hasChanges = Object.keys(record.changes).length > 0;
  const isConcerned =
    hasSettings(account) && hasChanges && isRecordOf({ record, accountId: account.id });
  if (!isConcerned) return account;
  return { ...account, settings: { ...account.settings, ...record.changes } };
}

/**
 * @typedef {object} AccountSettingsParams
 * @property {Readonly<Record<string, unknown>>} accountSettings The settings that the account
 *   keeps, as the API gave them.
 * @property {SyncRecord['changes']} changes The changes that the account has not received yet.
 */

/**
 * Gives the settings that a device takes from an account: the changes that the account has not
 * received yet, then the values that it keeps, or the one of a first visit for a value that this
 * version of the app cannot read. A setting that the account does not keep is left out, so that
 * the device keeps its own.
 *
 * @param {AccountSettingsParams} params
 * @returns {Partial<import('../../settings/types.js').Settings>} The settings to show.
 * @example
 * getSettingsToShow({ accountSettings: { theme: 'sepia', autoQueen: true }, changes: {} });
 * // { theme: 'system', autoQueen: true }
 */
export function getSettingsToShow({ accountSettings, changes }) {
  const keptKeys = SETTING_KEYS.filter((key) => Object.hasOwn(accountSettings, key));
  const kept = keptKeys.map((key) => {
    const value = accountSettings[key];
    return [key, isSettingValue({ key, value }) ? value : DEFAULT_SETTINGS[key]];
  });
  return { ...Object.fromEntries(kept), ...changes };
}

/**
 * Gives the settings of the device that an account does not keep yet, which it takes: all of them
 * for an account that keeps none.
 *
 * @param {AccountSettingsParams & { settings: Readonly<import('../../settings/types.js').Settings> }}
 *   params With `settings`, those of the device.
 * @returns {Partial<import('../../settings/types.js').Settings>} The settings to give.
 */
export function getSettingsToGive({ accountSettings, changes, settings }) {
  const missingKeys = SETTING_KEYS.filter((key) => {
    const isKept = Object.hasOwn(accountSettings, key);
    const isChanged = Object.hasOwn(changes, key);
    return !isKept && !isChanged;
  });
  return Object.fromEntries(missingKeys.map((key) => [key, settings[key]]));
}

/**
 * Gives the changes that an account has not received, once it has received some: a setting changed
 * again while they were on their way stays.
 *
 * @param {object} params
 * @param {SyncRecord['changes']} params.changes The changes of the record.
 * @param {SyncRecord['changes']} params.received The changes that the account received.
 * @returns {SyncRecord['changes']} The changes left.
 * @example
 * getChangesLeft({ changes: { theme: 'dark' }, received: { theme: 'light' } }); // { theme: 'dark' }
 */
export function getChangesLeft({ changes, received }) {
  const left = Object.entries(changes).filter(([key, value]) => received[key] !== value);
  return Object.freeze(Object.fromEntries(left));
}
