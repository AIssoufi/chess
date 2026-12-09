import { fireEvent, render, screen, within } from '@testing-library/react';
import { useRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { MIN_DISMISS_OFFSET_PX } from './hooks/useSheetDrag/constants.js';
import { Sheet } from './Sheet.jsx';

/** The pointer of a finger, the main one of the screen. */
const FINGER = Object.freeze({ pointerId: 1, isPrimary: true, button: 0 });

/** A page with a button that opens a sheet of two choices. */
function Page() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)}>
        Coups
      </button>
      {isOpen && (
        <Sheet title="Promouvoir le pion en" onClose={() => setIsOpen(false)}>
          <button type="button">Dame</button>
          <button type="button">Tour</button>
        </Sheet>
      )}
    </>
  );
}

/** Opens the sheet of the page from its button, which takes the focus first. */
function openSheet() {
  const opener = screen.getByRole('button', { name: 'Coups' });
  opener.focus();
  fireEvent.click(opener);
  return { opener, sheet: screen.getByRole('dialog', { name: 'Promouvoir le pion en' }) };
}

describe('Sheet', () => {
  it('shows a modal dialog named by its title, with a grip that closes it, then its content', () => {
    render(
      <Sheet title="Coups">
        <p>Aucun coup joué</p>
      </Sheet>
    );

    const sheet = screen.getByRole('dialog', { name: 'Coups' });
    expect(sheet.getAttribute('aria-modal')).toBe('true');
    expect(within(sheet).getByRole('heading', { level: 2 }).textContent).toBe('Coups');
    expect(within(sheet).getByRole('button').getAttribute('aria-label')).toBe('Fermer');
    expect(within(sheet).getByText('Aucun coup joué')).toBeDefined();
    expect(sheet.classList.contains('sheet__panel--accented')).toBe(false);
  });

  it('tops an accented sheet with a brass line', () => {
    render(<Sheet title="Promouvoir le pion en" isAccented />);

    expect(screen.getByRole('dialog').classList.contains('sheet__panel--accented')).toBe(true);
  });

  it('renders without props, and closes without onClose', () => {
    render(<Sheet />);

    const sheet = screen.getByRole('dialog');
    expect(within(sheet).getByRole('heading', { level: 2 }).textContent).toBe('');
    expect(() => {
      fireEvent.click(within(sheet).getByRole('button', { name: 'Fermer' }));
      fireEvent.click(document.querySelector('.sheet'));
      fireEvent.keyDown(document, { key: 'Escape' });
    }).not.toThrow();
  });

  it('focuses the first control of its content, not the grip, and keeps Tab inside', () => {
    render(<Page />);
    const { sheet } = openSheet();
    const [grip, queen, rook] = within(sheet).getAllByRole('button');

    expect(document.activeElement).toBe(queen);
    fireEvent.keyDown(queen, { key: 'Tab' });
    expect(document.activeElement).toBe(rook);
    fireEvent.keyDown(rook, { key: 'Tab' });
    expect(document.activeElement).toBe(grip);
  });

  it('focuses the control it is given, and is described by the element it names', () => {
    function DecisionSheet() {
      const cancelRef = useRef(null);
      return (
        <Sheet
          title="Déclarer la partie nulle ?"
          descriptionId="consequence"
          initialFocusRef={cancelRef}
        >
          <p id="consequence">La partie s’arrête sur une nulle.</p>
          <button type="button">Déclarer nulle</button>
          <button type="button" ref={cancelRef}>
            Annuler
          </button>
        </Sheet>
      );
    }
    render(<DecisionSheet />);

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Annuler' }));
    expect(screen.getByRole('dialog').getAttribute('aria-describedby')).toBe('consequence');
  });

  it('has no description without one', () => {
    render(<Sheet title="Coups" />);

    expect(screen.getByRole('dialog').hasAttribute('aria-describedby')).toBe(false);
  });

  it('focuses itself when its content has no control', () => {
    render(
      <Sheet title="Coups">
        <p>Aucun coup joué</p>
      </Sheet>
    );

    expect(document.activeElement).toBe(screen.getByRole('dialog'));
  });

  it('closes with Escape and gives the focus back to the button that opened it', () => {
    render(<Page />);
    const { opener } = openSheet();

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('closes with a press on its grip', () => {
    render(<Page />);
    const { opener, sheet } = openSheet();

    fireEvent.click(within(sheet).getByRole('button', { name: 'Fermer' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('closes with a press on the scrim, not inside the sheet', () => {
    const onClose = vi.fn();
    render(<Sheet title="Coups" onClose={onClose} />);

    fireEvent.click(screen.getByRole('dialog'));
    fireEvent.click(screen.getByRole('heading', { level: 2 }));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(document.querySelector('.sheet'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes when dragged down far enough', () => {
    const onClose = vi.fn();
    render(<Sheet title="Coups" onClose={onClose} />);
    const sheet = screen.getByRole('dialog');

    fireEvent.pointerDown(sheet, { ...FINGER, clientY: 400 });
    fireEvent.pointerMove(sheet, { ...FINGER, clientY: 400 + MIN_DISMISS_OFFSET_PX });
    fireEvent.pointerUp(sheet, { ...FINGER, clientY: 400 + MIN_DISMISS_OFFSET_PX });

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
