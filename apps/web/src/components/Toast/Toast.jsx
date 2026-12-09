import { TOAST_TONES } from './constants.js';
import './Toast.css';

/**
 * @typedef {object} ToastMessage
 * @property {number} id A number of its own, so that the same text shown again is read again.
 * @property {string} message The text of the toast.
 * @property {'ok' | 'error'} [tone] A confirmation, with a sage dot, or a warning, with a coral
 *   one; a confirmation without it.
 * @property {number} [durationMs] How long it stays, which `useToast` keeps; the toast itself
 *   ignores it.
 */

/**
 * @typedef {object} ToastProps
 * @property {ToastMessage | null} [toast] The toast to show; nothing without it.
 */

/**
 * The toast of the design system: a short message at the bottom right of the screen, across the
 * top on a phone, after a dot of its tone. Its live region stays on the page while no toast
 * shows, so that screen readers read each toast as it comes.
 *
 * @param {ToastProps} props
 */
export function Toast({ toast = null }) {
  const hasMessage = typeof toast?.message === 'string' && toast.message !== '';
  const isError = toast?.tone === TOAST_TONES.error;
  const dotClassName = isError ? 'toast__dot toast__dot--error' : 'toast__dot toast__dot--ok';
  return (
    <div className="toast-region" role="status">
      {hasMessage && (
        <div key={toast.id} className="ec-toast toast">
          <span className={`ec-dot ${dotClassName}`} aria-hidden="true" />
          <span className="toast__message">{toast.message}</span>
        </div>
      )}
    </div>
  );
}
