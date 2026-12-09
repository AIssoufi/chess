import { getSquareLabel } from '../../../game/labels/utils.js';
import { toPieceGlyph } from '../../../utils/pieces.js';
import { getCoordinateClassName } from '../utils/squares.js';

/**
 * @typedef {object} BoardSquareProps
 * @property {string} [square] The square, such as `'e4'`.
 * @property {import('../../../game/types.js').Piece | null} [piece] The piece on the square.
 * @property {boolean} [isLight] Whether the square is light.
 * @property {boolean} [isLastMove] Whether the last move left or reached the square.
 * @property {boolean} [isSelected] Whether the piece of the square is selected.
 * @property {boolean} [isTarget] Whether the selected piece can move to the square.
 * @property {boolean} [isCheck] Whether the square holds a king in check.
 * @property {boolean} [isFallenKing] Whether its king tips over, mated.
 * @property {boolean} [isLitKing] Whether its king lights up, on a draw.
 * @property {boolean} [isRaised] Whether the square shows above the others, for a piece that
 *   rises or slides over them.
 * @property {boolean} [isDraggable] Whether the player may drag its piece: a finger then drags it
 *   rather than scrolls the page.
 * @property {boolean} [isDragged] Whether its piece follows the pointer, above every other square.
 * @property {import('../../../game/types.js').Piece | null} [takenPiece] The piece just taken on
 *   the square, hidden there for the screen to fly it away, or which fades out when the page
 *   reduces its motion.
 * @property {number} [takenKey] The number of the move that took it, so that each capture bursts
 *   anew.
 * @property {string | null} [file] The file letter shown in the corner, on the bottom row.
 * @property {string | null} [rank] The rank number shown in the corner, on the left column.
 * @property {boolean} [isTabbable] Whether the Tab key reaches the square.
 * @property {(square: string) => void} [onClick] Called with the square when it is clicked,
 *   tapped, or chosen with Enter or Space.
 * @property {(square: string) => void} [onFocus] Called with the square when it takes the focus.
 */

/**
 * One square of the board: a button named for screen readers, such as « e4, cavalier blanc »,
 * with its piece as a glyph, the dot or ring of a possible move, and its coordinate in a corner.
 *
 * @param {BoardSquareProps} props
 */
export function BoardSquare({
  square = '',
  piece = null,
  isLight = false,
  isLastMove = false,
  isSelected = false,
  isTarget = false,
  isCheck = false,
  isFallenKing = false,
  isLitKing = false,
  isRaised = false,
  isDraggable = false,
  isDragged = false,
  takenPiece = null,
  takenKey = 0,
  file = null,
  rank = null,
  isTabbable = false,
  onClick,
  onFocus,
}) {
  const classNames = [
    'board__square',
    isLight ? 'board__square--light' : 'board__square--dark',
    isLastMove && 'board__square--last',
    isSelected && 'board__square--selected',
    isTarget && 'board__square--target',
    isCheck && 'board__square--check',
    isRaised && 'board__square--raised',
    isDraggable && 'board__square--draggable',
    isDragged && 'board__square--dragged',
  ];
  const pieceClassNames = [
    'board__piece',
    'ec-piece',
    `ec-piece--${piece?.color}`,
    isFallenKing && 'board__piece--fallen',
    isLitKing && 'board__piece--lit',
  ];
  const hintClassName = piece ? 'board__hint board__hint--ring' : 'board__hint board__hint--dot';
  const coordinateClassName = getCoordinateClassName({
    isLight,
    isHighlighted: isLastMove || isSelected,
  });
  return (
    <button
      type="button"
      role="gridcell"
      className={classNames.filter(Boolean).join(' ')}
      data-square={square}
      aria-label={getSquareLabel({ square, piece, isSelected, isTarget, isCheck })}
      tabIndex={isTabbable ? 0 : -1}
      onClick={() => onClick?.(square)}
      onFocus={() => onFocus?.(square)}
    >
      {isTarget && <span className={hintClassName} aria-hidden="true" />}
      {takenPiece && (
        <span
          key={takenKey}
          className={`board__taken ec-piece ec-piece--${takenPiece.color}`}
          data-taken=""
          aria-hidden="true"
        >
          {toPieceGlyph(takenPiece.type)}
        </span>
      )}
      {piece && (
        <span
          className={pieceClassNames.filter(Boolean).join(' ')}
          data-piece=""
          aria-hidden="true"
        >
          {toPieceGlyph(piece.type)}
        </span>
      )}
      {file && (
        <span
          className={`${coordinateClassName} board__coordinate board__coordinate--file`}
          aria-hidden="true"
        >
          {file}
        </span>
      )}
      {rank && (
        <span
          className={`${coordinateClassName} board__coordinate board__coordinate--rank`}
          aria-hidden="true"
        >
          {rank}
        </span>
      )}
    </button>
  );
}
