import { Link } from 'react-router';
import { TEXT_PART_KINDS } from './constants.js';
import { readTextPart } from './utils.js';

/**
 * @typedef {object} TextPartProps
 * @property {unknown} [part] The piece of the paragraph, as `PRIVACY_SECTIONS` writes it: a
 *   string, or a link with its `text` and its `to` or `href`.
 * @property {string} [linkClassName] The class of the link, when the piece is one.
 */

/**
 * One piece of a paragraph of the privacy policy, inside its sentence: plain text, a link to a
 * screen of the app, which the router follows, or a link outside the app, such as the address to
 * write to. A link that leads nowhere shows its text alone, and a piece of no known form renders
 * nothing. A link to a screen needs a router around it.
 *
 * @param {TextPartProps} props
 */
export function TextPart({ part, linkClassName }) {
  const read = readTextPart(part);
  if (read === null) return null;

  if (read.kind === TEXT_PART_KINDS.route) {
    return (
      <Link className={linkClassName} to={read.target}>
        {read.text}
      </Link>
    );
  }
  if (read.kind === TEXT_PART_KINDS.external) {
    return (
      <a className={linkClassName} href={read.target}>
        {read.text}
      </a>
    );
  }
  return read.text;
}
