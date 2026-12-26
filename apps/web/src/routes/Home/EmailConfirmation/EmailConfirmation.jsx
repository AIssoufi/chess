import { useMutation } from '@tanstack/react-query';
import { useId } from 'react';
import { sendVerificationEmail } from '../../../account/api.js';
import { RESEND_DELAY_S } from '../../../account/constants.js';
import { getAccountErrorMessage } from '../../../account/utils.js';
import { StrokeIcon } from '../../../components/StrokeIcon/StrokeIcon.jsx';
import { useAnswerError } from '../../../hooks/useAnswerError/useAnswerError.js';
import { useCountdown } from '../../../hooks/useCountdown/useCountdown.js';
import { BANNER_ICON_SIZE_PX, EMAIL_CONFIRMATION_TEXTS, ENVELOPE_ICON_PATH } from './constants.js';
import { formatResendWait } from './utils.js';
import './EmailConfirmation.css';

/**
 * @typedef {object} EmailConfirmationProps
 * @property {string} [email] The address to confirm; without it, nothing shows.
 */

/**
 * The banner « Confirmez votre adresse e-mail » of "Compte modales", at the top of the home of a
 * player whose address waits for its confirmation: the address the link went to, and « Renvoyer »,
 * which sends it again, then waits the minute of the rate limit and says so. « Changer l'adresse »
 * waits for the profile, where an address changes (deviation of #439). The reason of a failure
 * stays until the answer to the next try, so that the home does not move meanwhile (#563). It needs
 * a `QueryClientProvider` around it.
 *
 * @param {EmailConfirmationProps} props
 */
export function EmailConfirmation({ email = '' }) {
  const titleId = useId();
  const { secondsLeft, start } = useCountdown();
  const mutation = useMutation({
    mutationFn: sendVerificationEmail,
    onSuccess: () => start(RESEND_DELAY_S),
  });
  const { error, answerId } = useAnswerError(mutation);
  if (typeof email !== 'string' || email === '') return null;

  const isWaiting = secondsLeft > 0 || mutation.isPending;
  return (
    <section className="ec-banner ec-banner--warn email-confirmation" aria-labelledby={titleId}>
      <span className="email-confirmation__icon" aria-hidden="true">
        <StrokeIcon path={ENVELOPE_ICON_PATH} size={BANNER_ICON_SIZE_PX} />
      </span>
      <div className="email-confirmation__body">
        <h2 id={titleId} className="ec-banner__title email-confirmation__title">
          {EMAIL_CONFIRMATION_TEXTS.title}
        </h2>
        <p className="email-confirmation__text">
          {EMAIL_CONFIRMATION_TEXTS.before}
          <span className="email-confirmation__email">{email}</span>
          {EMAIL_CONFIRMATION_TEXTS.after}
        </p>
        <div className="email-confirmation__actions">
          <button
            type="button"
            className="ec-btn ec-btn--secondary ec-btn--sm"
            disabled={isWaiting}
            onClick={() => mutation.mutate({ email })}
          >
            {mutation.isPending
              ? EMAIL_CONFIRMATION_TEXTS.resending
              : EMAIL_CONFIRMATION_TEXTS.resend}
          </button>
        </div>
        <p className="email-confirmation__status" role="status">
          {mutation.isSuccess
            ? `${EMAIL_CONFIRMATION_TEXTS.resent}${formatResendWait(secondsLeft)}`
            : ''}
        </p>
        {error !== null && (
          <p
            key={answerId}
            className="ec-help ec-help--error email-confirmation__error"
            role="alert"
          >
            {getAccountErrorMessage(error)}
          </p>
        )}
      </div>
    </section>
  );
}
