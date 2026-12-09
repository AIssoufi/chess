import { useId, useRef } from 'react';
import { useDialogFocus } from '../../hooks/useDialogFocus/useDialogFocus.js';
import { Sheet } from '../Sheet/Sheet.jsx';
import { getConfirmClassName } from './utils.js';
import './Modal.css';

/**
 * @typedef {object} ModalProps
 * @property {string} [title] The question the modal asks, which names its dialog.
 * @property {import('react').ReactNode} [children] The sentence that says the consequence, which
 *   describes the dialog.
 * @property {string} [cancelText] The name of the button that cancels, such as `Annuler`.
 * @property {string} [confirmText] The name of the button that acts, such as `Déclarer nulle`.
 * @property {boolean} [isDestructive] Whether the action ends or loses something, such as a
 *   resignation, which the button that acts says in coral rather than in brass.
 * @property {boolean} [isSheet] Whether the modal slides up from the bottom of the window in a
 *   sheet, as on a phone, rather than in a window in the middle of its scrim.
 * @property {boolean} [isOverBoard] Whether the scrim covers its board only, as a game modal does,
 *   so that the clocks stay visible, rather than the whole window. The modal then renders inside
 *   the board. A sheet always covers the window.
 * @property {() => void} [onCancel] Called when the player cancels: with the cancel button,
 *   Escape, a press on the scrim or, in a sheet, a press on its grip or a drag of it down.
 * @property {() => void} [onConfirm] Called by the button that acts.
 */

/**
 * The window of a desktop, as the "Modales de partie" artboard draws it: the question, the
 * consequence, then the cancel button on the left and the action on the right.
 *
 * @param {ModalProps} props
 */
function ModalWindow({
  title,
  children,
  cancelText,
  confirmText,
  isDestructive,
  isOverBoard,
  onCancel,
  onConfirm,
}) {
  const titleId = useId();
  const textId = useId();
  const dialogRef = useRef(null);
  const handleKeyDown = useDialogFocus({ dialogRef, onCancel });
  const scrimClassName = isOverBoard ? 'modal modal--over-board' : 'modal';

  /** @param {import('react').MouseEvent} event */
  const handleScrimClick = (event) => {
    const isOnScrim = event.target === event.currentTarget;
    if (isOnScrim) onCancel?.();
  };

  return (
    // The scrim only catches the click beside the window; Escape cancels from the keyboard.
    <div className={scrimClassName} onClick={handleScrimClick}>
      <div
        className="ec-modal modal__window"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={textId}
        tabIndex={-1}
        ref={dialogRef}
        onKeyDown={handleKeyDown}
      >
        <h2 id={titleId} className="ec-modal__title">
          {title}
        </h2>
        <p id={textId} className="modal__text">
          {children}
        </p>
        <div className="ec-modal__actions">
          <button type="button" className="ec-btn ec-btn--secondary" onClick={() => onCancel?.()}>
            {cancelText}
          </button>
          <button
            type="button"
            className={getConfirmClassName({ isDestructive })}
            onClick={() => onConfirm?.()}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * The sheet of a phone, as the "Mobile sheet" artboard draws a modal there: the question, the
 * consequence, then the action over the cancel button, both of the full width. The cancel button
 * takes the focus, as it does first in the window of a desktop, so that Enter never acts by
 * mistake.
 *
 * @param {ModalProps} props
 */
function ModalSheet({
  title,
  children,
  cancelText,
  confirmText,
  isDestructive,
  onCancel,
  onConfirm,
}) {
  const textId = useId();
  const cancelRef = useRef(null);
  return (
    <Sheet title={title} descriptionId={textId} initialFocusRef={cancelRef} onClose={onCancel}>
      <p id={textId} className="modal__text">
        {children}
      </p>
      <div className="modal__sheet-actions">
        <button
          type="button"
          className={getConfirmClassName({ isDestructive, isLarge: true })}
          onClick={() => onConfirm?.()}
        >
          {confirmText}
        </button>
        <button
          type="button"
          className="ec-btn ec-btn--secondary ec-btn--lg"
          ref={cancelRef}
          onClick={() => onCancel?.()}
        >
          {cancelText}
        </button>
      </div>
    </Sheet>
  );
}

/**
 * The Modal of the design system: a dialog for a decision that blocks what follows, with a
 * question, one sentence that says the consequence, and two buttons, cancel and the action. A
 * window in the middle of a scrim on a desktop, over the board alone for a game modal, and a sheet
 * on a phone. The focus is trapped inside, the cancel button takes it first, and it goes back to
 * the button that opened the modal once it closes; Escape and a press on the scrim cancel. The
 * action of a destructive modal, such as « Abandonner », is coral.
 *
 * @param {ModalProps} props
 */
export function Modal({
  title = '',
  children = null,
  cancelText = '',
  confirmText = '',
  isDestructive = false,
  isSheet = false,
  isOverBoard = false,
  onCancel,
  onConfirm,
}) {
  const View = isSheet ? ModalSheet : ModalWindow;
  return (
    <View
      title={title}
      cancelText={cancelText}
      confirmText={confirmText}
      isDestructive={isDestructive}
      isOverBoard={isOverBoard}
      onCancel={onCancel}
      onConfirm={onConfirm}
    >
      {children}
    </View>
  );
}
