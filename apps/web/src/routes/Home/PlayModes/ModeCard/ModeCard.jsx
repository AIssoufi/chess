import { HomeAction } from '../../HomeAction/HomeAction.jsx';
import { toPieceGlyph } from '../../../../utils/pieces.js';
import { CHECK_ICON_SIZE_PX, SMALL_ICON_STROKE_WIDTH } from '../constants.js';
import './ModeCard.css';

/**
 * @typedef {object} ModeCardProps
 * @property {string} [pieceType] The piece whose glyph stands for the mode, such as `'king'`.
 * @property {string} [tag] What the pill of the card says; no pill without it.
 * @property {string} [title] The name of the mode, the heading of the card.
 * @property {string} [text] What the card says of the mode on a wide screen.
 * @property {string} [shortText] What it says under 720 px.
 * @property {readonly string[]} [points] What the mode offers, listed with check marks on a wide
 *   screen.
 * @property {import('../../HomeAction/HomeAction.jsx').HomeActionProps} [action] The button of
 *   the card; none without the path of its screen.
 */

/**
 * The card of a way to play: the glyph of its piece and its pill, its name, what it offers and its
 * button across the width of the card, which ends the card whatever the length of its text. Under
 * 720 px, it keeps the short text and leaves out the list, as "Mobile accueil" draws it. It needs a
 * router around it, for the link of its button.
 *
 * @param {ModeCardProps} props
 */
export function ModeCard({
  pieceType = '',
  tag = '',
  title = '',
  text = '',
  shortText = '',
  points = [],
  action = {},
}) {
  const shownPoints = Array.isArray(points) ? points : [];

  return (
    <article className="ec-card home-mode">
      <div className="home-mode__top">
        <span className="home-mode__glyph" aria-hidden="true">
          {toPieceGlyph(pieceType)}
        </span>
        {tag !== '' && <span className="home-mode__tag">{tag}</span>}
      </div>
      <div className="home-mode__body">
        <h3 className="home-mode__title">{title}</h3>
        <p className="home-mode__text home-wide-only">{text}</p>
        <p className="home-mode__text home-narrow-only">{shortText}</p>
      </div>
      {shownPoints.length > 0 && (
        <ul className="home-mode__points home-wide-only">
          {shownPoints.map((point) => (
            <li key={point} className="home-mode__point">
              <svg
                className="home-mode__check"
                aria-hidden="true"
                width={CHECK_ICON_SIZE_PX}
                height={CHECK_ICON_SIZE_PX}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={SMALL_ICON_STROKE_WIDTH}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M20 6 9 17l-5-5" />
              </svg>
              {point}
            </li>
          ))}
        </ul>
      )}
      <HomeAction {...action} className="home-mode__action" />
    </article>
  );
}
