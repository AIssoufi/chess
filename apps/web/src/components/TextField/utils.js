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

/**
 * Tells whether a prop of a field holds a text to show under it.
 *
 * @param {unknown} value The help or the error that the field was given.
 * @returns {boolean} `false` for an empty text and for anything but a text.
 * @example
 * isMessage('Ce pseudo est déjà pris.'); // true
 * isMessage(null); // false
 */
export function isMessage(value) {
  return typeof value === 'string' && value !== '';
}
