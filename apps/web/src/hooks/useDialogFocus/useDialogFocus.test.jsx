import { fireEvent, render, screen } from '@testing-library/react';
import { useRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useDialogFocus } from './useDialogFocus.js';

/** A dialog with a close button, then two choices, the content that takes the focus first. */
function Dialog({ onCancel, withContent = true, hasControls = true, focusesRook = false }) {
  const dialogRef = useRef(null);
  const contentRef = useRef(null);
  const rookRef = useRef(null);
  const handleKeyDown = useDialogFocus({
    dialogRef,
    contentRef: withContent ? contentRef : undefined,
    initialFocusRef: focusesRook ? rookRef : undefined,
    onCancel,
  });
  return (
    <div role="dialog" tabIndex={-1} ref={dialogRef} onKeyDown={handleKeyDown}>
      {hasControls && <button type="button">Fermer</button>}
      <div ref={contentRef}>
        {hasControls ? (
          <>
            <button type="button">Dame</button>
            <button type="button" ref={rookRef}>
              Tour
            </button>
          </>
        ) : (
          <p>Aucun coup joué</p>
        )}
      </div>
    </div>
  );
}

/** A page with a button that opens the dialog, and one that takes the focus as it closes. */
function Page({ dialogProps = {} }) {
  const [isOpen, setIsOpen] = useState(false);
  const otherRef = useRef(null);
  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)}>
        Ouvrir
      </button>
      <button type="button" ref={otherRef}>
        Ailleurs
      </button>
      {isOpen && (
        <>
          <Dialog {...dialogProps} onCancel={() => setIsOpen(false)} />
          <button
            type="button"
            onClick={() => {
              otherRef.current.focus();
              setIsOpen(false);
            }}
          >
            Fermer ailleurs
          </button>
        </>
      )}
    </>
  );
}

/** Opens the dialog of the page from its button, which takes the focus first. */
function openDialog() {
  const opener = screen.getByRole('button', { name: 'Ouvrir' });
  opener.focus();
  fireEvent.click(opener);
  return opener;
}

describe('useDialogFocus', () => {
  it('focuses the first control of the content when the dialog opens', () => {
    render(<Dialog />);

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Dame' }));
  });

  it('focuses the first control of the whole dialog without a content', () => {
    render(<Dialog withContent={false} />);

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Fermer' }));
  });

  it('focuses the control it is given in place of the first one', () => {
    render(<Dialog focusesRook />);

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Tour' }));
  });

  it('focuses the first control when the control it is given is not on the page', () => {
    render(<Dialog focusesRook hasControls={false} />);

    expect(document.activeElement).toBe(screen.getByRole('dialog'));
  });

  it('focuses the dialog itself when nothing inside it can take the focus', () => {
    render(<Dialog hasControls={false} />);

    expect(document.activeElement).toBe(screen.getByRole('dialog'));
  });

  it('keeps Tab and Shift+Tab inside the dialog', () => {
    render(<Dialog />);
    const [close, queen, rook] = screen.getAllByRole('button');

    fireEvent.keyDown(queen, { key: 'Tab' });
    expect(document.activeElement).toBe(rook);

    fireEvent.keyDown(rook, { key: 'Tab' });
    expect(document.activeElement).toBe(close);

    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(rook);
  });

  it('keeps the focus on a dialog without controls', () => {
    render(<Dialog hasControls={false} />);
    const dialog = screen.getByRole('dialog');

    const isNotCancelled = fireEvent.keyDown(dialog, { key: 'Tab' });

    expect(isNotCancelled).toBe(false);
    expect(document.activeElement).toBe(dialog);
  });

  it('leaves the other keys to the page', () => {
    render(<Dialog />);

    const isNotCancelled = fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowRight' });

    expect(isNotCancelled).toBe(true);
  });

  it('cancels with Escape, wherever the focus is, and stops listening once closed', () => {
    const onCancel = vi.fn();
    const { unmount } = render(<Dialog onCancel={onCancel} />);
    document.activeElement.blur();

    fireEvent.keyDown(document, { key: 'Enter' });
    expect(onCancel).not.toHaveBeenCalled();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);

    unmount();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('lets Escape happen without onCancel', () => {
    render(<Dialog />);

    expect(() => fireEvent.keyDown(document, { key: 'Escape' })).not.toThrow();
  });

  it('gives the focus back to the element that opened the dialog when it closes', () => {
    render(<Page />);
    const opener = openDialog();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Dame' }));

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('gives the focus back when nothing had it as the dialog closed', () => {
    render(<Page />);
    const opener = openDialog();
    document.activeElement.blur();

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(document.activeElement).toBe(opener);
  });

  it('leaves the focus where the screen moved it as the dialog closed', () => {
    render(<Page />);
    openDialog();

    fireEvent.click(screen.getByRole('button', { name: 'Fermer ailleurs' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Ailleurs' }));
  });
});
