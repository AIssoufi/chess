import { useDocumentTitle } from '../../hooks/useDocumentTitle/useDocumentTitle.js';
import { SCREEN_NAMES } from '../constants.js';
import { PRIVACY_SECTIONS, PRIVACY_TEXTS } from './constants.js';
import { useScrollToTop } from './hooks/useScrollToTop/useScrollToTop.js';
import { PrivacySection } from './PrivacySection/PrivacySection.jsx';
import './Privacy.css';

/**
 * The privacy policy, at `/confidentialite`, which Google asks for before a site offers its sign-in
 * (#406): its heading, a sentence and the date of its last update, then its sections, one column
 * of reading width. The mockup draws no such screen, so it is built from the tokens of the design
 * system (deviation #414). It opens at its top, even from a link at the bottom of a screen, and
 * names its document after itself. It needs a router around it, for the link to the settings.
 */
export function Privacy() {
  useDocumentTitle(SCREEN_NAMES.privacy);
  useScrollToTop();
  return (
    <main className="privacy">
      <div className="privacy__head">
        <h1 className="privacy__title">{PRIVACY_TEXTS.heading}</h1>
        <p className="privacy__lead">{PRIVACY_TEXTS.lead}</p>
        <p className="privacy__date">
          {PRIVACY_TEXTS.updatedLabel}{' '}
          <time dateTime={PRIVACY_TEXTS.updatedOn}>{PRIVACY_TEXTS.updatedOnLabel}</time>
        </p>
      </div>
      {PRIVACY_SECTIONS.map(({ id, title, paragraphs }) => (
        <PrivacySection key={id} id={id} title={title} paragraphs={paragraphs} />
      ))}
    </main>
  );
}
