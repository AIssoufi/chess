import { STARTING_FEN } from '@chess/rules';
import { BoardPicture } from '../../../components/BoardPicture/BoardPicture.jsx';
import { DEFAULT_COMPUTER_LEVEL } from '../../../game/levels/constants.js';
import { formatLevel, isComputerLevel } from '../../../game/levels/utils.js';
import { COMPUTER_TEXTS } from '../../../game/sources/computer/constants.js';
import { PREVIEW_BOARD_LABEL } from './constants.js';
import './ComputerPreview.css';

/**
 * @typedef {object} ComputerPreviewProps
 * @property {number} [level] The chosen level, from 1 to 8; the default level, 4, for a value
 *   that is not one.
 */

/**
 * The side of the settings of a game against the computer, after the "Ordinateur" artboard: the
 * board in its starting position, as a picture, over a card that names the opponent and its
 * level, with a chip as its avatar. "Mobile ordinateur" leaves it out under 720 px.
 *
 * @param {ComputerPreviewProps} props
 */
export function ComputerPreview({ level = DEFAULT_COMPUTER_LEVEL }) {
  const shownLevel = isComputerLevel(level) ? level : DEFAULT_COMPUTER_LEVEL;
  return (
    <aside className="computer-preview">
      <div className="computer-preview__board">
        <BoardPicture fen={STARTING_FEN} label={PREVIEW_BOARD_LABEL} />
      </div>
      <p className="computer-preview__card">
        <span className="computer-preview__avatar" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="5" y="5" width="14" height="14" rx="2" />
            <path d="M9 9h6v6H9zM9 1v4M15 1v4M9 19v4M15 19v4M1 9h4M1 15h4M19 9h4M19 15h4" />
          </svg>
        </span>
        <span className="computer-preview__name">
          {COMPUTER_TEXTS.computer}, {formatLevel(shownLevel)}
        </span>
      </p>
    </aside>
  );
}
