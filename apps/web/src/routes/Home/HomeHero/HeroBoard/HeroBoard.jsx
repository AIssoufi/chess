import { BoardPicture } from '../../../../components/BoardPicture/BoardPicture.jsx';
import { HERO_BOARD_LABEL, HERO_FEN, HERO_LAST_MOVE } from './constants.js';
import './HeroBoard.css';

/**
 * The board of the home's hero: a picture of a game after 1. e4 e5 2. Cf3, at the size of the
 * hero board of the tokens, with the cards "Dernier coup" and "Aux noirs de jouer" that float over
 * its corners. Its squares are not buttons, since the mockup gives the board no action. Under
 * 720 px, it narrows to the width of the screen and keeps only the turn, as "Mobile accueil" draws
 * it. The board picture preloads the font of the pieces.
 */
export function HeroBoard() {
  return (
    <div className="hero-board">
      <BoardPicture fen={HERO_FEN} lastMove={HERO_LAST_MOVE} label={HERO_BOARD_LABEL} />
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
