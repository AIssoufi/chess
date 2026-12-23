import { useId } from 'react';
import { BANNER_ICON_PATHS } from '../FormBanner/constants.js';
import { StrokeIcon } from '../StrokeIcon/StrokeIcon.jsx';
import { ERROR_ICON_SIZE_PX } from './constants.js';
import { getInputClassName } from './utils.js';
import './TextField.css';

/**
 * @typedef {object} TextFieldProps
 * @property {string} [label] The visible label of the field, which names its input.
 * @property {string} [value] The text of the input.
 * @property {(value: string) => void} [onChange] Called with the new text at each change.
 * @property {'text' | 'email' | 'password'} [type] The type of the input, `text` by default.
 * @property {string} [name] The name of the input, which password managers read.
 * @property {string} [autoComplete] What the browser may fill in, such as `email` or
 *   `current-password`.
 * @property {string} [placeholder] An example of a value; never the only hint.
 * @property {string} [help] A help text under the input, read after its label.
 * @property {string} [error] The message of an error under the input, in place of the help, which
 *   marks the input as invalid.
 * @property {boolean} [isInvalid] Whether the input shows as invalid without a message of its own,
 *   as both fields of a wrong password do.
 * @property {import('react').ReactNode} [labelAction] A control at the end of the line of the label,
 *   such as « Mot de passe oublié ? ».
 * @property {import('react').Ref<HTMLInputElement>} [inputRef] The ref of the input, to focus it.
 */

/**
 * The Field of the design system: a visible label, the input, then its help or its error, as the
 * "Connexion" and "Compte modales" artboards draw them. The input reads its help or its error as
 * its description, and says it is invalid while it has an error, so that a screen reader reads the
 * message as it reaches the field. The warning sign of the banners starts an error, never a help, and
 * stays out of that description.
 *
 * @param {TextFieldProps} props
 */
export function TextField({
  label = '',
  value = '',
  onChange,
  type = 'text',
  name,
  autoComplete,
  placeholder,
  help,
  error,
  isInvalid = false,
  labelAction = null,
  inputRef,
}) {
  const inputId = useId();
  const noteId = useId();
  const hasError = typeof error === 'string' && error !== '';
  const note = hasError ? error : help;
  const hasNote = typeof note === 'string' && note !== '';
  const showsInvalid = hasError || isInvalid;

  return (
    <div className="ec-field text-field">
      <div className="text-field__head">
        <label className="ec-label text-field__label" htmlFor={inputId}>
          {label}
        </label>
        {labelAction}
      </div>
      <input
        id={inputId}
        ref={inputRef}
        className={getInputClassName({ isInvalid: showsInvalid })}
        type={type}
        name={name}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={value}
        aria-invalid={showsInvalid || undefined}
        aria-describedby={hasNote ? noteId : undefined}
        onChange={(event) => onChange?.(event.target.value)}
      />
      {hasNote && (
        <span
          id={noteId}
          className={
            hasError ? 'ec-help ec-help--error text-field__note' : 'ec-help text-field__note'
          }
        >
          {hasError && (
            <span className="ec-help__icon">
              <StrokeIcon path={BANNER_ICON_PATHS.error} size={ERROR_ICON_SIZE_PX} />
            </span>
          )}
          <span>{note}</span>
        </span>
      )}
    </div>
  );
}
