import { useId, useRef } from 'react';
import { useDialogFocus } from '../../hooks/useDialogFocus/useDialogFocus.js';
import { Sheet } from '../Sheet/Sheet.jsx';
import './Dialog.css';

/**
 * @typedef {object} DialogProps
 * @property {string} [title] The title of the dialog, which names it.
 * @property {import('react').ReactNode} [description] The sentence under the title, which describes
 *   the dialog; none by default.
 * @property {import('react').ReactNode} [icon] A picture above the title, such as the envelope of
 *   « Vérifiez vos e-mails »; none by default.
 * @property {boolean} [isSheet] Whether it slides up from the bottom of the window in a sheet, as on
 *   a phone, rather than in a window in the middle of its scrim.
 * @property {() => void} [onClose] Called when the player closes it: Escape, a press on the scrim
 *   or, in a sheet, on its grip or a drag of it down.
 * @property {import('react').ReactNode} [children] Its content under the description: a form, its
 *   buttons.
 */

/**
 * The window of a desktop, as the "Compte modales" artboard draws the dialogs of the account.
 *
 * @param {DialogProps} props
 */
function DialogWindow({ title, description, icon, onClose, children }) {
  const titleId = useId();
  const descriptionId = useId();
  const windowRef = useRef(null);
  const handleKeyDown = useDialogFocus({ dialogRef: windowRef, onCancel: onClose });
  const hasDescription = description !== null && description !== undefined;

  /** @param {import('react').MouseEvent} event */
  const handleScrimClick = (event) => {
    const isOnScrim = event.target === event.currentTarget;
    if (isOnScrim) onClose?.();
  };

  return (
    // The scrim only catches the click beside the window; Escape closes it from the keyboard.
    <div className="dialog" onClick={handleScrimClick}>
      <div
        className="ec-modal dialog__window"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={hasDescription ? descriptionId : undefined}
        tabIndex={-1}
        ref={windowRef}
        onKeyDown={handleKeyDown}
      >
        {icon}
        <h2 id={titleId} className="ec-modal__title">
          {title}
        </h2>
        {hasDescription && (
          <p id={descriptionId} className="dialog__description">
            {description}
          </p>
        )}
        {children}
      </div>
    </div>
  );
}

/**
 * The sheet of a phone, with the same content as the window.
 *
 * @param {DialogProps} props
 */
function DialogSheet({ title, description, icon, onClose, children }) {
  const descriptionId = useId();
  const hasDescription = description !== null && description !== undefined;
  return (
    <Sheet
      title={title}
      descriptionId={hasDescription ? descriptionId : undefined}
      onClose={onClose}
    >
      {icon}
      {hasDescription && (
        <p id={descriptionId} className="dialog__description">
          {description}
        </p>
      )}
      {children}
    </Sheet>
  );
}

/**
 * A modal dialog of the design system with a content of its own, such as a form: a window in the
 * middle of a scrim on a desktop, a sheet on a phone. The focus goes to its first control and
 * stays inside, Escape and a press beside it close it, and the focus goes back to the control
 * that opened it. For a decision between two buttons, use `Modal`.
 *
 * @param {DialogProps} props
 */
export function Dialog({
  title = '',
  description = null,
  icon = null,
  isSheet = false,
  onClose,
  children = null,
}) {
  const View = isSheet ? DialogSheet : DialogWindow;
  return (
    <View title={title} description={description} icon={icon} onClose={onClose}>
      {children}
    </View>
  );
}
