import { BADGE_ICON_SIZE_PX } from '../constants.js';
import { NoNetworkIcon } from '../NoNetworkIcon/NoNetworkIcon.jsx';
import { KING_GLYPH, SQUARE_SHADES } from './constants.js';
import './OfflinePicture.css';

/**
 * The picture of the « Hors ligne » state on a wide screen, after its artboard: a piece of the
 * board, two rows of four squares, with a black king that sways in the middle and the badge of a
 * lost network in the top right corner, as the lost knight of the not-found screen. The king holds
 * still when the page reduces its motion. It is decoration, hidden from assistive technologies.
 */
export function OfflinePicture() {
  return (
    <div className="offline-picture" aria-hidden="true">
      {SQUARE_SHADES.map((shade, index) => (
        <span key={index} className={`offline-picture__square offline-picture__square--${shade}`} />
      ))}
      <span className="offline-picture__piece">
        <span className="offline-picture__glyph">{KING_GLYPH}</span>
      </span>
      <span className="offline-picture__badge">
        <NoNetworkIcon size={BADGE_ICON_SIZE_PX} />
      </span>
    </div>
  );
}
