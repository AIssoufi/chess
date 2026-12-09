import { getOpponent } from '@chess/rules';
import { useRef, useState } from 'react';
import { getAnnouncement } from '../../game/labels/utils.js';
import { getCapturedTypes, getMaterialAdvantage } from '../../game/pieces/utils.js';
import { useMediaQuery } from '../../hooks/useMediaQuery/useMediaQuery.js';
import { useSettings } from '../../settings/hooks/useSettings/useSettings.js';
import { updateSettings } from '../../settings/store.js';
import { Board } from '../Board/Board.jsx';
import { GameEndCard } from '../GameEndCard/GameEndCard.jsx';
import { PlayerStrip } from '../PlayerStrip/PlayerStrip.jsx';
import { PromotionChooser } from '../PromotionChooser/PromotionChooser.jsx';
import { VisuallyHidden } from '../VisuallyHidden/VisuallyHidden.jsx';
import {
  AUTO_PROMOTION_TYPE,
  BOARD_SECTION_LABEL,
  CAPTION_SEPARATOR,
  NO_TARGETS,
  PHONE_LAYOUT_QUERY,
  SQUARE_ACTIONS,
} from './constants.js';
import { GamePanel } from './GamePanel/GamePanel.jsx';
import { PhoneGameLayout } from './PhoneGameLayout/PhoneGameLayout.jsx';
import { getBottomColor, getEndingEffects, getSquareAction } from './utils.js';
import './GameScreen.css';

/**
 * @typedef {object} GameScreenProps
 * @property {import('../../game/types.js').GameSource} source The game to play: the local game,
 *   the game against the computer, and later the online game. Required: a game screen without a
 *   game has nothing to show, so its route always hands one.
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
 * It follows the settings of the visitor: the coordinates and the moves of the selected piece
 * shown or not, a pawn that becomes a queen without asking, and, when the source offers it, a
 * board that turns at each move, whose switch in the panel changes that same setting.
 *
 * Under 720 px, `PhoneGameLayout` lays it out as the "Mobile partie" artboard does, and the
 * promotion choice opens in a sheet rather than over the board.
 *
 * @param {GameScreenProps} props
 */
export function GameScreen({ source }) {
  const { view, players, ending } = source;
  const boardRef = useRef(null);
  const isPhone = useMediaQuery(PHONE_LAYOUT_QUERY);
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [pendingPromotion, setPendingPromotion] = useState(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);
  const { settings } = useSettings();
  const flipsEachTurn = Boolean(source.canFlipEachTurn) && settings.flipsBoardInLocalGame;

  const bottomColor = getBottomColor({
    turn: view.turn,
    perspective: source.perspective,
    flipsEachTurn,
    isFlipped,
  });
  const topColor = getOpponent(bottomColor);
  const playableColor = pendingPromotion ? null : source.playableColor;
  const targets = (selectedSquare && view.legalMoves[selectedSquare]) || NO_TARGETS;
  const shownTargets = settings.showsLegalMoves ? targets : NO_TARGETS;

  /** @param {string} square */
  const handleSquareClick = (square) => {
    const action = getSquareAction({ view, playableColor, selectedSquare, square });
    if (action.type === SQUARE_ACTIONS.select) setSelectedSquare(action.square);
    if (action.type === SQUARE_ACTIONS.clear) setSelectedSquare(null);
    if (action.type !== SQUARE_ACTIONS.move) return;
    setSelectedSquare(null);
    const { from, to } = action;
    const asksForPiece = action.isPromotion && !settings.autoQueen;
    if (asksForPiece) setPendingPromotion({ from, to });
    else if (action.isPromotion) source.play({ from, to, promotion: AUTO_PROMOTION_TYPE });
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
      detail={players[color].detail}
      color={color}
      capturedTypes={getCapturedTypes({ moves: view.moves, color })}
      advantage={getMaterialAdvantage({ pieces: view.pieces, color })}
      isActive={!view.isOver && view.turn === color}
    />
  );

  const showsEndCard = ending !== null && !isReviewing;
  const boardColumnClassName = isPhone
    ? 'game-screen__board-column game-screen__board-column--compact'
    : 'game-screen__board-column';
  const promotionChooser = pendingPromotion && (
    <PromotionChooser
      color={view.turn}
      isSheet={isPhone}
      onChoose={handlePromotionChoice}
      onCancel={handlePromotionCancel}
    />
  );
  const boardColumn = (
    <section className={boardColumnClassName} aria-label={BOARD_SECTION_LABEL}>
      {renderStrip(topColor)}
      <Board
        ref={boardRef}
        pieces={view.pieces}
        orientation={bottomColor}
        selectedSquare={selectedSquare}
        targets={shownTargets}
        showsCoordinates={settings.showsCoordinates}
        lastMove={view.lastMove}
        checkSquare={view.checkSquare}
        {...getEndingEffects({ view, ending })}
        onSquareClick={handleSquareClick}
      >
        {!isPhone && promotionChooser}
      </Board>
      {renderStrip(bottomColor)}
    </section>
  );
  const endCard = showsEndCard ? (
    <GameEndCard
      caption={[source.title, source.timeControl].filter(Boolean).join(CAPTION_SEPARATOR)}
      title={ending.title}
      subtitle={ending.subtitle}
      isWin={ending.isWin}
      onReplay={handleNewGame}
      onReview={handleReview}
    />
  ) : null;
  const liveRegion = <VisuallyHidden role="status">{getAnnouncement(view)}</VisuallyHidden>;
  const flip = () => setIsFlipped(!isFlipped);
  const panel = {
    status: source.status,
    isOver: view.isOver,
    canFlipEachTurn: source.canFlipEachTurn,
    flipsEachTurn,
    onFlipsEachTurnChange: () => updateSettings({ flipsBoardInLocalGame: !flipsEachTurn }),
    moves: view.moves,
    onNewGame: handleNewGame,
  };

  if (isPhone) {
    return (
      <PhoneGameLayout
        title={source.title}
        timeControl={source.timeControl}
        settingsPath={source.settingsPath}
        board={boardColumn}
        endCard={endCard}
        panel={panel}
        onFlip={flip}
      >
        {promotionChooser}
        {liveRegion}
      </PhoneGameLayout>
    );
  }

  return (
    <main className="game-screen">
      {boardColumn}
      <aside className="game-screen__panel">
        {showsEndCard ? (
          endCard
        ) : (
          <GamePanel
            title={source.title}
            timeControl={source.timeControl}
            settingsPath={source.settingsPath}
            isOfflineCapable={source.isOfflineCapable}
            {...panel}
            onFlip={flip}
          />
        )}
      </aside>
      {showsEndCard && <VisuallyHidden as="h1">{source.title}</VisuallyHidden>}
      {liveRegion}
    </main>
  );
}
