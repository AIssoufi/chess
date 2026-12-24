import { DEFAULT_SETTINGS } from '../../settings/constants.js';
import { isRecord, isSettingValue, parseJson, pickSettings } from '../../settings/utils.js';
import { EMPTY_SYNC_RECORD } from './constants.js';

/** The names of the settings, each of which the account keeps on its own. */
const SETTING_KEYS = Object.freeze(Object.keys(DEFAULT_SETTINGS));

/**
 * The changes that wait for an account whose session ended.
 *
 * @typedef {object} WaitingChanges
 * @property {string} accountId The id of the account.
 * @property {Readonly<Partial<import('../../settings/types.js').Settings>>} changes The changes that
 *   it has not received, at least one.
 */

/**
 * What a device remembers of its exchange of settings with an account.
 *
 * @typedef {object} SyncRecord
 * @property {string | null} accountId The id of the account that the device follows, `null` before
 *   the API gave it.
 * @property {Readonly<Partial<import('../../settings/types.js').Settings>>} changes The changes of
 *   the player that the account has not received yet.
 * @property {Readonly<WaitingChanges>} [previous] The changes that an account followed before still
 *   waits for, kept apart from those of the new session until the API says whose session it is.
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
  const record = parseAccountChanges(kept);
  const previous = isRecord(kept.previous) ? parseAccountChanges(kept.previous) : null;
  const hasPrevious = previous !== null && isWaiting(previous);
  return Object.freeze(hasPrevious ? { ...record, previous } : record);
}

/**
 * Reads an account and its changes in a kept record.
 *
 * @param {Record<string, unknown>} kept The kept values, of any type.
 * @returns {Readonly<SyncRecord>} The id of the account, `null` for one that is not a text, and the
 *   changes that fit their setting.
 */
function parseAccountChanges(kept) {
  const accountId = typeof kept.accountId === 'string' ? kept.accountId : null;
  return Object.freeze({ accountId, changes: pickSettings(kept.changes) });
}

/**
 * Tells whether a known account has not received every change.
 *
 * @param {Readonly<SyncRecord>} record The account and its changes.
 * @returns {boolean} Whether changes wait for it.
 */
function isWaiting({ accountId, changes }) {
  return accountId !== null && Object.keys(changes).length > 0;
}

/**
 * Gives the changes of a record that wait for a known account, such as when its session ends: the
 * changes of a session whose account the API never gave are for nobody, so they are left out.
 *
 * @param {Readonly<SyncRecord>} record The record of the device.
 * @returns {Readonly<WaitingChanges> | null} The account with its changes, `null` when none waits.
 */
export function getWaitingChanges(record) {
  const { accountId, changes, previous = null } = record;
  if (accountId === null) return previous;
  return isWaiting(record) ? { accountId, changes } : null;
}

/**
 * Gives the changes of a record that are for an account: its own, and those of a player who signed
 * in and whose account was not known yet, over the ones that this account waited for before.
 *
 * @param {object} params
 * @param {Readonly<SyncRecord>} params.record The record of the device.
 * @param {string} params.accountId The id of the account.
 * @returns {SyncRecord['changes']} The changes, none for a record that follows another account.
 */
export function getChangesOf({ record, accountId }) {
  if (record.accountId === accountId) return record.changes;
  if (record.accountId !== null) return {};
  const isBack = record.previous?.accountId === accountId;
  return isBack ? { ...record.previous.changes, ...record.changes } : record.changes;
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
  if (!hasSettings(account)) return account;
  const changes = getChangesOf({ record, accountId: account.id });
  const hasChanges = Object.keys(changes).length > 0;
  return hasChanges ? { ...account, settings: { ...account.settings, ...changes } } : account;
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
