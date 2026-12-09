import { useId } from 'react';
import { TextPart } from './TextPart/TextPart.jsx';
import { readParagraphParts } from './utils.js';
import './PrivacySection.css';

/**
 * @typedef {object} PrivacySectionProps
 * @property {string} [id] The id of the section, which a link of an address can target.
 * @property {string} [title] Its heading, which also names the section.
 * @property {readonly unknown[]} [paragraphs] Its paragraphs, in order, each a list of the pieces
 *   that `TextPart` renders, or a lone string.
 */

/**
 * A section of the privacy policy: its heading, then its paragraphs, whose links stand inside the
 * sentences, in the brass of the links of the mockup and underlined. Without props, it renders an
 * empty section under an empty heading; a list of paragraphs that is not an array shows none. Its
 * links to the screens of the app need a router around it.
 *
 * @param {PrivacySectionProps} props
 */
export function PrivacySection({ id, title = '', paragraphs = [] }) {
  const headingId = useId();
  const shownParagraphs = Array.isArray(paragraphs) ? paragraphs : [];
  return (
    <section id={id} className="privacy-section" aria-labelledby={headingId}>
      <h2 id={headingId} className="privacy-section__title">
        {title}
      </h2>
      {shownParagraphs.map((paragraph, paragraphIndex) => (
        <p key={paragraphIndex} className="privacy-section__text">
          {readParagraphParts(paragraph).map((part, partIndex) => (
            <TextPart key={partIndex} part={part} linkClassName="privacy-section__link" />
          ))}
        </p>
      ))}
    </section>
  );
}
