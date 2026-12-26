import { useMutation } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { signUp } from '../../../../account/api.js';
import { FormBanner } from '../../../../components/FormBanner/FormBanner.jsx';
import { SubmitButton } from '../../../../components/SubmitButton/SubmitButton.jsx';
import { TextField } from '../../../../components/TextField/TextField.jsx';
import { useAnswerError } from '../../../../hooks/useAnswerError/useAnswerError.js';
import { ROUTE_PATHS } from '../../../constants.js';
import { AUTOCOMPLETE, FORM_FIELDS, SIGN_IN_TEXTS } from '../../constants.js';
import { getFormErrors } from '../../utils/errors.js';
import { focusFirstError } from '../../utils/focus.js';
import { isFormSending } from '../../utils/requests.js';
import {
  hasErrors,
  normalizePseudo,
  validateEmail,
  validateNewPassword,
  validatePseudo,
} from '../../utils/validation.js';

/**
 * @typedef {object} SignUpFormProps
 * @property {() => void} [onSignedUp] Called once the API has created the account, which signs the
 *   player in and sends the confirmation e-mail.
 */

/**
 * The form of the « Créer un compte » tab, as the "Connexion" artboard draws it: the pseudo, the
 * e-mail address, the password, then « Créer mon compte ». Under the button, a line leads to the
 * privacy policy. The level and « Ce pseudo est disponible » of the artboard wait for the server
 * (deviations of #439): the pseudo shows its rule instead, and the API says when it is taken. It
 * checks the fields before it sends them, under each field, then places each error of the API
 * under its field, or above the form. It needs a router and a `QueryClientProvider` around it.
 *
 * @param {SignUpFormProps} props
 */
export function SignUpForm({ onSignedUp }) {
  const [pseudo, setPseudo] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const pseudoRef = useRef(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const mutation = useMutation({ mutationFn: signUp, onSuccess: () => onSignedUp?.() });
  const isSending = isFormSending(mutation);
  const { error, answerId } = useAnswerError({ error: mutation.error, isPending: isSending });
  const apiErrors = getFormErrors(error);

  /** @param {import('react').FormEvent} event */
  const handleSubmit = (event) => {
    event.preventDefault();
    const errors = {
      [FORM_FIELDS.pseudo]: validatePseudo(pseudo),
      [FORM_FIELDS.email]: validateEmail(email),
      [FORM_FIELDS.password]: validateNewPassword(password),
    };
    setFieldErrors(errors);
    if (hasErrors(errors)) {
      mutation.reset();
      focusFirstError({
        errors,
        refs: { pseudo: pseudoRef, email: emailRef, password: passwordRef },
      });
      return;
    }
    mutation.mutate({ pseudo: normalizePseudo(pseudo), email: email.trim(), password });
  };

  return (
    <form className="sign-in-form" noValidate onSubmit={handleSubmit}>
      <FormBanner key={answerId}>{apiErrors.form}</FormBanner>
      <TextField
        label={SIGN_IN_TEXTS.pseudoLabel}
        name="pseudo"
        autoComplete={AUTOCOMPLETE.pseudo}
        value={pseudo}
        onChange={setPseudo}
        help={SIGN_IN_TEXTS.pseudoHelp}
        error={fieldErrors.pseudo}
        serverError={apiErrors.fields.pseudo}
        answerId={answerId}
        inputRef={pseudoRef}
      />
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
        inputRef={emailRef}
      />
      <TextField
        label={SIGN_IN_TEXTS.passwordLabel}
        type="password"
        name="new-password"
        autoComplete={AUTOCOMPLETE.newPassword}
        placeholder={SIGN_IN_TEXTS.newPasswordPlaceholder}
        value={password}
        onChange={setPassword}
        help={SIGN_IN_TEXTS.newPasswordHelp}
        error={fieldErrors.password}
        serverError={apiErrors.fields.password}
        answerId={answerId}
        inputRef={passwordRef}
      />
      <SubmitButton
        label={SIGN_IN_TEXTS.signUp}
        pendingLabel={SIGN_IN_TEXTS.signingUp}
        isPending={isSending}
      />
      <p className="sign-in-form__privacy">
        {SIGN_IN_TEXTS.privacyBefore}
        <Link className="sign-in-form__privacy-link" to={ROUTE_PATHS.privacy}>
          {SIGN_IN_TEXTS.privacyLink}
        </Link>
        {SIGN_IN_TEXTS.privacyAfter}
      </p>
    </form>
  );
}
