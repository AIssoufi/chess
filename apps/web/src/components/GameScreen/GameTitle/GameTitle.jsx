import { CAPTION_SEPARATOR } from '../constants.js';
import './GameTitle.css';

/**
 * @typedef {object} GameTitleProps
 * @property {string} [title] The name of the mode, the heading of the screen.
 * @property {string} [timeControl] The time control, shown after the name, outside the heading.
 * @property {boolean} [isProminent] Whether the title opens the screen of a phone, in the larger
 *   type of the title of the mobile header, rather than the line of the side panel.
 */

/**
 * The title of a game: the name of its mode as the heading of the screen, then its time control,
 * such as « Partie locale · Sans limite ». It heads the side panel on a desktop and the screen on
 * a phone.
 *
 * @param {GameTitleProps} props
 */
export function GameTitle({ title = '', timeControl = '', isProminent = false }) {
  const className = isProminent ? 'game-title game-title--prominent' : 'game-title';
  return (
    <div className={className}>
      <h1 className="game-title__heading">{title}</h1>
      {timeControl && (
        <span className="game-title__time-control">{`${CAPTION_SEPARATOR}${timeControl}`}</span>
      )}
    </div>
  );
}
