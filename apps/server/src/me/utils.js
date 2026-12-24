import { API_ERROR_CODES } from '../api/constants.js';
import { PSEUDO_ERROR_CODES } from '../profile/constants.js';
import { normalizePseudo } from '../profile/utils.js';
import { SETTINGS_ERROR_CODES } from '../settings/constants.js';
import { areSettings } from '../settings/utils.js';

/**
 * @typedef {object} AccountChanges
 * @property {string | null} errorCode The code of the error that refuses the whole body, `null`
 *   when every field is valid.
 * @property {string | null} [accountId] The id of the account that the changes are for, `null` when
 *   the body names none.
 * @property {string | null} [pseudo] The new pseudo, in the form that is kept, `null` when the body
 *   changes none.
 * @property {Record<string, string | boolean> | null} [settings] The settings to keep, `null` when
 *   the body has none.
 * @property {Record<string, string | boolean> | null} [initialSettings] The settings that only fill
 *   those that the account does not keep yet, `null` when the body has none.
 */

/**
 * Reads the changes of an account from the body of `PATCH /api/me`, all or nothing: one bad field
 * refuses the others too, so that an answer 400 always means that nothing changed.
 *
 * @param {Record<string, unknown> | null} body The JSON object of the request, `null` without one.
 * @returns {AccountChanges} The changes, or the code of the error.
 * @example
 * readAccountChanges({ settings: { theme: 'light' } });
 * // { errorCode: null, accountId: null, pseudo: null, settings: { theme: 'light' }, … }
 * readAccountChanges({ pseudo: 'Ada', settings: { theme: 'sepia' } });
 * // { errorCode: 'INVALID_SETTINGS' }
 */
export function readAccountChanges(body) {
  const hasField = (name) => body !== null && Object.hasOwn(body, name);
  const hasPseudo = hasField('pseudo');
  const hasSettings = hasField('settings');
  const hasInitialSettings = hasField('initialSettings');
  const hasChange = hasPseudo || hasSettings || hasInitialSettings;
  const hasAccountId = hasField('accountId');
  const isAccountIdRefused = hasAccountId && typeof body.accountId !== 'string';
  if (!hasChange || isAccountIdRefused) return { errorCode: API_ERROR_CODES.invalidBody };

  const pseudo = hasPseudo ? normalizePseudo(body.pseudo) : null;
  const isPseudoRefused = hasPseudo && pseudo === null;
  if (isPseudoRefused) return { errorCode: PSEUDO_ERROR_CODES.invalid };

  const areSettingsRefused = hasSettings && !areSettings(body.settings);
  const areInitialSettingsRefused = hasInitialSettings && !areSettings(body.initialSettings);
  if (areSettingsRefused || areInitialSettingsRefused) {
    return { errorCode: SETTINGS_ERROR_CODES.invalid };
  }
  return {
    errorCode: null,
    accountId: hasAccountId ? body.accountId : null,
    pseudo,
    settings: hasSettings ? body.settings : null,
    initialSettings: hasInitialSettings ? body.initialSettings : null,
  };
}
