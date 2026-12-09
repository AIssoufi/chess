import { useId } from 'react';
import { Link } from 'react-router';
import { useDocumentTitle } from '../../hooks/useDocumentTitle/useDocumentTitle.js';
import { SCREEN_NAMES } from '../constants.js';
import { OFFLINE_CHOICES, OFFLINE_TEXTS, TILE_ICON_SIZE_PX } from './constants.js';
import { NoNetworkIcon } from './NoNetworkIcon/NoNetworkIcon.jsx';
import { OfflinePicture } from './OfflinePicture/OfflinePicture.jsx';
import { reloadPage } from './utils.js';
import './Offline.css';

/**
 * @typedef {object} OfflineProps
 * @property {() => unknown} [onRetry] What « Réessayer » does: loads the page again by default.
 */

/**
 * The « Hors ligne » state, after its artboards: the picture of a lost network, the « Hors ligne »
 * pill, the heading, the sentence and « Réessayer », then the two ways to play that need no network,
 * the local game and the computer, as cards. Under 720 px, it takes the « Mobile hors ligne »
 * artboard: a tile with the icon of the network in place of the picture, and the two ways to play
 * as buttons stacked across the screen. It names its document « Hors ligne », and needs a router
 * around it, for its links.
 *
 * @param {OfflineProps} props
 */
export function Offline({ onRetry = reloadPage }) {
  useDocumentTitle(SCREEN_NAMES.offline);
  const choicesHeadingId = useId();
  const handleRetry = () => {
    if (typeof onRetry === 'function') onRetry();
  };

  return (
    <main className="offline">
      <OfflinePicture />
      <span className="offline__tile" aria-hidden="true">
        <NoNetworkIcon size={TILE_ICON_SIZE_PX} />
      </span>
      <div className="offline__message">
        <p className="offline__label">{OFFLINE_TEXTS.label}</p>
        <h1 className="offline__title">{OFFLINE_TEXTS.heading}</h1>
        <p className="offline__text">{OFFLINE_TEXTS.explanation}</p>
      </div>
      <div className="offline__actions">
        <button type="button" className="ec-btn ec-btn--primary ec-btn--lg" onClick={handleRetry}>
          {OFFLINE_TEXTS.retry}
        </button>
      </div>
      <section className="offline__choices" aria-labelledby={choicesHeadingId}>
        <h2 className="offline__caption" id={choicesHeadingId}>
          {OFFLINE_TEXTS.availableOffline}
        </h2>
        <ul className="offline__choice-list">
          {OFFLINE_CHOICES.map(({ path, title, text }) => (
            <li key={path} className="offline__choice-item">
              <Link className="ec-card offline__choice" to={path}>
                <span className="offline__choice-title">{title}</span>
                <span className="offline__choice-text">{text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
