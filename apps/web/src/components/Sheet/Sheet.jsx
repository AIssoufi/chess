import { useId, useRef } from 'react';
import { useDialogFocus } from '../../hooks/useDialogFocus/useDialogFocus.js';
import { SHEET_TEXTS } from './constants.js';
import { useSheetDrag } from './hooks/useSheetDrag/useSheetDrag.js';
import './Sheet.css';

/**
 * @typedef {object} SheetProps
 * @property {string} [title] The title of the sheet, which names its dialog.
 * @property {boolean} [isAccented] Whether a brass line tops the sheet, as on the promotion
 *   choice of the "Mobile promotion" artboard.
 * @property {string} [descriptionId] The id of the element of the content that describes the
 *   sheet, such as the consequence of a decision, which screen readers read after its title.
 * @property {import('react').RefObject<HTMLElement | null>} [initialFocusRef] The control of the
 *   content that takes the focus when the sheet opens, in place of the first one.
 * @property {import('react').RefObject<HTMLElement | null>} [returnFocusRef] The element that
 *   takes the focus once the sheet closes, when the element that opened it has left the page.
 * @property {() => void} [onClose] Called when the player closes the sheet: with Escape, a press
 *   on the scrim or on the grip, or a drag of the sheet down.
 * @property {import('react').ReactNode} [children] The content of the sheet, under its title.
 */

/**
 * A sheet that slides up from the bottom of the screen over a scrim, the modal of a phone that the
 * "Mobile coups", "Mobile promotion" and "Mobile sheet" artboards draw: a grip, a title, then its
 * content. It is a modal dialog: the first control of the content, or the one it is given, takes
 * the focus, Tab stays inside, and the focus goes back to the element that opened it once it
 * closes, or to the element of `returnFocusRef` when that one has left the page. Escape, a press
 * on the scrim or on the grip, and a drag down close it. It covers the whole window, so it renders
 * outside the board.
 *
 * @param {SheetProps} props
 */
export function Sheet({
  title = '',
  isAccented = false,
  descriptionId,
  initialFocusRef,
  returnFocusRef,
  onClose,
  children = null,
}) {
  const titleId = useId();
  const panelRef = useRef(null);
  const contentRef = useRef(null);
  const handleKeyDown = useDialogFocus({
    dialogRef: panelRef,
    contentRef,
    initialFocusRef,
    returnFocusRef,
    onCancel: onClose,
  });
  const dragHandlers = useSheetDrag({ sheetRef: panelRef, onDismiss: onClose });
  const panelClassName = isAccented ? 'sheet__panel sheet__panel--accented' : 'sheet__panel';

  /** @param {import('react').MouseEvent} event */
  const handleScrimClick = (event) => {
    const isOnScrim = event.target === event.currentTarget;
    if (isOnScrim) onClose?.();
  };

  return (
    // The scrim only catches the press beside the sheet; Escape closes it from the keyboard.
    <div className="sheet" onClick={handleScrimClick}>
      <div
        className={panelClassName}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        ref={panelRef}
        onKeyDown={handleKeyDown}
        {...dragHandlers}
      >
        <button
          type="button"
          className="sheet__grip"
          aria-label={SHEET_TEXTS.close}
          onClick={() => onClose?.()}
        />
        <h2 id={titleId} className="sheet__title">
          {title}
        </h2>
        <div className="sheet__content" ref={contentRef}>
          {children}
        </div>
      </div>
    </div>
  );
}
