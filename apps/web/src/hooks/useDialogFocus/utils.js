import { FOCUSABLE_SELECTOR } from './constants.js';

/**
 * Lists the elements of a container that the Tab key reaches, in the order of the page.
 *
 * @param {Element | null | undefined} container The container, such as a dialog.
 * @returns {HTMLElement[]} Its focusable elements, none without a container.
 * @example
 * getFocusableElements(dialog); // [queenButton, rookButton, bishopButton, knightButton]
 */
export function getFocusableElements(container) {
  if (!container) return [];
  return [...container.querySelectorAll(FOCUSABLE_SELECTOR)];
}

/**
 * Tells which element of a dialog the Tab key focuses next: the next one, or the previous one with
 * Shift, from the last back to the first so that the focus never leaves the dialog. From outside
 * the list, Tab goes to the first element and Shift+Tab to the last.
 *
 * @param {object} params
 * @param {number} params.index The position of the focused element in the list, `-1` when the
 *   focus is elsewhere, such as on the dialog itself.
 * @param {number} params.count The number of focusable elements of the dialog.
 * @param {boolean} params.isBackward Whether Shift is held.
 * @returns {number} The position of the element to focus, `-1` when the dialog has none.
 * @example
 * getNextFocusIndex({ index: 3, count: 4, isBackward: false }); // 0
 * getNextFocusIndex({ index: -1, count: 4, isBackward: true }); // 3
 */
export function getNextFocusIndex({ index, count, isBackward }) {
  const hasElements = Number.isInteger(count) && count > 0;
  if (!hasElements) return -1;
  const isInList = Number.isInteger(index) && index >= 0 && index < count;
  if (!isInList) return isBackward ? count - 1 : 0;
  const step = isBackward ? -1 : 1;
  return (index + step + count) % count;
}

/**
 * Tells whether a dialog that closes gives the focus back to the element that had it when it
 * opened: only when that element is still on the page and the focus was left in the dialog or
 * nowhere, so that a focus that the screen moved itself, such as to a square of the board, stays.
 *
 * @param {object} params
 * @param {Element | null | undefined} params.dialog The dialog that closes.
 * @param {Element | null | undefined} params.opener The element focused when it opened.
 * @param {Element | null | undefined} params.activeElement The element focused now.
 * @returns {boolean} `true` when the focus goes back to the opener.
 * @example
 * shouldRestoreFocus({ dialog, opener: movesButton, activeElement: queenButton }); // true
 * shouldRestoreFocus({ dialog, opener: square, activeElement: otherSquare }); // false
 */
export function shouldRestoreFocus({ dialog, opener, activeElement }) {
  const isOpenerFocusable = typeof opener?.focus === 'function' && opener.isConnected === true;
  const isOpenerBody = opener === opener?.ownerDocument?.body;
  if (!isOpenerFocusable || isOpenerBody) return false;
  const isFocusNowhere = !activeElement || activeElement === activeElement.ownerDocument?.body;
  const isFocusInDialog = Boolean(dialog?.contains(activeElement));
  return isFocusNowhere || isFocusInDialog;
}
