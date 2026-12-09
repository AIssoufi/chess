/**
 * Words the wait before the confirmation e-mail can be sent again.
 *
 * @param {unknown} secondsLeft The whole seconds left.
 * @returns {string} The sentence, such as ` Nouvel envoi possible dans 42 s.`, or an empty text
 *   once the wait is over.
 * @example
 * formatResendWait(42); // ' Nouvel envoi possible dans 42 s.'
 */
export function formatResendWait(secondsLeft) {
  const isWaiting = Number.isInteger(secondsLeft) && secondsLeft > 0;
  return isWaiting ? ` Nouvel envoi possible dans ${secondsLeft}\u00a0s.` : '';
}
