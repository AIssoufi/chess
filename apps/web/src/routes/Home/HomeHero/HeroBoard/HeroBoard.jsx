import { preloadPiecesFont } from '../../../../design-system/pieces-font/pieces-font.js';
import { toPieceGlyph } from '../../../../utils/pieces.js';
import { HERO_BOARD_LABEL, HERO_FEN, HERO_LAST_MOVE } from './constants.js';
import { buildBoardSquares, getPieceClassName, getSquareClassName } from './utils.js';
import './HeroBoard.css';

/** The squares of the board of the hero, computed once: the position never changes. */
const HERO_SQUARES = buildBoardSquares({ fen: HERO_FEN, lastMove: HERO_LAST_MOVE });

/**
 * The board of the home's hero: a picture of a game after 1. e4 e5 2. Cf3, at the size of the
 * hero board of the tokens, with the cards "Dernier coup" and "Aux noirs de jouer" that float over
 * its corners. Its squares are not buttons, since the mockup gives the board no action. Under
 * 720 px, it narrows to the width of the screen and keeps only the turn, as "Mobile accueil" draws
 * it. The squares are the tracks of a grid, so that no layout depends on the width of the glyphs.
 * It preloads the font of the pieces, as the Board component does.
 */
export function HeroBoard() {
  preloadPiecesFont();
  return (
    <div className="hero-board">
      <div className="hero-board__grid" role="img" aria-label={HERO_BOARD_LABEL}>
        {HERO_SQUARES.map((square) => (
          <span key={square.square} className={getSquareClassName(square)}>
            {square.piece !== null && (
              <span className={getPieceClassName(square.piece)}>
                {toPieceGlyph(square.piece.type)}
              </span>
            )}
            {square.rankLabel !== '' && (
              <span className="hero-board__rank">{square.rankLabel}</span>
            )}
            {square.fileLabel !== '' && (
              <span className="hero-board__file">{square.fileLabel}</span>
            )}
          </span>
        ))}
      </div>
      <p className="hero-board__card hero-board__card--last-move">
        <span className="hero-board__caption">Dernier coup</span>
        <span className="hero-board__move">2. Cf3</span>
      </p>
      <p className="hero-board__card hero-board__card--turn">
        <span className="ec-dot ec-dot--busy hero-board__turn-dot" aria-hidden="true" />
        <span className="hero-board__turn">Aux noirs de jouer</span>
        <span className="hero-board__clock">04:52</span>
      </p>
    </div>
  );
}
