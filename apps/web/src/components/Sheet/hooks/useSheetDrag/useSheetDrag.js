import { useRef } from 'react';
import { DRAG_OFFSET_PROPERTY, DRAG_SLOP_PX } from './constants.js';
import { getDragOffset, isDismissDrag } from './utils.js';

/**
 * @typedef {object} UseSheetDragParams
 * @property {import('react').RefObject<HTMLElement | null>} sheetRef The element of the sheet,
 *   which follows the pointer down through the `--sheet-drag-offset` property of Sheet.css.
 * @property {() => void} [onDismiss] Called when the sheet is dragged down far enough to close.
 */

/**
 * @typedef {object} SheetDragHandlers
 * @property {(event: import('react').PointerEvent) => void} onPointerDown Starts a drag.
 * @property {(event: import('react').PointerEvent) => void} onPointerMove Moves the sheet down.
 * @property {(event: import('react').PointerEvent) => void} onPointerUp Ends the drag, and closes
 *   the sheet when it went far enough.
 * @property {(event: import('react').PointerEvent) => void} onPointerCancel Puts the sheet back,
 *   such as when the browser scrolls a list of the sheet instead.
 * @property {(event: import('react').MouseEvent) => void} onClickCapture Swallows the click that
 *   ends a drag, so that a drag that started on a control never presses it.
 */

/**
 * Lets the player close a sheet by dragging it down, with a finger, a pen or a mouse: the sheet
 * follows the pointer, closes past a quarter of its height, and slides back otherwise. It sets
 * `data-dragging` on the sheet during the drag, which Sheet.css reads to follow the pointer
 * without delay.
 *
 * @param {UseSheetDragParams} params
 * @returns {SheetDragHandlers} The handlers of the sheet.
 * @example
 * const dragHandlers = useSheetDrag({ sheetRef, onDismiss: onClose });
 * return <div ref={sheetRef} {...dragHandlers}>…</div>;
 */
export function useSheetDrag({ sheetRef, onDismiss }) {
  const dragRef = useRef(null);
  const wasDraggedRef = useRef(false);

  const putSheetBack = () => {
    const sheet = sheetRef.current;
    sheet?.style.removeProperty(DRAG_OFFSET_PROPERTY);
    delete sheet?.dataset.dragging;
  };

  /** @param {import('react').PointerEvent} event */
  const onPointerDown = (event) => {
    wasDraggedRef.current = false;
    const isMainPress = event.isPrimary && event.button === 0;
    if (!isMainPress) return;
    dragRef.current = { pointerId: event.pointerId, startY: event.clientY, offset: 0 };
  };

  /** @param {import('react').PointerEvent} event */
  const onPointerMove = (event) => {
    const drag = dragRef.current;
    if (drag?.pointerId !== event.pointerId) return;
    drag.offset = getDragOffset({ startY: drag.startY, y: event.clientY });
    const sheet = sheetRef.current;
    if (!sheet) return;
    sheet.dataset.dragging = '';
    sheet.style.setProperty(DRAG_OFFSET_PROPERTY, `${drag.offset}px`);
  };

  /** @param {import('react').PointerEvent} event */
  const onPointerUp = (event) => {
    const drag = dragRef.current;
    if (drag?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    wasDraggedRef.current = drag.offset > DRAG_SLOP_PX;
    const height = sheetRef.current?.offsetHeight;
    putSheetBack();
    if (isDismissDrag({ offset: drag.offset, height })) onDismiss?.();
  };

  /** @param {import('react').PointerEvent} event */
  const onPointerCancel = (event) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    putSheetBack();
  };

  /** @param {import('react').MouseEvent} event */
  const onClickCapture = (event) => {
    if (!wasDraggedRef.current) return;
    wasDraggedRef.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onClickCapture };
}
