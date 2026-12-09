import { preloadPiecesFont } from '../../design-system/pieces-font/pieces-font.js';
import { toPieceGlyph } from '../../utils/pieces.js';
import { buildBoardSquares, getPieceClassName, getSquareClassName } from './utils.js';
import './BoardPicture.css';

/**
 * @typedef {object} BoardPictureProps
 * @property {string} [fen] The position, in FEN; an empty board for a value that is not one.
 * @property {readonly string[]} [lastMove] The squares of the last move, which the board
 *   highlights; none without it.
 * @property {string} [label] What screen readers say of the picture, such as the position.
 */

/**
 * A chessboard as a picture, seen from white: the colors, the pieces and the coordinates of the
 * Board component of the design system, without its actions, for a screen that shows a position
 * the player does not play, such as the home or the settings of a game. Its squares are the 64
 * tracks of a grid, so that no layout depends on the width of the glyphs, and its pieces take 80 %
 * of a square through container units. It fills the width of its box, which sets its size, and
 * preloads the font of the pieces, as the Board component does.
 *
 * @param {BoardPictureProps} props
 */
export function BoardPicture({ fen = '', lastMove = [], label = '' }) {
  preloadPiecesFont();
  const squares = buildBoardSquares({ fen, lastMove });
  return (
    <div className="board-picture" role="img" aria-label={label}>
      {squares.map((square) => (
        <span key={square.square} className={getSquareClassName(square)}>
          {square.piece !== null && (
            <span className={getPieceClassName(square.piece)}>
              {toPieceGlyph(square.piece.type)}
            </span>
          )}
          {square.rankLabel !== '' && (
            <span className="board-picture__rank">{square.rankLabel}</span>
          )}
          {square.fileLabel !== '' && (
            <span className="board-picture__file">{square.fileLabel}</span>
          )}
        </span>
      ))}
    </div>
  );
}
