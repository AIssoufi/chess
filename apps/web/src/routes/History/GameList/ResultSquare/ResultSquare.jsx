import { VisuallyHidden } from '../../../../components/VisuallyHidden/VisuallyHidden.jsx';
import { toPieceGlyph } from '../../../../utils/pieces.js';
import { isSideResult } from '../../utils/games.js';
import { RESULT_LETTERS, WINNER_COLORS } from './constants.js';
import './ResultSquare.css';

/**
 * @typedef {object} ResultSquareProps
 * @property {string} result One of `RESULTS`.
 * @property {string} label Its name, such as « Victoire », that a screen reader reads in place of
 *   the letter.
 */

/**
 * The square at the start of a game on a phone, after « Mobile historique »: « V », « D » or « N » in
 * the color of the result. A game on one screen that a side won has no letter in the mockup: the
 * square shows the king of that side, and the line of the row names it (deviation of #496).
 *
 * @param {ResultSquareProps} props
 */
export function ResultSquare({ result, label }) {
  if (isSideResult(result)) {
    const color = WINNER_COLORS[result];
    return (
      <span className="result-square result-square--draw" aria-hidden="true">
        <span className={`result-square__king result-square__king--${color}`}>
          {toPieceGlyph('king')}
        </span>
      </span>
    );
  }
  return (
    <span className={`result-square result-square--${result}`}>
      <span aria-hidden="true">{RESULT_LETTERS[result]}</span>
      <VisuallyHidden>{label}</VisuallyHidden>
    </span>
  );
}
