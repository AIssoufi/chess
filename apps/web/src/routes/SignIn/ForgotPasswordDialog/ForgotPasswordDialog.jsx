import { useMutation } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { requestPasswordReset } from '../../../account/api.js';
import { RESEND_DELAY_S } from '../../../account/constants.js';
import { getAccountErrorMessage } from '../../../account/utils.js';
import { Dialog } from '../../../components/Dialog/Dialog.jsx';
import { FormBanner } from '../../../components/FormBanner/FormBanner.jsx';
import { StrokeIcon } from '../../../components/StrokeIcon/StrokeIcon.jsx';
import { SubmitButton } from '../../../components/SubmitButton/SubmitButton.jsx';
import { TextField } from '../../../components/TextField/TextField.jsx';
import { AUTOCOMPLETE, SIGN_IN_TEXTS } from '../constants.js';
import { validateEmail } from '../utils/validation.js';
import {
  ENVELOPE_ICON_PATH,
  ENVELOPE_ICON_SIZE_PX,
  FORGOT_PASSWORD_TEXTS,
  SENT_DESCRIPTION,
} from './constants.js';
import { useAnswerError } from '../../../hooks/useAnswerError/useAnswerError.js';
import { useCountdown } from '../../../hooks/useCountdown/useCountdown.js';
import { formatResendWait } from './utils.js';
import './ForgotPasswordDialog.css';

/**
 * @typedef {object} ForgotPasswordDialogProps
 * @property {string} [initialEmail] The address that the sign-in form held, which the field starts
 *   with.
 * @property {boolean} [isSheet] Whether it opens as the sheet of a phone.
 * @property {() => void} [onClose] Called by « Annuler », « Retour à la connexion », Escape or a
 *   press beside it.
 */

/**
 * The dialogs « Mot de passe oublié » and « Lien envoyé » of "Compte modales": the address of the
 * account and « Envoyer le lien », then « Vérifiez vos e-mails » with the address, how long the link
 * works, and « renvoyez le lien », which waits the minute of the rate limit and says so. The API
 * answers the same whether an account has that address or not. An error shows above the field, or
 * above « Retour à la connexion » for a link sent again. It needs a `QueryClientProvider` around it.
 *
 * @param {ForgotPasswordDialogProps} props
 */
export function ForgotPasswordDialog({ initialEmail = '', isSheet = false, onClose }) {
  const [email, setEmail] = useState(initialEmail);
  const [fieldError, setFieldError] = useState(null);
  const [sentTo, setSentTo] = useState(null);
  const emailRef = useRef(null);
  const { secondsLeft, start } = useCountdown();
  const mutation = useMutation({
    mutationFn: requestPasswordReset,
    onSuccess: (_answer, variables) => {
      setSentTo(variables.email);
      start(RESEND_DELAY_S);
    },
  });
  const { error: answerError, answerId } = useAnswerError(mutation);
  const errorMessage = answerError === null ? null : getAccountErrorMessage(answerError);

  /** @param {import('react').FormEvent} event */
  const handleSubmit = (event) => {
    event.preventDefault();
    const error = validateEmail(email);
    setFieldError(error);
    if (error !== null) {
      mutation.reset();
      emailRef.current?.focus();
      return;
    }
    mutation.mutate({ email: email.trim() });
  };

  if (sentTo !== null) {
    return (
      <Dialog
        key="sent"
        title={FORGOT_PASSWORD_TEXTS.sentTitle}
        description={`${SENT_DESCRIPTION.before}${sentTo}${SENT_DESCRIPTION.after}`}
        icon={
          <span className="forgot-password__icon" aria-hidden="true">
            <StrokeIcon path={ENVELOPE_ICON_PATH} size={ENVELOPE_ICON_SIZE_PX} />
          </span>
        }
        isSheet={isSheet}
        onClose={onClose}
      >
        <p className="forgot-password__note">
          {FORGOT_PASSWORD_TEXTS.notReceived}
          <button
            type="button"
            className="forgot-password__resend"
            disabled={secondsLeft > 0 || mutation.isPending}
            onClick={() => mutation.mutate({ email: sentTo })}
          >
            {FORGOT_PASSWORD_TEXTS.resend}
          </button>
          {formatResendWait(secondsLeft)}.
        </p>
        <FormBanner key={answerId}>{errorMessage}</FormBanner>
        <button
          type="button"
          className="ec-btn ec-btn--primary ec-btn--lg"
          onClick={() => onClose?.()}
        >
          {FORGOT_PASSWORD_TEXTS.back}
        </button>
      </Dialog>
    );
  }

  return (
    <Dialog
      key="form"
      title={FORGOT_PASSWORD_TEXTS.title}
      description={FORGOT_PASSWORD_TEXTS.description}
      isSheet={isSheet}
      onClose={onClose}
    >
      <form className="forgot-password__form" noValidate onSubmit={handleSubmit}>
        <FormBanner key={answerId}>{errorMessage}</FormBanner>
        <TextField
          label={SIGN_IN_TEXTS.emailLabel}
          type="email"
          name="email"
          autoComplete={AUTOCOMPLETE.email}
          placeholder={SIGN_IN_TEXTS.emailPlaceholder}
          value={email}
          onChange={setEmail}
          error={fieldError}
          inputRef={emailRef}
        />
        <div className="ec-modal__actions forgot-password__actions">
          <button type="button" className="ec-btn ec-btn--secondary" onClick={() => onClose?.()}>
            {FORGOT_PASSWORD_TEXTS.cancel}
          </button>
          <SubmitButton
            label={FORGOT_PASSWORD_TEXTS.send}
            pendingLabel={FORGOT_PASSWORD_TEXTS.sending}
            isLarge={false}
            isPending={mutation.isPending}
          />
        </div>
      </form>
    </Dialog>
  );
}
