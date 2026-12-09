import { useEffect, useRef } from 'react';

/**
 * @typedef {object} UseMenuDismissParams
 * @property {boolean} [isOpen] Whether the menu shows; the hook listens only then.
 * @property {import('react').RefObject<HTMLElement | null>} [containerRef] The element that holds
 *   the button and the menu: a press inside it keeps the menu open.
 * @property {() => void} [onDismiss] Called by a press outside it.
 */

/**
 * Closes a menu when the player presses anywhere outside it, with a mouse, a finger or a pen, as
 * a menu of the platform does. Escape and the Tab key are the menu's own business, since the focus
 * is inside it.
 *
 * @param {UseMenuDismissParams} params
 */
export function useMenuDismiss({ isOpen = false, containerRef, onDismiss }) {
  const onDismissRef = useRef(onDismiss);

  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    if (!isOpen) return undefined;

    /** @param {PointerEvent} event */
    const handlePointerDown = (event) => {
      const container = containerRef?.current ?? null;
      const isInside = container !== null && container.contains(event.target);
      if (!isInside) onDismissRef.current?.();
    };

    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isOpen, containerRef]);
}
