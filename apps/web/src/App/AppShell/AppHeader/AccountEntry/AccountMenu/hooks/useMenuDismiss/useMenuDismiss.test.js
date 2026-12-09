import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useMenuDismiss } from './useMenuDismiss.js';

/**
 * Puts the container of a menu and an element beside it in the page.
 *
 * @returns {{ containerRef: { current: HTMLElement }, inside: HTMLElement, outside: HTMLElement }}
 */
function createElements() {
  const container = document.createElement('div');
  const inside = document.createElement('button');
  const outside = document.createElement('button');
  container.append(inside);
  document.body.append(container, outside);
  return { containerRef: { current: container }, inside, outside };
}

/**
 * Sends a press on an element, as a mouse, a finger or a pen does.
 *
 * @param {HTMLElement} element The element pressed.
 */
function press(element) {
  element.dispatchEvent(new Event('pointerdown', { bubbles: true }));
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('useMenuDismiss', () => {
  it('closes an open menu at a press outside it, not inside', () => {
    const { containerRef, inside, outside } = createElements();
    const onDismiss = vi.fn();
    renderHook(() => useMenuDismiss({ isOpen: true, containerRef, onDismiss }));

    press(inside);
    expect(onDismiss).not.toHaveBeenCalled();

    press(outside);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('listens to nothing while the menu is closed', () => {
    const { containerRef, outside } = createElements();
    const onDismiss = vi.fn();
    renderHook(() => useMenuDismiss({ containerRef, onDismiss }));

    press(outside);

    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('calls the latest callback, and stops listening once the menu closes', () => {
    const { containerRef, outside } = createElements();
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = renderHook((props) => useMenuDismiss(props), {
      initialProps: { isOpen: true, containerRef, onDismiss: first },
    });

    rerender({ isOpen: true, containerRef, onDismiss: second });
    press(outside);
    rerender({ isOpen: false, containerRef, onDismiss: second });
    press(outside);

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('closes at any press without a container, and takes no callback', () => {
    const { outside } = createElements();
    const onDismiss = vi.fn();
    renderHook(() => useMenuDismiss({ isOpen: true, onDismiss }));
    renderHook(() => useMenuDismiss({ isOpen: true, containerRef: { current: null } }));

    press(outside);

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
