/**
 * Words the wait before the link can be sent again, as « (possible dans 60 s) » of "Compte
 * modales".
 *
 * @param {unknown} secondsLeft The whole seconds left.
 * @returns {string} The parenthesis, such as ` (possible dans 42 s)`, or an empty text once the
 *   wait is over.
 * @example
 * formatResendWait(42); // ' (possible dans 42 s)'
 * formatResendWait(0); // ''
 */
export function formatResendWait(secondsLeft) {
  const isWaiting = Number.isInteger(secondsLeft) && secondsLeft > 0;
  return isWaiting ? ` (possible dans ${secondsLeft}\u00a0s)` : '';
}
