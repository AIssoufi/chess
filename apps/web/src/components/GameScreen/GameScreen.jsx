import { getOpponent } from '@chess/rules';
import { useRef, useState } from 'react';
import { getAnnouncement } from '../../game/labels/utils.js';
import { getCapturedTypes, getMaterialAdvantage } from '../../game/pieces/utils.js';
import { Board } from '../Board/Board.jsx';
import { GameEndCard } from '../GameEndCard/GameEndCard.jsx';
import { PlayerStrip } from '../PlayerStrip/PlayerStrip.jsx';
import { PromotionChooser } from '../PromotionChooser/PromotionChooser.jsx';
import { VisuallyHidden } from '../VisuallyHidden/VisuallyHidden.jsx';
import { BOARD_SECTION_LABEL, CAPTION_SEPARATOR, SQUARE_ACTIONS } from './constants.js';
import { GamePanel } from './GamePanel/GamePanel.jsx';
import { getBottomColor, getEndingEffects, getSquareAction } from './utils.js';
import './GameScreen.css';

/**
 * @typedef {object} GameScreenProps
 * @property {import('../../game/types.js').GameSource} source The game to play: the local game,
 *   and later the game against the computer or online. Required: a game screen without a game
 *   has nothing to show, so its route always hands one.
 */

/**
 * @typedef {object} PendingPromotion
 * @property {string} from The square of the pawn.
 * @property {string} to The square of its last rank that it moves to.
 */

/**
 * The game screen, the same for every mode: the board between the strips of its players, the
 * side panel with the status, the move list and the actions, and the end of game card once the
 * game is over. It plays through a game source and never knows the mode: the source says what to
 * show and which pieces may move. A click, a tap, Enter or Space selects a piece then its target;
 * a pawn that reaches its last rank asks for its new piece first. A live region reads each move.
 *
 * @param {GameScreenProps} props
 */
export function GameScreen({ source }) {
  const { view, players, ending } = source;
  const boardRef = useRef(null);
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [pendingPromotion, setPendingPromotion] = useState(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [flipsEachTurn, setFlipsEachTurn] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);

  const bottomColor = getBottomColor({ turn: view.turn, flipsEachTurn, isFlipped });
  const topColor = getOpponent(bottomColor);
  const playableColor = pendingPromotion ? null : source.playableColor;
  const targets = (selectedSquare && view.legalMoves[selectedSquare]) || [];

  /** @param {string} square */
  const handleSquareClick = (square) => {
    const action = getSquareAction({ view, playableColor, selectedSquare, square });
    if (action.type === SQUARE_ACTIONS.select) setSelectedSquare(action.square);
    if (action.type === SQUARE_ACTIONS.clear) setSelectedSquare(null);
    if (action.type !== SQUARE_ACTIONS.move) return;
    setSelectedSquare(null);
    const { from, to } = action;
    if (action.isPromotion) setPendingPromotion({ from, to });
    else source.play({ from, to });
  };

  /** @param {string} promotion */
  const handlePromotionChoice = (promotion) => {
    const { to } = pendingPromotion;
    setPendingPromotion(null);
    source.play({ ...pendingPromotion, promotion });
    boardRef.current?.focusSquare(to);
  };

  const handlePromotionCancel = () => {
    const { from } = pendingPromotion;
    setPendingPromotion(null);
    boardRef.current?.focusSquare(from);
  };

  const handleNewGame = () => {
    setSelectedSquare(null);
    setPendingPromotion(null);
    setIsReviewing(false);
    source.startNewGame();
  };

  const handleReview = () => {
    setIsReviewing(true);
    boardRef.current?.focusSquare(view.lastMove?.to);
  };

  /** @param {'white' | 'black'} color */
  const renderStrip = (color) => (
    <PlayerStrip
      name={players[color].name}
      color={color}
      capturedTypes={getCapturedTypes({ moves: view.moves, color })}
      advantage={getMaterialAdvantage({ pieces: view.pieces, color })}
      isActive={!view.isOver && view.turn === color}
    />
  );

  const showsEndCard = ending !== null && !isReviewing;
  return (
    <main className="game-screen">
      <section className="game-screen__board-column" aria-label={BOARD_SECTION_LABEL}>
        {renderStrip(topColor)}
        <Board
          ref={boardRef}
          pieces={view.pieces}
          orientation={bottomColor}
          selectedSquare={selectedSquare}
          targets={targets}
          lastMove={view.lastMove}
          checkSquare={view.checkSquare}
          {...getEndingEffects({ view, ending })}
          onSquareClick={handleSquareClick}
        >
          {pendingPromotion && (
            <PromotionChooser
              color={view.turn}
              onChoose={handlePromotionChoice}
              onCancel={handlePromotionCancel}
            />
          )}
        </Board>
        {renderStrip(bottomColor)}
      </section>
      <aside className="game-screen__panel">
        {showsEndCard ? (
          <GameEndCard
            caption={[source.title, source.timeControl].filter(Boolean).join(CAPTION_SEPARATOR)}
            title={ending.title}
            subtitle={ending.subtitle}
            isWin={ending.isWin}
            onReplay={handleNewGame}
            onReview={handleReview}
          />
        ) : (
          <GamePanel
            title={source.title}
            timeControl={source.timeControl}
            isOfflineCapable={source.isOfflineCapable}
            status={source.status}
            isOver={view.isOver}
            canFlipEachTurn={source.canFlipEachTurn}
            flipsEachTurn={flipsEachTurn}
            onFlipsEachTurnChange={() => setFlipsEachTurn(!flipsEachTurn)}
            moves={view.moves}
            onNewGame={handleNewGame}
            onFlip={() => setIsFlipped(!isFlipped)}
          />
        )}
      </aside>
      {showsEndCard && <VisuallyHidden as="h1">{source.title}</VisuallyHidden>}
      <VisuallyHidden role="status">{getAnnouncement(view)}</VisuallyHidden>
    </main>
  );
}
