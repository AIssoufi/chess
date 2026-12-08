import { fireEvent, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { DRAG_OFFSET_PROPERTY, MIN_DISMISS_OFFSET_PX } from './constants.js';
import { useSheetDrag } from './useSheetDrag.js';

/** Where each drag of the tests starts, from the top of the window. */
const START_Y = 500;

/** A sheet with a button, which the player drags. */
function DraggableSheet({ onDismiss, onPress, hasSheet = true }) {
  const sheetRef = useRef(null);
  const handlers = useSheetDrag({ sheetRef: hasSheet ? sheetRef : { current: null }, onDismiss });
  return (
    <div data-testid="sheet" ref={sheetRef} {...handlers}>
      <button type="button" onClick={onPress}>
        Dame
      </button>
    </div>
  );
}

/** The pointer of a finger, the main one of the screen. */
const FINGER = Object.freeze({ pointerId: 1, isPrimary: true, button: 0 });

/** Drags the sheet from START_Y down by a distance, then lifts the finger. */
function drag({ target, distance, pointer = FINGER }) {
  fireEvent.pointerDown(target, { ...pointer, clientY: START_Y });
  fireEvent.pointerMove(target, { ...pointer, clientY: START_Y + distance });
  fireEvent.pointerUp(target, { ...pointer, clientY: START_Y + distance });
}

describe('useSheetDrag', () => {
  it('moves the sheet down with the pointer, without delay', () => {
    render(<DraggableSheet />);
    const sheet = screen.getByTestId('sheet');

    fireEvent.pointerDown(sheet, { ...FINGER, clientY: START_Y });
    fireEvent.pointerMove(sheet, { ...FINGER, clientY: START_Y + 40 });

    expect(sheet.style.getPropertyValue(DRAG_OFFSET_PROPERTY)).toBe('40px');
    expect(sheet.dataset.dragging).toBe('');

    fireEvent.pointerMove(sheet, { ...FINGER, clientY: START_Y - 40 });
    expect(sheet.style.getPropertyValue(DRAG_OFFSET_PROPERTY)).toBe('0px');
  });

  it('closes the sheet dragged far enough, and puts it back in place', () => {
    const onDismiss = vi.fn();
    render(<DraggableSheet onDismiss={onDismiss} />);
    const sheet = screen.getByTestId('sheet');

    drag({ target: sheet, distance: MIN_DISMISS_OFFSET_PX });

    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(sheet.style.getPropertyValue(DRAG_OFFSET_PROPERTY)).toBe('');
    expect(sheet.dataset.dragging).toBeUndefined();
  });

  it('slides a sheet dragged too little back in place, open', () => {
    const onDismiss = vi.fn();
    render(<DraggableSheet onDismiss={onDismiss} />);
    const sheet = screen.getByTestId('sheet');

    drag({ target: sheet, distance: MIN_DISMISS_OFFSET_PX - 1 });

    expect(onDismiss).not.toHaveBeenCalled();
    expect(sheet.style.getPropertyValue(DRAG_OFFSET_PROPERTY)).toBe('');
    expect(sheet.dataset.dragging).toBeUndefined();
  });

  it('puts the sheet back, open, when the browser takes the pointer over', () => {
    const onDismiss = vi.fn();
    render(<DraggableSheet onDismiss={onDismiss} />);
    const sheet = screen.getByTestId('sheet');

    fireEvent.pointerDown(sheet, { ...FINGER, clientY: START_Y });
    fireEvent.pointerMove(sheet, { ...FINGER, clientY: START_Y + 200 });
    fireEvent.pointerCancel(sheet, FINGER);
    fireEvent.pointerUp(sheet, { ...FINGER, clientY: START_Y + 200 });

    expect(onDismiss).not.toHaveBeenCalled();
    expect(sheet.style.getPropertyValue(DRAG_OFFSET_PROPERTY)).toBe('');
  });

  it('follows only the pointer that started the drag', () => {
    const onDismiss = vi.fn();
    render(<DraggableSheet onDismiss={onDismiss} />);
    const sheet = screen.getByTestId('sheet');
    const otherFinger = { ...FINGER, pointerId: 2 };

    fireEvent.pointerDown(sheet, { ...FINGER, clientY: START_Y });
    fireEvent.pointerMove(sheet, { ...otherFinger, clientY: START_Y + 200 });
    fireEvent.pointerCancel(sheet, otherFinger);
    fireEvent.pointerUp(sheet, { ...otherFinger, clientY: START_Y + 200 });

    expect(sheet.style.getPropertyValue(DRAG_OFFSET_PROPERTY)).toBe('');
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it.each([
    ['a second finger', { ...FINGER, isPrimary: false }],
    ['the right button of a mouse', { ...FINGER, button: 2 }],
  ])('does not drag with %s', (_name, pointer) => {
    const onDismiss = vi.fn();
    render(<DraggableSheet onDismiss={onDismiss} />);

    drag({ target: screen.getByTestId('sheet'), distance: 200, pointer });

    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('ignores a pointer that moves or lifts without a drag', () => {
    const onDismiss = vi.fn();
    render(<DraggableSheet onDismiss={onDismiss} />);
    const sheet = screen.getByTestId('sheet');

    fireEvent.pointerMove(sheet, { ...FINGER, clientY: START_Y });
    fireEvent.pointerUp(sheet, { ...FINGER, clientY: START_Y + 200 });
    fireEvent.pointerCancel(sheet, FINGER);

    expect(sheet.style.getPropertyValue(DRAG_OFFSET_PROPERTY)).toBe('');
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('does not press a control at the end of a drag, then presses it again', () => {
    const onPress = vi.fn();
    render(<DraggableSheet onPress={onPress} />);
    const button = screen.getByRole('button', { name: 'Dame' });

    drag({ target: button, distance: 20 });
    fireEvent.click(button);
    expect(onPress).not.toHaveBeenCalled();

    drag({ target: button, distance: 4 });
    fireEvent.click(button);
    expect(onPress).toHaveBeenCalledTimes(1);

    fireEvent.click(button);
    expect(onPress).toHaveBeenCalledTimes(2);
  });

  it('presses a control after a drag that made no click, such as one of a finger', () => {
    const onPress = vi.fn();
    render(<DraggableSheet onPress={onPress} />);
    const button = screen.getByRole('button', { name: 'Dame' });

    drag({ target: button, distance: 20 });
    fireEvent.pointerDown(button, { ...FINGER, clientY: START_Y });
    fireEvent.pointerUp(button, { ...FINGER, clientY: START_Y });
    fireEvent.click(button);

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('drags without onDismiss, and without the element of the sheet', () => {
    const { unmount } = render(<DraggableSheet />);
    expect(() => drag({ target: screen.getByTestId('sheet'), distance: 200 })).not.toThrow();
    unmount();

    render(<DraggableSheet hasSheet={false} onDismiss={vi.fn()} />);
    expect(() => drag({ target: screen.getByTestId('sheet'), distance: 200 })).not.toThrow();
  });
});
