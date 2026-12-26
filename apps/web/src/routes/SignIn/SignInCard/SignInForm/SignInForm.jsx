import { useMutation } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { signIn } from '../../../../account/api.js';
import { ACCOUNT_ERROR_CODES } from '../../../../account/constants.js';
import { hasErrorCode } from '../../../../account/utils.js';
import { FormBanner } from '../../../../components/FormBanner/FormBanner.jsx';
import { SubmitButton } from '../../../../components/SubmitButton/SubmitButton.jsx';
import { TextField } from '../../../../components/TextField/TextField.jsx';
import { useAnswerError } from '../../../../hooks/useAnswerError/useAnswerError.js';
import { AUTOCOMPLETE, FORM_FIELDS, SIGN_IN_TEXTS } from '../../constants.js';
import { getFormErrors } from '../../utils/errors.js';
import { focusFirstError } from '../../utils/focus.js';
import { isFormSending } from '../../utils/requests.js';
import { hasErrors, validateCurrentPassword, validateEmail } from '../../utils/validation.js';

/**
 * @typedef {object} SignInFormProps
 * @property {() => void} [onSignedIn] Called once the API has signed the player in.
 * @property {(email: string) => void} [onForgotPassword] Called by « Mot de passe oublié ? »,
 *   with the address typed, so that the dialog starts with it.
 * @property {import('react').ReactNode} [notice] A banner above the fields, such as the expiry of
 *   the link of an e-mail or a new password saved.
 * @property {string} [initialEmail] The address that the field starts with, such as that of the
 *   account whose password just changed; empty by default, and for a value that is not a string.
 */

/**
 * The form of the « Se connecter » tab: the e-mail address, the password with « Mot de passe
 * oublié ? » on the line of its label, and « Se connecter », as the "Connexion" artboard draws it.
 * It checks the fields before it sends them, under each field, then shows the answer of the API:
 * « Adresse e-mail ou mot de passe incorrect. » above both fields marked as wrong, without a message
 * under them, or the rate limit, the network and the server above the form. It needs a
 * `QueryClientProvider` around it.
 *
 * @param {SignInFormProps} props
 */
export function SignInForm({ onSignedIn, onForgotPassword, notice = null, initialEmail = '' }) {
  const [email, setEmail] = useState(() => (typeof initialEmail === 'string' ? initialEmail : ''));
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const mutation = useMutation({ mutationFn: signIn, onSuccess: () => onSignedIn?.() });
  const isSending = isFormSending(mutation);
  const { error, answerId } = useAnswerError({ error: mutation.error, isPending: isSending });

  const isWrongCredentials = hasErrorCode({
    error,
    code: ACCOUNT_ERROR_CODES.invalidCredentials,
  });
  const apiErrors = getFormErrors(error);

  /** @param {import('react').FormEvent} event */
  const handleSubmit = (event) => {
    event.preventDefault();
    const errors = {
      [FORM_FIELDS.email]: validateEmail(email),
      [FORM_FIELDS.password]: validateCurrentPassword(password),
    };
    setFieldErrors(errors);
    if (hasErrors(errors)) {
      mutation.reset();
      focusFirstError({ errors, refs: { email: emailRef, password: passwordRef } });
      return;
    }
    mutation.mutate({ email: email.trim(), password });
  };

  return (
    <form className="sign-in-form" noValidate onSubmit={handleSubmit}>
      {notice}
      <FormBanner key={answerId}>{apiErrors.form}</FormBanner>
      <TextField
        label={SIGN_IN_TEXTS.emailLabel}
        type="email"
        name="email"
        autoComplete={AUTOCOMPLETE.email}
        placeholder={SIGN_IN_TEXTS.emailPlaceholder}
        value={email}
        onChange={setEmail}
        error={fieldErrors.email}
        serverError={apiErrors.fields.email}
        answerId={answerId}
        isInvalid={isWrongCredentials}
        inputRef={emailRef}
      />
      <TextField
        label={SIGN_IN_TEXTS.passwordLabel}
        type="password"
        name="password"
        autoComplete={AUTOCOMPLETE.currentPassword}
        value={password}
        onChange={setPassword}
        error={fieldErrors.password}
        isInvalid={isWrongCredentials}
        inputRef={passwordRef}
        labelAction={
          <button
            type="button"
            className="ec-btn ec-btn--ghost sign-in-form__link"
            onClick={() => onForgotPassword?.(email.trim())}
          >
            {SIGN_IN_TEXTS.forgotPassword}
          </button>
        }
      />
      <SubmitButton
        label={SIGN_IN_TEXTS.signIn}
        pendingLabel={SIGN_IN_TEXTS.signingIn}
        isPending={isSending}
      />
    </form>
  );
}
