import './SubmitButton.css';

/**
 * @typedef {object} SubmitButtonProps
 * @property {string} [label] The name of the action, such as « Se connecter ».
 * @property {string} [pendingLabel] The name while the server answers, such as « Connexion… »;
 *   the label by default.
 * @property {boolean} [isPending] Whether the form waits for the server.
 * @property {boolean} [isLarge] Whether it is the 52 px primary action of a screen, rather than a
 *   button of 48 px beside « Annuler » in a dialog; large by default.
 */

/**
 * The button that sends a form, the brass primary action. While the form waits for the
 * server, it shows « Bouton en cours » of the "États sur place" artboard: a spinner and a name
 * that says what happens, disabled and busy, at the same width, so that a second press sends
 * nothing.
 *
 * @param {SubmitButtonProps} props
 */
export function SubmitButton({ label = '', pendingLabel, isPending = false, isLarge = true }) {
  const isBusy = isPending === true;
  return (
    <button
      type="submit"
      className={
        isLarge
          ? 'ec-btn ec-btn--primary ec-btn--lg submit-button'
          : 'ec-btn ec-btn--primary submit-button'
      }
      disabled={isBusy}
      aria-busy={isBusy || undefined}
    >
      {isBusy && <span className="submit-button__spinner" aria-hidden="true" />}
      {isBusy ? (pendingLabel ?? label) : label}
    </button>
  );
}
