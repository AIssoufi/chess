import { useCallback, useEffect } from 'react';
import { CANCEL_KEY, FOCUS_KEY } from './constants.js';
import { getFocusableElements, getNextFocusIndex, shouldRestoreFocus } from './utils.js';

/**
 * @typedef {object} UseDialogFocusParams
 * @property {import('react').RefObject<HTMLElement | null>} dialogRef The element of the dialog,
 *   which takes the focus itself when nothing inside it can, so it needs `tabIndex={-1}` then.
 * @property {import('react').RefObject<HTMLElement | null>} [contentRef] The part of the dialog
 *   whose first focusable element takes the focus when it opens; the whole dialog by default.
 * @property {import('react').RefObject<HTMLElement | null>} [initialFocusRef] The control that
 *   takes the focus when the dialog opens, in place of the first one, such as the button that
 *   cancels a decision that ends the game.
 * @property {import('react').RefObject<HTMLElement | null>} [returnFocusRef] The element that
 *   takes the focus when the dialog closes, when the element that had it before is no longer on
 *   the page, such as a button that the screen took away as it opened the dialog.
 * @property {() => void} [onCancel] Called on Escape, wherever the focus is.
 */

/**
 * Handles the focus of a modal dialog, as the Modal of the design system asks: the first control,
 * or the one it is given, takes the focus when the dialog opens, Tab and Shift+Tab stay inside it,
 * Escape cancels wherever the focus is, and the element that had the focus gets it back when the
 * dialog closes, or the element of `returnFocusRef` when that one left the page, unless the screen
 * moved the focus elsewhere first.
 *
 * @param {UseDialogFocusParams} params
 * @returns {(event: import('react').KeyboardEvent) => void} The `onKeyDown` handler of the
 *   dialog, which keeps the Tab key inside it.
 * @example
 * const handleKeyDown = useDialogFocus({ dialogRef, onCancel });
 * return <div role="dialog" ref={dialogRef} onKeyDown={handleKeyDown}>…</div>;
 */
export function useDialogFocus({
  dialogRef,
  contentRef,
  initialFocusRef,
  returnFocusRef,
  onCancel,
}) {
  // A passive effect: its cleanup runs once the dialog has left the page, after React has put the
  // focus back where it was before the update, so that this focus is the last word.
  useEffect(() => {
    const dialog = dialogRef.current;
    const opener = document.activeElement;
    const fallback = returnFocusRef?.current;
    const [firstControl] = getFocusableElements(contentRef?.current ?? dialog);
    (initialFocusRef?.current ?? firstControl ?? dialog)?.focus();
    return () => {
      const activeElement = document.activeElement;
      if (shouldRestoreFocus({ dialog, opener, activeElement })) opener.focus();
      else if (shouldRestoreFocus({ dialog, opener: fallback, activeElement })) fallback.focus();
    };
  }, [dialogRef, contentRef, initialFocusRef, returnFocusRef]);

  // Escape cancels wherever the focus is, even after a click moved it out of the dialog.
  useEffect(() => {
    /** @param {KeyboardEvent} event */
    const handleDocumentKeyDown = (event) => {
      if (event.key !== CANCEL_KEY) return;
      event.preventDefault();
      onCancel?.();
    };
    document.addEventListener('keydown', handleDocumentKeyDown);
    return () => document.removeEventListener('keydown', handleDocumentKeyDown);
  }, [onCancel]);

  return useCallback(
    /** @param {import('react').KeyboardEvent} event */
    (event) => {
      if (event.key !== FOCUS_KEY) return;
      event.preventDefault();
      const controls = getFocusableElements(dialogRef.current);
      const index = getNextFocusIndex({
        index: controls.indexOf(document.activeElement),
        count: controls.length,
        isBackward: event.shiftKey,
      });
      controls[index]?.focus();
    },
    [dialogRef]
  );
}
