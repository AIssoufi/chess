import { useState } from 'react';
import { GAME_MODALS } from '../../constants.js';

/**
 * @typedef {object} UseGameActionsParams
 * @property {import('../../../../game/types.js').GameSource} source The game, which takes back
 *   its moves, declares its draw and takes the resignation.
 * @property {import('react').RefObject<import('../../../Board/Board.jsx').BoardHandle | null>}
 *   boardRef The board, which takes the focus when « Annuler le coup » turns disabled.
 * @property {() => void} [onAction] Called before an action changes the game, so that the screen
 *   forgets its selection and its promotion choice.
 */

/**
 * @typedef {object} GameActions
 * @property {boolean} canUndo Whether « Annuler le coup » may take back a move now.
 * @property {(() => void) | undefined} onUndo Takes back the last move; absent for a mode that
 *   cannot, which then shows no « Annuler le coup ».
 * @property {boolean} canDeclareDraw Whether « Déclarer nulle » may end the game now.
 * @property {(() => void) | undefined} onDeclareDraw Opens the modal that confirms the draw;
 *   absent for a mode that cannot declare one, which then shows no « Déclarer nulle ».
 * @property {boolean} canResign Whether « Abandonner » may end the game now.
 * @property {(() => void) | undefined} onResign Opens the modal that confirms the resignation;
 *   absent for a mode that cannot resign, which then shows no « Abandonner ».
 */

/**
 * @typedef {object} GameActionsState
 * @property {GameActions} actions What the side panel and the action bar of a phone offer.
 * @property {string | null} openModal The modal open to confirm an action, one of
 *   `GAME_MODALS`, or `null` while none is.
 * @property {boolean} focusesEndCard Whether « Rejouer » of the end of game card takes the focus,
 *   once a confirmed action has put the card in the place of the button that opened the modal.
 * @property {() => void} closeModal Closes the modal without its action.
 * @property {() => void} confirmModal Closes the modal and ends the game as it asked: on a draw,
 *   or on the resignation.
 * @property {() => void} reset Forgets the modal and the focus of the card, for a new game.
 */

/**
 * Handles the actions of a game in progress on the game screen: « Annuler le coup », which takes
 * back the last move at once, then « Déclarer nulle » and « Abandonner », which each open a modal
 * that confirms first. Taking back the only move left gives the focus to the piece that came
 * back, since the button turns disabled; a confirmed draw or resignation gives it to « Rejouer »
 * of the end of game card. A mode whose source has no `undo`, `declareDraw` or `resign`, such as
 * the game against the computer for the first two, gets no callback for it, so the screen shows
 * no button that could never act.
 *
 * @param {UseGameActionsParams} params
 * @returns {GameActionsState} The actions and the state of the modal.
 * @example
 * const { actions, openModal, confirmModal } = useGameActions({ source, boardRef });
 * return <GamePanel {...actions} />;
 */
export function useGameActions({ source, boardRef, onAction }) {
  const [openModal, setOpenModal] = useState(null);
  const [focusesEndCard, setFocusesEndCard] = useState(false);
  const offersUndo = typeof source.undo === 'function';
  const offersDraw = typeof source.declareDraw === 'function';
  const offersResignation = typeof source.resign === 'function';

  const undo = () => {
    onAction?.();
    setOpenModal(null);
    const { lastMove, moves } = source.view;
    const isOnlyMoveLeft = moves.length === 1;
    if (!source.undo()) return;
    if (isOnlyMoveLeft) boardRef.current?.focusSquare(lastMove.from);
  };

  /** @param {string} modal The modal to open, one of `GAME_MODALS`. */
  const open = (modal) => {
    onAction?.();
    setOpenModal(modal);
  };

  const confirmModal = () => {
    if (!openModal) return;
    setOpenModal(null);
    const isResignation = openModal === GAME_MODALS.resignation;
    const hasEnded = isResignation ? source.resign() : source.declareDraw();
    if (hasEnded) setFocusesEndCard(true);
  };

  return {
    actions: {
      canUndo: offersUndo && Boolean(source.canUndo),
      onUndo: offersUndo ? undo : undefined,
      canDeclareDraw: offersDraw && Boolean(source.canDeclareDraw),
      onDeclareDraw: offersDraw ? () => open(GAME_MODALS.draw) : undefined,
      canResign: offersResignation && Boolean(source.canResign),
      onResign: offersResignation ? () => open(GAME_MODALS.resignation) : undefined,
    },
    openModal,
    focusesEndCard,
    closeModal: () => setOpenModal(null),
    confirmModal,
    reset: () => {
      setOpenModal(null);
      setFocusesEndCard(false);
    },
  };
}
