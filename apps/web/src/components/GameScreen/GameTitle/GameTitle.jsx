import { Link } from 'react-router';
import { CAPTION_SEPARATOR } from '../constants.js';
import { GAME_TITLE_TEXTS } from './constants.js';
import './GameTitle.css';

/**
 * @typedef {object} GameTitleProps
 * @property {string} [title] The name of the mode, the heading of the screen.
 * @property {string} [timeControl] The time control, shown after the name, outside the heading.
 * @property {string | null} [settingsPath] The path of the settings of the game, which « Changer »
 *   opens after the time control, as the "Partie contre l'ordinateur" artboard does; no link
 *   without it. The link needs a router around the title.
 * @property {boolean} [isProminent] Whether the title opens the screen of a phone, in the larger
 *   type of the title of the mobile header, rather than the line of the side panel.
 */

/**
 * The title of a game: the name of its mode as the heading of the screen, then its time control,
 * such as « Partie locale · Sans limite », and « Changer », the link to its settings, when it has
 * some. It heads the side panel on a desktop and the screen on a phone.
 *
 * @param {GameTitleProps} props
 */
export function GameTitle({
  title = '',
  timeControl = '',
  settingsPath = null,
  isProminent = false,
}) {
  const className = isProminent ? 'game-title game-title--prominent' : 'game-title';
  return (
    <div className={className}>
      <h1 className="game-title__heading">{title}</h1>
      {timeControl && (
        <span className="game-title__time-control">{`${CAPTION_SEPARATOR}${timeControl}`}</span>
      )}
      {settingsPath && (
        <Link className="game-title__settings" to={settingsPath}>
          {GAME_TITLE_TEXTS.settings}
        </Link>
      )}
    </div>
  );
}
