import { useMutation } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { resetPassword } from '../../../account/api.js';
import { Dialog } from '../../../components/Dialog/Dialog.jsx';
import { FormBanner } from '../../../components/FormBanner/FormBanner.jsx';
import { SubmitButton } from '../../../components/SubmitButton/SubmitButton.jsx';
import { TextField } from '../../../components/TextField/TextField.jsx';
import { useAnswerError } from '../../../hooks/useAnswerError/useAnswerError.js';
import { AUTOCOMPLETE, FORM_FIELDS, SIGN_IN_TEXTS } from '../constants.js';
import { getFormErrors } from '../utils/errors.js';
import { focusFirstError } from '../utils/focus.js';
import { isFormSending } from '../utils/requests.js';
import { hasErrors, validateConfirmation, validateNewPassword } from '../utils/validation.js';
import { NEW_PASSWORD_TEXTS } from './constants.js';
import './NewPasswordDialog.css';

/**
 * @typedef {object} NewPasswordDialogProps
 * @property {string} [token] The token of the link of the e-mail, which the API checks.
 * @property {boolean} [isSheet] Whether it opens as the sheet of a phone.
 * @property {() => void} [onSaved] Called once the API has saved the new password, which ended
 *   every session.
 * @property {() => void} [onClose] Called by Escape or a press beside it.
 */

/**
 * The dialog « Choisir un nouveau mot de passe » of "Compte modales", which the link of the e-mail
 * of « Mot de passe oublié » opens on the sign-in screen: the new password with its rule, the same
 * password again, then « Enregistrer ». It checks both before it sends them, and shows an expired
 * link above the fields. It needs a `QueryClientProvider` around it.
 *
 * @param {NewPasswordDialogProps} props
 */
export function NewPasswordDialog({ token = '', isSheet = false, onSaved, onClose }) {
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const passwordRef = useRef(null);
  const confirmationRef = useRef(null);
  const mutation = useMutation({ mutationFn: resetPassword, onSuccess: () => onSaved?.() });
  const isSending = isFormSending(mutation);
  const { error, answerId } = useAnswerError({ error: mutation.error, isPending: isSending });
  const apiErrors = getFormErrors(error);

  /** @param {import('react').FormEvent} event */
  const handleSubmit = (event) => {
    event.preventDefault();
    const passwordError = validateNewPassword(password);
    const errors = {
      [FORM_FIELDS.password]: passwordError,
      [FORM_FIELDS.confirmation]:
        passwordError === null ? validateConfirmation({ password, confirmation }) : null,
    };
    setFieldErrors(errors);
    if (hasErrors(errors)) {
      mutation.reset();
      focusFirstError({
        errors,
        refs: { password: passwordRef, confirmation: confirmationRef },
      });
      return;
    }
    mutation.mutate({ token, newPassword: password });
  };

  return (
    <Dialog title={NEW_PASSWORD_TEXTS.title} isSheet={isSheet} onClose={onClose}>
      <form className="new-password__form" noValidate onSubmit={handleSubmit}>
        <FormBanner key={answerId}>{apiErrors.form}</FormBanner>
        <TextField
          label={NEW_PASSWORD_TEXTS.passwordLabel}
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
        <TextField
          label={NEW_PASSWORD_TEXTS.confirmationLabel}
          type="password"
          name="confirm-password"
          autoComplete={AUTOCOMPLETE.newPassword}
          value={confirmation}
          onChange={setConfirmation}
          error={fieldErrors.confirmation}
          inputRef={confirmationRef}
        />
        <SubmitButton
          label={NEW_PASSWORD_TEXTS.save}
          pendingLabel={NEW_PASSWORD_TEXTS.saving}
          isPending={isSending}
          isLarge={false}
        />
      </form>
    </Dialog>
  );
}
