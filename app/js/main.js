import { Chessboard, getRivalSquares, toUci } from '@chess/rules';
import PieceFactory from './PieceFactory.js';
import { GAME_OVER_DIALOG_SELECTOR } from './alerts/constants.js';
import {
  hideGameOverAlerts,
  showGameOverAlert,
  writeAlertDetails,
} from './alerts/game-over-dialog.js';
import { shouldStartNewGame } from './alerts/utils.js';
import { enableBoardNavigation, focusSquare } from './board-navigation/roving-focus.js';
import { showCopyrightYear } from './copyright/show-copyright-year.js';
import { GAME_OVER_DIALOG_DELAY_MS } from './game-over/constants.js';
import { getGameOutcome, getOutcomeAlert } from './game-over/utils.js';
import { highlightLastMove } from './last-move/highlight.js';
import { NEW_GAME_BUTTON_SELECTOR } from './new-game/constants.js';
import { getMoveNotation } from './notation/utils.js';
import { PROMOTION_CHOICE_SELECTOR } from './promotion/constants.js';
import {
  getChosenPieceType,
  hidePromotionChoice,
  keepFocusOnPieces,
  showPromotionChoice,
} from './promotion/promotion-choice.js';
import { BOARD_SELECTOR, SQUARE_SELECTOR } from './rendering/constants.js';
import {
  clearCheck,
  markCheck,
  renderCaptures,
  renderCurrentPlayer,
  renderGameOver,
  renderMoveList,
  renderPieces,
  renderSquareLabels,
  renderStatus,
} from './rendering/render.js';
import { renderResult } from './rendering/result.js';
import { clearSavedMoves, readSavedMoves, saveMoves } from './saved-game/storage.js';
import { replayMoves } from './saved-game/utils.js';
import { CLICK_ACTIONS, NO_SELECTION } from './selection/constants.js';
import { highlightSelection } from './selection/highlight.js';
import { getClickAction, getSelection } from './selection/utils.js';

const game = new Chessboard();
const factory = new PieceFactory();
const boardNode = document.querySelector(BOARD_SELECTOR);
const gameOverDialog = document.querySelector(GAME_OVER_DIALOG_SELECTOR);

// The selected square and the squares it can move to
let selection = NO_SELECTION;
// The last move played, as `game.move` returns it, which the status announces and the board marks
let lastMove = null;
// The pieces that could also reach the target square of the last move, which its notation tells
// apart, listed before it was played
let lastRivalSquares = [];
// The notation of each move of the game, in the order they were played
let notations = [];
// Each move of the game in UCI, its promotion chosen, in the order they were played: the moves
// that `localStorage` keeps, so that a reload finds the game
let playedMoves = [];
// The timer that opens the game over dialog, which a new game started meanwhile cancels
let gameOverTimer = null;

// ─── DOM rendering ──────────────────────────────────────────────────────────

function renderLabels() {
  renderSquareLabels({ game, selection });
}

function renderBoard() {
  renderPieces({ game, factory });
  highlightLastMove({ lastMove });
  renderGameOver({ game });
  renderLabels();
}

// ─── Selection and highlighting ─────────────────────────────────────────────

function setSelection(nextSelection) {
  selection = nextSelection;
  highlightSelection({ selection });
  renderLabels();
}

// ─── Check indicator ────────────────────────────────────────────────────────

function showCheck(color) {
  markCheck({ board: game.board, color });
  renderLabels();
}

function hideCheck() {
  clearCheck();
  renderLabels();
}

// ─── Move list ──────────────────────────────────────────────────────────────

// Writes the last move, once its promotion is chosen, at the end of the move list
function recordLastMove({ promotedType, outcome, isCheck }) {
  const notation = getMoveNotation({
    move: lastMove,
    promotedType,
    outcome,
    isCheck,
    rivalSquares: lastRivalSquares,
  });
  if (notation) notations.push(notation);
  renderMoveList({ notations });
}

// ─── Saved game ─────────────────────────────────────────────────────────────

// Adds the last move, once its promotion is chosen, to the game that `localStorage` keeps
function saveLastMove(promotedType) {
  playedMoves.push(toUci({ from: lastMove.from, to: lastMove.to, promotion: promotedType }));
  saveMoves(playedMoves);
}

// ─── After each move ────────────────────────────────────────────────────────

function afterMove() {
  const { outcome, color, winner, isCheck, drawReason } = getGameOutcome({ game });
  const promotedType = lastMove.promotion ? game.getPiece(lastMove.to)?.type : undefined;
  renderStatus({ game, lastMove, outcome, color, winner, isCheck, drawReason });
  recordLastMove({ promotedType, outcome, isCheck });
  saveLastMove(promotedType);
  if (isCheck) showCheck(color);

  const alertName = getOutcomeAlert(outcome);
  if (!alertName) return;
  writeAlertDetails({ dialog: gameOverDialog, winner, drawReason });
  gameOverTimer = setTimeout(
    () => showGameOverAlert({ dialog: gameOverDialog, alertName }),
    GAME_OVER_DIALOG_DELAY_MS
  );
}

// ─── Promotion ──────────────────────────────────────────────────────────────

const promotionWrapper = document.querySelector(PROMOTION_CHOICE_SELECTOR);

promotionWrapper.addEventListener('click', (event) => {
  const type = getChosenPieceType(event);
  if (!type || !game.promotionSquare) return;

  game.promote({ position: game.promotionSquare, type });
  hidePromotionChoice(promotionWrapper);
  renderBoard();
  renderCaptures({ game, factory });
  renderCurrentPlayer({ color: game.currentColor, isOver: game.isOver });
  hideCheck();
  afterMove();
  // The focus goes back to the square of the promoted pawn
  focusSquare({ board: boardNode, square: lastMove?.to });
});

// The choice is required: Escape leaves it open
promotionWrapper.addEventListener('cancel', (event) => event.preventDefault());
promotionWrapper.addEventListener('keydown', keepFocusOnPieces);

// ─── Alerts ─────────────────────────────────────────────────────────────────

// "Rejouer", Escape and any value other than the review start a new game. "Voir la position"
// leaves the final position and its check marker on screen, with the result of the game, where the
// board ignores clicks until "Nouvelle partie".
gameOverDialog.addEventListener('close', () => {
  hideGameOverAlerts(gameOverDialog);
  if (shouldStartNewGame(gameOverDialog.returnValue)) startNewGame();
  else renderResult(getGameOutcome({ game }));
});

// ─── Click handler (delegated to the board) ─────────────────────────────────

function playMove(to) {
  const from = selection.square;
  const rivalSquares = getRivalSquares({ game, from, to });
  const result = game.move({ from, to });
  if (!result) return;

  lastMove = result;
  lastRivalSquares = rivalSquares;

  renderBoard();
  renderCaptures({ game, factory });
  setSelection(NO_SELECTION);
  hideCheck();

  if (result.promotion) {
    showPromotionChoice({
      wrapper: promotionWrapper,
      factory,
      color: game.getPiece(result.to).color,
    });
    return;
  }

  renderCurrentPlayer({ color: game.currentColor, isOver: game.isOver });
  afterMove();
}

boardNode.addEventListener('click', (event) => {
  const square = event.target.closest(SQUARE_SELECTOR)?.dataset.position;
  const action = getClickAction({ game, selection, square });
  if (action === CLICK_ACTIONS.move) playMove(square);
  else if (action === CLICK_ACTIONS.select) setSelection(getSelection({ game, square }));
  else if (action === CLICK_ACTIONS.deselect) setSelection(NO_SELECTION);
});

// ─── New game ───────────────────────────────────────────────────────────────

document.querySelector(NEW_GAME_BUTTON_SELECTOR).addEventListener('click', () => startNewGame());

// ─── Initialization ─────────────────────────────────────────────────────────

// Brings the game back to its starting position, without its pending promotion nor the timer of
// its game over dialog, and renders nothing
function resetGame() {
  clearTimeout(gameOverTimer);
  hidePromotionChoice(promotionWrapper);
  game.initialize();
  lastMove = null;
  lastRivalSquares = [];
  notations = [];
  playedMoves = [];
}

// Renders the whole game: the board, the move list, the captures, the side to move, the check,
// the status, and the result of a finished game, as "Voir la position" shows it
function renderGame() {
  renderMoveList({ notations });
  renderBoard();
  renderCaptures({ game, factory });
  setSelection(NO_SELECTION);
  hideCheck();
  renderCurrentPlayer({ color: game.currentColor, isOver: game.isOver });
  const gameOutcome = getGameOutcome({ game });
  renderStatus({ game, lastMove, ...gameOutcome });
  if (gameOutcome.isCheck) showCheck(gameOutcome.color);
  renderResult(gameOutcome);
}

// Starts a new game and forgets the one that `localStorage` keeps
function startNewGame() {
  resetGame();
  clearSavedMoves();
  renderGame();
}

// Replays the game that `localStorage` keeps, without reopening its game over dialog; a game that
// is missing, unreadable or illegal gives a new game instead
function restoreGame() {
  resetGame();
  const savedGame = replayMoves({ game, moves: readSavedMoves() });
  if (!savedGame) {
    startNewGame();
    return;
  }

  ({ moves: playedMoves, notations, lastMove } = savedGame);
  renderGame();
}

showCopyrightYear();
enableBoardNavigation(boardNode);
restoreGame();
