import { getOpponent } from '@chess/rules';
import { useRef, useState } from 'react';
import { LANDSCAPE_PHONE_QUERY, PHONE_LAYOUT_QUERY } from '../../constants/layout.js';
import { getAnnouncement, getReviewAnnouncement } from '../../game/labels/utils.js';
import { getCapturedTypes, getMaterialAdvantage } from '../../game/pieces/utils.js';
import { useMediaQuery } from '../../hooks/useMediaQuery/useMediaQuery.js';
import { useSettings } from '../../settings/hooks/useSettings/useSettings.js';
import { updateSettings } from '../../settings/store.js';
import { Board } from '../Board/Board.jsx';
import { CaptureFlightLayer } from '../CaptureFlightLayer/CaptureFlightLayer.jsx';
import { GameEndCard } from '../GameEndCard/GameEndCard.jsx';
import { Modal } from '../Modal/Modal.jsx';
import { ParticleLayer } from '../ParticleLayer/ParticleLayer.jsx';
import { PlayerStrip } from '../PlayerStrip/PlayerStrip.jsx';
import { findCapturedPiece } from '../PlayerStrip/utils.js';
import { PromotionChooser } from '../PromotionChooser/PromotionChooser.jsx';
import { VisuallyHidden } from '../VisuallyHidden/VisuallyHidden.jsx';
import {
  AUTO_PROMOTION_TYPE,
  BOARD_SECTION_LABEL,
  CAPTION_SEPARATOR,
  NO_TARGETS,
  SQUARE_ACTIONS,
} from './constants.js';
import { GamePanel } from './GamePanel/GamePanel.jsx';
import { useGameActions } from './hooks/useGameActions/useGameActions.js';
import { useReview } from './hooks/useReview/useReview.js';
import { useWinConfetti } from './hooks/useWinConfetti/useWinConfetti.js';
import { LandscapeGameLayout } from './LandscapeGameLayout/LandscapeGameLayout.jsx';
import { PhoneGameLayout } from './PhoneGameLayout/PhoneGameLayout.jsx';
import {
  getBottomColor,
  getDraggableSquares,
  getEndingEffects,
  getModalContent,
  getSquareAction,
} from './utils.js';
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
 * show and which pieces may move. A click, a tap, Enter or Space selects a piece then its target,
 * or the player drags the piece there, with a mouse or a finger: a drop on a square it cannot
 * reach shakes it back to its square, still selected; a pawn that reaches its last rank asks for
 * its new piece first. A live region reads each move.
 * It follows the settings of the visitor: the coordinates and the moves of the selected piece
 * shown or not, a pawn that becomes a queen without asking, and, when the source offers it, a
 * board that turns at each move, whose switch in the panel changes that same setting.
 * « Annuler le coup » takes back the last move, and « Déclarer nulle » and « Abandonner » ask to
 * confirm the draw or the resignation in a modal over the board, or in a sheet on a phone.
 *
 * A move of the move list shows the position after it, read-only: the board, the pieces taken and
 * the live region follow it, the board takes no move, and « Dernier coup » shows the current
 * position again, as does any action of the game. « Revoir » of the end of game card opens that
 * review, on the last move, which takes the focus. The game goes on behind a review. A game that
 * the source found already over, such as after a reload, shows its final position and its result
 * without the card (#262).
 *
 * Under 720 px, `PhoneGameLayout` lays it out as the "Mobile partie" artboard does, and the
 * promotion choice and the modals of the actions open in a sheet rather than over the board. The
 * review happens in the sheet of the moves, which « Revoir » opens, and goes on under the board
 * once the sheet is closed. On a phone held sideways, 500 px high at most, `LandscapeGameLayout`
 * lays it out instead, the board beside a column of the strips, the status, the moves and the
 * action bar (deviation #391): the promotion choice opens over the board, the modals in the middle
 * of the screen, and the end of game card over the board, which « Revoir » or a move of the list
 * puts away.
 *
 * A layer of particles covers the screen: a piece taken bursts into shards on its square, and the
 * game won drops confetti, unless the page reduces its motion. Above it, the piece taken flies
 * from its square to its place in the reserve of the player who took it; when the page reduces its
 * motion, it fades out on its square instead.
 *
 * @param {GameScreenProps} props
 */
export function GameScreen({ source }) {
  const { view, players, ending } = source;
  const boardRef = useRef(null);
  const particlesRef = useRef(null);
  const flightsRef = useRef(null);
  const stripsRootRef = useRef(null);
  const isLandscapePhone = useMediaQuery(LANDSCAPE_PHONE_QUERY);
  const isNarrow = useMediaQuery(PHONE_LAYOUT_QUERY);
  // A phone held sideways opens the windows of a desktop, never a sheet, which would be too high.
  const isPhone = isNarrow && !isLandscapePhone;
  // Its board is too small for the window of a modal, which stands in the middle of the screen.
  const isModalOverBoard = !isPhone && !isLandscapePhone;
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [pendingPromotion, setPendingPromotion] = useState(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isEndCardHidden, setIsEndCardHidden] = useState(source.wasOverAtOpening === true);
  const [focusesShownMove, setFocusesShownMove] = useState(false);
  const [isMoveSheetOpen, setIsMoveSheetOpen] = useState(false);
  const { settings } = useSettings();
  const review = useReview(view);
  useWinConfetti({ isWon: ending?.isWin === true, particlesRef });
  const flipsEachTurn = Boolean(source.canFlipEachTurn) && settings.flipsBoardInLocalGame;
  const clearSelection = () => {
    setSelectedSquare(null);
    setPendingPromotion(null);
  };
  const { actions, openModal, focusesEndCard, closeModal, confirmModal, reset } = useGameActions({
    source,
    boardRef,
    // An action changes the game itself: the board shows it again.
    onAction: () => {
      clearSelection();
      review.stopReview();
    },
  });

  const showsEndCard = ending !== null && !isEndCardHidden;
  // The end of game card takes the place of the move list, but in the sheet of a phone.
  const isReviewShown = review.isReviewing && (!showsEndCard || isMoveSheetOpen);
  const shownView = isReviewShown ? review.shownView : view;

  const bottomColor = getBottomColor({
    turn: view.turn,
    perspective: source.perspective,
    flipsEachTurn,
    isFlipped,
  });
  const topColor = getOpponent(bottomColor);
  const isBoardLocked = Boolean(pendingPromotion) || isReviewShown;
  const playableColor = isBoardLocked ? null : source.playableColor;
  const targets = (selectedSquare && view.legalMoves[selectedSquare]) || NO_TARGETS;
  const shownTargets = settings.showsLegalMoves ? targets : NO_TARGETS;

  const draggableSquares = getDraggableSquares({ view, playableColor });

  /**
   * Plays a move of the selected piece, or asks for the new piece of a pawn first.
   *
   * @param {{ from: string, to: string, isPromotion: boolean }} move The move.
   */
  const playSquareMove = ({ from, to, isPromotion }) => {
    setSelectedSquare(null);
    const asksForPiece = isPromotion && !settings.autoQueen;
    if (asksForPiece) setPendingPromotion({ from, to });
    else if (isPromotion) source.play({ from, to, promotion: AUTO_PROMOTION_TYPE });
    else source.play({ from, to });
  };

  /** @param {string} square */
  const handleSquareClick = (square) => {
    const action = getSquareAction({ view, playableColor, selectedSquare, square });
    if (action.type === SQUARE_ACTIONS.select) setSelectedSquare(action.square);
    if (action.type === SQUARE_ACTIONS.clear) setSelectedSquare(null);
    if (action.type === SQUARE_ACTIONS.move) playSquareMove(action);
  };

  // A dragged piece is selected, which shows its moves.
  /** @param {string} square */
  const handlePieceDragStart = (square) => {
    if (draggableSquares.includes(square)) setSelectedSquare(square);
  };

  /**
   * Plays the move of a dropped piece, as a press on its square then on its target would.
   *
   * @param {{ from: string, to: string }} move The squares it left and was dropped on.
   * @returns {boolean} Whether the move is legal; the board shakes the piece back otherwise, and
   *   keeps it selected.
   */
  const handlePieceDrop = ({ from, to }) => {
    const action = getSquareAction({ view, playableColor, selectedSquare: from, square: to });
    if (action.type !== SQUARE_ACTIONS.move) return false;
    playSquareMove(action);
    return true;
  };

  /**
   * Bursts the piece just taken into shards on its square, and flies it to the reserve of the
   * player who took it.
   *
   * @param {import('../Board/hooks/useCaptureSignal/useCaptureSignal.js').BoardCapture} capture
   *   The piece just taken, with the boxes of its square and of its glyph.
   */
  const handleCapture = ({ box, piece, pieceBox }) => {
    particlesRef.current?.burst(box);
    const landing = findCapturedPiece({
      root: stripsRootRef.current,
      color: getOpponent(piece.color),
      type: piece.type,
    });
    flightsRef.current?.fly({ piece, from: pieceBox, to: landing });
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
    clearSelection();
    reset();
    review.stopReview();
    setIsEndCardHidden(false);
    setFocusesShownMove(false);
    source.startNewGame();
  };

  // The moves take the focus that the card gives up, unlike in a game found over, without a card.
  const putEndCardAway = () => {
    setIsEndCardHidden(true);
    setFocusesShownMove(true);
  };

  // The panel, or the sheet of a phone, takes the place of the card with the last move focused.
  const handleReview = () => {
    review.stopReview();
    putEndCardAway();
    if (isPhone) setIsMoveSheetOpen(true);
  };

  /** @param {number} ply */
  const handleShowMove = (ply) => {
    clearSelection();
    // Held sideways, the moves stay beside the card over the board, which a move puts away.
    if (isLandscapePhone) putEndCardAway();
    review.showMove(ply);
  };

  /** @param {boolean} isOpen */
  const handleMoveSheetChange = (isOpen) => {
    setIsMoveSheetOpen(isOpen);
    // Closed over the end of game card, the sheet takes its review with it.
    if (!isOpen && showsEndCard) review.stopReview();
  };

  /** @param {'white' | 'black'} color */
  const renderStrip = (color) => (
    <PlayerStrip
      name={players[color].name}
      detail={players[color].detail}
      color={color}
      capturedTypes={getCapturedTypes({ moves: shownView.moves, color })}
      advantage={getMaterialAdvantage({ pieces: shownView.pieces, color })}
      isActive={!view.isOver && view.turn === color}
      isCompact={isLandscapePhone}
    />
  );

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
  const modalContent = getModalContent({
    modal: openModal,
    resignationText: source.resignationText,
  });
  const actionModal = modalContent && (
    <Modal
      key={openModal}
      title={modalContent.title}
      cancelText={modalContent.cancel}
      confirmText={modalContent.confirm}
      isDestructive={modalContent.isDestructive}
      isSheet={isPhone}
      isOverBoard={isModalOverBoard}
      onCancel={closeModal}
      onConfirm={confirmModal}
    >
      {modalContent.text}
    </Modal>
  );
  const endCard = showsEndCard ? (
    <GameEndCard
      caption={[source.title, source.timeControl].filter(Boolean).join(CAPTION_SEPARATOR)}
      title={ending.title}
      subtitle={ending.subtitle}
      isWin={ending.isWin}
      focusesReplay={focusesEndCard}
      onReplay={handleNewGame}
      onReview={handleReview}
    />
  ) : null;
  // Held sideways, the column has no room for the card, which stands over the board instead.
  const endCardOverBoard = isLandscapePhone && endCard && (
    <div className="game-screen__end-card-layer">{endCard}</div>
  );
  const board = (
    <Board
      ref={boardRef}
      pieces={shownView.pieces}
      orientation={bottomColor}
      selectedSquare={selectedSquare}
      targets={shownTargets}
      showsCoordinates={settings.showsCoordinates}
      lastMove={shownView.lastMove}
      checkSquare={shownView.checkSquare}
      {...getEndingEffects({ view, ending: isReviewShown ? null : ending })}
      onSquareClick={handleSquareClick}
      draggableSquares={draggableSquares}
      onPieceDragStart={handlePieceDragStart}
      onPieceDrop={handlePieceDrop}
      onCapture={handleCapture}
    >
      {!isPhone && promotionChooser}
      {isModalOverBoard && actionModal}
      {endCardOverBoard}
    </Board>
  );
  const boardColumn = (
    <section className={boardColumnClassName} aria-label={BOARD_SECTION_LABEL} ref={stripsRootRef}>
      {renderStrip(topColor)}
      {board}
      {renderStrip(bottomColor)}
    </section>
  );
  const announcement = isReviewShown ? getReviewAnnouncement(shownView) : getAnnouncement(view);
  const liveRegion = <VisuallyHidden role="status">{announcement}</VisuallyHidden>;
  const effectLayers = (
    <>
      <ParticleLayer ref={particlesRef} />
      <CaptureFlightLayer ref={flightsRef} />
    </>
  );
  const flip = () => setIsFlipped(!isFlipped);
  const panel = {
    status: source.status,
    isOver: view.isOver,
    canFlipEachTurn: source.canFlipEachTurn,
    flipsEachTurn,
    onFlipsEachTurnChange: () => updateSettings({ flipsBoardInLocalGame: !flipsEachTurn }),
    moves: view.moves,
    shownPly: isReviewShown ? review.shownPly : view.moves.length,
    onShowMove: handleShowMove,
    onNewGame: handleNewGame,
  };

  if (isLandscapePhone) {
    return (
      <LandscapeGameLayout
        title={source.title}
        board={board}
        topStrip={renderStrip(topColor)}
        bottomStrip={renderStrip(bottomColor)}
        panel={{
          status: panel.status,
          isOver: panel.isOver,
          moves: panel.moves,
          shownPly: panel.shownPly,
          onShowMove: panel.onShowMove,
          focusesShownMove,
        }}
        actions={actions}
        onFlip={flip}
        rootRef={stripsRootRef}
      >
        {actionModal}
        {liveRegion}
        {effectLayers}
      </LandscapeGameLayout>
    );
  }

  if (isPhone) {
    return (
      <PhoneGameLayout
        title={source.title}
        timeControl={source.timeControl}
        settingsPath={source.settingsPath}
        board={boardColumn}
        endCard={endCard}
        panel={panel}
        actions={actions}
        isMoveSheetOpen={isMoveSheetOpen}
        onMoveSheetChange={handleMoveSheetChange}
        onFlip={flip}
      >
        {promotionChooser}
        {actionModal}
        {liveRegion}
        {effectLayers}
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
            {...actions}
            focusesShownMove={focusesShownMove}
            onFlip={flip}
          />
        )}
      </aside>
      {showsEndCard && <VisuallyHidden as="h1">{source.title}</VisuallyHidden>}
      {liveRegion}
      {effectLayers}
    </main>
  );
}
