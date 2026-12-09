import { getOpponent } from '@chess/rules';
import { getPieceLabel } from '../../game/labels/utils.js';
import { toPieceGlyph } from '../../utils/pieces.js';
import { VisuallyHidden } from '../VisuallyHidden/VisuallyHidden.jsx';
import { ADVANTAGE_SIGN, CAPTURES_LABEL, CAPTURES_SEPARATOR } from './constants.js';
import { getCapturedKeys, getStripClassName } from './utils.js';
import './PlayerStrip.css';

/**
 * @typedef {object} PlayerStripProps
 * @property {string} [name] The name of the player.
 * @property {string} [detail] What follows the name, such as `niveau 4` for the computer.
 * @property {'white' | 'black'} [color] The color of the player, whose king the avatar shows.
 * @property {readonly string[]} [capturedTypes] The types of the pieces the player took, in the
 *   order to show them.
 * @property {number} [advantage] The material advantage of the player in pawns, shown when it is
 *   positive.
 * @property {boolean} [isActive] Whether it is the player's turn, which the brass border shows.
 * @property {boolean} [isCompact] Whether the strip keeps 4 px above and below its content rather
 *   than 10, for the column of a phone held sideways (deviation #391).
 * @property {import('react').ReactNode} [children] What shows at the end of the strip, such as a
 *   clock.
 */

/**
 * The strip of a player, above or below the board (docs/design/system/components/PlayerStrip):
 * the avatar with the king of the player's color, the name and what follows it, the pieces taken,
 * as glyphs on fixed tracks, and the material advantage. It does not know the mode of the game.
 * Each glyph of a piece taken carries its type in `data-captured-type`, and keeps its element while
 * other pieces are taken, so that `findCapturedPiece` finds where a piece just taken lands.
 *
 * @param {PlayerStripProps} props
 */
export function PlayerStrip({
  name = '',
  detail = '',
  color = 'white',
  capturedTypes = [],
  advantage = 0,
  isActive = false,
  isCompact = false,
  children = null,
}) {
  const takenColor = getOpponent(color) ?? 'black';
  const capturedLabels = capturedTypes.map((type) => getPieceLabel({ type, color: takenColor }));
  const capturedKeys = getCapturedKeys(capturedTypes);
  const className = getStripClassName({ isActive, isCompact });
  return (
    <div className={className} data-color={color}>
      <div className="player-strip__identity">
        <span
          className={`ec-avatar ec-avatar--md player-strip__avatar player-strip__avatar--${color}`}
          aria-hidden="true"
        >
          <span className={`player-strip__king player-strip__glyph--${color}`}>
            {toPieceGlyph('king')}
          </span>
        </span>
        <div className="player-strip__text">
          <span className="ec-player__name player-strip__name">
            {name}
            {detail && <span className="ec-player__elo player-strip__detail">{` ${detail}`}</span>}
          </span>
          <span className="player-strip__captures">
            <span className="player-strip__captured" aria-hidden="true">
              {capturedTypes.map((type, index) => (
                <span
                  key={capturedKeys[index]}
                  className={`player-strip__glyph--${takenColor}`}
                  data-captured-type={type}
                >
                  {toPieceGlyph(type)}
                </span>
              ))}
            </span>
            {advantage > 0 && (
              <span className="player-strip__advantage">{`${ADVANTAGE_SIGN}${advantage}`}</span>
            )}
            {capturedLabels.length > 0 && (
              <VisuallyHidden>{`${CAPTURES_LABEL}${capturedLabels.join(CAPTURES_SEPARATOR)}`}</VisuallyHidden>
            )}
          </span>
        </div>
      </div>
      {children}
    </div>
  );
}
