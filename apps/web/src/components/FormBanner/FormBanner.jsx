import { StrokeIcon } from '../StrokeIcon/StrokeIcon.jsx';
import { BANNER_ICON_PATHS, BANNER_TONES } from './constants.js';
import './FormBanner.css';

/**
 * @typedef {object} FormBannerProps
 * @property {'error' | 'ok'} [tone] An error, coral, or a confirmation, sage; an error by default.
 * @property {import('react').ReactNode} [children] The message; without it, nothing shows.
 */

/**
 * The message of a whole form, on the Banner of the design system, as « Erreur de connexion » of
 * "Compte modales" draws it: an icon and one sentence. An error is an alert, which screen readers
 * read at once as it appears; a confirmation is a status, read once they are done.
 *
 * @param {FormBannerProps} props
 */
export function FormBanner({ tone = BANNER_TONES.error, children = null }) {
  const hasMessage = children !== null && children !== undefined && children !== '';
  if (!hasMessage) return null;
  const isOk = tone === BANNER_TONES.ok;
  return (
    <div
      className={
        isOk ? 'ec-banner ec-banner--ok form-banner' : 'ec-banner ec-banner--error form-banner'
      }
      role={isOk ? 'status' : 'alert'}
    >
      <StrokeIcon
        className={isOk ? 'form-banner__icon form-banner__icon--ok' : 'form-banner__icon'}
        path={isOk ? BANNER_ICON_PATHS.ok : BANNER_ICON_PATHS.error}
      />
      <p className="form-banner__text">{children}</p>
    </div>
  );
}
