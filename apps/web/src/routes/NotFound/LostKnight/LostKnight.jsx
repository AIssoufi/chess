import { BADGE_MARK, KNIGHT_GLYPH, SQUARE_SHADES } from './constants.js';
import './LostKnight.css';

/**
 * The picture of the not-found screen, after the « Erreur » artboard: a piece of the board, two
 * rows of four squares, with a white knight that sways in the middle and a « ? » badge in the top
 * right corner. It holds still when the device asks for reduced motion. It is decoration, hidden
 * from assistive technologies: the heading of the screen says what it shows.
 */
export function LostKnight() {
  return (
    <div className="lost-knight" aria-hidden="true">
      {SQUARE_SHADES.map((shade, index) => (
        <span key={index} className={`lost-knight__square lost-knight__square--${shade}`} />
      ))}
      <span className="lost-knight__piece">
        <span className="lost-knight__glyph">{KNIGHT_GLYPH}</span>
      </span>
      <span className="lost-knight__badge">{BADGE_MARK}</span>
    </div>
  );
}
