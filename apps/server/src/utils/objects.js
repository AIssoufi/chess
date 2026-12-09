/**
 * Tells whether a value is an object of fields, such as a parsed JSON body, rather than `null`, an
 * array or a primitive.
 *
 * @param {unknown} value The value, of any type.
 * @returns {value is Record<string, unknown>} Whether it is such an object.
 * @example
 * isPlainObject({ pseudo: 'Issoufi' }); // true
 * isPlainObject(['Issoufi']); // false
 * isPlainObject(null); // false
 */
export function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
