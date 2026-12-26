import { useState } from 'react';

/**
 * @typedef {object} RequestState
 * @property {unknown} [error] The error of the last request, `null` while there is none and as soon
 *   as the next one leaves.
 * @property {boolean} [isPending] Whether a request waits for its answer.
 */

/**
 * @typedef {object} AnswerError
 * @property {unknown} error The error of the last answer, `null` when there is none.
 * @property {number} answerId A number that changes with each answer that changes `error`, a second
 *   refusal for the same reason included.
 */

/** What the page shows before its first request. */
const NO_ANSWER = Object.freeze({ error: null, answerId: 0 });

/**
 * Keeps the error of a request while it is sent again, until the server answers. TanStack Query
 * forgets the error of a mutation as soon as the next try leaves: a form that showed that error
 * alone would lose its banner, move up under the finger, and take the second press of a double
 * click on what stands under its button (#533). The same goes for the message near any button that
 * sends a request, such as « Renvoyer » and « Se déconnecter » (#563).
 *
 * Give `answerId` as the `key` of the alert that shows the error, such as a `FormBanner`, or as the
 * `answerId` of the `TextField` that shows it: a refusal for the same reason then puts the alert
 * back in place, and screen readers read it again, which they do not for an alert whose text stays
 * the same.
 *
 * @param {RequestState} mutation The state of the request, as `useMutation` gives it.
 * @returns {AnswerError} The error to show, which `mutation.reset()` clears at once.
 * @example
 * const mutation = useMutation({ mutationFn: signIn });
 * const { error, answerId } = useAnswerError(mutation);
 * return <FormBanner key={answerId}>{getFormErrors(error).form}</FormBanner>;
 */
export function useAnswerError({ error = null, isPending = false } = {}) {
  const [answer, setAnswer] = useState(NO_ANSWER);
  const isAnswerShown = isPending || Object.is(error, answer.error);
  if (isAnswerShown) return answer;
  const nextAnswer = { error, answerId: answer.answerId + 1 };
  // During the render, not in an effect, which would show the form without its error first.
  setAnswer(nextAnswer);
  return nextAnswer;
}
