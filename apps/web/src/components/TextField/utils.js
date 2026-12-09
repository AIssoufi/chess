/**
 * Builds the classes of the input of a field from those of the design system.
 *
 * @param {object} [params]
 * @param {boolean} [params.isInvalid] Whether the input shows an error, with a coral border.
 * @returns {string} `'ec-input text-field__input'`, with `ec-input--error` when invalid.
 * @example
 * getInputClassName({ isInvalid: true }); // 'ec-input ec-input--error text-field__input'
 */
export function getInputClassName({ isInvalid = false } = {}) {
  return isInvalid === true
    ? 'ec-input ec-input--error text-field__input'
    : 'ec-input text-field__input';
}
