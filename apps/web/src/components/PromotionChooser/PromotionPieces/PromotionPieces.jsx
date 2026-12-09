import { PROMOTION_PIECE_TYPES } from '@chess/rules';
import { toPieceGlyph } from '../../../utils/pieces.js';
import { PROMOTION_LABELS } from '../constants.js';
import './PromotionPieces.css';

/**
 * @typedef {object} PromotionPiecesProps
 * @property {'white' | 'black'} [color] The color of the pawn, which its new pieces take.
 * @property {boolean} [isWide] Whether the pieces share the whole width, as in the sheet of the
 *   "Mobile promotion" artboard, rather than squares of the "Modales de partie" artboard.
 * @property {(type: string) => void} [onChoose] Called with the type of the chosen piece, one of
 *   `PROMOTION_PIECE_TYPES`.
 */

/**
 * The four pieces a pawn may become, queen first, each a button named in French and drawn in the
 * pawn's color: the choice of the promotion, over the board or in a sheet.
 *
 * @param {PromotionPiecesProps} props
 */
export function PromotionPieces({ color = 'white', isWide = false, onChoose }) {
  const className = isWide ? 'promotion-pieces promotion-pieces--wide' : 'promotion-pieces';
  return (
    <div className={className}>
      {PROMOTION_PIECE_TYPES.map((type) => (
        <button
          key={type}
          type="button"
          className="promotion-pieces__piece"
          aria-label={PROMOTION_LABELS[type]}
          onClick={() => onChoose?.(type)}
        >
          <span
            className={`promotion-pieces__glyph promotion-pieces__glyph--${color}`}
            aria-hidden="true"
          >
            {toPieceGlyph(type)}
          </span>
        </button>
      ))}
    </div>
  );
}
