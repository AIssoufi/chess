/**
 * @typedef {object} FocusFirstErrorParams
 * @property {Record<string, string | null | undefined>} errors The message of each field, in the
 *   order of the form, `null` for a field without a mistake.
 * @property {Record<string, import('react').RefObject<HTMLElement | null>>} refs The ref of the
 *   input of each field.
 */

/**
 * Moves the focus to the first field of a form that has a mistake, so that a screen reader reads
 * its message, which the input gives as its description.
 *
 * @param {FocusFirstErrorParams} params
 * @returns {boolean} Whether a field took the focus.
 */
export function focusFirstError({ errors, refs }) {
  const field = Object.keys(errors ?? {}).find((name) => typeof errors[name] === 'string');
  const input = field === undefined ? null : (refs?.[field]?.current ?? null);
  if (input === null) return false;
  input.focus();
  return true;
}
