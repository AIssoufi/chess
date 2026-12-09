import { CONFIRM_BUTTON_CLASSES, LARGE_BUTTON_CLASS } from './constants.js';

/**
 * @typedef {object} ConfirmClassNameParams
 * @property {boolean} [isDestructive] Whether the action ends or loses something, in coral.
 * @property {boolean} [isLarge] Whether the button is the taller one of a sheet.
 */

/**
 * Gives the classes of the button that acts in a modal: brass, or coral for a destructive action,
 * and taller in the sheet of a phone.
 *
 * @param {ConfirmClassNameParams} [params]
 * @returns {string} The classes of the button.
 * @example
 * getConfirmClassName(); // 'ec-btn ec-btn--primary'
 * getConfirmClassName({ isDestructive: true, isLarge: true });
 * // 'ec-btn ec-btn--solid-danger ec-btn--lg'
 */
export function getConfirmClassName({ isDestructive = false, isLarge = false } = {}) {
  const kind = isDestructive ? CONFIRM_BUTTON_CLASSES.destructive : CONFIRM_BUTTON_CLASSES.default;
  return isLarge ? `${kind} ${LARGE_BUTTON_CLASS}` : kind;
}
