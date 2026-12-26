/**
 * Tells whether a form that leaves the screen once it succeeds is still sending: it waits for the
 * server, or it has succeeded and is about to leave. The next screen may come a frame after the
 * success. Until then the form stays as it was, its button disabled, so that nothing moves under
 * the finger (#533).
 *
 * @param {object} [mutation] The mutation of the form, as `useMutation` gives it.
 * @param {boolean} [mutation.isPending] Whether its request waits for an answer.
 * @param {boolean} [mutation.isSuccess] Whether its last request succeeded.
 * @returns {boolean} Whether the form is still sending; `false` before the first request, and after
 *   a refusal.
 * @example
 * isFormSending({ isPending: false, isSuccess: true }); // true
 */
export function isFormSending({ isPending = false, isSuccess = false } = {}) {
  return isPending || isSuccess;
}
